/**
 * Shoe brands, the shoe finder and the price ladder (decision log 2026-12-04). Display only: a line shows
 * the versions of one model together, shops are still linked on EAN. The pure functions take the data as
 * arguments; the helpers at the bottom bind them to the catalog.
 */
import { isPriceFresh, type Offer } from '@/catalog/offers/sort';
import { SHOE_ATTRIBUTES } from './attributes';
import { COLOUR_FAMILIES, type ColourFamily } from './colours';
import { getShoeBySlug, getShoeLines, getShoeListings, isShoeFeedImport } from './index';
import type { ShoeLine, ShoeLineVersion } from './lines';
import { getShoeOffers } from './offers';
import { SHOE_PRICE_HISTORY } from './priceHistory';
import {
  SEGMENTS,
  SHOE_GROUPS,
  basisFrom,
  groupBasis,
  groupSlugs,
  segmentOf,
  segmentPrice,
  type BasisOf,
  type ListingsOf,
  type PriceSnapshot,
  type ShoeGroup,
  type ShoeSegment,
} from './segments';
import { shoeAttributes } from './shoeAttributes';
import type { Shoe } from './types';

/** "The Indian Maharadja" → "the-indian-maharadja". */
export const brandSlug = (brand: string) =>
  brand
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const SHOE_BRANDS_PATH = '/hockeyschoenen/merk';
export const shoeBrandPath = (brand: string) => `${SHOE_BRANDS_PATH}/${brandSlug(brand)}`;

export type TypeFilter = 'veld' | 'zaal';
export type Who = 'heren' | 'dames' | 'junior';
export const WHO: readonly Who[] = ['heren', 'dames', 'junior'];

/**
 * The choices of the finder. Each key absent = not answered yet; 'alle' = answered with "any", so the
 * step is done. Nothing is personal: the choices are in the address.
 */
export type ShoeFilters = {
  wie?: Who | 'alle';
  type?: TypeFilter | 'alle';
  budget?: ShoeSegment | 'alle';
  kleur?: ColourFamily | 'alle';
  merk?: string;
};
export type FilterKey = keyof ShoeFilters;

const real = <T extends string>(value: T | 'alle' | undefined): T | undefined => (value === 'alle' ? undefined : value);

/** Reads the finder choices from the query; anything unknown is dropped. "leeftijd=junior" (older links) is "wie=junior". */
export function parseShoeFilters(query: Record<string, string | string[] | undefined>, brands: readonly string[]): ShoeFilters {
  const one = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const pick = <T extends string>(value: string | undefined, allowed: readonly T[]) =>
    value === 'alle' ? ('alle' as const) : (allowed as readonly string[]).includes(value ?? '') ? (value as T) : undefined;
  const wie = pick(one('wie'), WHO) ?? (one('leeftijd') === 'junior' ? 'junior' : undefined);
  const result: ShoeFilters = {
    wie,
    type: pick(one('type'), ['veld', 'zaal'] as const),
    budget: pick(one('budget'), SEGMENTS),
    kleur: pick(one('kleur'), COLOUR_FAMILIES),
    merk: pick(one('merk'), brands),
  };
  return Object.fromEntries(Object.entries(result).filter(([, v]) => v !== undefined)) as ShoeFilters;
}

