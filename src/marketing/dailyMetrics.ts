// Daily figures (dagcijfers): the pure part. scripts/daily-metrics.ts reads
// PostHog, Search Console and Bing and hands the rows to these functions; the
// result is one JSON file that the routine "Dagbericht" reads
// (docs/marketing/dagbericht.md). Counts only: no persons, no amounts.
import '@/lib/zodSetup';
import { z } from 'zod';
import { Kpi } from '../kpi/data';
import { Inzicht } from '../kpi/insight';
import { SeoReport } from '../seo/opportunities';
import { MarktRapport } from '../market/report';
import { GeoData } from '../seo/geo';
import { Social } from './socialVisits';

export const DAY_MS = 86_400_000;

/** Days kept in every series: enough for a 28-day average and a week before it. */
export const SERIES_DAYS = 35;

/**
 * When a day counts as "opvallend": enough history, a real difference in
 * numbers and in proportion. Small numbers swing a lot; these keep a jump
 * from 2 to 5 visitors out of the push notifications.
 */
export const ANOMALY = { minHistoryDays: 5, minAbsolute: 10, minRelative: 0.5 } as const;

/** A search query counts as a riser with this many extra impressions, at least 1.5 times as many as before. */
export const RISER = { minExtraImpressions: 10, minFactor: 1.5 } as const;

export const PosthogDay = z.object({
  date: z.string(),
  bezoekers: z.number(),
  paginaweergaven: z.number(),
  wijzerStart: z.number(),
  wijzerKlaar: z.number(),
  winkelklikken: z.number(),
});
export type PosthogDay = z.infer<typeof PosthogDay>;
export const POSTHOG_METRICS = ['bezoekers', 'paginaweergaven', 'wijzerStart', 'wijzerKlaar', 'winkelklikken'] as const;

export const SearchDay = z.object({ date: z.string(), klikken: z.number(), vertoningen: z.number() });
export type SearchDay = z.infer<typeof SearchDay>;
export const SEARCH_METRICS = ['klikken', 'vertoningen'] as const;

export const Comparison = z.object({
  metriek: z.string(),
  dag: z.string(),
  waarde: z.number(),
  gem7: z.number().nullable(),
  gem28: z.number().nullable(),
  verschil7Pct: z.number().nullable(),
  opvallend: z.enum(['hoger', 'lager']).nullable(),
});
export type Comparison = z.infer<typeof Comparison>;

export const QueryRow = z.object({
  zoekterm: z.string(),
  klikken: z.number(),
  vertoningen: z.number(),
  positie: z.number().nullable(),
});
export type QueryRow = z.infer<typeof QueryRow>;

export const Riser = z.object({ zoekterm: z.string(), nu: z.number(), ervoor: z.number(), nieuw: z.boolean() });
export type Riser = z.infer<typeof Riser>;

const Count = z.object({ key: z.string(), bezoekers: z.number() });

/** A count in the last 7 days and in the 7 days before (the shape of src/analytics-report/counts.ts). */
const Weeks = z.object({ key: z.string(), now: z.number(), before: z.number() });
const Period = z.object({ start: z.string(), end: z.string() });

/**
 * The tab "Conversie" of the Marketingstudio (decision log 2026-11-24): the
 * last 7 Amsterdam days against the 7 before, for the site search, the brand
 * pages and the series pages. The nested names follow src/analytics-report/siteSections.ts.
 * Counts only: the typed search text is not in analytics, so it is not here.
 */
export const Conversie = z.object({
  periode: Period,
  vorige: Period,
  /** Visitor-days (a visitor on a day), and shop clicks. */
  stand: z.object({ bezoekers: Weeks, wijzerStart: Weeks, klikkers: Weeks, winkelklikken: Weeks }),
  zoeken: z.object({
    searches: Weeks,
    searchers: Weeks,
    noResults: Weeks,
    selections: z.array(Weeks),
    selectedItems: z.array(Weeks),
    searchersWhoClicked: Weeks,
    clicksFromSearch: Weeks,
    clicksFromSearchByProduct: z.array(Weeks),
    wijzerStarts: Weeks,
    wijzerCompletes: Weeks,
  }),
  merken: z.object({ views: z.array(Weeks), clicks: z.array(Weeks) }),
  reeksen: z.object({ views: z.array(Weeks), clicks: z.array(Weeks), clicksByRetailer: z.array(Weeks) }),
});
export type Conversie = z.infer<typeof Conversie>;

