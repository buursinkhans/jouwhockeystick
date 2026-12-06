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

/** Actively using the comparison of sticks: choosing sticks to put side by side, opening the comparison, or asking for it from an advice. */
export const PRODUCT_COMPARISON_EVENTS = ['compare_select', 'compare_open', 'advice_compare_click'] as const;

/** Actively using the comparison of prices: opening the prices of a stick at the shops from a product card. */
export const PRICE_COMPARISON_EVENTS = ['offer_compare_click'] as const;

/**
 * Visiting a page that is about comparing, without using a function on it: a series comparison under
 * /vergelijk/<reeks> (versus_view) and the page that explains how prices are compared (compare_page_view). A
 * page view is a view, not an action: it is how often these pages are found, not how often the comparison is
 * used. Both events stay as they are; they are not part of "Gebruik productvergelijker" (final review, 2026-12-06).
 */
export const COMPARISON_PAGE_VISIT_EVENTS = ['versus_view', 'compare_page_view'] as const;

/**
 * An offer with several shops came into view. This is a view, not an action: it is the event
 * offer_block_view with pricedCount >= 2, the shops that had a current price. A block in view does
 * not mean every shop in it was visible (rows can be folded away); the views per shop come with
 * assignment 03.
 */
export const COMPARISON_VIEW = { event: 'offer_block_view', condition: 'pricedCount >= 2' } as const;

/** "Gebruik productvergelijker": a visit with active use of the comparison of products or of prices. */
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

/**
 * The first day (Amsterdam time) on which "Gebruik productvergelijker" counts COMPARISON_ACTION_EVENTS.
 *
 * This is a change in how the reports count, not in the site: every report that runs this code counts
 * the days from this date on with the new definition, also days that were already published. The date
 * must therefore be the first full day AFTER the day this change goes live. 2026-12-07 assumes a merge on
 * 2026-12-06; if it goes live later, set this date to the day after the real go-live in the same commit
 * as the merge, and write the real date and time in docs/audits/posthog-2027-phase02-handover.md and in the
 * decision log. A test keeps this date and the decision log in step.
 */
export const COMPARISON_DEFINITION_FROM = '2026-12-07';
