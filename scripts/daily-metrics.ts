// Daily figures (read-only), with the `kpi` part for KPI Performance (daily
// session counts and Search Console days since the start, src/kpi/data.ts):
// PostHog (yesterday and the 34 days before, in
// Amsterdam days, plus today so far), Search Console (daily totals plus the queries of the last
// 7 available days) and Bing (daily totals). Writes one JSON file (path as
// first argument, default dagcijfers.json): metadata without any figure, plus
// all figures sealed with VERKOOP_SLEUTEL (security review 2026-11-13; see
// dagcijfersMeta in src/marketing/dailyMetrics.ts and docs/marketing/dagbericht.md).
// A source that fails gets {ok:false, reden}: the others still go through.
// Counts only, never persons or amounts. Exit code 2: written, but a source
// failed. Exit code 3: VERKOOP_SLEUTEL is missing; nothing is written, so no
// readable figure ever reaches the public branch.
// Run with: npm run metrics:daily -- out.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { z } from 'zod';
import { sourceLabel } from '../src/analytics-report/conversion';
import { collectBrandPages, collectSiteSearch, collectVersus, total, type QueryContext } from '../src/analytics-report/siteSections';
import { hogql, LIVE_VISITORS, readPosthogConfig } from '../src/analytics-report/hogql';
import { dayRows, redact, registeredSite, SitesAnswer, TrafficAnswer } from '../src/marketing/bingReport';
import {
  BREAKDOWN_DAYS,
  clicksQuery,
  daysQuery,
  organicQuery,
  engagedDaysQuery,
  engagedPagesQuery,
  parseEngaged,
  parseOrganic,
  excludedQuery,
  KPI_MAX_DAYS,
  KPI_START,
  landingQuery,
  pagesQuery,
  parseBreakdown,
  parseDays,
  type Kpi,
} from '../src/kpi/data';
import { Inzicht } from '../src/kpi/insight';
import { safeError } from '../src/affiliate/safeError';
import {
  compareAll,
  Dagcijfers,
  dagcijfersMeta,
  DAY_MS,
  dateRange,
  fillDays,
  isoDay,
  lastReportedDay,
  POSTHOG_METRICS,
  risers,
  SEARCH_METRICS,
  SERIES_DAYS,
  topQueries,
  type PosthogDay,
  type QueryRow,
  type SearchDay,
} from '../src/marketing/dailyMetrics';
import { seal, unseal, type Sealed } from '../src/marketing/seal';
import { parseSocial, SOCIAL_DAYS, socialQuery } from '../src/marketing/socialVisits';
import { loadSiteConfig } from '../src/marketing/siteConfig';
import { getToken, readServiceAccount } from '../src/seo/googleAuth';
import { getAllProducts, getDiscipline } from '../src/catalog';
import { collectGeo, geoCategory, GeoData, withRetry, type GeoQuery } from '../src/seo/geo';
import { SeoReport } from '../src/seo/opportunities';
import { MarktRapport } from '../src/market/report';

const TZ = 'Europe/Amsterdam';
const GSC_API = 'https://searchconsole.googleapis.com/webmasters/v3/sites';
const GSC_LAG_DAYS = 3;
const GSC_EXTRA_DAYS = 4;
const GSC_SITES = ['sc-domain:jouwhockeystick.nl', 'https://jouwhockeystick.nl/'];
const BING_API = 'https://ssl.bing.com/webmaster/api.svc/json';

const amsterdamToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });
const shift = (date: string, days: number) => isoDay(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS);
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0);
const why = (e: unknown) => (e instanceof Error ? e.message : 'onbekende fout');

/**
 * The tab "Conversie": the last 7 Amsterdam days (ending yesterday) against the 7
 * before, with the same queries as the weekly Conversie-rapport
 * (src/analytics-report/siteSections.ts). Its own source: when it fails the
 * other figures still go through.
 */