/** The query string of a set of choices, in a fixed order. */
export function filterQuery(filters: ShoeFilters, omit: readonly FilterKey[] = []): string {
  const keys: FilterKey[] = ['wie', 'type', 'budget', 'kleur', 'merk'];
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (value !== undefined && !omit.includes(key)) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export type ShoeBrand = { slug: string; brand: string; lines: ShoeLine[] };

export function groupByBrand(lines: readonly ShoeLine[]): ShoeBrand[] {
  const byBrand = new Map<string, ShoeLine[]>();
  for (const line of lines) byBrand.set(line.brand, [...(byBrand.get(line.brand) ?? []), line]);
  return [...byBrand]
    .map(([brand, members]) => ({ brand, slug: brandSlug(brand), lines: members }))
    .sort((a, b) => a.brand.localeCompare(b.brand, 'nl', { sensitivity: 'base' }));
}

/** A brand page is offered to search engines from this many models that count (owner, 2026-12-10). */
export const MIN_INDEXED_LINES = 3;
const OTHER_SPORT = /badminton|volleybal|handbal|squash|voetbal|futsal|basketbal/i;

/** True when the name or the category source calls it a shoe for another sport and never a hockey shoe. */
export function soldForOtherSportOnly(shoe: Pick<Shoe, 'model' | 'category'>): boolean {
  const source = 'sourceLabel' in shoe.category ? (shoe.category.sourceLabel ?? '') : '';
  // The shop names "PassaHockey" and "HockeyCity" say nothing about the shoe.
  const text = `${shoe.model} ${source}`.replace(/passahockey|hockeycity/gi, '');
  return OTHER_SPORT.test(text) && !/hockey/i.test(text);
}

/**
 * Whether a brand page is indexed and in the sitemap. A page with only badminton or volleyball shoes, or with
 * one or two models, stays reachable for visitors but is not offered to search engines (SEO check 2026-12-10).
 */
export function isShoeBrandIndexed(brand: Pick<ShoeBrand, 'lines'>, shoeOf: Deps['shoeOf']): boolean {
  const counting = brand.lines.filter((line) =>
    line.slugs.some((slug) => {
      const shoe = shoeOf(slug);
      return shoe !== undefined && !soldForOtherSportOnly(shoe);
    }),
  );
  return counting.length >= MIN_INDEXED_LINES;
}

/** Field or indoor as the finder shows it: unknown is assumed field, visibly (decision log 2026-12-04). */
export const fieldOrIndoor = (line: Pick<ShoeLine, 'category'>): TypeFilter => (line.category === 'zaal' ? 'zaal' : 'veld');

/** Which versions count for a choice of "voor wie": unisex ("Algemeen") counts for heren and for dames. */
const WHO_LABELS: Record<Who, readonly ShoeLineVersion['label'][]> = {
  heren: ['Heren', 'Algemeen'],
  dames: ['Dames', 'Algemeen'],
  junior: ['Junior'],
};
const groupsFor = (wie?: Who): ShoeGroup[] => (!wie ? [...SHOE_GROUPS] : wie === 'junior' ? ['junior'] : ['senior']);

export type Deps = {
  shoeOf: (slug: string) => Shoe | undefined;
  listingsOf: ListingsOf;
  offersOf: (shoe: Shoe) => Offer[];
  basisOf: BasisOf;
  coloursOf: (slug: string) => readonly ColourFamily[];
  history: readonly PriceSnapshot[];
  now: Date;
};

/** The versions of a line in one group that fit "voor wie" and colour. */
function versionSlugs(line: ShoeLine, group: ShoeGroup, filters: ShoeFilters, deps: Pick<Deps, 'coloursOf'>): string[] {
  const wie = real(filters.wie);
  const kleur = real(filters.kleur);
  return line.versions
    .filter((v) => (wie ? WHO_LABELS[wie].includes(v.label) : groupSlugs({ versions: [v] }, group).length > 0))
    .filter((v) => groupSlugs({ versions: [v] }, group).length > 0)
    .flatMap((v) => v.slugs)
    .filter((slug) => !kleur || deps.coloursOf(slug).includes(kleur));
}

/** The segment of a line in a group: from the price history, else the current basis prices (cached per deps). */
const segmentCache = new WeakMap<Deps, Map<string, { segment: ShoeSegment | null; priceEur: number | null; basis: 'adviesprijs' | 'winkelprijs' }>>();
export function lineSegment(line: ShoeLine, group: ShoeGroup, deps: Deps) {
  const cache = segmentCache.get(deps) ?? new Map();
  segmentCache.set(deps, cache);
  const key = `${line.key}|${group}`;
  if (!cache.has(key)) {
    const priceEur = segmentPrice(deps.history, line, group, deps.basisOf);
    cache.set(key, { segment: priceEur === null ? null : segmentOf(priceEur, group), priceEur, basis: groupBasis(line, group, deps.basisOf) });
  }
  return cache.get(key)!;
}

/** A line in a group that fits the choices: its slugs, or none. Cheap: no offers. */
function matchSlugs(line: ShoeLine, group: ShoeGroup, filters: ShoeFilters, deps: Deps): string[] {
  if (filters.merk && filters.merk !== 'alle' && brandSlug(line.brand) !== filters.merk) return [];
  const type = real(filters.type);
  // Unknown field/indoor counts as field in the finder (owner, 2026-12-04): most of these are hockey shoes from a
  // shop's general category. The card says "niet bevestigd"; the catalog itself keeps it unknown. Never as indoor.
  if (type && fieldOrIndoor(line) !== type) return [];
  const slugs = versionSlugs(line, group, filters, deps);
  if (!slugs.length) return [];
  const budget = real(filters.budget);
  return !budget || lineSegment(line, group, deps).segment === budget ? slugs : [];
}

/** How many models (lines) fit the choices. */
export function countLines(lines: readonly ShoeLine[], filters: ShoeFilters, deps: Deps): number {
  return lines.filter((line) => groupsFor(real(filters.wie)).some((group) => matchSlugs(line, group, filters, deps).length > 0)).length;
}

export type FacetOption = { value: string; count: number };

/** Per step, every option with the number of models it would leave (the other choices kept). */
export function facetCounts(lines: readonly ShoeLine[], filters: ShoeFilters, deps: Deps, brands: readonly ShoeBrand[]): Record<FilterKey, FacetOption[]> {
  const count = (key: FilterKey, value: string) => countLines(lines, { ...filters, [key]: value }, deps);
  return {
    wie: WHO.map((value) => ({ value, count: count('wie', value) })),
    type: (['veld', 'zaal'] as const).map((value) => ({ value, count: count('type', value) })),
    budget: SEGMENTS.map((value) => ({ value, count: count('budget', value) })),
    kleur: COLOUR_FAMILIES.map((value) => ({ value, count: count('kleur', value) })).filter((o) => o.count > 0 || filters.kleur === o.value),
    merk: brands.map((b) => ({ value: b.slug, count: count('merk', b.slug) })),
  };
}

export type LadderEntry = {
  line: ShoeLine;
  group: ShoeGroup;
  segment: ShoeSegment | null;
  /** The price that decided the segment, and whether it is a list price or (without one) a shop price. */
  segmentPriceEur: number | null;
  basis: 'adviesprijs' | 'winkelprijs';
  /** The versions shown (those that fit the choices). */
  slugs: string[];
  /** The cheapest shown version: the card's shop button and "prices and sizes" go there. */
  cheapest: Shoe;
  /** The page the card links to: a checked model of the line when there is one, else the cheapest version. */
  linked: Shoe;
  checked: boolean;
  offers: Offer[];
  /** Over the current shop prices (at most 14 days old) of the shown versions; null without one. */
  priceRange: { min: number; max: number } | null;
  shopCount: number;
};

export function ladderEntry(line: ShoeLine, group: ShoeGroup, deps: Deps, filters: ShoeFilters = {}): LadderEntry | null {
  const slugs = matchSlugs(line, group, filters, deps);
  const shoes = slugs.flatMap((slug) => deps.shoeOf(slug) ?? []);
  if (!shoes.length) return null;
  const freshOf = (shoe: Shoe) => deps.offersOf(shoe).filter((o) => isPriceFresh(o, deps.now) && o.inStock && o.priceEur !== null);
  const lowest = (shoe: Shoe) => Math.min(Infinity, ...freshOf(shoe).map((o) => o.priceEur as number), ...(freshOf(shoe).length ? [] : deps.listingsOf(shoe.slug).map((l) => l.priceEur)));
  const ranked = [...shoes].sort((a, b) => lowest(a) - lowest(b) || a.slug.localeCompare(b.slug));
  const cheapest = ranked[0]!;
  const checkedShoe = ranked.find((s) => !isShoeFeedImport(s));
  const prices = shoes.flatMap((s) => deps.offersOf(s)).filter((o) => isPriceFresh(o, deps.now) && o.priceEur !== null).map((o) => o.priceEur as number);
  const { segment, priceEur, basis } = lineSegment(line, group, deps);
  return {
    line,
    group,
    segment,
    segmentPriceEur: priceEur,
    basis,
    slugs,
    cheapest,
    linked: checkedShoe ?? cheapest,
    checked: checkedShoe !== undefined,
    offers: deps.offersOf(cheapest),
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    shopCount: new Set(shoes.flatMap((s) => deps.listingsOf(s.slug).map((l) => l.shop))).size,
  };
}

export type Ladder = { group: ShoeGroup; segments: Record<ShoeSegment, LadderEntry[]>; unpriced: LadderEntry[]; count: number };

/** The ladders for the choices, cheapest list price first inside a segment, so no order points at "top". */
export function buildLadders(lines: readonly ShoeLine[], filters: ShoeFilters, deps: Deps): Ladder[] {
  return groupsFor(real(filters.wie)).flatMap((group) => {
    const entries = lines.flatMap((line) => ladderEntry(line, group, deps, filters) ?? []);
    const sorted = entries.sort((a, b) => (a.segmentPriceEur ?? Infinity) - (b.segmentPriceEur ?? Infinity) || a.line.name.localeCompare(b.line.name));
    const segments = Object.fromEntries(SEGMENTS.map((s) => [s, sorted.filter((e) => e.segment === s)])) as Record<ShoeSegment, LadderEntry[]>;
    return entries.length ? [{ group, segments, unpriced: sorted.filter((e) => e.segment === null), count: entries.length }] : [];
  });
}

export type BrandFacts = {
  lines: number;
  veld: number;
  zaal: number;
  unknown: number;
  junior: number;
  /** Lowest and highest numeric EU size the shop feeds list, over all versions. */
  sizes: { min: number; max: number } | null;
  shops: Offer['retailer'][];
  /** The newest feed read date of the brand's listings. */
  updatedOn: string | null;
  /** Over the current shop prices (at most 14 days old). */
  priceRange: { min: number; max: number } | null;
};

export function brandFacts(brand: Pick<ShoeBrand, 'lines'>, deps: Deps): BrandFacts {
  const slugs = brand.lines.flatMap((l) => l.slugs);
  const shoes = slugs.flatMap((slug) => deps.shoeOf(slug) ?? []);
  const listings = slugs.flatMap((slug) => [...deps.listingsOf(slug)]);
  const sizes = shoes
    .flatMap((s) => (s.sizesAndWidths.value === 'onbekend' ? [] : s.sizesAndWidths.value.sizes))
    .map((size) => Number(size.match(/^\d{2}(?:[.,]\d)?/)?.[0]?.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n >= 16 && n <= 52);
  const prices = shoes.flatMap((s) => deps.offersOf(s)).filter((o) => isPriceFresh(o, deps.now) && o.priceEur !== null).map((o) => o.priceEur as number);
  return {
    lines: brand.lines.length,
    // Field includes the lines assumed field (unknown); `unknown` says how many of those are not confirmed.
    veld: brand.lines.filter((l) => fieldOrIndoor(l) === 'veld').length,
    zaal: brand.lines.filter((l) => l.category === 'zaal').length,
    unknown: brand.lines.filter((l) => l.category === 'onbekend').length,
    junior: brand.lines.filter((l) => groupSlugs(l, 'junior').length > 0).length,
    sizes: sizes.length ? { min: Math.min(...sizes), max: Math.max(...sizes) } : null,
    shops: [...new Set(listings.map((l) => l.shop))],
    updatedOn: listings.map((l) => l.readAt).sort().at(-1) ?? null,
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
  };
}

// ---------------------------------------------------------------------------
// Bound to the catalog

const attributeCache = new Map<string, ReturnType<typeof shoeAttributes>>();
const attributesOf = (slug: string) => {
  if (!attributeCache.has(slug)) {
    const shoe = getShoeBySlug(slug);
    const feed = shoe ? shoeAttributes(shoe, getShoeListings(slug), SHOE_ATTRIBUTES) : { colours: [], listPriceEur: null, listPriceSpread: null };
    // The brand's own list price goes before the shops' (owner, 2026-12-04).
    attributeCache.set(slug, shoe?.listPriceEur ? { ...feed, listPriceEur: shoe.listPriceEur.value } : feed);
  }
  return attributeCache.get(slug)!;
};

/** The list-price basis of the catalog: list price from the feeds, else the lowest shop price. */
export const catalogBasis: BasisOf = basisFrom((slug) => attributesOf(slug).listPriceEur, getShoeListings);

export const catalogDeps = (now: Date = new Date()): Deps => ({
  shoeOf: getShoeBySlug,
  listingsOf: getShoeListings,
  offersOf: getShoeOffers,
  basisOf: catalogBasis,
  coloursOf: (slug) => attributesOf(slug).colours,
  history: SHOE_PRICE_HISTORY,
  now,
});

/** The lines are built from static data: once per process is enough. */
let cachedLines: ShoeLine[] | undefined;
export const catalogLines = () => (cachedLines ??= getShoeLines());

export const getShoeBrands = (): ShoeBrand[] => groupByBrand(catalogLines());
export const getShoeBrand = (slug: string) => getShoeBrands().find((b) => b.slug === slug);
export const getIndexedShoeBrands = () => getShoeBrands().filter((b) => isShoeBrandIndexed(b, getShoeBySlug));

/** The segment and group of one model, for the shop click measurement; null when it has no price. */
export function segmentOfShoe(slug: string, now: Date = new Date()): { segment: ShoeSegment; group: ShoeGroup } | null {
  const line = catalogLines().find((l) => l.slugs.includes(slug));
  if (!line) return null;
  const group: ShoeGroup = groupSlugs(line, 'junior').includes(slug) ? 'junior' : 'senior';
  const { segment } = lineSegment(line, group, catalogDeps(now));
  return segment ? { segment, group } : null;
}
