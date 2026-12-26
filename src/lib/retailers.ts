import { AFFILIATE_LINKS_ENABLED } from './affiliateSwitch';

export type RetailerId = 'bolcom' | 'passasports' | 'plutosport' | 'hockeycity' | 'daka' | 'decathlon' | 'jumbosports';

/** The affiliate network behind each shop, for the statistics (not a commission, only the name of the network). */
export const RETAILER_NETWORK = {
  bolcom: 'bol_partner',
  passasports: 'tradetracker',
  hockeycity: 'tradetracker',
  plutosport: 'awin',
  daka: 'daisycon',
  jumbosports: 'daisycon',
  decathlon: 'odyssey',
} as const satisfies Record<RetailerId, string>;
export type RetailerNetwork = (typeof RETAILER_NETWORK)[RetailerId];

/**
 * Where on the site a shop link sits; sent as the sub-ID of the partner link to see which places convert.
 * The allowed values of `placement` in retailer_click, offer_block_view and offer_compare_click.
 * - 'stickwijzer': the shops in a stick advice.
 * - 'productpagina': the rows of "Waar te koop" on a stick page; since 2026-12-01 'compare_table'.
 * - 'catalogus', 'vergelijk', 'zaalkeuze', 'artikel', 'schoenencatalogus': the product card of a list, the
 *   page /vergelijk, the zaalsticks, an article and the shoe overview. Since 2026-12-01 the direct shop
 *   button of a card says 'card_chips'; these values remain on the card's compare click.
 * - 'schoenpagina', 'schoenwijzer': hockey shoes (decision log 2026-11-01): model page, shoe advice.
 * - 'blackfriday': the yearly Black Friday page (decision log 2026-11-10).
 * - 'versus': a series comparison under /vergelijk/<reeks> (decision log 2026-11-22).
 * - 'compare_table', 'card_chips': see above (decision log 2026-12-01).
 */
export const RETAILER_PLACEMENTS = [
  'stickwijzer',
  'productpagina',
  'catalogus',
  'vergelijk',
  'zaalkeuze',
  'schoenpagina',
  'schoenencatalogus',
  'schoenwijzer',
  'blackfriday',
  'versus',
  'artikel',
  'compare_table',
  'card_chips',
] as const;
export type RetailerPlacement = (typeof RETAILER_PLACEMENTS)[number];

/** The place of the fixed bar at the bottom of a stick page on a phone (offer_compare_click only). */
export type ComparePlacement = RetailerPlacement | 'sticky_bar';

/**
 * Placements that say nothing about the page: the same button sits on /sticks, /zaalsticks, in an
 * article and in search results. Since 2026-12-01 every product card says `card_chips`, so the partner
 * reports lost the page. (decision log 2026-12-06)
 */
const GENERIC_PLACEMENTS: readonly string[] = ['card_chips'];

/**
 * The sub-ID that goes into the partner link (bol.com `subid`, TradeTracker reference, Awin `clickref`,
 * Daisycon `ws`, Odyssey `utm_content`). A generic placement gets the page in front of it,
 * `zaalsticks_card_chips`; every other placement already names its page and stays as it was, so the
 * reports of those places stay comparable. Only lowercase letters and underscores, at most 40
 * characters, like the values that were already in use; TradeTracker links turn "_" into "-".
 * Without a known page nothing changes.
 */
export function affiliateSubId(placement: string, page: string | null | undefined): string {
  if (!page || page === 'overig' || !GENERIC_PLACEMENTS.includes(placement)) return placement;
  const subId = `${page}_${placement}`;
  return subId.length <= 40 ? subId : placement;
}

/**
 * bol.com Partnerprogramma site ID of jouwhockeystick.nl. Not a secret — it is
 * part of every partner link. Can be overridden per environment (e.g. a test
 * site) with NEXT_PUBLIC_BOL_PARTNER_SITE_ID.
 */
export const BOL_PARTNER_SITE_ID =
  process.env.NEXT_PUBLIC_BOL_PARTNER_SITE_ID ?? '1547833';

