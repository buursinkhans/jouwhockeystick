// Weekly analyses for the Marketingstudio (opdracht 05), sealed. Runs the funnels and queries of
// src/kpi/intelligence.ts over the last 28 days (and Q01 over the 28 before, for the comparison), reads Search Console
// per page, and writes ONE sealed file (inzicht.json). The repository and its logs are public: the log holds one line
// per analysis ("uitgevoerd, N rijen" or the error) and never a value. Without VERKOOP_SLEUTEL nothing is written.
// Heavy by design: weekly or by hand, never part of the daily run.
// Run with: npm run insight:weekly -- inzicht.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { hogqlTable, readPosthogConfig } from '../src/analytics-report/hogql';
import { seal, unseal, type Sealed } from '../src/marketing/seal';
import { safeError } from '../src/affiliate/safeError';
import { getToken, readServiceAccount } from '../src/seo/googleAuth';
import { pagePath } from '../src/seo/opportunities';
import { IMPRESSIONS_SINCE_DEFAULT, landingQuery } from '../src/kpi/intelligence';
import { allQueries } from '../src/kpi/queryCheck';
import { QUERY_VALIDATION, SHOWS_NUMBER } from '../src/kpi/registry';
import { buildPages, Inzicht } from '../src/kpi/insight';
import { getAllProducts } from '../src/catalog/index';
import { QUERY_POSITIONS } from '../src/seo/seoConfig';
import { buildMatcher, summarise, type CatalogTerms, type QueryPositions, type TermRow } from '../src/seo/queryPositions';
import { CATEGORY_CRITERIA, PAGE_THRESHOLDS, SEASON_MONTHS, type GooglePage } from '../src/seo/pageOpportunities';

const GSC_API = 'https://www.googleapis.com/webmasters/v3/sites';
const GSC_SITES = ['sc-domain:jouwhockeystick.nl', 'https://jouwhockeystick.nl/'];
const DAY = 86_400_000;
const why = (e: unknown) => safeError(e);
const amsterdam = (t: number) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const shift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const cell = (v: unknown): string | number | null => (v === null || v === undefined ? null : typeof v === 'number' || typeof v === 'string' ? v : String(v));

async function googlePages(token: string, start: string, end: string): Promise<GooglePage[]> {
  const sites = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : GSC_SITES;
  const failures: string[] = [];
  for (const site of sites) {
    const res = await fetch(`${GSC_API}/${encodeURIComponent(site)}/searchAnalytics/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: start, endDate: end, dimensions: ['page'], rowLimit: 1000, dataState: 'final' }),
    });
    if (!res.ok) { failures.push(`HTTP ${res.status}`); continue; }
    const rows = ((await res.json()) as { rows?: { keys: string[]; clicks: number; impressions: number; position: number }[] }).rows ?? [];
    // Pages that differ only in a query string or a trailing slash are one page.
    const byPath = new Map<string, GooglePage>();
    for (const r of rows) {
      const path = pagePath(r.keys[0] ?? '');
      const known = byPath.get(path);
      if (!known) byPath.set(path, { path, impressions: r.impressions, clicks: r.clicks, position: r.position });
      else {
        const total = known.impressions + r.impressions;
        byPath.set(path, { path, impressions: total, clicks: known.clicks + r.clicks, position: total ? (known.position * known.impressions + r.position * r.impressions) / total : known.position });
      }
    }
    return [...byPath.values()];
  }
  throw new Error(`Search Console: ${failures.join(', ') || 'geen property gevonden'}`);
}

type TermsRead = { rows: TermRow[]; truncated: boolean; totalImpressions: number | null };

/**
 * Every query of the period, in pages of `pageSize` rows with startRow, until the API returns fewer rows than asked or `maxRows` is
 * reached (then `truncated`). A second request without dimensions gives the total, so the coverage of the term rows can be shown.
 * Search Console leaves out anonymised queries from the per-query rows; the total still counts them.
 */
async function googleTerms(token: string, start: string, end: string): Promise<TermsRead> {
  const sites = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : GSC_SITES;
  const failures: string[] = [];
  const post = async (site: string, body: Record<string, unknown>) =>
    fetch(`${GSC_API}/${encodeURIComponent(site)}/searchAnalytics/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: start, endDate: end, dataState: 'final', ...body }),
    });
  for (const site of sites) {
    const rows: TermRow[] = [];
    let ok = true;
    let truncated = false;
    for (let startRow = 0; ; startRow += QUERY_POSITIONS.pageSize) {
      const res = await post(site, { dimensions: ['query'], rowLimit: QUERY_POSITIONS.pageSize, startRow });
      if (!res.ok) { failures.push(`HTTP ${res.status}`); ok = false; break; }
      const page = ((await res.json()) as { rows?: { keys: string[]; clicks: number; impressions: number; position: number }[] }).rows ?? [];
      for (const r of page) rows.push({ query: r.keys[0] ?? '', clicks: r.clicks, impressions: r.impressions, position: r.position });
      if (page.length < QUERY_POSITIONS.pageSize) break;
      if (rows.length >= QUERY_POSITIONS.maxRows) { truncated = true; break; }
    }
    if (!ok) continue;
    let totalImpressions: number | null = null;
    const total = await post(site, { rowLimit: 1 });
    if (total.ok) totalImpressions = ((await total.json()) as { rows?: { impressions: number }[] }).rows?.[0]?.impressions ?? null;
    return { rows, truncated, totalImpressions };
  }
  throw new Error(`Search Console: ${failures.join(', ') || 'geen property gevonden'}`);
}

