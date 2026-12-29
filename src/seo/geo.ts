/**
 * GEO: visibility in Google's generative AI features (AI Overviews, AI Mode), read from the same Search
 * Console property with `scope: "generativeAi"` (read-only). The result is the `geo` part of the sealed
 * daily figures; social/studio/geo.js draws it in the tab SEO.
 *
 * The AI figures are a SUBSET of the normal web totals: they are never added to them, only divided by them.
 * Both series use the same property, search type (web), data state (final) and dates.
 *
 * Every run reads the whole history again, keyed by date (and page), so a first run imports what Google
 * still has, later corrections by Google come through and nothing can be counted twice.
 */
import '@/lib/zodSetup';
import { z } from 'zod';

/** Google documents generative AI data from this day on. */
export const GEO_START = '2026-05-18';
/** At most this many days travel with the daily figures. */
export const GEO_MAX_DAYS = 430;
/** Page rows: enough for 90 days and the 90 days before, plus the reporting delay. */
export const GEO_PAGE_DAYS = 190;
const ROW_LIMIT = 25_000;
/** With this many AI days that equal the totals exactly, the scope was evidently ignored. */
const SCOPE_CHECK_DAYS = 7;

export const GEO_CATEGORIES = ['veld', 'zaal', 'schoen', 'kennis', 'vergelijker', 'wijzer', 'merk', 'overig'] as const;
export type GeoCategory = (typeof GEO_CATEGORIES)[number];

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const n = z.number().int().nonnegative();

export const GeoData = z.object({
  versie: z.literal(1),
  /** The last successful read. */
  opgehaald: z.string(),
  /** Why the latest read failed (the figures are then from `opgehaald`), or null. */
  fout: z.string().nullable(),
  laatsteTotaal: day.nullable(),
  /** Last day with AI figures; null when Google reports none. */
  laatsteAi: day.nullable(),
  /** Date, all web clicks, all web impressions, AI clicks, AI impressions. AI null = unknown, never zero. */
  dagen: z.array(z.tuple([day, n, n, n.nullable(), n.nullable()])),
  /** First day the page rows cover. */
  paginaVanaf: day.nullable(),
  /** Path, category, 1 = an individual product page. */
  paginas: z.array(z.tuple([z.string(), z.enum(GEO_CATEGORIES), z.union([z.literal(0), z.literal(1)])])),
  /** Date, index in `paginas`, AI clicks, AI impressions. */
  paginaDagen: z.array(z.tuple([day, n, n, n])),
});
export type GeoData = z.infer<typeof GeoData>;

export type GeoRequest = {
  startDate: string;
  endDate: string;
  type: 'web';
  scope?: 'generativeAi';
  dimensions: ('date' | 'page')[];
  rowLimit: number;
  startRow?: number;
};
export type GeoRow = { keys: string[]; clicks: number; impressions: number };
export type GeoQuery = (body: GeoRequest) => Promise<GeoRow[]>;
export type Classify = (path: string) => { categorie: GeoCategory; product: boolean };

const DAY_MS = 86_400_000;
const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const int = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));

const pathOf = (url: string) => {
  try {
    return new URL(url).pathname.replace(/(.)\/+$/, '$1');
  } catch {
    return url;
  }
};

/** Shoe routes that are not a single model page. */
const SHOE_SECTIONS = ['merk', 'wijzer', 'gefilterd', 'vergelijk'];

/**
 * The GEO category of a path. `indoor` says whether a product slug is an indoor stick (from the catalogue);
 * a slug the catalogue does not know counts as a field stick.
 */
export function geoCategory(path: string, indoor: (slug: string) => boolean): { categorie: GeoCategory; product: boolean } {
  const [first = '', second] = path.split('/').filter(Boolean);
  const is = (categorie: GeoCategory, product = false) => ({ categorie, product });
  switch (first) {
    case 'sticks':
    case 'aanbod':
      if (!second || second === 'gefilterd') return is('veld');
      return is(indoor(second) ? 'zaal' : 'veld', true);
    case 'zaalsticks':
      return is('zaal');
    case 'hockeyschoenen':
      return is('schoen', Boolean(second) && !SHOE_SECTIONS.includes(second ?? ''));
    case 'kennis':
    case 'blog':
      return is('kennis');
    case 'vergelijk':
    case 'prijsvergelijker':
      return is('vergelijker');
    case 'stickwijzer':
      return is('wijzer');
    case 'merken':
      return is('merk');
    default:
      return is('overig');
  }
}