/**
 * Wraps a bol.com URL in a Partnerprogramma tracking link (text-link format:
 * partner.bol.com/click/click?t=url&s=…&url=…&f=TXL&subid=…&name=…).
 * The tracking link is the only source of truth for attribution; nothing
 * about commission is assumed or shown in the UI.
 */
export function bolPartnerUrl(
  targetUrl: string,
  { subid, name }: { subid: string; name: string },
): string {
  if (!BOL_PARTNER_SITE_ID) {
    return targetUrl;
  }
  const params = new URLSearchParams({
    t: 'url',
    s: BOL_PARTNER_SITE_ID,
    url: targetUrl,
    f: 'TXL',
    subid,
    name,
  });
  return `https://partner.bol.com/click/click?${params.toString()}`;
}

/**
 * PassaSports affiliate programme via TradeTracker (campaign "Passasports.nl",
 * deeplinking and reference tracking). Not secrets — they are part of every
 * tracking link. Format taken from a link generated in the TradeTracker
 * dashboard on 2026-10-16:
 * passasports.nl/tt/passa-nl/?tt=<campaign>_<material>_<site>_<reference>&r=<path>
 */
export const PASSASPORTS_TRADETRACKER = {
  campaignId: '39608',
  materialId: '12',
  affiliateSiteId: '517408',
} as const;

/**
 * Wraps a PassaSports product URL in a TradeTracker direct-link. The
 * reference (where on our site the link sits) shows up in TradeTracker's
 * reports; it may not contain "_", the separator inside `tt`.
 */
export function passaSportsTrackingUrl(
  productUrl: string,
  reference: string,
): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (target.hostname !== 'www.passasports.nl') {
    return null;
  }
  const { campaignId, materialId, affiliateSiteId } = PASSASPORTS_TRADETRACKER;
  const params = new URLSearchParams({
    tt: [
      campaignId,
      materialId,
      affiliateSiteId,
      reference.replaceAll('_', '-'),
    ].join('_'),
    r: `${target.pathname}${target.search}`,
  });
  return `https://www.passasports.nl/tt/passa-nl/?${params.toString()}`;
}

/**
 * Plutosport NL affiliate programme via Awin. Not secrets: both IDs are part
 * of every tracking link.
 */
export const PLUTOSPORT_AWIN = {
  advertiserId: '8342',
  publisherId: '3132918',
} as const;

/** Product pages only: no search, category or other pages, no query string. */
export function isPlutosportProductPage(url: URL): boolean {
  return (
    /^(www\.)?plutosport\.nl$/i.test(url.hostname) &&
    url.protocol === 'https:' &&
    url.search === '' &&
    url.pathname.length > 1 &&
    !/^\/(catalogsearch|zoeken|search|klantenservice|checkout|customer)(\/|$)/i.test(url.pathname)
  );
}

/**
 * Wraps a Plutosport product page in an Awin deep link (cread.php). The
 * place on our site goes in `clickref`, which Awin documents for cread.php
 * links and reports back per click. We do not use the feed's pclick.php link:
 * Awin's documentation does not say that clickref works there (decision log
 * 2026-10-27). Awin does not accept "&", "#" or "+" in a clickref.
 */
