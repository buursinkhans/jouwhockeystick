// Monthly Markt & Trends analysis (docs/markt-trends.md). Fetches Google Trends through a provider
// (SerpApi, or the hand-made CSV exports as the fallback), combines it with Search Console, PostHog and
// the catalogue, and writes ONE sealed file (VERKOOP_SLEUTEL) that holds the run memory (budget, run log,
// last valid dataset) and the report for the Marketingstudio.
//
// The repository and its workflow logs are public: this script prints one status line (statusLine: status
// and request counts) and fixed sentences. It never prints a Trends value, a Search Console figure, a
// search text, an HTTP body, a URL or the API key.
//
// Usage: npm run markt:trends -- <out.json> [previous-markt.json]
// Environment: VERKOOP_SLEUTEL (required); SERPAPI_API_KEY (without it: the CSV fallback);
// optional GSC_SERVICE_ACCOUNT_JSON, GSC_SITE_URL, POSTHOG_PERSONAL_API_KEY, POSTHOG_PROJECT_ID,
// MARKT_AANLEIDING (schema|hand), MARKT_OPNIEUW=ja (fetch again although this month is complete; budget still applies).
// MARKT_STATUS_BESTAND: a file that receives the run status (one word), so the workflow can fail after storing.
// MARKT_SOCIAL_BESTAND: a file that receives the PUBLIC signals for the Social-planner (words and dates, no figure; src/market/socialSignals.ts).
// Exit code 0: written (also after a failed fetch: the attempts must be booked). 1: nothing written. 3: VERKOOP_SLEUTEL missing.
import { readFileSync, writeFileSync } from 'node:fs';
import { getAllProducts } from '../src/catalog';
import { getDiscipline } from '../src/catalog/discipline';
import { getCuratedShoes } from '../src/catalog/shoes';
import { hogql, LIVE_VISITORS, readPosthogConfig } from '../src/analytics-report/hogql';
import { seal, unseal, type Sealed } from '../src/marketing/seal';
import { addMonths } from '../src/market/analysis';
import { configFingerprint, flattenTerms, KeywordConfig, requestGroups, type AssortmentKey } from '../src/market/config';
import { GoogleTrendsOfficialProvider, groupsFromExports, SerpApiProvider, type TrendsProvider } from '../src/market/provider';
import { fetchPlanned } from '../src/market/run';
import { buildSocialSignals } from '../src/market/socialSignals';
import { buildReport, clusterMatcher, MarktRapport, statusLine } from '../src/market/report';
import type { GscFigures, OwnCluster } from '../src/market/signals';
import { analysisMonth, ANALYSIS_VERSION, type Dataset, emptyState, MarketState, mergeDataset, planRun, recordRun, type RunRecord } from '../src/market/state';
import { funnelQuery } from '../src/seo/funnel';
import { getToken, readServiceAccount } from '../src/seo/googleAuth';
import { readTrendExports } from '../src/seo/trendsFiles';

const CONFIG_PATH = 'data/markt-trends/zoekwoorden.json';
const GSC_API = 'https://searchconsole.googleapis.com/webmasters/v3/sites';
const SITES = ['sc-domain:jouwhockeystick.nl', 'https://jouwhockeystick.nl/'];
const COUNTRY = 'nld';

const say = (text: string) => process.stdout.write(`${text}\n`);
const fail = (text: string) => process.stderr.write(`${text}\n`);

/** The sealed file on social-state: readable metadata without any figure, and one sealed part. */
type StoredFile = { versie: 1; gemaakt: string; maand: string; versleuteld: Sealed };
type Payload = { state: MarketState; rapport: MarktRapport | null };

const amsterdamToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const endOfMonth = (ym: string) => new Date(Date.parse(`${addMonths(ym, 1)}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

function readPrevious(path: string | undefined, key: string): Payload {
  if (!path) return { state: emptyState(), rapport: null };
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as Partial<StoredFile>;
    if (!file.versleuteld) return { state: emptyState(), rapport: null };
    const raw = unseal(file.versleuteld, key) as { state?: unknown; rapport?: unknown };
    const state = MarketState.safeParse(raw.state);
    const rapport = MarktRapport.safeParse(raw.rapport);
    return { state: state.success ? state.data : emptyState(), rapport: rapport.success ? rapport.data : null };
  } catch {
    fail('Het vorige bestand kon niet worden geopend: de historie begint opnieuw (het budget telt vanaf nu).');
    return { state: emptyState(), rapport: null };
  }
}

// ---------------------------------------------------------------- Search Console per cluster

type ApiRow = { keys: string[]; clicks: number; impressions: number; position: number };

async function gscPost(token: string, site: string, body: Record<string, unknown>): Promise<ApiRow[]> {
  const res = await fetch(`${GSC_API}/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, dimensionFilterGroups: [{ filters: [{ dimension: 'country', operator: 'equals', expression: COUNTRY }] }] }),
  });
  if (!res.ok) throw new Error(`Search Console gaf HTTP ${res.status}.`);
  return ((await res.json()) as { rows?: ApiRow[] }).rows ?? [];
}

async function gscMonth(token: string, site: string, ym: string, match: (q: string) => string | null): Promise<Map<string, GscFigures>> {
  const sums = new Map<string, { v: number; k: number; pv: number }>();
  for (let page = 0; page < 5; page += 1) {
    const rows = await gscPost(token, site, { startDate: `${ym}-01`, endDate: endOfMonth(ym), dimensions: ['query'], rowLimit: 25000, startRow: page * 25000 });
    for (const r of rows) {
      const cluster = match(r.keys[0] ?? '');
      if (!cluster) continue;
      const s = sums.get(cluster) ?? { v: 0, k: 0, pv: 0 };
      s.v += r.impressions;
      s.k += r.clicks;
      s.pv += r.position * r.impressions;
      sums.set(cluster, s);
    }
    if (rows.length < 25000) break;
  }
  return new Map([...sums].map(([c, s]) => [c, { vertoningen: s.v, klikken: s.k, positie: s.v > 0 ? Math.round((s.pv / s.v) * 10) / 10 : null }]));
}