async function conversie(yesterday: string): Promise<Dagcijfers['conversie']> {
  try {
    const config = readPosthogConfig();
    const at = (date: string) => `toDateTime('${date} 00:00:00', '${TZ}')`;
    const nowStart = shift(yesterday, -6);
    const beforeStart = shift(yesterday, -13);
    const ctx: QueryContext = {
      run: (query) => hogql(config, query, 'dagcijfers-conversie'),
      baseFilter: `timestamp >= ${at(beforeStart)} AND timestamp < ${at(shift(yesterday, 1))} AND ${LIVE_VISITORS}`,
      isNow: `timestamp >= ${at(nowStart)}`,
    };
    // Sequential on purpose: PostHog allows only a few concurrent queries.
    const stand = {
      bezoekers: await total(ctx, '$pageview', 'visitors'),
      wijzerStart: await total(ctx, 'advice_started', 'visitors'),
      klikkers: await total(ctx, 'retailer_click', 'visitors'),
      winkelklikken: await total(ctx, 'retailer_click'),
    };
    return {
      ok: true,
      value: {
        periode: { start: nowStart, end: yesterday },
        vorige: { start: beforeStart, end: shift(nowStart, -1) },
        stand,
        zoeken: await collectSiteSearch(ctx),
        merken: await collectBrandPages(ctx),
        reeksen: await collectVersus(ctx),
      },
    };
  } catch (e) {
    return { ok: false, reden: `Conversie: ${why(e)}` };
  }
}

async function posthog(yesterday: string): Promise<Dagcijfers['posthog']> {
  try {
    const config = readPosthogConfig();
    const first = shift(yesterday, -(SERIES_DAYS - 1));
    const at = (date: string) => `toDateTime('${date} 00:00:00', '${TZ}')`;
    const yesterdayOnly = `timestamp >= ${at(yesterday)} AND timestamp < ${at(shift(yesterday, 1))} AND ${LIVE_VISITORS}`;

    // Sequential on purpose: PostHog allows only a few concurrent queries.
    const days = await hogql(
      config,
      `SELECT toString(toDate(toTimeZone(timestamp, '${TZ}'))) AS d,
         count(DISTINCT if(event = '$pageview', distinct_id, NULL)),
         countIf(event = '$pageview'),
         count(DISTINCT if(event = 'advice_started', distinct_id, NULL)),
         count(DISTINCT if(event = 'advice_completed', distinct_id, NULL)),
         countIf(event = 'retailer_click')
       FROM events
       WHERE timestamp >= ${at(first)} AND timestamp < ${at(shift(yesterday, 2))} AND ${LIVE_VISITORS}
         AND event IN ('$pageview', 'advice_started', 'advice_completed', 'retailer_click')
       GROUP BY d ORDER BY d`,
      'dagcijfers',
    );
    const rows: PosthogDay[] = days.map((r) => ({
      date: String(r[0]),
      bezoekers: num(r[1]),
      paginaweergaven: num(r[2]),
      wijzerStart: num(r[3]),
      wijzerKlaar: num(r[4]),
      winkelklikken: num(r[5]),
    }));
    // Today so far (the afternoon run): shown apart, never in the series or the comparison.
    const today = shift(yesterday, 1);
    const todayRow = rows.find((r) => r.date === today);
    const vandaag = { ...(todayRow ?? { date: today, bezoekers: 0, paginaweergaven: 0, wijzerStart: 0, wijzerKlaar: 0, winkelklikken: 0 }), tot: new Date().toISOString() };
    const dagen = fillDays(rows, dateRange(first, yesterday), (date) => ({
      date,
      bezoekers: 0,
      paginaweergaven: 0,
      wijzerStart: 0,
      wijzerKlaar: 0,
      winkelklikken: 0,
    }));

    // Source of each visitor's first pageview yesterday, grouped as in the weekly report.
    const source = `if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct'))`;
    const sources = await hogql(
      config,
      `SELECT src, count() AS n FROM (
         SELECT distinct_id, argMin(${source}, timestamp) AS src
         FROM events WHERE event = '$pageview' AND ${yesterdayOnly} GROUP BY distinct_id
       ) GROUP BY src ORDER BY n DESC LIMIT 50`,
      'dagcijfers-bronnen',
    );
    const bySource = new Map<string, number>();
    for (const r of sources) {
      const label = sourceLabel(String(r[0] ?? ''));
      bySource.set(label, (bySource.get(label) ?? 0) + num(r[1]));
    }

    const countries = await hogql(
      config,
      // The project stores no GeoIP (`$geoip_*` never arrives, IPs are anonymised), so "landen" is the
      // time zone of the visitor, e.g. Europe/Amsterdam, as the visitor filter reads it (decision log 2026-12-06).
      `SELECT coalesce(nullIf(toString(properties.$timezone), ''), '?') AS land, count(DISTINCT distinct_id) AS n
       FROM events WHERE event = '$pageview' AND ${yesterdayOnly} GROUP BY land ORDER BY n DESC LIMIT 10`,
      'dagcijfers-landen',
    );
    const top = <T extends { bezoekers: number; key: string }>(xs: T[], n: number) =>
      xs.sort((a, b) => b.bezoekers - a.bezoekers || a.key.localeCompare(b.key)).slice(0, n);

    return {
      ok: true,
      value: {
        dagen,
        vergelijking: compareAll(dagen, POSTHOG_METRICS),
        vandaag,
        bronnen: top([...bySource].map(([key, bezoekers]) => ({ key, bezoekers })), 6),
        landen: top(countries.map((r) => ({ key: String(r[0] ?? '?'), bezoekers: num(r[1]) })), 5),
      },
    };
  } catch (e) {
    return { ok: false, reden: `PostHog: ${why(e)}` };
  }
}