/** The history of the previous sealed file. A file that exists but cannot be opened stops the run: no history is overwritten. */
function readPreviousTerms(key: string): QueryPositions['historie'] {
  const file = process.env.VORIG_INZICHT;
  if (!file || !existsSync(file)) return [];
  const raw = JSON.parse(readFileSync(file, 'utf8')) as { versleuteld?: Sealed };
  if (!raw.versleuteld) throw new Error('vorig bestand is niet versleuteld');
  const previous = Inzicht.parse(unseal(raw.versleuteld, key));
  return previous.zoektermen?.ok ? previous.zoektermen.waarde.historie : previous.zoektermen?.historie ?? [];
}

function catalogTerms(): CatalogTerms {
  const products = getAllProducts(new Date(), { includeImported: true });
  return { brands: [...new Set(products.map((p) => String(p.brand)))], models: products.map((p) => ({ brand: String(p.brand), name: p.name })) };
}

async function main() {
  const key = process.env.VERKOOP_SLEUTEL;
  if (!key) { process.stderr.write('VERKOOP_SLEUTEL ontbreekt: niets geschreven.\n'); process.exitCode = 3; return; }
  let previousTerms: QueryPositions['historie'];
  try { previousTerms = readPreviousTerms(key); } catch (e) {
    process.stderr.write(`Vorig bestand onleesbaar (${why(e)}): niets overschreven.
`); process.exitCode = 4; return;
  }
  const today = amsterdam(Date.now());
  const end = shift(today, -1);
  const start = shift(end, -27);
  const prevEnd = shift(start, -1);
  const prevStart = shift(prevEnd, -27);
  const config = readPosthogConfig();
  const queries: Record<string, unknown> = {};
  const tables = new Map<string, { kolommen: string[]; rijen: unknown[][] }>();
  const failed: string[] = [];

  // One at a time: PostHog allows only a few concurrent queries.
  const run = async (id: string, query: string, periode: { start: string; end: string }, store = true) => {
    try {
      const t = await hogqlTable(config, query, `inzicht-${id}`);
      tables.set(id, t);
      if (store) queries[id] = { ok: true, periode, tabel: { kolommen: t.kolommen, rijen: t.rijen.slice(0, 500).map((r) => r.map(cell)) } };
      process.stdout.write(`${id}: uitgevoerd, ${t.rijen.length} rijen\n`);
    } catch (e) {
      if (store) queries[id] = { ok: false, reden: why(e) };
      failed.push(id);
      process.stdout.write(`${id}: mislukt (${why(e)})\n`);
    }
  };
  // The shop analyses (C) count from the first full day of the impressions, the others over the last 28 days.
  for (const q of allQueries(start, end, IMPRESSIONS_SINCE_DEFAULT)) await run(q.id, q.query, q.id.startsWith('C') ? { start: IMPRESSIONS_SINCE_DEFAULT, end } : { start, end });
  await run('Q01-vorige', landingQuery(prevStart, prevEnd, IMPRESSIONS_SINCE_DEFAULT), { start: prevStart, end: prevEnd }, false);

  let paginas: Inzicht['paginas'];
  try {
    const token = await getToken(readServiceAccount());
    const gEnd = shift(today, -3);
    const gStart = shift(gEnd, -27);
    const gPrevEnd = shift(gStart, -1);
    const google = await googlePages(token, gStart, gEnd);
    const previousGoogle = await googlePages(token, shift(gPrevEnd, -27), gPrevEnd);
    const rows = buildPages({
      google, previousGoogle,
      q01: tables.get('Q01') ?? null, q01Previous: tables.get('Q01-vorige') ?? null,
      // Only a validated analysis may feed the categories: otherwise the page table has no organic figures.
      q01Mag: SHOWS_NUMBER.includes(QUERY_VALIDATION.Q01?.state ?? 'niet_gevalideerd'),
      month: Number(gEnd.slice(5, 7)),
    });
    paginas = { ok: true, rijen: rows.slice(0, 300), criteria: CATEGORY_CRITERIA, drempels: { ...PAGE_THRESHOLDS, seizoensmaanden: SEASON_MONTHS } };
    process.stdout.write(`Pagina's: ${rows.length} pagina's samengevoegd\n`);
  } catch (e) {
    paginas = { ok: false, reden: `Search Console (pagina's): ${why(e)}`, rijen: [] };
    failed.push('paginas');
    process.stdout.write(`Pagina's: mislukt (${why(e)})\n`);
  }

  let zoektermen: Inzicht['zoektermen'];
  try {
    const token = await getToken(readServiceAccount());
    const tEnd = shift(today, -3);
    const tStart = shift(tEnd, -(QUERY_POSITIONS.windowDays - 1));
    const read = await googleTerms(token, tStart, tEnd);
    zoektermen = { ok: true, waarde: summarise({ rows: read.rows, matcher: buildMatcher(catalogTerms()), van: tStart, tot: tEnd, totalImpressions: read.totalImpressions, truncated: read.truncated, previous: previousTerms }) };
    process.stdout.write(`Zoektermen: ${read.rows.length} rijen gelezen${read.truncated ? ' (afgekapt)' : ''}
`);
  } catch (e) {
    zoektermen = { ok: false, reden: `Search Console (zoektermen): ${why(e)}`, historie: previousTerms };
    failed.push('zoektermen');
    process.stdout.write(`Zoektermen: mislukt (${why(e)})
`);
  }

  const value = Inzicht.parse({ versie: 1, gemaakt: new Date().toISOString(), periode: { start, end }, vorige: { start: prevStart, end: prevEnd }, queries, paginas, zoektermen });
  writeFileSync(process.argv[2] ?? 'inzicht.json', `${JSON.stringify({ versie: 1, gemaakt: value.gemaakt, versleuteld: seal(value, key) })}\n`);
  if (failed.length) process.exitCode = 2;
}
main().catch((e: unknown) => { process.stderr.write(`Wekelijkse analyses mislukt: ${why(e)}\n`); process.exit(1); });