export function plutosportTrackingUrl(
  productUrl: string,
  placement: string,
): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (!isPlutosportProductPage(target)) {
    return null;
  }
  const params = new URLSearchParams({
    awinmid: PLUTOSPORT_AWIN.advertiserId,
    awinaffid: PLUTOSPORT_AWIN.publisherId,
    clickref: placement.replace(/[&#+]/g, '-'),
    ued: target.toString(),
  });
  return `https://www.awin1.com/cread.php?${params.toString()}`;
}

/**
 * HockeyCity affiliate programme via TradeTracker (campaign 27931, approved
 * 2026-11-03). Not secrets: they are part of every tracking link. Format taken
 * from the links in HockeyCity's TradeTracker product feed (material = the
 * feed, 1633756) on 2026-11-03:
 * hockeycity.nl/tracking/tradetracker/redirect/?tt=<campaign>_<material>_<site>_<reference>&r=<url>
 */
export const HOCKEYCITY_TRADETRACKER = {
  campaignId: '27931',
  materialId: '1633756',
  affiliateSiteId: '517408',
} as const;

const HOCKEYCITY_HOST = 'www.hockeycity.nl';

/** Product pages only (they end in .html), no query: never a search or category page. */
export function isHockeyCityProductPage(url: URL): boolean {
  return (
    url.hostname === HOCKEYCITY_HOST &&
    url.protocol === 'https:' &&
    url.search === '' &&
    /^\/[a-z0-9-]+\.html$/i.test(url.pathname)
  );
}

/**
 * Wraps a HockeyCity product page in a TradeTracker direct link, like
 * PassaHockey's: the reference (where on our site the link sits) shows up in
 * TradeTracker's reports and may not contain "_", the separator inside `tt`.
 */
export function hockeyCityTrackingUrl(
  productUrl: string,
  reference: string,
): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (!isHockeyCityProductPage(target)) {
    return null;
  }
  const { campaignId, materialId, affiliateSiteId } = HOCKEYCITY_TRADETRACKER;
  const params = new URLSearchParams({
    tt: [
      campaignId,
      materialId,
      affiliateSiteId,
      reference.replaceAll('_', '-'),
    ].join('_'),
    r: target.toString(),
  });
  return `https://${HOCKEYCITY_HOST}/tracking/tradetracker/redirect/?${params.toString()}`;
}

/**
 * Daka affiliate programme via Daisycon (programme 7290, media 441384,
 * approved; decision log 2026-11-04). Not secrets: they are part of every
 * tracking link. Format taken from the links in Daka's Daisycon product feed
 * on 2026-11-04, without the feed's per-product `pid`:
 * partner.daka.nl/c/?si=<programme>&li=<link>&wi=<media>&ws=<sub id>&dl=<path>
 */
export const DAKA_DAISYCON = {
  programId: '7290',
  linkId: '1765148',
  mediaId: '441384',
} as const;

const DAKA_HOST = 'www.daka.nl';

/** Product pages only (/p/<slug>), no query: never a search or category page. */
export function isDakaProductPage(url: URL): boolean {
  return (
    url.hostname === DAKA_HOST &&
    url.protocol === 'https:' &&
    url.search === '' &&
    /^\/p\/[a-z0-9_-]+$/i.test(url.pathname)
  );
}

/**
 * Wraps a Daka product page in a Daisycon deeplink: `ws` (the sub id) says
 * where on our site the link sits, like the placement at the other shops;
 * `dl` is the page path without the leading slash, as in the feed.
 */
export function dakaTrackingUrl(productUrl: string, placement: string): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (!isDakaProductPage(target)) return null;
  const { programId, linkId, mediaId } = DAKA_DAISYCON;
  const params = new URLSearchParams({
    si: programId,
    li: linkId,
    wi: mediaId,
    ws: placement,
    dl: target.pathname.slice(1),
  });
  return `https://partner.daka.nl/c/?${params.toString()}`;
}

/**
 * Decathlon affiliate programme via Odyssey Partnerships (advertiser Decathlon NL, contract
 * 1318, active since 2026-11-26; decision log 2026-11-26). Not secrets: they are part of every
 * link. Odyssey tracks with UTM tags on the shop's own product page, as the URL Builder of the
 * dashboard and the product feed show on 2026-11-26:
 * decathlon.nl/p/<slug>/<id>/<variant>?utm_source=Odyssey_Partnerships&utm_medium=affiliate&utm_campaign=<campaign>
 * We add `utm_content` with the place on our site, like the sub-ID at the other shops.
 */
export const DECATHLON_ODYSSEY = {
  source: 'Odyssey_Partnerships',
  medium: 'affiliate',
  /** The campaign number of our account in every link of the feed (the URL Builder fills it in). */
  campaign: '2715',
  contractId: '1318',
} as const;

const DECATHLON_HOST = 'www.decathlon.nl';