const part = <T extends z.ZodType>(value: T) =>
  z.discriminatedUnion('ok', [
    z.object({ ok: z.literal(true), value }),
    z.object({ ok: z.literal(false), reden: z.string() }),
  ]);

export const Dagcijfers = z.object({
  versie: z.literal(1),
  gemaakt: z.string(),
  site: z.string(),
  posthog: part(
    z.object({
      dagen: z.array(PosthogDay),
      /** Today so far, at `tot` (the afternoon run); not part of the series. */
      vandaag: PosthogDay.extend({ tot: z.string() }).optional(),
      vergelijking: z.array(Comparison),
      /** Yesterday only. */
      bronnen: z.array(Count),
      landen: z.array(Count),
    }),
  ),
  google: part(
    z.object({
      dagen: z.array(SearchDay),
      vergelijking: z.array(Comparison),
      periode: z.object({ start: z.string(), end: z.string() }),
      topZoektermen: z.array(QueryRow),
      stijgers: z.array(Riser),
    }),
  ),
  bing: part(z.object({ dagen: z.array(SearchDay), vergelijking: z.array(Comparison) })),
  /** Optional: files from before 2026-11-24 have none, and the studio shows what is there. */
  conversie: part(Conversie).optional(),
  /** The monthly SEO report (src/seo/opportunities.ts), read from the sealed seo.json; optional until the first run. */
  seo: part(SeoReport).optional(),
  /** KPI Performance (src/kpi/data.ts): daily session counts and Search Console days since the start. */
  kpi: Kpi.optional(),
  /** The weekly analyses (src/kpi/insight.ts), read from the sealed inzicht.json; optional until the first weekly run. */
  inzicht: part(Inzicht).optional(),
  /** What social brings to the site (src/marketing/socialVisits.ts); optional: older files have none. */
  social: part(Social).optional(),
  /** Visibility in Google's generative AI features (src/seo/geo.ts): a subset of the Google totals, never added to them. */
  geo: part(GeoData).optional(),
  /** The monthly Markt & Trends report (src/market/report.ts), read from the sealed markt.json; optional until the first run. */
  markt: part(MarktRapport).optional(),
});
export type Dagcijfers = z.infer<typeof Dagcijfers>;

/*
 * What goes on the public branch social-state (security review 2026-11-13,
 * PR A; owner's choice: option 2 with flags). One file: metadata without any
 * figure, plus all figures sealed with VERKOOP_SLEUTEL (src/marketing/seal.ts).
 * The routine Dagbericht cannot open it: it copies the file unchanged into the
 * Marketingstudio, where the owner's browser opens it and Noor writes the note.
 * The flags in `opvallend` (direction only, never a number) let the routine
 * still send a push message on an outlier.
 */
export const SEALED_HEADLINES = {
  bezoekers: ['posthog', 'bezoekers'],
  wijzerKlaar: ['posthog', 'wijzerKlaar'],
  winkelklikken: ['posthog', 'winkelklikken'],
  googleKlikken: ['google', 'klikken'],
} as const;

const Direction = z.enum(['hoger', 'lager']).nullable();

export const DagcijfersMeta = z.object({
  versie: z.literal(3),
  gemaakt: z.string(),
  /** The day the site figures are about (yesterday, Amsterdam). */
  dag: z.string(),
  /** Per source whether it gave figures. */
  bronnen: z.object({ posthog: z.boolean(), google: z.boolean(), bing: z.boolean() }),
  /** Per headline metric only the direction of an outlier (ANOMALY), or null. */
  opvallend: z.object({
    bezoekers: Direction,
    wijzerKlaar: Direction,
    winkelklikken: Direction,
    googleKlikken: Direction,
  }),
});
export type DagcijfersMeta = z.infer<typeof DagcijfersMeta>;

/** The metadata of the full figures: no counts, no queries, no sources, no countries. */
export function dagcijfersMeta(full: Dagcijfers, dag: string): DagcijfersMeta {
  const direction = (part: 'posthog' | 'google', metric: string) => {
    const p = full[part];
    return p.ok ? (p.value.vergelijking.find((c) => c.metriek === metric)?.opvallend ?? null) : null;
  };
  const opvallend = Object.fromEntries(
    Object.entries(SEALED_HEADLINES).map(([key, [part, metric]]) => [key, direction(part, metric)]),
  ) as DagcijfersMeta['opvallend'];
  return DagcijfersMeta.parse({
    versie: 3,
    gemaakt: full.gemaakt,
    dag,
    bronnen: { posthog: full.posthog.ok, google: full.google.ok, bing: full.bing.ok },
    opvallend,
  });
}

