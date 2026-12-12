import { levelFromCarbon } from '@/catalog/feedImport';
import { isJunior } from '@/catalog/passaFeed';
import { isJuniorStick } from '@/catalog/similar';
import type { ExperienceLevel, Product } from '@/catalog/types';

// Its own module, without the catalog, so the stickwijzer copy in the browser can use it (code review 2026-12-12).

/**
 * The level the stickwijzer uses (owner, 2026-11-08). A level a shop or brand
 * states, or that we checked by hand, stays. A level we estimated for a feed
 * stick is recomputed from its carbon percentage only, so a price never sets
 * it; without a carbon percentage it is unknown (null) and the stick is not
 * advised. The import writes the same estimate from the next weekly sync on.
 */
export function adviceLevel(product: Product): ExperienceLevel | null {
  if (!product.feedImport || product.experienceLevel.source !== 'editorial-estimate') {
    return product.experienceLevel.value;
  }
  const carbon = product.carbonPercentage?.value;
  // With the bow: a low bow is never estimated as a beginner stick (owner, 2026-11-15).
  return carbon === undefined
    ? null
    : levelFromCarbon(carbon, isJunior(product.name) || isJuniorStick(product), product.bowProfile?.value ?? null);
}
