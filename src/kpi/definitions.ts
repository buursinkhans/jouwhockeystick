/**
 * The commercial measures in plain definitions, each with the events that make it (decision log
 * 2026-12-06). One list, so a report cannot count the same click under two names: a shop click is a
 * shop click, a filter is selection behaviour, and neither is a comparison action.
 * Events not named here (catalog_block_click, knowledge_to_product_click, ...) are navigation inside a
 * page or from an article; they are not a measure of their own.
 */

/**
 * Active interest in a product: the visitor clicked through to its page, before any shop or comparison is
 * involved. `product_card_click` is the one event for it on every list (/sticks, /zaalsticks, /hockeyschoenen,
 * /zoeken) and in the advices (page 'stickwijzer' and 'schoenwijzer'); `brand_stick_click` is the same click on a
 * brand page under /merken. Until opdracht 04 (2026-12-06) the list also held `advice_product_viewed`, which
 * fires for every product an advice shows, clicked or not: that is a product shown, not interest, and it moved
 * to ADVICE_PRODUCT_SHOWN_EVENT. `product_card_click` had only /zaalsticks before that date, so a count of
 * product interest over a period that spans it is not comparable per page (docs/audits/posthog-2027-phase04-handover.md).
 */
export const PRODUCT_INTEREST_EVENTS = ['product_card_click', 'brand_stick_click'] as const;

/**
 * A product an advice showed: one event per advised stick, sent when the advice appears (stick advice only; the
 * schoenwijzer has none). Not interest. Counting it as interest would turn every finished advice into several
 * "interested" sessions.
 */
export const ADVICE_PRODUCT_SHOWN_EVENT = 'advice_product_viewed';

/**
 * The two advice tools and their one canonical pair of events: `quiz_start` and `quiz_complete`, with
 * `quiz` = 'stick' or 'schoen' (absent on a stickwijzer event from before 2026-11-01: that is 'stick').
 * The stickwijzer also sends the older `advice_started` and `advice_completed` for the same moments (they feed
 * Simple Analytics and the first KPI series). They are the same visits counted twice: never add them to
 * `quiz_*`. The schoenwijzer has only `quiz_*`.
 */
export const WIJZER_CANONICAL_EVENTS = { start: 'quiz_start', complete: 'quiz_complete' } as const;
export const WIJZER_LEGACY_DUPLICATE_EVENTS = ['advice_started', 'advice_completed'] as const;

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
 * must therefore be the first full day AFTER the day this change goes live. 2026-12-08 follows the real go-live of
 * 2026-12-07 at 13:38 UTC (version.txt, commit de3f30d); if it goes live later, set this date to the day after the real go-live in the same commit
 * as the merge, and write the real date and time in docs/audits/posthog-2027-phase02-handover.md and in the
 * decision log. A test keeps this date and the decision log in step.
 */
export const COMPARISON_DEFINITION_FROM = '2026-12-08';

/**
 * GRO-02 "Betrokken sessies" (decision log 2026-12-26): a session counts when it shows at least one of three
 * things. Autocapture is left out on purpose (never a KPI, decision log 2026-12-06), and so is everything that
 * fires by itself on a page view (impressions, `*_view`, `search_results`, `filtered_product_view`): the
 * automated visits of December 2026 sent those too.
 */
export const ENGAGEMENT_ACTION_EVENTS = [
  'retailer_click', 'product_card_click', 'brand_stick_click', 'catalog_filter', 'shoe_filter', 'shoe_brand_card_click',
  'catalog_block_click', 'home_block_click', 'homepage_hero_cta_click', 'knowledge_to_product_click', 'length_table_click',
  'length_calculator_used', 'length_calculator_product_click', 'size_card_share', 'figure_interaction', 'quiz_start',
  'optional_questions_open', 'advice_shared', 'offer_compare_click', 'advice_compare_click', 'compare_select',
  'compare_open', 'compare_page_click', 'search', 'select_search_result', 'versus_retailer_click', 'interest_submit',
] as const;
export const ENGAGED_MIN_PAGEVIEWS = 2;
export const ENGAGED_MIN_SECONDS = 10;
/** Share of the page scrolled, 0..1. */
export const ENGAGED_MIN_SCROLL = 0.25;