export const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** All dates from `from` up to and including `to` (YYYY-MM-DD, UTC arithmetic). */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += DAY_MS) out.push(isoDay(t));
  return out;
}

/** One row per date in the range; a date without data gets zeros (no visits is a real zero). */
export function fillDays<T extends { date: string }>(rows: readonly T[], dates: readonly string[], empty: (date: string) => T): T[] {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  return dates.map((d) => byDate.get(d) ?? empty(d));
}

/**
 * The last day a search source actually reported, at most `latest`. Search
 * Console returns no row for a day it has not processed yet, so a fixed
 * "today minus 3" end date can land on a day without data; filling that day
 * with zeros would show a false drop (2026-11-14: 0 impressions on 11 Nov,
 * against 199 a day before). Null when no row falls on or before `latest`.
 */
export function lastReportedDay(rows: readonly { date: string }[], latest: string): string | null {
  let last: string | null = null;
  for (const r of rows) if (r.date <= latest && (last === null || r.date > last)) last = r.date;
  return last;
}

const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits;
const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/**
 * The last day of a series against the average of the 7 and 28 days before
 * it. `opvallend` only with enough history and a difference that is large
 * both in numbers and in proportion (ANOMALY).
 */
export function compareLastDay<T extends { date: string }, K extends keyof T & string>(
  days: readonly T[],
  metric: K,
): Comparison | null {
  const last = days.at(-1);
  if (!last) return null;
  const value = Number(last[metric]);
  const before = days.slice(0, -1).map((d) => Number(d[metric]));
  const prev7 = before.slice(-7);
  const prev28 = before.slice(-28);
  const gem7 = mean(prev7);
  const gem28 = mean(prev28);
  let opvallend: Comparison['opvallend'] = null;
  if (gem7 !== null && prev7.length >= ANOMALY.minHistoryDays) {
    const diff = value - gem7;
    const relative = gem7 === 0 ? Infinity : Math.abs(diff) / gem7;
    if (Math.abs(diff) >= ANOMALY.minAbsolute && relative >= ANOMALY.minRelative) opvallend = diff > 0 ? 'hoger' : 'lager';
  }
  return {
    metriek: metric,
    dag: last.date,
    waarde: value,
    gem7: gem7 === null ? null : round(gem7),
    gem28: gem28 === null ? null : round(gem28),
    verschil7Pct: gem7 ? round(((value - gem7) / gem7) * 100, 0) : null,
    opvallend,
  };
}

export function compareAll<T extends { date: string }>(days: readonly T[], metrics: readonly (keyof T & string)[]): Comparison[] {
  return metrics.map((m) => compareLastDay(days, m)).filter((c): c is Comparison => c !== null);
}

/** Queries with clearly more impressions than in the period before (RISER), most extra first. */
export function risers(now: readonly QueryRow[], before: readonly QueryRow[], n = 5): Riser[] {
  const earlier = new Map(before.map((r) => [r.zoekterm, r.vertoningen]));
  return now
    .map((r) => ({ zoekterm: r.zoekterm, nu: r.vertoningen, ervoor: earlier.get(r.zoekterm) ?? 0 }))
    .filter((r) => r.nu - r.ervoor >= RISER.minExtraImpressions && (r.ervoor === 0 || r.nu / r.ervoor >= RISER.minFactor))
    .sort((a, b) => b.nu - b.ervoor - (a.nu - a.ervoor) || a.zoekterm.localeCompare(b.zoekterm))
    .slice(0, n)
    .map((r) => ({ ...r, nieuw: r.ervoor === 0 }));
}

/** Top queries by clicks, then impressions. */
export function topQueries(rows: readonly QueryRow[], n = 10): QueryRow[] {
  return [...rows]
    .sort((a, b) => b.klikken - a.klikken || b.vertoningen - a.vertoningen || a.zoekterm.localeCompare(b.zoekterm))
    .slice(0, n)
    .map((r) => ({ ...r, positie: r.positie === null ? null : round(r.positie) }));
}