/** Product pages only (/p/<slug>/<id>[/<variant>]), no query: never a search or category page. */
export function isDecathlonProductPage(url: URL): boolean {
  return (
    url.hostname === DECATHLON_HOST &&
    url.protocol === 'https:' &&
    url.search === '' &&
    /^\/p\/[a-z0-9-]+\/[a-z0-9]+(\/[a-z0-9]+)?$/i.test(url.pathname)
  );
}

/**
 * Adds the Odyssey UTM tags to a Decathlon product page. `utm_content` says where on our site the
 * link sits; the other three are the ones the URL Builder writes. Only product pages.
 */
export function decathlonTrackingUrl(productUrl: string, placement: string): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (!isDecathlonProductPage(target)) return null;
  const { source, medium, campaign } = DECATHLON_ODYSSEY;
  const params = new URLSearchParams({
    utm_source: source,
    utm_medium: medium,
    utm_campaign: campaign,
    utm_content: placement,
  });
  return `${target.origin}${target.pathname}?${params.toString()}`;
}

/**
 * Jumbo Sports (Jumbo Golf & Hockey) affiliate programme via Daisycon (programme 3672, media
 * 441384, approved 2026-12-01; decision log 2026-12-01). Not secrets: they are part of every
 * tracking link. Format taken from the links in the shop's Daisycon product feed on 2026-12-01,
 * without the feed's per-product `pid` and its `channable` query:
 * ds1.nl/c/?si=<programme>&li=<link>&wi=<media>&ws=<sub id>&dl=<path>
 */
export const JUMBO_DAISYCON = {
  programId: '3672',
  linkId: '1483374',
  mediaId: '441384',
} as const;

const JUMBO_HOST = 'www.jumbosports.com';

/** Product pages only (/<name>-<ten-digit article number>), no query: never a search or category page. */
export function isJumboProductPage(url: URL): boolean {
  return (
    url.hostname === JUMBO_HOST &&
    url.protocol === 'https:' &&
    url.search === '' &&
    /^\/[a-z0-9-]+-\d{10}$/.test(url.pathname)
  );
}

/**
 * Wraps a Jumbo Sports product page in a Daisycon deeplink: `ws` (the sub id) says where on our
 * site the link sits, like the placement at the other shops; `dl` is the page path without the
 * leading slash, as in the feed.
 */
export function jumboTrackingUrl(productUrl: string, placement: string): string | null {
  let target: URL;
  try {
    target = new URL(productUrl);
  } catch {
    return null;
  }
  if (!isJumboProductPage(target)) return null;
  const { programId, linkId, mediaId } = JUMBO_DAISYCON;
  const params = new URLSearchParams({
    si: programId,
    li: linkId,
    wi: mediaId,
    ws: placement,
    dl: target.pathname.slice(1),
  });
  return `https://ds1.nl/c/?${params.toString()}`;
}

/** The link to a shop's own action or sale page: tracked, or plain while affiliate links are off. */
export function shopPageUrl(retailer: RetailerId, pageUrl: string, placement: RetailerPlacement): string | null {
  return shopLink(shopPageTrackingUrl(retailer, pageUrl, placement), pageUrl);
}

/**
 * A tracked link to a shop's own action or sale page (not a product), for the
 * shop overview on /black-friday-hockey (decision log 2026-11-10). Same link
 * formats and IDs as the product links above, only the page check is the
 * shop's domain instead of a product page. Returns null for any other host,
 * so a typo in the campaign config never becomes an untracked or foreign link.
 */