async function allRows(query: GeoQuery, body: GeoRequest): Promise<GeoRow[]> {
  const out: GeoRow[] = [];
  for (let page = 0; page < 8; page++) {
    const rows = await query({ ...body, startRow: page * ROW_LIMIT });
    out.push(...rows);
    if (rows.length < ROW_LIMIT) break;
  }
  return out;
}

/** Reads the whole GEO history. Throws when a request fails or the answer cannot be trusted. */
export async function collectGeo(query: GeoQuery, today: string, classify: Classify, now: string): Promise<GeoData> {
  const oldest = addDays(today, -(GEO_MAX_DAYS - 1));
  const startDate = oldest > GEO_START ? oldest : GEO_START;
  const base = { startDate, endDate: today, type: 'web' as const, rowLimit: ROW_LIMIT };
  const totals = await allRows(query, { ...base, dimensions: ['date'] });
  const ai = await allRows(query, { ...base, dimensions: ['date'], scope: 'generativeAi' });

  const byDate = (rows: GeoRow[]) => new Map(rows.map((r) => [r.keys[0] ?? '', r]));
  const total = byDate(totals);
  const aiDay = byDate(ai);
  const dates = [...total.keys()].sort();
  const aiDates = [...aiDay.keys()].sort();

  if (
    aiDates.length >= SCOPE_CHECK_DAYS &&
    aiDates.every((d) => int(total.get(d)?.impressions) === int(aiDay.get(d)?.impressions) && int(total.get(d)?.clicks) === int(aiDay.get(d)?.clicks))
  ) {
    throw new Error('Google gaf voor scope generativeAi dezelfde cijfers als het totaal: de scope is genegeerd.');
  }

  const first = dates[0];
  const last = dates.at(-1) ?? null;
  const aiFirst = aiDates[0];
  const aiLast = aiDates.at(-1) ?? null;
  const dagen: GeoData['dagen'] = [];
  if (first && last) {
    for (let d = first; d <= last; d = addDays(d, 1)) {
      // Google leaves out days without rows. Between the first and last AI day that is a real zero; outside it, unknown.
      const known = aiFirst !== undefined && aiLast !== null && d >= aiFirst && d <= aiLast;
      dagen.push([d, int(total.get(d)?.clicks), int(total.get(d)?.impressions), known ? int(aiDay.get(d)?.clicks) : null, known ? int(aiDay.get(d)?.impressions) : null]);
    }
  }

  const pageStart = addDays(today, -(GEO_PAGE_DAYS - 1));
  const paginaVanaf = pageStart > startDate ? pageStart : startDate;
  const pageRows = await allRows(query, { ...base, startDate: paginaVanaf, dimensions: ['date', 'page'], scope: 'generativeAi' });
  const paginas: GeoData['paginas'] = [];
  const index = new Map<string, number>();
  const cells = new Map<string, [string, number, number, number]>();
  for (const row of pageRows) {
    const [date = '', url = ''] = row.keys;
    const path = pathOf(url);
    let i = index.get(path);
    if (i === undefined) {
      const c = classify(path);
      i = paginas.push([path, c.categorie, c.product ? 1 : 0]) - 1;
      index.set(path, i);
    }
    // Two URLs of one page (with and without parameters) are one path: add them up once.
    const cell = cells.get(`${date} ${i}`) ?? [date, i, 0, 0];
    cell[2] += int(row.clicks);
    cell[3] += int(row.impressions);
    cells.set(`${date} ${i}`, cell);
  }
  const paginaDagen = [...cells.values()].sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);

  return GeoData.parse({ versie: 1, opgehaald: now, fout: null, laatsteTotaal: last, laatsteAi: aiLast, dagen, paginaVanaf, paginas, paginaDagen });
}

/** Tries again after a network error, 429 or a server error; anything else fails at once. */
export async function withRetry(
  run: () => Promise<Response>,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((done) => setTimeout(done, ms)),
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await run();
      if (attempt >= 2 || (response.status !== 429 && response.status < 500)) return response;
    } catch (e) {
      if (attempt >= 2) throw e;
    }
    await wait(2000 * 2 ** attempt);
  }
}
