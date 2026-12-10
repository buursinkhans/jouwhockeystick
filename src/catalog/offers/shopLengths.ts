/**
 * Lengths a partner shop has in stock now that the product data does not name
 * (SEO check 2026-12-10: "Waar te koop" offered a length the specification
 * table said did not exist). Display only: the product data and the advice
 * engine keep their own lengths.
 */
import { RETAILERS } from '@/lib/retailers';
import { isPriceFresh, type Offer } from './sort';

export type ShopLengths = {
  /** Lengths in inches missing from the product data, ascending. */
  lengths: number[];
  /** The shops that have them, by name. */
  shops: string[];
  /** The oldest feed read date behind these lengths (YYYY-MM-DD). */
  readAt: string;
};

export function extraShopLengths(known: readonly number[], offers: readonly Offer[], now: Date): ShopLengths | null {
  const lengths = new Set<number>();
  const shops = new Set<string>();
  const dates: string[] = [];
  for (const offer of offers) {
    // The same rule as "Waar te koop": a current price, so at most 14 days old, and in stock.
    if (!offer.inStock || !offer.readAt || !isPriceFresh(offer, now)) continue;
    const extra = (offer.lengths ?? []).filter((l) => !known.some((k) => Math.abs(k - l) < 0.01));
    if (!extra.length) continue;
    extra.forEach((l) => lengths.add(l));
    shops.add(RETAILERS[offer.retailer].label);
    dates.push(offer.readAt);
  }
  if (!lengths.size) return null;
  return {
    lengths: [...lengths].sort((a, b) => a - b),
    shops: [...shops].sort((a, b) => a.localeCompare(b)),
    readAt: dates.sort()[0]!,
  };
}
