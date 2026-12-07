/**
 * One reading of the `placement` of a shop click or an offer block, over time (decision log 2026-12-06).
 *
 * On 2026-12-01 the places changed: the rows of "Waar te koop" on a stick page went from `productpagina`
 * to `compare_table`, and the direct shop button on a product card went from the place of its page
 * (`catalogus`, `zaalkeuze`, `vergelijk`, `artikel`, `schoenencatalogus`, `blackfriday`) to `card_chips`.
 * A report that groups by the raw value shows one place as two. This reads the old values as the
 * component they were: the component is what a place stands for, and the page comes from the address
 * (src/lib/analytics/shopPage.ts). The raw value stays in PostHog; nothing is rewritten there.
 *
 * Not done: the partner reports (TradeTracker, Awin, Daisycon, Odyssey, bol.com) keep the sub-ID of the
 * click as it was sent. A sale from an old `catalogus` link is not turned into a card on a page, because
 * the report does not say which page it was.
 */

/** What a place stands for, independent of the page and of the date. */
export type PlacementComponent = 'compare_table' | 'card_chips' | 'stickwijzer' | 'schoenpagina' | 'schoenwijzer' | 'versus' | 'actie_link' | 'other';

/** Before 2026-12-01: placements that were the direct shop button of a product card. */
export const OLD_CARD_PLACEMENTS = ['catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'] as const;

export function placementComponent(placement: string | null | undefined, linkType?: string | null): PlacementComponent {
  switch (placement) {
    case 'productpagina':
    case 'compare_table':
      return 'compare_table';
    case 'card_chips':
      return 'card_chips';
    case 'stickwijzer':
    case 'schoenpagina':
    case 'schoenwijzer':
    case 'versus':
      return placement;
    case 'blackfriday':
      // The action page button and the cards on that page shared one place.
      return linkType === 'actie' ? 'actie_link' : 'card_chips';
    default:
      return placement && (OLD_CARD_PLACEMENTS as readonly string[]).includes(placement) ? 'card_chips' : 'other';
  }
}

/**
 * The same as a HogQL expression. `placement` and `linkType` are the property expressions of the
 * event; an unknown value stays as it was, so nothing disappears into "other" in a report.
 */
export function placementComponentSql(placement = 'toString(properties.placement)', linkType = 'toString(properties.linkType)'): string {
  const cards = OLD_CARD_PLACEMENTS.map((p) => `'${p}'`).join(', ');
  return `multiIf(${placement} = 'productpagina', 'compare_table', ${placement} IN (${cards}), 'card_chips', ${placement} = 'blackfriday' AND ${linkType} = 'actie', 'actie_link', ${placement} = 'blackfriday', 'card_chips', coalesce(${placement}, ''))`;
}
