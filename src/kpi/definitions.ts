/**
 * The commercial measures in plain definitions, each with the events that make it (decision log
 * 2026-12-06). One list, so a report cannot count the same click under two names: a shop click is a
 * shop click, a filter is selection behaviour, and neither is a comparison action.
 * Events not named here (catalog_block_click, knowledge_to_product_click, ...) are navigation inside a
 * page or from an article; they are not a measure of their own.
 */

/** Looking at a product, before any shop or comparison is involved. */
export const PRODUCT_INTEREST_EVENTS = ['product_card_click', 'brand_stick_click', 'advice_product_viewed'] as const;

/** Using a filter. It says what the visitor wants, not that anything was compared. */
export const FILTER_USE_EVENTS = ['catalog_filter', 'shoe_filter', 'filtered_product_view'] as const;

/** Searching the site. */
export const SEARCH_EVENTS = ['search', 'search_results', 'select_search_result'] as const;

/** Actively comparing sticks with each other: choosing sticks to put side by side, or opening a comparison of sticks. */
export const PRODUCT_COMPARISON_EVENTS = ['compare_select', 'compare_open', 'advice_compare_click', 'versus_view'] as const;

/** Actively comparing prices: opening the prices of a stick at the shops, or the page that explains how they are compared. */
export const PRICE_COMPARISON_EVENTS = ['offer_compare_click', 'compare_page_view'] as const;

/**
 * An offer with several shops came into view. This is a view, not an action: it is the event
 * offer_block_view with pricedCount >= 2, the shops that had a current price. A block in view does
 * not mean every shop in it was visible (rows can be folded away); the views per shop come with
 * assignment 03.
 */
export const COMPARISON_VIEW = { event: 'offer_block_view', condition: 'pricedCount >= 2' } as const;

/** "Gebruik productvergelijker": a visit with an active comparison of products or of prices. */
export const COMPARISON_ACTION_EVENTS = [...PRODUCT_COMPARISON_EVENTS, ...PRICE_COMPARISON_EVENTS] as const;

/** An outgoing click to a shop; counted once, with the automatic click registration only as a check. */
export const SHOP_CLICK_EVENT = 'retailer_click';

/**
 * Before 2026-12-07 "Gebruik productvergelijker" counted these. The list mixed in filters, card clicks and
 * every link in a content block (which included shop buttons and shoe-finder choices). It stays only for
 * the days before the new definition, so the published series does not change afterwards.
 */
export const LEGACY_COMPARE_EVENTS = [
  'offer_compare_click',
  'product_card_click',
  'catalog_filter',
  'indoor_selection',
  'versus_view',
  'catalog_block_click',
] as const;

/** The first day on which "Gebruik productvergelijker" counts COMPARISON_ACTION_EVENTS. */
export const COMPARISON_DEFINITION_FROM = '2026-12-07';