async function searchConsole(config: KeywordConfig, month: string): Promise<Map<string, Map<string, GscFigures>> | null> {
  if (!process.env.GSC_SERVICE_ACCOUNT_JSON) return null;
  try {
    const token = await getToken(readServiceAccount());
    const match = clusterMatcher(config);
    const candidates = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : SITES;
    for (const site of candidates) {
      try {
        const out = new Map<string, Map<string, GscFigures>>();
        for (const ym of [month, addMonths(month, -1), addMonths(month, -12)]) out.set(ym, await gscMonth(token, site, ym, match));
        return out;
      } catch {
        // Try the next property form.
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function organicFunnel(month: string): Promise<Map<string, { bezoekers: number; klikkers: number }> | null> {
  try {
    const config = readPosthogConfig();
    const rows = await hogql(config, funnelQuery({ start: `${month}-01`, end: endOfMonth(month) }, { visitors: LIVE_VISITORS }), 'markt-funnel');
    const out = new Map<string, { bezoekers: number; klikkers: number }>();
    for (const row of rows) {
      const page = String(row[0] ?? '').split('?')[0]?.replace(/\/+$/, '') || '/';
      const e = out.get(page) ?? { bezoekers: 0, klikkers: 0 };
      e.bezoekers += Number(row[1]) || 0;
      e.klikkers += Number(row[2]) || 0;
      out.set(page, e);
    }
    return out;
  } catch {
    return null;
  }
}

/** Active products per assortment key, from the catalogue (curated sticks with live prices, curated shoes). */
function assortment(): Record<AssortmentKey, number> {
  const sticks = getAllProducts();
  const shoes = getCuratedShoes();
  const junior = (lengths: readonly number[]) => lengths.some((l) => l <= 35);
  const shoeCategory = (s: (typeof shoes)[number]) => ('value' in s.category ? s.category.value : null);
  return {
    sticks: sticks.length,
    'sticks-veld': sticks.filter((p) => getDiscipline(p) === 'veld').length,
    'sticks-zaal': sticks.filter((p) => getDiscipline(p) === 'zaal').length,
    'sticks-junior': sticks.filter((p) => junior(p.lengthsInches.value)).length,
    schoenen: shoes.length,
    'schoenen-junior': shoes.filter((s) => s.ageGroup === 'junior').length,
    'schoenen-zaal': shoes.filter((s) => shoeCategory(s) === 'zaal').length,
  };
}

// ---------------------------------------------------------------- Fetching within the budget

async function main(): Promise<number> {
  const key = process.env.VERKOOP_SLEUTEL;
  if (!key) {
    fail('VERKOOP_SLEUTEL ontbreekt (GitHub Secrets): niets geschreven.');
    return 3;
  }
  const outPath = process.argv[2];
  if (!outPath) {
    fail('Geef het uitvoerbestand mee: npm run markt:trends -- markt.json [vorige.json]');
    return 1;
  }
  const parsedConfig = KeywordConfig.safeParse(JSON.parse(readFileSync(CONFIG_PATH, 'utf8')));
  if (!parsedConfig.success) {
    fail(`De zoekwoordenlijst (${CONFIG_PATH}) klopt niet: ${parsedConfig.error.issues.map((i) => i.message).join(' ')}`);
    return 1;
  }
  const config = parsedConfig.data;
  const previous = readPrevious(process.argv[3], key);
  const start = new Date().toISOString();
  const today = amsterdamToday();
  const month = analysisMonth(today);
  const aanleiding = process.env.MARKT_AANLEIDING === 'hand' ? 'hand' : 'schema';
  const warnings: string[] = [];

  const apiKey = process.env.SERPAPI_API_KEY;
  const provider: TrendsProvider | null = apiKey ? new SerpApiProvider({ apiKey }) : process.env.MARKT_BRON === 'google-officieel' ? new GoogleTrendsOfficialProvider() : null;
  let dataset: Dataset | null = previous.state.dataset;
  let run: RunRecord;
  let providerLeft: { over: number; limiet: number } | null = null;

  if (provider) {
    providerLeft = await provider.remaining();
    const plan = planRun(config, previous.state, { today, force: process.env.MARKT_OPNIEUW === 'ja', providerOver: providerLeft ? providerLeft.over : null });
    if (!plan.doen) {
      say(plan.reden);
      run = { start, eind: new Date().toISOString(), aanleiding, provider: provider.id, analyseMaand: month, aanvragen: 0, budgetOverNa: config.budget.maandLimiet - (previous.state.verbruik[today.slice(0, 7)] ?? 0), groepen: { gevraagd: 0, binnen: 0 }, gerelateerd: { gevraagd: 0, binnen: 0 }, fouten: [], status: 'overgeslagen', configVersie: configFingerprint(config), analyseVersie: ANALYSIS_VERSION };
      if (/budget/i.test(plan.reden)) warnings.push(plan.reden);
    } else {
      if (plan.opmerking) warnings.push(plan.opmerking);
      const fetched = await fetchPlanned(provider, config, plan);
      const anything = fetched.groepen.length + fetched.gerelateerd.length > 0;
      dataset = anything || (previous.state.dataset && previous.state.dataset.analyseMaand === month) ? mergeDataset(config, previous.state.dataset, month, fetched) : previous.state.dataset;
      const allGroups = requestGroups(config).length;
      const have = dataset ? dataset.groepen.filter((g) => !g.overgenomen && g.bron !== 'csv' && dataset?.analyseMaand === month).length : 0;
      const status: RunRecord['status'] = !anything && fetched.fouten.length ? 'mislukt' : have >= allGroups && fetched.fouten.length === 0 ? 'geslaagd' : anything ? 'gedeeltelijk' : 'mislukt';
      run = { start, eind: new Date().toISOString(), aanleiding, provider: provider.id, analyseMaand: month, aanvragen: fetched.pogingen, budgetOverNa: config.budget.maandLimiet - (previous.state.verbruik[today.slice(0, 7)] ?? 0) - fetched.pogingen, groepen: { gevraagd: plan.groepen.length, binnen: fetched.groepen.length }, gerelateerd: { gevraagd: plan.gerelateerd.length, binnen: fetched.gerelateerd.length }, fouten: fetched.fouten.slice(0, 20), status, configVersie: configFingerprint(config), analyseVersie: ANALYSIS_VERSION };
      if (status === 'mislukt') warnings.push('De ophaalrun mislukte. De Studio toont de laatste geldige dataset, met deze waarschuwing.');
    }
  } else {
    // Fallback: the hand-made CSV exports (no request, no budget).
    const exports = readTrendExports();
    const groups = groupsFromExports(exports.exports);
    warnings.push('Geen SERPAPI_API_KEY: de analyse gebruikt de handmatige CSV-exports (terugvaloptie). Daarin ontbreken veel termen en de gerelateerde zoekopdrachten.');
    const csvMonth = groups.length ? groups.map((g) => g.opgehaald.slice(0, 7)).sort().at(-1) as string : month;
    if (csvMonth < addMonths(month, 0)) warnings.push(`De nieuwste CSV-export is van ${csvMonth}: de laatste maanden ontbreken.`);
    dataset = groups.length ? { analyseMaand: month, configVersie: configFingerprint(config), groepen: groups, gerelateerd: [] } : previous.state.dataset;
    run = { start, eind: new Date().toISOString(), aanleiding, provider: 'csv', analyseMaand: month, aanvragen: 0, budgetOverNa: config.budget.maandLimiet - (previous.state.verbruik[today.slice(0, 7)] ?? 0), groepen: { gevraagd: groups.length, binnen: groups.length }, gerelateerd: { gevraagd: 0, binnen: 0 }, fouten: exports.problems.slice(0, 20), status: groups.length ? 'gedeeltelijk' : 'mislukt', configVersie: configFingerprint(config), analyseVersie: ANALYSIS_VERSION };
  }

  const state = recordRun(previous.state, run, today.slice(0, 7), dataset);
  let rapport: MarktRapport | null = previous.rapport;
  if (dataset) {
    const reportMonth = dataset.analyseMaand;
    const gsc = await searchConsole(config, reportMonth);
    const funnel = gsc ? await organicFunnel(reportMonth) : null;
    if (!gsc) warnings.push('Search Console niet gelezen: geen vergelijking met onze eigen prestaties deze maand.');
    const counts = assortment();
    const own: OwnCluster[] | null = gsc
      ? config.clusters.map((c) => {
          const pages = new Set(flattenTerms(config).filter((t) => t.cluster === c.id).flatMap((t) => t.paginas).concat(c.paginas));
          const f = funnel ? [...pages].reduce((s, p) => { const e = funnel.get(p); return e ? { bezoekers: s.bezoekers + e.bezoekers, klikkers: s.klikkers + e.klikkers } : s; }, { bezoekers: 0, klikkers: 0 }) : null;
          return {
            cluster: c.id,
            nu: gsc.get(reportMonth)?.get(c.id) ?? null,
            vorige: gsc.get(addMonths(reportMonth, -1))?.get(c.id) ?? null,
            vorigJaar: gsc.get(addMonths(reportMonth, -12))?.get(c.id) ?? null,
            funnel: f,
            aanbod: c.aanbod ? counts[c.aanbod] : null,
          };
        })
      : null;
    try {
      rapport = buildReport({
        config, dataset, state, run, today, now: new Date().toISOString(), providerName: provider ? provider.naam : 'Handmatige CSV-export', providerOver: providerLeft ? providerLeft.over : null, warnings,
        own: own ? { periode: { nu: reportMonth, vorige: addMonths(reportMonth, -1), vorigJaar: addMonths(reportMonth, -12) }, clusters: own } : null,
      });
    } catch {
      fail('Het rapport kon niet worden gemaakt; de vorige versie blijft staan.');
    }
  }

  const file: StoredFile = { versie: 1, gemaakt: new Date().toISOString(), maand: month, versleuteld: seal({ state, rapport } satisfies Payload, key) };
  writeFileSync(outPath, `${JSON.stringify(file)}\n`);
  say(statusLine(run, state.verbruik[today.slice(0, 7)] ?? 0, config.budget.maandLimiet));
  // The planner's signals: public, so only words and dates (checked by the schema and again by the workflow).
  if (process.env.MARKT_SOCIAL_BESTAND && rapport) {
    try {
      writeFileSync(process.env.MARKT_SOCIAL_BESTAND, `${JSON.stringify(buildSocialSignals(rapport, config), null, 2)}\n`);
    } catch {
      fail('De signalen voor de Social-planner konden niet worden gemaakt; het vorige bestand blijft staan.');
    }
  }
  // The file is always written (so the requests are booked); the workflow fails afterwards on "mislukt".
  if (process.env.MARKT_STATUS_BESTAND) writeFileSync(process.env.MARKT_STATUS_BESTAND, run.status);
  return 0;
}

main().then(
  (code) => process.exit(code),
  () => {
    fail('Markt & Trends: onverwachte fout; niets geschreven.');
    process.exit(1);
  },
);
