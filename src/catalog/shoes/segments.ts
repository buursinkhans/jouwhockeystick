/**
 * Price segments of the shoe lines ("prijssegment", decision log 2026-12-04, "merkladder en merkpagina's").
 * A segment is a price range from the shop prices, never a judgement of quality. Junior shoes have their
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
  senior: { midFromEur: 55, topFromEur: 85 },
  junior: { midFromEur: 40, topFromEur: 60 },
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

/** The median, over the versions (models) of a group, of each version's lowest shop price; null without prices. */
export function groupPrice(line: Pick<ShoeLine, 'versions'>, group: ShoeGroup, listingsOf: ListingsOf): number | null {
  const lowest = groupSlugs(line, group).flatMap((slug) => {
    const prices = listingsOf(slug).map((l) => l.priceEur);
    return prices.length ? [Math.min(...prices)] : [];
  });
  return median(lowest);
}

/** One sync: per line key and group the price of groupPrice. Nothing but prices and a date. */
export type PriceSnapshot = { date: string; lines: Record<string, Partial<Record<ShoeGroup, number>>> };

/** How many syncs the history keeps, and how many of them decide a segment. */
export const KEPT_SNAPSHOTS = 8;
export const SEGMENT_SNAPSHOTS = 4;

export function makeSnapshot(lines: readonly ShoeLine[], listingsOf: ListingsOf, date: string): PriceSnapshot {
  const result: PriceSnapshot['lines'] = {};
  for (const line of [...lines].sort((a, b) => a.key.localeCompare(b.key))) {
    const entry: Partial<Record<ShoeGroup, number>> = {};
    for (const group of SHOE_GROUPS) {
      const price = groupPrice(line, group, listingsOf);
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
export function segmentPrice(history: readonly PriceSnapshot[], line: ShoeLine, group: ShoeGroup, listingsOf: ListingsOf): number | null {
  const seen = [...history]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((s) => {
      const price = s.lines[line.key]?.[group];
      return price === undefined ? [] : [price];
    });
  return seen.length ? median(seen.slice(-SEGMENT_SNAPSHOTS)) : groupPrice(line, group, listingsOf);
}
