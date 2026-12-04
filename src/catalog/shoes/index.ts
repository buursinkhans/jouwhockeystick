import { DAKA_OFFERS } from '../offers/daka';
import { DECATHLON_OFFERS } from '../offers/decathlon';
import { HOCKEYCITY_OFFERS } from '../offers/hockeyCity';
import { JUMBO_OFFERS } from '../offers/jumbo';
import { mergeListings } from './feedImport';
import { buildShoeLines, type ShoeLine } from './lines';
import { IMPORTED_SHOES, SHOE_IMPORT_DATE, SHOE_LISTINGS } from './imported';
import { DAKA_SHOES } from './importedDaka';
import { DECATHLON_SHOES } from './importedDecathlon';
import { HOCKEYCITY_SHOES } from './importedHockeyCity';
import { JUMBO_SHOES } from './importedJumbo';
import { SHOE_CATEGORY_CONFIRMED } from './categoryConfirmed';
import { CURATED_SHOES } from './products';
import type { Shoe, ShoeListing } from './types';

export { SHOE_IMPORT_DATE };

/**
 * The hockey-shoe catalog: hand-checked models (src/catalog/shoes/products/)
 * and the models generated from the shop feeds (imported.ts, weekly sync).
 * Separate from the stick catalog (src/catalog/index.ts).
 */

const curatedByEan = new Map<string, string>();
for (const shoe of CURATED_SHOES) for (const ean of shoe.eans) curatedByEan.set(ean, shoe.slug);

/** The checked model a feed model belongs to (shared EAN), if any. */
const curatedSlugOf = (shoe: Shoe) => shoe.eans.map((ean) => curatedByEan.get(ean)).find(Boolean);

/**
 * Feed models that are not a checked model. Until the next sync rebuilds
 * imported.ts, a feed model sharing an EAN with a checked one is hidden here
 * and its listings go to the checked model, so no shoe shows twice.
 */
const FEED_SHOES: readonly Shoe[] = [...IMPORTED_SHOES, ...HOCKEYCITY_SHOES, ...DAKA_SHOES, ...DECATHLON_SHOES, ...JUMBO_SHOES].map(withConfirmedCategory)
  // Basketball shoes are not wanted (owner, 2026-12-04); this also hides those already in the files of the last sync.
  .filter((shoe) => !/basketbalschoen/i.test(shoe.model));

/** An unknown field/indoor confirmed by hand (categoryConfirmed.ts); a shop's own category is never overwritten. */
function withConfirmedCategory(shoe: Shoe): Shoe {
  const confirmed = SHOE_CATEGORY_CONFIRMED[shoe.slug];
  if (!confirmed || shoe.category.value !== 'onbekend') return shoe;
  return {
    ...shoe,
    category: { value: confirmed.value, source: 'editorial-estimate', sourceLabel: `Bevestigd door de redactie: ${confirmed.note}`, lastVerifiedAt: confirmed.checkedAt },
  };
}
const VISIBLE_IMPORTED: readonly Shoe[] = FEED_SHOES.filter((shoe) => !curatedSlugOf(shoe));

const LISTINGS: Record<string, readonly ShoeListing[]> = (() => {
  const result: Record<string, ShoeListing[]> = {};
  for (const [slug, listings] of Object.entries(SHOE_LISTINGS)) {
    const imported = IMPORTED_SHOES.find((shoe) => shoe.slug === slug);
    const target = (imported && curatedSlugOf(imported)) ?? slug;
    // Listings written before 2026-11-01 carry no photo; the feed model's own does.
    const image = imported?.imageUrl;
    const withImage = listings.map((l) => (l.imageUrl || !image ? l : { ...l, imageUrl: image }));
    result[target] = [...(result[target] ?? []), ...withImage];
  }
  // HockeyCity, Daka, Decathlon and Jumbo Sports, linked on EAN by their feed scripts, and their own
  // models (decision log 2026-11-03, 2026-11-04, 2026-11-26, 2026-12-01).
  const shopShoes = [HOCKEYCITY_OFFERS.shoes, DAKA_OFFERS.shoes, DECATHLON_OFFERS.shoes, JUMBO_OFFERS.shoes];
  for (const [slug, listing] of shopShoes.flatMap((shoes) => Object.entries(shoes))) {
    const imported = FEED_SHOES.find((shoe) => shoe.slug === slug);
    const target = (imported && curatedSlugOf(imported)) ?? slug;
    result[target] = [...(result[target] ?? []), listing];
  }
  return Object.fromEntries(Object.entries(result).map(([slug, listings]) => [slug, mergeListings(listings)]));
})();

export function getCuratedShoes(): readonly Shoe[] {
  return CURATED_SHOES;
}

export function getImportedShoes(): readonly Shoe[] {
  return VISIBLE_IMPORTED;
}

/** Curated first; imported models only when asked, like sticks. */
export function getShoes({ includeImported = false }: { includeImported?: boolean } = {}): Shoe[] {
  return includeImported ? [...CURATED_SHOES, ...VISIBLE_IMPORTED] : [...CURATED_SHOES];
}

export function getShoeBySlug(slug: string): Shoe | undefined {
  return getShoes({ includeImported: true }).find((shoe) => shoe.slug === slug);
}

export const SHOES_PATH = '/hockeyschoenen';

/** The model page; slugs are merk-model-versie and stay stable. */
export const shoePath = (shoe: Pick<Shoe, 'slug'>) => `${SHOES_PATH}/${shoe.slug}`;

/** A model generated from the feeds: noindex until enriched by hand (decision log 2026-10-17, 2026-10-31). */
export const isShoeFeedImport = (shoe: Shoe) => shoe.feedImport !== undefined;

/** The shops' feed listings of a model (price, stock, sizes, read date). */
export function getShoeListings(slug: string): readonly ShoeListing[] {
  return LISTINGS[slug] ?? [];
}

/**
 * Model lines over the whole catalog, checked and imported models together (decision log 2026-12-03):
 * the versions of one model with their price range and shops. For display; pages use it from PR 2.
 */
export function getShoeLines(): ShoeLine[] {
  return buildShoeLines(getShoes({ includeImported: true }), getShoeListings).lines;
}