type GscRow = { keys: string[]; clicks: number; impressions: number; position: number };

async function gscQuery(token: string, site: string, start: string, end: string, dimension: 'date' | 'query') {
  const res = await fetch(`${GSC_API}/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: start, endDate: end, dimensions: [dimension], rowLimit: 1000 }),
  });
  if (!res.ok) throw new Error(`Search Console gaf HTTP ${res.status} voor ${site}: ${(await res.text()).slice(0, 160)}`);
  return ((await res.json()) as { rows?: GscRow[] }).rows ?? [];
}

async function google(today: string): Promise<Dagcijfers['google']> {
  try {
    const token = await getToken(readServiceAccount());
    const latest = shift(today, -GSC_LAG_DAYS);
    // A few extra days back, so the series stays SERIES_DAYS long when the newest days are not processed yet.
    const first = shift(latest, -(SERIES_DAYS - 1 + GSC_EXTRA_DAYS));
    const candidates = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : GSC_SITES;
    const failures: string[] = [];
    for (const site of candidates) {
      let byDate: GscRow[];
      try {
        byDate = await gscQuery(token, site, first, latest, 'date');
      } catch (e) {
        failures.push(why(e));
        continue;
      }
      const toQuery = (r: GscRow): QueryRow => ({
        zoekterm: r.keys[0] ?? '',
        klikken: r.clicks,
        vertoningen: r.impressions,
        positie: r.position,
      });
      const rows: SearchDay[] = byDate.map((r) => ({ date: r.keys[0] ?? '', klikken: r.clicks, vertoningen: r.impressions }));
      // End at the last day Search Console reported: an unprocessed day is unknown, not zero.
      const last = lastReportedDay(rows, latest) ?? latest;
      const periode = { start: shift(last, -6), end: last };
      const now = (await gscQuery(token, site, periode.start, periode.end, 'query')).map(toQuery);
      const before = (await gscQuery(token, site, shift(last, -13), shift(last, -7), 'query')).map(toQuery);
      const dagen = fillDays(rows, dateRange(shift(last, -(SERIES_DAYS - 1)), last), (date) => ({ date, klikken: 0, vertoningen: 0 }));
      return {
        ok: true,
        value: {
          dagen,
          vergelijking: compareAll(dagen, SEARCH_METRICS),
          periode,
          topZoektermen: topQueries(now),
          stijgers: risers(now, before),
        },
      };
    }
    return { ok: false, reden: failures.join(' ') || 'Geen Search Console-property gevonden.' };
  } catch (e) {
    return { ok: false, reden: `Search Console: ${why(e)}` };
  }
}

async function bingGet<S extends z.ZodType>(key: string, method: string, schema: S, siteUrl?: string): Promise<z.infer<S>> {
  const params = new URLSearchParams({ apikey: key });
  if (siteUrl) params.set('siteUrl', siteUrl);
  // The key is in the url: never let the url or the error object reach the output.
  let res: Response;
  try {
    res = await fetch(`${BING_API}/${method}?${params}`, { headers: { Accept: 'application/json' } });
  } catch {
    throw new Error(`${method} kon niet worden gelezen.`);
  }
  if (!res.ok) throw new Error(`${method} gaf HTTP ${res.status}.`);
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) throw new Error(`${method}: antwoord had een onverwachte vorm.`);
  return parsed.data;
}

async function bing(): Promise<Dagcijfers['bing']> {
  const key = process.env.BING_WEBMASTER_API_KEY;
  if (!key) return { ok: false, reden: 'BING_WEBMASTER_API_KEY ontbreekt (GitHub Secrets).' };
  try {
    const domain = loadSiteConfig().merk.domein;
    const site = registeredSite(await bingGet(key, 'GetUserSites', SitesAnswer), domain);
    if (!site) return { ok: false, reden: `${domain} staat niet bij de sites van deze sleutel in Bing Webmaster Tools.` };
    const rows = dayRows(await bingGet(key, 'GetRankAndTrafficStats', TrafficAnswer, site))
      .map((r) => ({ date: r.date.slice(0, 10), klikken: r.clicks, vertoningen: r.impressions }))
      .sort((a, b) => a.date.localeCompare(b.date));
    const last = rows.at(-1)?.date;
    if (!last) return { ok: true, value: { dagen: [], vergelijking: [] } };
    const dagen = fillDays(rows, dateRange(shift(last, -(SERIES_DAYS - 1)), last), (date) => ({ date, klikken: 0, vertoningen: 0 }));
    return { ok: true, value: { dagen, vergelijking: compareAll(dagen, SEARCH_METRICS) } };
  } catch (e) {
    return { ok: false, reden: `Bing: ${redact(why(e), key)}` };
  }
}

/**
 * The tab SEO: the sealed monthly report (scripts/seo-opportunities.ts), opened here with the same
 * key and sealed again inside the daily figures, so the routine Dagbericht copies it unchanged. The
 * workflow puts the file at SEO_BESTAND; no file (before the first run) means no part. A failure
 * here never fails the daily run: the tab shows the reason.
 */
function seo(key: string): Dagcijfers['seo'] {
  const path = process.env.SEO_BESTAND;
  if (!path || !existsSync(path)) return undefined;
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as { versleuteld?: Sealed };
    if (!file.versleuteld) return { ok: false, reden: 'SEO-rapport: het bestand heeft geen versleuteld deel.' };
    const parsed = SeoReport.safeParse(unseal(file.versleuteld, key));
    return parsed.success
      ? { ok: true, value: parsed.data }
      : { ok: false, reden: 'SEO-rapport: het bestand heeft een onverwachte vorm.' };
  } catch {
    return { ok: false, reden: 'SEO-rapport: het bestand kon niet worden geopend (andere sleutel of beschadigd).' };
  }
}

/**
 * The weekly analyses (scripts/weekly-insight.ts): opened here and sealed again inside the daily figures, so the
 * routine Dagbericht copies the same unchanged file. No file (before the first weekly run) means no part. A failure
 * here never fails the daily run: the studio shows the reason.
 */
function inzicht(key: string): Dagcijfers['inzicht'] {
  const path = process.env.INZICHT_BESTAND;
  if (!path || !existsSync(path)) return undefined;
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as { versleuteld?: Sealed };
    if (!file.versleuteld) return { ok: false, reden: 'Wekelijkse analyses: het bestand heeft geen versleuteld deel.' };
    const parsed = Inzicht.safeParse(unseal(file.versleuteld, key));
    return parsed.success ? { ok: true, value: parsed.data } : { ok: false, reden: 'Wekelijkse analyses: het bestand heeft een onverwachte vorm.' };
  } catch {
    return { ok: false, reden: 'Wekelijkse analyses: het bestand kon niet worden geopend (andere sleutel of beschadigd).' };
  }
}

/**
 * Markt & Trends (scripts/market-trends.ts, monthly): the sealed file holds the run memory and the report; only the
 * report goes into the daily figures. No file (before the first run) means no part; a failure never fails the daily run.
 */
function markt(key: string): Dagcijfers['markt'] {
  const path = process.env.MARKT_BESTAND;
  if (!path || !existsSync(path)) return undefined;
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as { versleuteld?: Sealed };
    if (!file.versleuteld) return { ok: false, reden: 'Markt & Trends: het bestand heeft geen versleuteld deel.' };
    const payload = unseal(file.versleuteld, key) as { rapport?: unknown };
    if (payload.rapport === null || payload.rapport === undefined) return { ok: false, reden: 'Markt & Trends: nog geen rapport (de eerste run had geen gegevens).' };
    const parsed = MarktRapport.safeParse(payload.rapport);
    return parsed.success ? { ok: true, value: parsed.data } : { ok: false, reden: 'Markt & Trends: het bestand heeft een onverwachte vorm.' };
  } catch {
    return { ok: false, reden: 'Markt & Trends: het bestand kon niet worden geopend (andere sleutel of beschadigd).' };
  }
}

/**
 * The tab Social, Cijfers: visitors from social per day, network and campaign, with stickwijzer starts and
 * shop clicks (src/marketing/socialVisits.ts). Its own source: when it fails the other figures still go through.
 */
async function social(yesterday: string): Promise<NonNullable<Dagcijfers['social']>> {
  try {
    const first = shift(yesterday, -(SOCIAL_DAYS - 1));
    const rows = await hogql(readPosthogConfig(), socialQuery(first, yesterday, LIVE_VISITORS), 'dagcijfers-social');
    return { ok: true, value: parseSocial(rows, dateRange(first, yesterday)) };
  } catch (e) {
    return { ok: false, reden: `Social: ${why(e)}` };
  }
}

/** KPI Performance: the whole series is read again every run, so no history is stored (src/kpi/data.ts). */
async function kpiSessions(tot: string): Promise<Kpi['sessies']> {
  try {
    const config = readPosthogConfig();
    const oldest = shift(tot, -(KPI_MAX_DAYS - 1));
    const first = oldest > KPI_START ? oldest : KPI_START;
    const periode = { start: shift(tot, -(BREAKDOWN_DAYS - 1)), end: tot };
    // Sequential on purpose: PostHog allows only a few concurrent queries.
    const run = (query: string) => hogql(config, query, 'dagcijfers-kpi');
    const days = await run(daysQuery(first, tot));
    const excluded = await run(excludedQuery(first, tot));
    const landing = await run(landingQuery(periode.start, periode.end));
    const clicks = await run(clicksQuery(periode.start, periode.end));
    const pages = await run(pagesQuery(periode.start, periode.end));
    return {
      ok: true,
      value: {
        dagen: parseDays(days, excluded, dateRange(first, tot)),
        uitsplitsing: parseBreakdown(periode, landing, clicks, pages),
      },
    };
  } catch (e) {
    return { ok: false, reden: `PostHog (KPI): ${why(e)}` };
  }
}

/**
 * Organic sessions per day (SEO-01), in its own try/catch: a failing or invalid new query must never take the
 * established session series down. Nothing else reads it until the KPI is validated (src/kpi/registry.ts).
 */
async function kpiOrganic(tot: string): Promise<NonNullable<Kpi['organisch']>> {
  try {
    const config = readPosthogConfig();
    const oldest = shift(tot, -(KPI_MAX_DAYS - 1));
    const first = oldest > KPI_START ? oldest : KPI_START;
    const rows = await hogql(config, organicQuery(first, tot), 'dagcijfers-organisch');
    return { ok: true, value: { dagen: parseOrganic(rows, dateRange(first, tot)) } };
  } catch (e) {
    return { ok: false, reden: `PostHog (organisch): ${safeError(e)}` };
  }
}

/** Engaged sessions (GRO-02) and the organic landings per page, in their own try/catch like SEO-01. */
async function kpiEngaged(tot: string): Promise<NonNullable<Kpi['betrokken']>> {
  try {
    const config = readPosthogConfig();
    const oldest = shift(tot, -(KPI_MAX_DAYS - 1));
    const first = oldest > KPI_START ? oldest : KPI_START;
    const recent = shift(tot, -(BREAKDOWN_DAYS - 1));
    const periode = { start: recent > KPI_START ? recent : KPI_START, end: tot };
    const days = await hogql(config, engagedDaysQuery(first, tot), 'dagcijfers-betrokken');
    const pages = await hogql(config, engagedPagesQuery(periode.start, periode.end), 'dagcijfers-betrokken-paginas');
    return { ok: true, value: parseEngaged(days, pages, dateRange(first, tot), periode) };
  } catch (e) {
    return { ok: false, reden: `PostHog (betrokken): ${safeError(e)}` };
  }
}

/** The `geo` part of the previous daily figures, or null: kept when today's read fails. */
function previousGeo(): GeoData | null {
  const path = process.env.VORIG_DAGCIJFERS;
  const key = process.env.VERKOOP_SLEUTEL;
  if (!path || !key || !existsSync(path)) return null;
  try {
    const file = JSON.parse(readFileSync(path, 'utf8')) as { versleuteld?: Sealed };
    if (!file.versleuteld) return null;
    const old = (unseal(file.versleuteld, key) as { geo?: { ok?: boolean; value?: unknown } }).geo;
    const parsed = GeoData.safeParse(old?.ok ? old.value : null);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * GEO: the generative AI figures of Google (src/seo/geo.ts), for the same property as the other Google figures.
 * Its own source: when it fails, the figures of the last successful read travel along, marked with the reason.
 */
async function geo(today: string): Promise<NonNullable<Dagcijfers['geo']>> {
  try {
    const token = await getToken(readServiceAccount());
    const candidates = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : GSC_SITES;
    const indoor = new Set(
      getAllProducts(new Date(), { includeImported: true })
        .filter((product) => getDiscipline(product) === 'zaal')
        .map((product) => product.slug),
    );
    const failures: string[] = [];
    for (const site of candidates) {
      const query: GeoQuery = async (body) => {
        const res = await withRetry(() =>
          fetch(`${GSC_API}/${encodeURIComponent(site)}/searchAnalytics/query`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
        );
        if (!res.ok) throw new Error(`Search Console gaf HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
        return ((await res.json()) as { rows?: GscRow[] }).rows ?? [];
      };
      try {
        const value = await collectGeo(query, today, (path) => geoCategory(path, (slug) => indoor.has(slug)), new Date().toISOString());
        return { ok: true, value };
      } catch (e) {
        failures.push(why(e));
      }
    }
    throw new Error(failures.join(' ') || 'Geen Search Console-property gevonden.');
  } catch (e) {
    const reden = `GEO: ${safeError(e)}`;
    const old = previousGeo();
    return old ? { ok: true, value: { ...old, fout: reden } } : { ok: false, reden };
  }
}

