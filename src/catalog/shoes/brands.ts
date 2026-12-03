/**
 * Shoe brands and their price ladder (decision log 2026-12-04). Display only: a line shows the versions
 * of one model together, shops are still linked on EAN. The pure functions take the data as arguments;
 * the helpers at the bottom bind them to the catalog.
 */
import { isPriceFresh, sortOffers, totalPrice, type Offer } from '@/catalog/offers/sort';
import { getShoeBySlug, getShoeLines, getShoeListings, isShoeFeedImport } from './index';
import type { ShoeLine } from './lines';
import { getShoeOffers } from './offers';
import { SHOE_PRICE_HISTORY } from './priceHistory';
import { SEGMENTS, SHOE_GROUPS, groupSlugs, segmentOf, segmentPrice, type ListingsOf, type PriceSnapshot, type ShoeGroup, type ShoeSegment } from './segments';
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

export type ShoeBrand = { slug: string; brand: string; lines: ShoeLine[] };

export function groupByBrand(lines: readonly ShoeLine[]): ShoeBrand[] {
  const byBrand = new Map<string, ShoeLine[]>();
  for (const line of lines) byBrand.set(line.brand, [...(byBrand.get(line.brand) ?? []), line]);
  return [...byBrand]
    .map(([brand, members]) => ({ brand, slug: brandSlug(brand), lines: members }))
    .sort((a, b) => a.brand.localeCompare(b.brand, 'nl', { sensitivity: 'base' }));
}

/** An unknown field/indoor line never shows under a type filter: unknown is never a match. */
export const matchesType = (line: ShoeLine, type?: TypeFilter) => !type || line.category === type;
export const hasGroup = (line: ShoeLine, group?: ShoeGroup) => !group || groupSlugs(line, group).length > 0;

export type LadderEntry = {
  line: ShoeLine;
  group: ShoeGroup;
  /** The price that decided the segment (history median or current); null without any price. */
  segment: ShoeSegment | null;
  segmentPriceEur: number | null;
  /** The cheapest version of the group: the card's shop button and "prices and sizes" go there. */
  cheapest: Shoe;
  /** The page the card links to: a checked model of the line when there is one, else the cheapest version. */
  linked: Shoe;
  checked: boolean;
  offers: Offer[];
  /** Over the shop prices of the group that are at most 14 days old; null without one. */
  priceRange: { min: number; max: number } | null;
  shopCount: number;
};

type Deps = {
  shoeOf: (slug: string) => Shoe | undefined;
  listingsOf: ListingsOf;
  offersOf: (shoe: Shoe) => Offer[];
  history: readonly PriceSnapshot[];
  now: Date;
};

const lowestFresh = (offers: readonly Offer[], now: Date) => {
  const current = sortOffers(offers, { size: null, now }).filter((o) => isPriceFresh(o, now) && o.inStock);
  return current[0] ? totalPrice(current[0]) : null;
};

export function ladderEntry(line: ShoeLine, group: ShoeGroup, deps: Deps): LadderEntry | null {
  const slugs = groupSlugs(line, group);
  const shoes = slugs.flatMap((slug) => deps.shoeOf(slug) ?? []);
  if (!shoes.length) return null;
  const ranked = [...shoes].sort((a, b) => {
    const price = (shoe: Shoe) => lowestFresh(deps.offersOf(shoe), deps.now) ?? Math.min(Infinity, ...deps.listingsOf(shoe.slug).map((l) => l.priceEur));
    return price(a) - price(b) || a.slug.localeCompare(b.slug);
  });
  const cheapest = ranked[0]!;
  const checkedShoe = ranked.find((s) => !isShoeFeedImport(s));
  const offers = deps.offersOf(cheapest);
  const fresh = shoes.flatMap((s) => deps.offersOf(s)).filter((o) => isPriceFresh(o, deps.now) && o.priceEur !== null);
  const prices = fresh.map((o) => o.priceEur as number);
  const price = segmentPrice(deps.history, line, group, deps.listingsOf);
  return {
    line,
    group,
    segment: price === null ? null : segmentOf(price, group),
    segmentPriceEur: price,
    cheapest,
    linked: checkedShoe ?? cheapest,
    checked: checkedShoe !== undefined,
    offers,
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    shopCount: new Set(shoes.flatMap((s) => deps.listingsOf(s.slug).map((l) => l.shop))).size,
  };
}

export type Ladder = { group: ShoeGroup; segments: Record<ShoeSegment, LadderEntry[]>; unpriced: LadderEntry[]; count: number };

/** The ladders of the groups asked for, cheapest first inside a segment, so no order points at "top". */
export function buildLadders(lines: readonly ShoeLine[], filter: { type?: TypeFilter; group?: ShoeGroup }, deps: Deps): Ladder[] {
  return SHOE_GROUPS.filter((group) => !filter.group || filter.group === group).flatMap((group) => {
    const entries = lines.filter((l) => matchesType(l, filter.type)).flatMap((line) => ladderEntry(line, group, deps) ?? []);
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
  priceRange: { min: number; max: number } | null;
};

export function brandFacts(brand: ShoeBrand, deps: Deps): BrandFacts {
  const slugs = brand.lines.flatMap((l) => l.slugs);
  const shoes = slugs.flatMap((slug) => deps.shoeOf(slug) ?? []);
  const listings = slugs.flatMap((slug) => [...deps.listingsOf(slug)]);
  const sizes = shoes
    .flatMap((s) => (s.sizesAndWidths.value === 'onbekend' ? [] : s.sizesAndWidths.value.sizes))
    .map((size) => Number(size.match(/^\d{2}(?:[.,]\d)?/)?.[0]?.replace(',', '.')))
    .filter((n) => Number.isFinite(n) && n >= 16 && n <= 52);
  const fresh = shoes.flatMap((s) => deps.offersOf(s)).filter((o) => isPriceFresh(o, deps.now) && o.priceEur !== null);
  const prices = fresh.map((o) => o.priceEur as number);
  return {
    lines: brand.lines.length,
    veld: brand.lines.filter((l) => l.category === 'veld').length,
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

export const catalogDeps = (now: Date = new Date()): Deps => ({
  shoeOf: getShoeBySlug,
  listingsOf: getShoeListings,
  offersOf: getShoeOffers,
  history: SHOE_PRICE_HISTORY,
  now,
});

/** The lines are built from static data: once per process is enough. */
let cachedLines: ShoeLine[] | undefined;
const catalogLines = () => (cachedLines ??= getShoeLines());

export const getShoeBrands = (): ShoeBrand[] => groupByBrand(catalogLines());
export const getShoeBrand = (slug: string) => getShoeBrands().find((b) => b.slug === slug);

/** The segment and group of one model, for the shop click measurement; null when it has no price. */
export function segmentOfShoe(slug: string, now: Date = new Date()): { segment: ShoeSegment; group: ShoeGroup } | null {
  const line = catalogLines().find((l) => l.slugs.includes(slug));
  if (!line) return null;
  const group: ShoeGroup = groupSlugs(line, 'junior').includes(slug) ? 'junior' : 'senior';
  const price = segmentPrice(SHOE_PRICE_HISTORY, line, group, catalogDeps(now).listingsOf);
  return price === null ? null : { segment: segmentOf(price, group), group };
}
