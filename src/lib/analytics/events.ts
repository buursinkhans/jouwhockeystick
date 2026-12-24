import type { AdviceRoute } from '@/advice-engine/answers';
import type { ResultRole } from '@/advice-engine/types';
import type { ComparePlacement, RetailerNetwork, RetailerPlacement } from '@/lib/retailers';
import type { ShopPage } from './shopPage';
import type { ClickType } from './retailerClick';

/**
 * Keuzehulp funnel events (implementation spec §10). The spec also lists
 * `advice_product_added_to_cart` and `advice_product_purchased`; those are
 * left out because this site has no cart or checkout to emit them from —
 * `retailer_click` is the closest purchase-intent signal.
 */
export type AdviceEventName =
  | 'advice_started'
  | 'route_selected'
  | 'question_answered'
  | 'advice_completed'
  | 'advice_product_viewed'
  | 'advice_feedback_submitted';

export type AdviceAnalyticsEvent = {
  name: AdviceEventName;
  /** Random per-session id; never linked to a name, e-mail address or account. */
  adviceSessionId: string;
  route?: AdviceRoute;
  questionId?: string;
  answerKey?: string;
  productId?: string;
  timestamp: string;
};

/**
 * What a shop button says about its place and what the visitor saw there. The one shape behind both
 * `retailer_click` and `retailer_impression` (decision log 2026-12-06, opdracht 03), so a click and the
 * impression it belongs to can be matched on the same properties.
 */
export type RetailerCommercial = {
    retailer: string;
    brand: string;
    productName: string;
    placement: RetailerPlacement;
    /** Direct product page or a search; 'actie' = a shop's action or sale page (/black-friday-hockey). */
    linkType: 'product' | 'search' | 'actie';
    /**
     * Added 2026-12-06; absent on older clicks. The affiliate network behind the shop ('bol_partner',
     * 'tradetracker', 'awin', 'daisycon', 'odyssey'), the kind of page the link sits on, and how it was
     * activated (a middle-button click is only reported since this date; the context menu never).
     */
    network?: RetailerNetwork;
    page?: ShopPage;
    /**
     * Added 2026-12-06: the product behind the click ('stick' and 'schoen' with its slug, 'actie' for a
     * shop's action page without one), whether we checked it by hand, and what the visitor saw at that
     * shop at that moment. Amounts only when a current price was on screen; `shippingEur` only when the
     * shipping is known (`shippingKnown`; false = `totalShownEur` is the price alone), so unknown is
     * never zero. `isStrictlyLowest`: true = provably the strictly lowest total, false = provably not,
     * absent = unknown; `lowestTied`: another shop has exactly the same lowest total. `isLowestShown`: the
     * amount on screen was the lowest shown (a shop with unknown shipping shows its price alone), which says
     * nothing about the real total.
     */
    productSlug?: string;
    productType?: 'stick' | 'schoen' | 'actie';
    checked?: boolean;
    priceEur?: number;
    shippingEur?: number;
    totalShownEur?: number;
    shippingKnown?: boolean;
    isStrictlyLowest?: boolean;
    lowestTied?: true;
    isLowestShown?: boolean;
    /** In "Waar te koop": place in the sorted list (1 = top), number of shops, and whether an amount was shown. */
    position?: number;
  offerCount?: number;
    /**
     * Added 2026-12-07 (opdracht 03), next to `offerCount` (the shops that have this product): how many shop
     * buttons the block showed when the event was sent (a product card shows one of several; a folded block
     * shows the rows that are open), and how many shops had a current price in the lengths compared. These
     * three are different numbers: available, presented, with a price. Absent on older clicks.
     */
    presentedCount?: number;
    pricedCount?: number;
    priceShown?: boolean;
    /**
     * Only for a click inside a stickwijzer advice (2026-11-11): the role key
     * and the place of the clicked stick in the advice, the route and two
     * answers (budget band, reason for a new stick). Absent elsewhere, so
     * older reports keep working. `position` stays the place of the shop.
     */
    adviceRole?: ResultRole;
    /**
     * True when this stick page was opened from a result of the search in the
     * header earlier in the same visit (2026-11-24, see searchContext.ts).
     * Absent elsewhere. Says nothing about what was typed.
     */
    fromSearch?: boolean;
    adviceRank?: number;
    /** A shoe with a price segment (2026-12-04): its segment and group. Absent for sticks and shoes without one. */
    segment?: 'instap' | 'midden' | 'top';
    group?: 'senior' | 'junior';
    adviceRoute?: AdviceRoute;
    budgetBand?: string;
    replacementReason?: string;
};