/** Search Console per day from the start of the site, up to the last day it reported. */
async function kpiGoogle(today: string): Promise<Kpi['google']> {
  try {
    const token = await getToken(readServiceAccount());
    const latest = shift(today, -GSC_LAG_DAYS);
    const oldest = shift(latest, -(KPI_MAX_DAYS - 1));
    const first = oldest > KPI_START ? oldest : KPI_START;
    const candidates = process.env.GSC_SITE_URL ? [process.env.GSC_SITE_URL] : GSC_SITES;
    const failures: string[] = [];
    for (const site of candidates) {
      try {
        const rows = (await gscQuery(token, site, first, latest, 'date'))
          .map((r) => ({ date: r.keys[0] ?? '', klikken: r.clicks, vertoningen: r.impressions, positie: r.position }))
          .sort((a, b) => a.date.localeCompare(b.date));
        const begin = rows[0]?.date;
        const end = rows.at(-1)?.date;
        // Days before the first and after the last reported day stay unknown, never zero.
        if (!begin || !end) return { ok: true, value: { dagen: [] } };
        const dagen = fillDays(rows, dateRange(begin, end), (date) => ({ date, klikken: 0, vertoningen: 0, positie: null as number | null }));
        // A day without impressions has no position: the third value stays out, so the studio weights by impressions and never by a made-up zero.
        return { ok: true, value: { dagen: dagen.map((d): [string, number, number] | [string, number, number, number] => (typeof d.positie === 'number' && d.vertoningen > 0 ? [d.date, d.klikken, d.vertoningen, Math.round(d.positie * 100) / 100] : [d.date, d.klikken, d.vertoningen])) } };
      } catch (e) {
        failures.push(why(e));
      }
    }
    return { ok: false, reden: failures.join(' ') || 'Geen Search Console-property gevonden.' };
  } catch (e) {
    return { ok: false, reden: `Search Console (KPI): ${why(e)}` };
  }
}