export function shopPageTrackingUrl(
  retailer: RetailerId,
  pageUrl: string,
  placement: RetailerPlacement,
): string | null {
  let target: URL;
  try {
    target = new URL(pageUrl);
  } catch {
    return null;
  }
  if (target.protocol !== 'https:') return null;
  const host = target.hostname;
  switch (retailer) {
    case 'bolcom':
      return host === 'www.bol.com'
        ? bolPartnerUrl(target.toString(), { subid: placement, name: 'Actiepagina' })
        : null;
    case 'passasports':
      return passaSportsTrackingUrl(target.toString(), placement);
    case 'plutosport': {
      if (!/^(www\.)?plutosport\.nl$/i.test(host)) return null;
      const params = new URLSearchParams({
        awinmid: PLUTOSPORT_AWIN.advertiserId,
        awinaffid: PLUTOSPORT_AWIN.publisherId,
        clickref: placement,
        ued: target.toString(),
      });
      return `https://www.awin1.com/cread.php?${params.toString()}`;
    }
    case 'hockeycity': {
      if (host !== HOCKEYCITY_HOST) return null;
      const { campaignId, materialId, affiliateSiteId } = HOCKEYCITY_TRADETRACKER;
      const params = new URLSearchParams({
        // The reference may not contain "_", the separator inside `tt`, as in hockeyCityTrackingUrl.
        tt: [campaignId, materialId, affiliateSiteId, placement.replaceAll('_', '-')].join('_'),
        r: target.toString(),
      });
      return `https://${HOCKEYCITY_HOST}/tracking/tradetracker/redirect/?${params.toString()}`;
    }
    case 'daka': {
      if (host !== DAKA_HOST) return null;
      const { programId, linkId, mediaId } = DAKA_DAISYCON;
      const params = new URLSearchParams({
        si: programId,
        li: linkId,
        wi: mediaId,
        ws: placement,
        dl: `${target.pathname.slice(1)}${target.search}`,
      });
      return `https://partner.daka.nl/c/?${params.toString()}`;
    }
    case 'decathlon': {
      if (host !== DECATHLON_HOST) return null;
      const { source, medium, campaign } = DECATHLON_ODYSSEY;
      const params = new URLSearchParams({ utm_source: source, utm_medium: medium, utm_campaign: campaign, utm_content: placement });
      // The page's own query is dropped: the feed's links carry only the UTM tags.
      return `${target.origin}${target.pathname}?${params.toString()}`;
    }
    case 'jumbosports': {
      if (host !== JUMBO_HOST) return null;
      const { programId, linkId, mediaId } = JUMBO_DAISYCON;
      const params = new URLSearchParams({
        si: programId,
        li: linkId,
        wi: mediaId,
        ws: placement,
        dl: `${target.pathname.slice(1)}${target.search}`,
      });
      return `https://ds1.nl/c/?${params.toString()}`;
    }
  }
}

/**
 * Shipping for one stick, from the shop's public delivery terms, until a feed
 * states it (docs/spec/prijsvergelijking.md §7.1). The first tier whose
 * bound the price stays under applies; `costEur: null` means unknown, and the
 * site then says so. Always the cheapest standard option (a pick-up point
 * where the shop has one), the same for every shop.
 */
export type ShippingTerms = {
  tiers: readonly {
    /** Applies while the order value is below this (or up to and including it, with `inclusive`); null = no upper bound. */
    belowEur: number | null;
    inclusive?: boolean;
    costEur: number | null;
  }[];
  sourceUrl: string;
  checkedAt: string;
  note: string;
};

/** Plutosport has no delivery_cost in its Awin feed. */
export const PLUTOSPORT_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 75, costEur: 6.95 },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://www.plutosport.nl/bezorgen-afhalen',
  checkedAt: '2026-10-26',
  note: "Laagste tarief in Nederland (bezorgen bij een DHL ServicePoint), gratis vanaf €75; overdag thuisbezorgen kost €7,95, 's avonds €8,95.",
};

/** "Boven de €79" is free, so €79 itself still pays €3,95. */
export const PASSASPORTS_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 25, costEur: 5.95 },
    { belowEur: 79, inclusive: true, costEur: 3.95 },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://www.passasports.nl/faq-verzenden-bezorgen',
  checkedAt: '2026-10-27',
  note: 'Afhalen bij een DHL ServicePoint: €5,95 onder €25, €3,95 tot en met €79, gratis daarboven; thuisbezorgen kost €1 extra.',
};

/**
 * From €25 bol.com charges nothing; below that it depends on the seller
 * (€2,99 when bol.com ships, nothing when a partner ships), so unknown.
 */
