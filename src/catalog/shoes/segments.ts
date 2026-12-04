/**
 * Price segments of the shoe lines ("prijssegment", decision log 2026-12-04, "merkladder en merkpagina's").
 * A segment is a range of the list price (adviesprijs: the shops' regular "van"-price, owner 2026-12-04), never a
 * judgement of quality; a discounted top shoe stays top. Without a list price the lowest shop price counts. Junior shoes have their
 * own ladder with their own limits; a child is never steered to "top".
 */
import type { ShoeLine, ShoeLineVersion } from './lines';
import type { ShoeListing } from './types';

export type ShoeGroup = 'senior' | 'junior';
export type ShoeSegment = 'instap' | 'midden' | 'top';

export const SEGMENTS: readonly ShoeSegment[] = ['instap', 'midden', 'top'];
export const SHOE_GROUPS: readonly ShoeGroup[] = ['senior', 'junior'];

/** The only place these limits are written down (owner, decision log 2026-12-04). */
export const SEGMENT_LIMITS: Record<ShoeGroup, { midFromEur: number; topFromEur: number }> = {
  senior: { midFromEur: 75, topFromEur: 125 },
  junior: { midFromEur: 50, topFromEur: 80 },
};

/** Below midFrom: instap; from midFrom to below topFrom: midden; from topFrom: top. */
export function segmentOf(priceEur: number, group: ShoeGroup): ShoeSegment {
  const { midFromEur, topFromEur } = SEGMENT_LIMITS[group];
  return priceEur < midFromEur ? 'instap' : priceEur < topFromEur ? 'midden' : 'top';
}

export function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const result = sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
  return Math.round(result * 100) / 100;
}

const GROUP_LABELS: Record<ShoeGroup, readonly ShoeLineVersion['label'][]> = {
  senior: ['Heren', 'Dames', 'Algemeen'],
  junior: ['Junior'],
};

/** The model slugs of a line in one group. */
export const groupSlugs = (line: Pick<ShoeLine, 'versions'>, group: ShoeGroup): string[] =>
  line.versions.filter((v) => GROUP_LABELS[group].includes(v.label)).flatMap((v) => v.slugs);

export type ListingsOf = (slug: string) => readonly ShoeListing[];
/** The price a version is placed on: its list price, else its lowest shop price; null without either. */
export type BasisOf = (slug: string) => { priceEur: number; kind: 'adviesprijs' | 'winkelprijs' } | null;

/** A BasisOf from list prices and shop listings. */
export const basisFrom =
  (listPriceOf: (slug: string) => number | null, listingsOf: ListingsOf): BasisOf =>
  (slug) => {
    const list = listPriceOf(slug);
    if (list !== null) return { priceEur: list, kind: 'adviesprijs' };
    const prices = listingsOf(slug).map((l) => l.priceEur);
    return prices.length ? { priceEur: Math.min(...prices), kind: 'winkelprijs' } : null;
  };

/** The highest basis price over the versions (models) of a group; null without prices. */
export function groupPrice(line: Pick<ShoeLine, 'versions'>, group: ShoeGroup, basisOf: BasisOf): number | null {
  // The highest over the versions (owner, 2026-12-04): heren and dames of one model usually share a list price.
  const prices = groupSlugs(line, group).flatMap((slug) => basisOf(slug)?.priceEur ?? []);
  return prices.length ? Math.max(...prices) : null;
}

/** Whether every priced version of the group has a list price. */
export const groupBasis = (line: Pick<ShoeLine, 'versions'>, group: ShoeGroup, basisOf: BasisOf): 'adviesprijs' | 'winkelprijs' =>
  groupSlugs(line, group).every((slug) => basisOf(slug)?.kind !== 'winkelprijs') ? 'adviesprijs' : 'winkelprijs';

/** One sync: per line key and group the price of groupPrice (list price based). Nothing but prices and a date. */
export type PriceSnapshot = { date: string; lines: Record<string, Partial<Record<ShoeGroup, number>>> };

/** How many syncs the history keeps, and how many of them decide a segment. */
export const KEPT_SNAPSHOTS = 8;
export const SEGMENT_SNAPSHOTS = 4;

export function makeSnapshot(lines: readonly ShoeLine[], basisOf: BasisOf, date: string): PriceSnapshot {
  const result: PriceSnapshot['lines'] = {};
  for (const line of [...lines].sort((a, b) => a.key.localeCompare(b.key))) {
    const entry: Partial<Record<ShoeGroup, number>> = {};
    for (const group of SHOE_GROUPS) {
      const price = groupPrice(line, group, basisOf);
      if (price !== null) entry[group] = price;
    }
    if (Object.keys(entry).length) result[line.key] = entry;
  }
  return { date, lines: result };
}

/** Adds a snapshot (a second run on the same date replaces it) and keeps the newest KEPT_SNAPSHOTS. */
export function appendSnapshot(history: readonly PriceSnapshot[], snapshot: PriceSnapshot): PriceSnapshot[] {
  return [...history.filter((s) => s.date !== snapshot.date), snapshot].sort((a, b) => a.date.localeCompare(b.date)).slice(-KEPT_SNAPSHOTS);
}

/**
 * The price that decides the segment: the median of the last SEGMENT_SNAPSHOTS snapshots that know this line
 * and group; with fewer, the ones there are; with none, the current prices.
 */
export function segmentPrice(history: readonly PriceSnapshot[], line: ShoeLine, group: ShoeGroup, basisOf: BasisOf): number | null {
  const seen = [...history]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((s) => {
      const price = s.lines[line.key]?.[group];
      return price === undefined ? [] : [price];
    });
  return seen.length ? median(seen.slice(-SEGMENT_SNAPSHOTS)) : groupPrice(line, group, basisOf);
}
