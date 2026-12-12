/**
 * Nightly price refresh (decision log 2026-12-12): shop prices, stock and lengths
 * go live without a merge, while couplings stay a choice the owner reviews.
 *
 * The workflow "Prijzen verversen" (.github/workflows/prijzen.yml) runs the feed
 * scripts every night on main and stores what they wrote as plain data (JSON) on
 * the branch `prijzen`, together with the git blob id of each file on main it
 * started from. The production build (scripts/prices-overlay.ts, run before
 * `next build`) applies that data to main's generated files with the rules
 * below, so it can only refresh what main already has:
 *
 * - only sticks, shoes and listings that main already couples to a shop; a new
 *   coupling, a new stick or another product page waits for the weekly sync PR;
 * - only the price, stock, length and size fields and the read date, never a
 *   URL of a stick, a method, a name or a source of a curated stick;
 * - a file whose content on main changed since the night (a merged sync PR) is
 *   left as main has it, and so is a file whose fresh date is older than main's;
 * - a file where the feed suddenly lost more than half its couplings is left
 *   as main has it (a broken feed should not empty the comparison).
 *
 * Pure functions only: parsing and writing the generated files as text, and the
 * merge rules. The 14-day rule, sorting and badges stay in sort.ts.
 */
import '@/lib/zodSetup';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { productSchema, type Product } from '../types';

/** How one export of a generated file is refreshed. */
export type ExportRule =
  | { kind: 'date' }
  | { kind: 'shopMap'; maps: Readonly<Record<string, 'stick' | 'listing' | 'price' | 'lengths'>> }
  | { kind: 'products' }
  | { kind: 'listingsBySlug' };

export type RefreshFile = { path: string; exports: Readonly<Record<string, ExportRule>> };

const shopOffers = { kind: 'shopMap', maps: { sticks: 'stick', shoes: 'listing' } } as const;

/** Every generated file the nightly refresh may change, with the exports it may change. Other exports stay as on main. */
export const REFRESH_FILES: readonly RefreshFile[] = [
  { path: 'src/catalog/offers/bolPrices.ts', exports: { BOL_PRICES: { kind: 'shopMap', maps: { prices: 'price' } } } },
  { path: 'src/catalog/imported/passaPrices.ts', exports: { PASSAHOCKEY_LIVE_PRICES: { kind: 'shopMap', maps: { prices: 'price', lengths: 'lengths' } } } },
  { path: 'src/catalog/offers/matches.ts', exports: { PLUTOSPORT_MATCHES: { kind: 'shopMap', maps: { matches: 'stick' } } } },
  { path: 'src/catalog/offers/hockeyCity.ts', exports: { HOCKEYCITY_OFFERS: shopOffers } },
  { path: 'src/catalog/offers/daka.ts', exports: { DAKA_OFFERS: shopOffers } },
  { path: 'src/catalog/offers/decathlon.ts', exports: { DECATHLON_OFFERS: shopOffers } },
  { path: 'src/catalog/offers/jumbo.ts', exports: { JUMBO_OFFERS: shopOffers } },
  { path: 'src/catalog/imported/passahockey.ts', exports: { PASSAHOCKEY_IMPORT_DATE: { kind: 'date' }, PASSAHOCKEY_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/imported/plutosport.ts', exports: { PLUTOSPORT_IMPORT_DATE: { kind: 'date' }, PLUTOSPORT_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/imported/hockeycity.ts', exports: { HOCKEYCITY_IMPORT_DATE: { kind: 'date' }, HOCKEYCITY_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/imported/daka.ts', exports: { DAKA_IMPORT_DATE: { kind: 'date' }, DAKA_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/imported/decathlon.ts', exports: { DECATHLON_IMPORT_DATE: { kind: 'date' }, DECATHLON_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/imported/jumbo.ts', exports: { JUMBO_IMPORT_DATE: { kind: 'date' }, JUMBO_PRODUCTS: { kind: 'products' } } },
  { path: 'src/catalog/shoes/imported.ts', exports: { SHOE_LISTINGS: { kind: 'listingsBySlug' } } },
];

/** The data on the branch `prijzen` (one file, prijzen.json). */
export const PriceSnapshot = z.object({
  versie: z.literal(1),
  /** ISO time the workflow wrote it. */
  gemaakt: z.string().datetime(),
  /** YYYY-MM-DD (Amsterdam) of the night the feeds were read. */
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Commit of main the feed scripts ran on. */
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  bestanden: z.record(
    z.string(),
    z.object({
      /** Git blob id of the file on main the night started from. */
      basis: z.string().regex(/^[0-9a-f]{40}$/),
      /** The exports the feed scripts wrote that night, as data. */
      waarden: z.record(z.string(), z.unknown()),
    }),
  ),
});
export type PriceSnapshot = z.infer<typeof PriceSnapshot>;

/** The git blob id of a file's content, as `git hash-object` gives it, so a build without git can compare. */
export function gitBlobId(text: string): string {
  const body = Buffer.from(text, 'utf8');
  return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

// ---------------------------------------------------------------------------
// Generated files as text: `export const NAME: TYPE = <value>;`, where the value
// is one line (a JSON object or a quoted date) or a JSON array/object with one
// element per line, ending in a line `];` or `};`.

type ExportSpan = { name: string; start: number; end: number; multiline: boolean; value: unknown };

const EXPORT = /^export const (\w+)(?::[^=\n]+)? = /gm;

function parseValue(text: string): unknown {
  const quoted = /^'([^'\\]*)'$/.exec(text);
  if (quoted) return quoted[1];
  // The generators leave a comma after the last element of multi-line values.
  return JSON.parse(text.replace(/,(\s*[\]}])$/, '$1'));
}

/** Every `export const` of a generated file with its parsed value and where the value text sits. */
export function readExports(source: string): Map<string, ExportSpan> {
  const spans = new Map<string, ExportSpan>();
  for (const match of source.matchAll(EXPORT)) {
    const name = match[1]!;
    const start = match.index + match[0].length;
    const lineEnd = source.indexOf('\n', start);
    const firstLine = source.slice(start, lineEnd === -1 ? undefined : lineEnd);
    let end: number;
    let multiline = false;
    if (firstLine.trimEnd().endsWith(';')) {
      end = start + firstLine.trimEnd().length - 1;
    } else {
      multiline = true;
      const found = /^[\]}];$/m.exec(source.slice(start));
      if (!found) throw new Error(`Geen einde gevonden voor ${name}`);
      end = start + found.index + 1;
    }
    spans.set(name, { name, start, end, multiline, value: parseValue(source.slice(start, end)) });
  }
  return spans;
}