export const BOL_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 25, costEur: null },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://www.bol.com/nl/nl/klantenservice/a/5711226101301248/bezorgopties-en-kosten',
  checkedAt: '2026-10-27',
  note: 'Geen verzendkosten vanaf €25; daaronder €2,99 als bol.com verstuurt en niets als een partner verstuurt.',
};

/**
 * The FAQ says €5 and free above €75; the banner on every page and the cart
 * say free from €100. We take the cart's €100, so a total is never too low
 * (decision log 2026-11-03).
 */
export const HOCKEYCITY_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 100, costEur: 5 },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://www.hockeycity.nl/service/',
  checkedAt: '2026-11-03',
  note: 'Verzending in Nederland €5, gratis vanaf €100 (volgens de winkelmand en de banner; de FAQ noemt gratis boven €75). Geen afhaalpunt genoemd.',
};

/**
 * daka.nl refused automated reading on 2026-11-04 (HTTP 429), so not the shop's
 * page itself: Daisycon's campaign page says free shipping from €50, and the
 * feed's own `price_shipping` agrees (every item from €50 ships free; below
 * €50 €4,95, some items free). We take €4,95 below €50, so a total is never
 * too low (decision log 2026-11-04). To confirm on daka.nl by the owner.
 */
export const DAKA_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 50, costEur: 4.95 },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://daisycon.com/campaigns/7290-daka-nl',
  checkedAt: '2026-11-04',
  note: 'Bezorging via PostNL: €4,95 onder €50, gratis vanaf €50 (campagnepagina van Daisycon en de productfeed van Daka; daka.nl zelf was niet te lezen).',
};

/**
 * Decathlon (decision log 2026-11-26). The shop's own page on shipping costs was not readable for us
 * (HTTP 403). What we know: the product feed says €3,95 on every hockey item, and the product page
 * (seen by the owner on 2026-11-26) says free shipping for Members from €60 and free returns. We do
 * not assume a Member, so €3,95 always: a total is never too low. To confirm on decathlon.nl.
 */
export const DECATHLON_SHIPPING: ShippingTerms = {
  tiers: [{ belowEur: null, costEur: 3.95 }],
  sourceUrl: 'https://help.decathlon.nl/hc/nl/articles/27583116226716-Wat-zijn-de-verzendkosten-van-mijn-bestelling',
  checkedAt: '2026-11-26',
  note: 'Verzending €3,95 (productfeed van Decathlon); gratis voor Members vanaf €60 en gratis retourneren, volgens de productpagina. De verzendpagina van Decathlon was niet te lezen.',
};

/** "Tot en met €40" pays €4,99, above that free; the shop's page and its feed agree (2026-12-01). */
export const JUMBO_SHIPPING: ShippingTerms = {
  tiers: [
    { belowEur: 40, inclusive: true, costEur: 4.99 },
    { belowEur: null, costEur: 0 },
  ],
  sourceUrl: 'https://www.jumbosports.com/verzenden-en-levertijd',
  checkedAt: '2026-12-01',
  note: 'Bezorging via PostNL: €4,99 tot en met €40, gratis daarboven (Nederland, België en Duitsland).',
};

export const SHIPPING: Record<RetailerId, ShippingTerms> = {
  bolcom: BOL_SHIPPING,
  passasports: PASSASPORTS_SHIPPING,
  plutosport: PLUTOSPORT_SHIPPING,
  hockeycity: HOCKEYCITY_SHIPPING,
  daka: DAKA_SHIPPING,
  decathlon: DECATHLON_SHIPPING,
  jumbosports: JUMBO_SHIPPING,
};

/**
 * The names of all partner shops, alphabetical and case-insensitive: the one order every strip and list of
 * names uses (decision log 2026-12-01). Read from RETAILERS, so a new shop appears everywhere at once.
 */
export const retailerNames = (): string[] =>
  Object.values(RETAILERS)
    .map((retailer) => retailer.label)
    .sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' }));