export type AnalyticsEvent =
  | {
      name: 'quiz_start';
      /** Absent on stickwijzer events from before 2026-11-01: those are 'stick'. No answers, ever. */
      quiz?: 'stick' | 'schoen';
      /** 'search' when the stickwijzer was opened from the search in the header (2026-11-24, searchContext.ts); absent otherwise. */
      source?: 'search';
    }
  | {
      name: 'quiz_complete';
      quiz?: 'stick' | 'schoen';
      /** The same as on quiz_start. */
      source?: 'search';
      ruleSetVersion: string;
      hasRecommendation: boolean;
      isUncertain: boolean;
      /** Stick advice only (2026-11-11): the route and the same two answers as on retailer_click. */
      route?: AdviceRoute;
      budgetBand?: string;
      replacementReason?: string;
    }
  | { name: 'interest_submit'; source: string; hasProductSlug: boolean }
  | ({
      name: 'retailer_click';
      /** How the link was activated; see ClickType. Absent on clicks from before 2026-12-07. */
      clickType?: ClickType;
    } & RetailerCommercial)
  | ({
      name: 'retailer_impression';
      /**
       * Added 2026-12-07 (opdracht 03). One button of one shop was on screen: at least half of it for at
       * least half a second, with the page in the foreground. Same properties as retailer_click, taken
       * from the same place, so the two can be counted per shop and per position. 'visible' = seen that
       * long; 'click' = the visitor clicked before that (a click implies the button was on screen), so
       * every click has its impression. PostHog only: it is not sent to Simple Analytics.
       */
      trigger: 'visible' | 'click';
    } & RetailerCommercial)
  | {
      /** A link to a shoe brand page (2026-12-04): a brand card on /hockeyschoenen or "Meer merk-schoenen" on a model page. */
      name: 'shoe_brand_card_click';
      merk: string;
    }
  | {
      /** A choice in the shoe finder (2026-12-04): on /hockeyschoenen or a brand page; 'wijzig' and 'opnieuw' undo a step or all. */
      name: 'shoe_filter';
      page: 'overzicht' | 'merk';
      merk?: string;
      filter: 'wie' | 'type' | 'budget' | 'kleur' | 'merk' | 'wijzig' | 'opnieuw';
      value: string;
    }
  | {
      /** The "Waar te koop" block came into view (once per page view and placement). */
      name: 'offer_block_view';
      placement: RetailerPlacement;
      offerCount: number;
      /** Shops in the block with a current price. */
      pricedCount: number;
      /** In an advice: shops whose feed lists the advised length in stock (UX phase 4). */
      inSizeCount?: number;
    }
  | {
      /**
       * Filters used on /sticks or /zaalsticks (2026-12-04): the filter form was
       * submitted ('form') or a brand button clicked ('merkknop'). Only the
       * chosen filter values; `lengte` is a stick length, never a body height.
       */
      name: 'catalog_filter';
      page: 'sticks' | 'zaalsticks';
      source: 'form' | 'merkknop';
      groep?: string;
      carbon?: string;
      niveau?: string;
      lengte?: string;
      budget?: string;
      bow?: string;
      brand?: string;
      /**
       * Added in opdracht 04 (2026-12-06), on `source: 'form'` only: the names of the fields the visitor changed
       * on the form, comma separated, empty when none ("Toon sticks" on the values the form opened with, such as the
       * preselected length and budget). The other fields were filled in already, not chosen. Names only, no values.
       * A merkknop click is always a choice. Absent on events from before this date: unknown, not "none".
       */
      changed?: string;
    }
  | {
      /**
       * A link in a knowledge article or blog to a product page (2026-12-05):
       * a filtered or full list, a stick, a brand page or a comparison. Links in
       * the length table and the calculator have their own events, never both.
       */
      name: 'knowledge_to_product_click';
      sourcePage: string;
      sourcePageType: 'kennis' | 'blog';
      /** The theme of the article on /kennis, or 'blog'. */
      category: string;
      destinationPage: string;
      destinationType: 'lijst' | 'product' | 'merk' | 'vergelijking';
      filterTypes: string;
      filterValues: string;
      componentType: 'tekstlink' | 'productblok';
    }
  | {
      /** A size link in the length table. `lengthInch` is a stick length. */
      name: 'length_table_click';
      sourcePage: string;
      lengthInch: string;
      productCategory: 'veld' | 'zaal';
      destinationPage: string;
    }
  | {
      /** The height calculator showed a length advice (once per advised length). Never the body height. */
      name: 'length_calculator_used';
      sourcePage: string;
      lengthInch: string;
      productCategory: 'veld' | 'zaal';
    }
  | {
      /**
       * The size card (2026-12-24) was shared through the share sheet or saved as an image.
       * `lengthInch` is the advised stick length, never the body height; the card has no name.
       */
      name: 'size_card_share';
      sourcePage: string;
      lengthInch: string;
      method: 'share' | 'download';
    }
  | {
      /** A link from the calculator's advice to the sticks in that length. */
      name: 'length_calculator_product_click';
      sourcePage: string;
      lengthInch: string;
      destinationPage: string;
    }
  | {
      /** A filtered list was shown, with how many results it has (0 = nothing fitted). */
      name: 'filtered_product_view';
      productCategory: 'veld' | 'zaal' | 'schoenen';
      filterTypes: string;
      filterValues: string;
      resultCount: number;
    }
  | {
      /**
       * A click on a card or an advised product that opens its own page: the one event for "active product
       * interest" (2026-11-09 on /zaalsticks; extended in opdracht 04, 2026-12-06). `page` is the list the card
       * sits in: 'zaalsticks', 'sticks', 'hockeyschoenen' (the overview, the brand pages and the price
       * ladders), 'zoeken' (the results on /zoeken, sticks and shoes in their own list) or, for an advised
       * product, 'stickwijzer' or 'schoenwijzer'. Position in the list as shown (1 = top; in an advice its
       * place in the advice). `filtered` = on a filtered list. A product that was only shown (a card in view, an
       * advised product) is not interest: that is `advice_product_viewed` or nothing, never this event.
       * Brand pages under /merken keep `brand_stick_click`, so a click is never counted twice. Opdracht 04
       * added `productSlug`, `productType`, `brand` and `adviceRole`; older clicks have none of them.
       */
      name: 'product_card_click';
      page: 'zaalsticks' | 'sticks' | 'hockeyschoenen' | 'zoeken' | 'stickwijzer' | 'schoenwijzer';
      position: number;
      checked: boolean;
      filtered: boolean;
      productSlug?: string;
      productType?: 'stick' | 'schoen';
      brand?: string;
      /** Only in an advice: the role of the advised product ('best_match' and so on, the same keys as on retailer_click). */
      adviceRole?: string;
    }
  | {
      /** "Vergelijk deze stick" ticked or unticked on a card (2026-11-09); count = sticks selected after it. */
      name: 'compare_select';
      action: 'add' | 'remove';
      count: number;
    }
  | {
      /**
       * A click on a link to /prijsvergelijker (decision log 2026-12-01, phase 2): where on the site it sat.
       * Only clicks to that page are counted; there is no shop link on it.
       */
      name: 'compare_page_click';
      placement: 'hero_strip' | 'footer_strip' | 'how_we_compare' | 'facts_bar' | 'methodiek';
    }
  | {
      /** /prijsvergelijker was opened. */
      name: 'compare_page_view';
      placement: 'vergelijken_page';
    }
  | {
      /**
       * One of the routes in the homepage hero (2026-12-03): 'field' = /sticks, 'indoor' = /zaalsticks,
       * 'stickwijzer' = the stickwijzer. The photo stays
       * home_block_click, so a click is never counted twice.
       */
      name: 'homepage_hero_cta_click';
      cta_type: 'field' | 'indoor' | 'stickwijzer';
      source: 'homepage_hero';
      destination: string;
    }
  | {
      /** A click in a homepage block under the hero, to see what it adds to the funnel. */
      name: 'home_block_click';
      /**
       * 'hero' = the photo with the example reasons (2026-10-22); 'slot' = the closing call to the stickwijzer (fase 9);
       * 'zoeken' = a category shortcut in the search block (2026-11-04);
       * 'blackfriday' = the campaign band under the hero (2026-11-10; the search-block shortcut is 'zoeken').
       */
      block: 'season' | 'buying' | 'hero' | 'slot' | 'zoeken' | 'blackfriday';
      target: string;
    }
  | {
      /**
       * A click in a content block on a catalog page (2026-10-23: the
       * landing blocks on /sticks), like home_block_click for the homepage.
       */
      name: 'catalog_block_click';
      /**
       * 'stickpagina' = a stick's own page (fase 9: the link to the stickwijzer). 'kennis' = the two
       * cards on /kennis (block 'advies', 2026-12-10).
       */
      page: 'sticks' | 'zaalsticks' | 'hockeyschoenen' | 'stickpagina' | 'black-friday' | 'kennis';
      /**
       * 'aanbod' = the button that loads the imported PassaHockey sticks (target 'aanbod-laden');
       * 'filters', 'modellen', 'intenties' and 'pascontrole' are on /hockeyschoenen (decision log 2026-11-01).
       */
      block: 'intro' | 'levels' | 'faq' | 'aanbod' | 'filters' | 'modellen' | 'intenties' | 'pascontrole' | 'stickwijzer' | 'routes' | 'advies' | 'winkels' | 'seizoen';
      target: string;
    }
  | {
      /** A choice in an explainer figure in an article (e.g. the bow profiles). */
      name: 'figure_interaction';
      figure: 'bow-profiles';
      option: string;
    }
  | {
      /** The folded optional questions on a stickwijzer screen were opened. */
      name: 'optional_questions_open';
      screen: string;
    }
  | {
      /** "Deel dit advies": shared via the share sheet or copied link. */
      name: 'advice_shared';
      method: 'native' | 'copy';
    }
  | {
      /**
       * "Bekijk maten en prijzen" (before 2026-11-09 "Vergelijk prijzen bij N winkels") on a product card (2026-11-05): the
       * visitor opens the comparison. A shop click from the card itself is
       * retailer_click with the card's placement; from the comparison it has
       * placement 'productpagina' or 'schoenpagina'.
       */
      name: 'offer_compare_click';
      placement: ComparePlacement;
      offerCount: number;
    }
  | {
      /** The first stickwijzer question sent the visitor elsewhere: indoor selector or personal keeper advice (2026-11-08). */
      name: 'stickwijzer_exit';
      target: 'zaal' | 'keeper';
    }
  | {
      /** The compare bar was used: two or three ticked sticks opened side by side (UX phase 2, 2026-11-08). */
      name: 'compare_open';
      count: number;
    }
  | {
      /** "Zet ze naast elkaar" in an advice: the best match and the second pick on /vergelijk (fase 9). */
      name: 'advice_compare_click';
      /** Roles of the two sticks, e.g. 'best_match+safe_choice'. */
      pair: string;
    }
  | {
      /**
       * A search on /zoeken (2026-11-04). Counts only: the typed text stays out of
       * analytics, because a free-text field can hold anything.
       */
      name: 'search_results';
      queryLength: number;
      sticks: number;
      shoes: number;
    }
  | {
      /** A shared advice link was opened; `changed` = sticks differ since sharing. */
      name: 'shared_advice_opened';
      changed: boolean;
    }
  | {
      /** The campaign link in the thin bar above the header, on phones (Black Friday, 2026-11-10). */
      name: 'campaign_link_click';
      source: 'bovenbalk';
      target: string;
    }
  | {
      /** A brand page under /merken/<merk> was opened (decision log 2026-11-23). */
      name: 'brand_view';
      page: 'merk';
      merk: string;
    }
  | {
      /**
       * A click on a stick on a brand page (2026-11-23): the path of the stick
       * page is the target. There is no shop button on a brand page; the shop
       * clicks happen on the stick page and count there as retailer_click.
       */
      name: 'brand_stick_click';
      page: 'merk';
      merk: string;
      target: string;
    }
  | {
      /** A series comparison under /vergelijk/<reeks> was opened (wave 1, 2026-11-22). */
      name: 'versus_view';
      page: 'versus';
      reeks: string;
    }
  | {
      /**
       * A shop button on a series comparison (2026-11-22). Counted next to
       * retailer_click with placement 'versus', which carries the price and the
       * place in the list; this one adds the series. The partner link is not in it.
       */
      name: 'versus_retailer_click';
      page: 'versus';
      reeks: string;
      retailer: string;
    }
  | {
      /**
       * The search in the header (2026-11-24), after the visitor stopped typing
       * for 800 ms. The typed text never goes to analytics, only its length and
       * the number of results (owner decision 2026-11-24, same rule as search_results).
       */
      name: 'search';
      queryLength: number;
      resultsCount: number;
    }
  | {
      /** The same search found nothing; the visitor sees the stickwijzer as the way on. */
      name: 'search_no_results';
      queryLength: number;
    }
  | {
      /**
       * A click on a result or on a suggestion. `itemName` is the public name
       * of the stick, brand or article (or the label of the suggestion), never
       * what was typed.
       */
      name: 'select_search_result';
      resultType: 'stick' | 'merk' | 'kennisbank' | 'stickwijzer' | 'popular_suggestion';
      itemName: string;
    }
  | AdviceAnalyticsEvent;
