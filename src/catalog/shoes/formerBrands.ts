import { brandSlug, getShoeBrand } from './brands';
import { SHOE_PRICE_HISTORY } from './priceHistory';
import type { PriceSnapshot } from './segments';

/**
 * Brands that had a page and have no lines left, because a feed update dropped their last shoe. Their
 * address redirects to the shoe section instead of a 404. Read from the weekly price history, so a brand
 * without any price in those snapshots is not covered. A brand that returns gets its page back.
 */
export function formerShoeBrandSlugs(history: readonly PriceSnapshot[] = SHOE_PRICE_HISTORY): string[] {
  const slugs = history.flatMap((s) => Object.keys(s.lines).map((key) => brandSlug(key.split('|')[0]!)));
  return [...new Set(slugs)].filter((slug) => !getShoeBrand(slug));
}