/** Shipping for an order of one item at this price; null when unknown. */
export function shippingCostEur(terms: ShippingTerms, priceEur: number): number | null {
  for (const tier of terms.tiers) {
    if (tier.belowEur === null) return tier.costEur;
    if (tier.inclusive ? priceEur <= tier.belowEur : priceEur < tier.belowEur) return tier.costEur;
  }
  return null;
}

export type Retailer = {
  id: RetailerId;
  label: string;
  /** Returns null when this retailer has no verified link for the given brand. */
  getUrl: (params: {
    productName: string;
    /** Stick or shoe brand (shoe brands are not in the stick Brand list). */
    brand: string;
    /** The sub-ID of the partner link: a placement, or page and placement (affiliateSubId). */
    placement: string;
    /** Direct product page at this retailer; without it the link is a search. */
    productUrl?: string;
  }) => string | null;
};

/**
 * What a button links to: the tracking link, or the plain page while affiliate links are off
 * (affiliateSwitch.ts). The tracking link is built either way, so its checks (the shop's own domain,
 * a product page) also guard the plain link: null stays null.
 */
function shopLink(trackingUrl: string | null, plainUrl: string): string | null {
  if (trackingUrl === null) return null;
  return AFFILIATE_LINKS_ENABLED ? trackingUrl : plainUrl;
}

/** `rel` of a shop button. A plain link is not sponsored; it keeps nofollow, like a shop we cite (linkPolicy.ts). */
export const SHOP_LINK_REL = AFFILIATE_LINKS_ENABLED ? 'noopener noreferrer sponsored' : 'noopener noreferrer nofollow';

/** The network a click goes through, for the statistics; none while the links are plain. */
export function clickNetwork(retailer: RetailerId): RetailerNetwork | undefined {
  return AFFILIATE_LINKS_ENABLED ? RETAILER_NETWORK[retailer] : undefined;
}

export const RETAILERS: Record<RetailerId, Retailer> = {
  bolcom: {
    id: 'bolcom',
    label: 'bol.com',
    // Always appends "hockeystick" to the search text: a bare model name
    // (e.g. "JDH X93 Pro Bow") can otherwise match unrelated bol.com
    // products such as headphones, since bol.com's search matches on loose
    // word overlap.
    getUrl: ({ productName, placement, productUrl }) => {
      if (productUrl) {
        return shopLink(bolPartnerUrl(productUrl, { subid: placement, name: productName }), productUrl);
      }
      const params = new URLSearchParams({
        searchtext: `${productName} hockeystick`,
      });
      const searchUrl = `https://www.bol.com/nl/nl/s/?${params.toString()}`;
      return shopLink(bolPartnerUrl(searchUrl, { subid: placement, name: productName }), searchUrl);
    },
  },
  passasports: {
    id: 'passasports',
    label: 'PassaHockey',
    // Only direct product links: we never send people to a PassaSports search.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(passaSportsTrackingUrl(productUrl, placement), productUrl) : null,
  },
  plutosport: {
    id: 'plutosport',
    label: 'Plutosport',
    // Only direct product links, like PassaHockey: never a Plutosport search.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(plutosportTrackingUrl(productUrl, placement), productUrl) : null,
  },
  hockeycity: {
    id: 'hockeycity',
    label: 'HockeyCity',
    // Only direct product links, like PassaHockey: never a HockeyCity search.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(hockeyCityTrackingUrl(productUrl, placement), productUrl) : null,
  },
  daka: {
    id: 'daka',
    label: 'Daka',
    // Only direct product links: never a Daka search.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(dakaTrackingUrl(productUrl, placement), productUrl) : null,
  },
  decathlon: {
    id: 'decathlon',
    label: 'Decathlon',
    // Only direct product links: never a Decathlon search.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(decathlonTrackingUrl(productUrl, placement), productUrl) : null,
  },
  jumbosports: {
    id: 'jumbosports',
    label: 'Jumbo Sports',
    // Only direct product links: never a search on the shop's site.
    getUrl: ({ placement, productUrl }) =>
      productUrl ? shopLink(jumboTrackingUrl(productUrl, placement), productUrl) : null,
  },
};