function renderValue(value: unknown, multiline: boolean): string {
  if (typeof value === 'string') return `'${value}'`;
  if (!multiline) return JSON.stringify(value);
  if (Array.isArray(value)) return `[\n${value.map((v) => `  ${JSON.stringify(v)},`).join('\n')}\n]`;
  const entries = Object.entries(value as Record<string, unknown>);
  return `{\n${entries.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n')}\n}`;
}

/** The same file with some export values replaced; everything else (comments, imports, types) is kept as it was. */
export function writeExports(source: string, values: Readonly<Record<string, unknown>>): string {
  const spans = [...readExports(source).values()].filter((s) => s.name in values).sort((a, b) => b.start - a.start);
  let out = source;
  for (const span of spans) {
    out = out.slice(0, span.start) + renderValue(values[span.name], span.multiline) + out.slice(span.end);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Merge rules.

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const price = z.number().positive().finite().max(10_000);
const lengths = z.array(z.number().finite().min(18).max(42)).max(40);
const sizes = z.array(z.string().max(20)).max(80);
const stickFields = z.object({ productUrl: z.string().url(), priceEur: price, lengths: lengths.optional() });
const listingFields = z.object({
  url: z.string().url(),
  shop: z.string(),
  priceEur: price,
  inStock: z.boolean(),
  sizes,
  sizesInStock: sizes,
  readAt: isoDate,
});

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const host = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};

/** A file where the feed lost more than this share of main's couplings is left as main has it. */
export const MAX_DROP_SHARE = 0.5;

/**
 * A price that moved more than this share against main's waits for the weekly sync PR, where the owner
 * sees it (review 2026-12-12): a feed error or a tampered branch never goes live unseen. A real sale of
 * that size simply shows a week later.
 */
export const MAX_PRICE_CHANGE_SHARE = 0.5;

/** Whether a fresh price is close enough to main's to go live without a review. */
export const plausiblePrice = (main: number, fresh: number) => Math.abs(fresh - main) <= main * MAX_PRICE_CHANGE_SHARE;

/** One shoe listing: fresh price, stock, sizes and date; the page may move to another colour on the same shop. */
function mergeListing(main: unknown, fresh: unknown): unknown {
  const m = listingFields.safeParse(main);
  const f = listingFields.safeParse(fresh);
  if (!m.success || !f.success) return main;
  if (f.data.shop !== m.data.shop || host(f.data.url) !== host(m.data.url) || f.data.readAt < m.data.readAt) return main;
  if (!plausiblePrice(m.data.priceEur, f.data.priceEur)) return main;
  const { url, priceEur, inStock, sizes: all, sizesInStock, readAt } = f.data;
  return { ...(main as Dict), url, priceEur, inStock, sizes: all, sizesInStock, readAt };
}

type MapResult = { value: Dict; dropped: number; total: number };

function mergeMap(kind: 'stick' | 'listing' | 'price' | 'lengths', main: Dict, fresh: Dict): MapResult {
  const value: Dict = {};
  let dropped = 0;
  for (const [key, old] of Object.entries(main)) {
    const next = fresh[key];
    if (kind === 'listing') {
      // A listing carries its own read date: without a fresh one it keeps its old date and ages out by itself.
      value[key] = next === undefined ? old : mergeListing(old, next);
      continue;
    }
    if (kind === 'price') {
      if (price.safeParse(next).success && typeof old === 'number' && plausiblePrice(old, next as number)) value[key] = next;
      else dropped += 1;
      continue;
    }
    if (kind === 'lengths') {
      if (lengths.safeParse(next).success) value[key] = next;
      else dropped += 1;
      continue;
    }
    // A stick shares the file's read date: without a fresh price on the same page it goes, as the weekly sync would.
    const m = stickFields.safeParse(old);
    const f = stickFields.safeParse(next);
    if (m.success && f.success && f.data.productUrl === m.data.productUrl && plausiblePrice(m.data.priceEur, f.data.priceEur)) {
      const merged: Dict = { ...(old as Dict), priceEur: f.data.priceEur };
      delete merged.lengths;
      if (f.data.lengths) merged.lengths = f.data.lengths;
      value[key] = merged;
    } else {
      dropped += 1;
    }
  }
  return { value, dropped, total: Object.keys(main).length };
}

const SHOP_URL_FIELDS = [
  'bolProductUrl',
  'passaSportsProductUrl',
  'plutosportProductUrl',
  'hockeyCityProductUrl',
  'dakaProductUrl',
  'decathlonProductUrl',
  'jumboProductUrl',
] as const satisfies readonly (keyof Product)[];

/** One stick from a feed import: fresh price, lengths, stock and read date, when it is the same stick on the same pages. */
function mergeProduct(main: unknown, fresh: unknown): unknown {
  const m = productSchema.safeParse(main);
  const f = productSchema.safeParse(fresh);
  if (!m.success || !f.success) return main;
  const a = m.data;
  const b = f.data;
  if (!a.feedImport || !b.feedImport || a.feedImport.feed !== b.feedImport.feed || b.feedImport.importedAt < a.feedImport.importedAt) return main;
  if (a.slug !== b.slug || SHOP_URL_FIELDS.some((field) => a[field] !== b[field])) return main;
  if (b.priceIndicativeEur.source !== 'partner-shop' || !plausiblePrice(a.priceIndicativeEur.value, b.priceIndicativeEur.value)) return main;
  // The raw objects, not zod's output, so the key order (and the file) stays as the generator wrote it.
  const raw = fresh as Dict;
  const merged: Dict = {
    ...(main as Dict),
    feedImport: raw.feedImport,
    priceIndicativeEur: raw.priceIndicativeEur,
    lengthsInches: raw.lengthsInches,
    stock: raw.stock,
  };
  // The level of a feed stick is an editorial estimate from its price; it follows the new price so the label never names an old one.
  if (a.experienceLevel.source === 'editorial-estimate' && b.experienceLevel.source === 'editorial-estimate') {
    merged.experienceLevel = raw.experienceLevel;
  }
  return productSchema.safeParse(merged).success ? merged : main;
}

export type FileOutcome = { path: string; applied: boolean; reason: string; values?: Dict };

/** The refreshed export values of one file, or why main's version stays. */
export function mergeFile(file: RefreshFile, mainSource: string, entry: PriceSnapshot['bestanden'][string] | undefined): FileOutcome {
  const { path } = file;
  if (!entry) return { path, applied: false, reason: 'geen verse gegevens' };
  if (gitBlobId(mainSource) !== entry.basis) return { path, applied: false, reason: 'main is sinds de nacht gewijzigd' };
  const spans = readExports(mainSource);
  const values: Dict = {};
  for (const [name, rule] of Object.entries(file.exports)) {
    const main = spans.get(name)?.value;
    const fresh = entry.waarden[name];
    if (main === undefined || fresh === undefined) continue;
    if (rule.kind === 'date') {
      if (isoDate.safeParse(fresh).success && typeof main === 'string' && (fresh as string) >= main) values[name] = fresh;
      continue;
    }
    if (rule.kind === 'products') {
      if (!Array.isArray(main) || !Array.isArray(fresh)) return { path, applied: false, reason: `${name} is geen lijst` };
      const bySlug = new Map(fresh.filter(isDict).map((p) => [p.slug, p]));
      values[name] = main.map((p) => (isDict(p) && bySlug.has(p.slug) ? mergeProduct(p, bySlug.get(p.slug)) : p));
      continue;
    }
    if (rule.kind === 'listingsBySlug') {
      if (!isDict(main) || !isDict(fresh)) return { path, applied: false, reason: `${name} is geen object` };
      const out: Dict = {};
      for (const [slug, listings] of Object.entries(main)) {
        const next = Array.isArray(fresh[slug]) ? (fresh[slug] as unknown[]) : [];
        out[slug] = Array.isArray(listings)
          ? listings.map((l) => {
              const shop = isDict(l) ? l.shop : undefined;
              const match = next.find((n) => isDict(n) && n.shop === shop);
              return match === undefined ? l : mergeListing(l, match);
            })
          : listings;
      }
      values[name] = out;
      continue;
    }
    // shopMap: {date, ...maps}
    if (!isDict(main) || !isDict(fresh)) return { path, applied: false, reason: `${name} is geen object` };
    const mainDate = isoDate.safeParse(main.date);
    const freshDate = isoDate.safeParse(fresh.date);
    if (!mainDate.success || !freshDate.success) return { path, applied: false, reason: `${name} heeft geen geldige datum` };
    if (freshDate.data < mainDate.data) return { path, applied: false, reason: 'verse gegevens zijn ouder dan main' };
    const out: Dict = { ...main, date: freshDate.data };
    for (const [map, kind] of Object.entries(rule.maps)) {
      const m = main[map];
      if (m === undefined) continue;
      if (!isDict(m)) return { path, applied: false, reason: `${name}.${map} is geen object` };
      const f = isDict(fresh[map]) ? (fresh[map] as Dict) : {};
      const result = mergeMap(kind, m, f);
      if (result.total >= 4 && result.dropped / result.total > MAX_DROP_SHARE) {
        return { path, applied: false, reason: `${name}.${map}: ${result.dropped} van ${result.total} koppelingen zonder verse prijs; feed lijkt onvolledig` };
      }
      out[map] = result.value;
    }
    values[name] = out;
  }
  if (Object.keys(values).length === 0) return { path, applied: false, reason: 'niets te verversen' };
  return { path, applied: true, reason: 'ververst', values };
}

/** Days between two YYYY-MM-DD dates. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Daily publishing builds for fresh prices once the live prices are this many days old (decision log 2026-12-12). */
export const REFRESH_BUILD_AFTER_DAYS = 10;

export type RefreshDecision = { build: boolean; reason: string };

/**
 * Daily publishing, reason d (decision log 2026-12-12, owner's choice "meeliften + vangnet"): fresh prices
 * ride along with a build that happens anyway; only when the prices on the live site reach
 * REFRESH_BUILD_AFTER_DAYS and the branch `prijzen` has newer ones does this reason start a build of its own.
 * `livePrices` is line 3 of version.txt (the refresh date that build used), else the live build date.
 */
export function refreshDecision(livePrices: string | null, snapshotDate: string | null, today: string): RefreshDecision {
  if (!snapshotDate) return { build: false, reason: 'geen verse prijzen klaar' };
  if (!livePrices) return { build: true, reason: `prijsdatum live onbekend, verse prijzen van ${snapshotDate} klaar` };
  if (snapshotDate <= livePrices) return { build: false, reason: `live prijzen (${livePrices}) zijn de nieuwste` };
  const age = daysBetween(livePrices, today);
  if (age >= REFRESH_BUILD_AFTER_DAYS) {
    return { build: true, reason: `live prijzen zijn ${age} dagen oud, verse prijzen van ${snapshotDate} klaar` };
  }
  return { build: false, reason: `live prijzen zijn ${age} dagen oud (bouwen vanaf ${REFRESH_BUILD_AFTER_DAYS})` };
}