async function main() {
  const today = amsterdamToday();
  const out: Dagcijfers = {
    versie: 1,
    gemaakt: new Date().toISOString(),
    site: loadSiteConfig().merk.domein,
    posthog: await posthog(shift(today, -1)),
    google: await google(today),
    bing: await bing(),
    conversie: await conversie(shift(today, -1)),
    social: await social(shift(today, -1)),
    geo: await geo(today),
  };
  out.kpi = {
    versie: 1,
    tot: shift(today, -1),
    sessies: await kpiSessions(shift(today, -1)),
    google: await kpiGoogle(today),
    organisch: await kpiOrganic(shift(today, -1)),
    betrokken: await kpiEngaged(shift(today, -1)),
  };
  const passphrase = process.env.VERKOOP_SLEUTEL;
  if (!passphrase) {
    process.stderr.write('VERKOOP_SLEUTEL ontbreekt (GitHub Secrets): geen dagcijfers geschreven.\n');
    process.exitCode = 3;
    return;
  }
  const seoPart = seo(passphrase);
  if (seoPart) out.seo = seoPart;
  const inzichtPart = inzicht(passphrase);
  if (inzichtPart) out.inzicht = inzichtPart;
  const marktPart = markt(passphrase);
  if (marktPart) out.markt = marktPart;
  Dagcijfers.parse(out);
  const file = { ...dagcijfersMeta(out, shift(today, -1)), versleuteld: seal(out, passphrase) };
  writeFileSync(process.argv[2] ?? 'dagcijfers.json', `${JSON.stringify(file)}\n`);
  const failed = (['posthog', 'google', 'bing', 'conversie', 'social'] as const).filter((k) => out[k] && !out[k].ok);
  for (const k of failed) {
    const p = out[k];
    if (p && !p.ok) process.stderr.write(`${p.reden}\n`);
  }
  const kpiFailed = [out.kpi.sessies, out.kpi.google, out.kpi.organisch, out.kpi.betrokken].flatMap((p) => (p ? [p] : [])).flatMap((p) => (p.ok ? [] : [p.reden]));
  for (const reden of kpiFailed) process.stderr.write(`${reden}\n`);
  const geoFailed = out.geo && (out.geo.ok ? out.geo.value.fout : out.geo.reden);
  if (geoFailed) process.stderr.write(`${geoFailed}\n`);
  // Exit code 2: written, but one or more sources failed (the workflow still saves the file).
  if (failed.length || kpiFailed.length || geoFailed) process.exitCode = 2;
}

main().catch((e: unknown) => {
  process.stderr.write(`Dagcijfers mislukt: ${why(e)}\n`);
  process.exit(1);
});
