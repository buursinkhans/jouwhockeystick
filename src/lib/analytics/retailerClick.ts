import type { LowestStanding, Offer } from '@/catalog/offers/sort';

/**
 * What a shop click reports besides the shop and the place (decision log 2026-12-06). Pure helpers,
 * shared by RetailerLink and ShopPromoLink, so the rules live in one place and are tested apart.
 */

/**
 * How the link was activated. 'pointer' = a left click, a touch or a click with Ctrl/Cmd (a new tab);
 * 'keyboard' = Enter on the focused link; 'aux' = the middle button. Opening the context menu, a long
 * press and "copy link" are not reported: the browser does not say whether the shop was opened.
 */
export type ClickType = 'pointer' | 'keyboard' | 'aux';

/** The click type of a click or auxclick, or null when it is no activation of the link (a right button, say). */
export function clickTypeOf(event: { type: string; button: number; detail: number }): ClickType | null {
  if (event.type === 'auxclick') return event.button === 1 ? 'aux' : null;
  if (event.button !== 0) return null;
  // A click made by Enter or Space has no click count; a mouse or touch click has at least one.
  return event.detail === 0 ? 'keyboard' : 'pointer';
}

/** The product behind the click. */
export type ClickProduct = {
  productSlug?: string;
  productType: 'stick' | 'schoen' | 'actie';
  /** Hand-checked by us (true) or imported from a shop feed (false). Absent for an action page. */
  checked?: boolean;
};

/**
 * What the visitor saw at this shop. Every property is absent when it was not shown or not known:
 * nothing here is false or zero by default.
 * - `shippingKnown` is a fact about what was shown: false = the amount on screen is the price only.
 * - `isStrictlyLowest` and `lowestTied`: see LowestStanding. true = provably the strictly lowest total;
 *   false = provably not the strictly lowest (with `lowestTied: true` when another shop has exactly the
 *   same lowest total); absent = unknown.
 */
export type ClickPrice = {
  priceEur?: number;
  /** Only when the shipping is known; free shipping is 0, unknown is absent. */
  shippingEur?: number;
  /** The amount the visitor saw: price plus shipping, or the price alone when `shippingKnown` is false. */
  totalShownEur?: number;
  shippingKnown?: boolean;
  isStrictlyLowest?: boolean;
  lowestTied?: true;
};

const cents = (value: number) => Math.round(value * 100) / 100;

/** The price facts of the offer as shown; nothing without a current price on screen. */
export function shownPrice(offer: Pick<Offer, 'priceEur' | 'shippingEur'>, { priceShown, standing }: { priceShown: boolean; standing: LowestStanding }): ClickPrice {
  if (!priceShown || offer.priceEur === null) return {};
  const shippingKnown = offer.shippingEur !== null;
  return {
    priceEur: cents(offer.priceEur),
    totalShownEur: cents(offer.priceEur + (offer.shippingEur ?? 0)),
    shippingKnown,
    ...(offer.shippingEur !== null && { shippingEur: cents(offer.shippingEur) }),
    ...(standing !== 'unknown' && { isStrictlyLowest: standing === 'lowest' }),
    ...(standing === 'tied' && { lowestTied: true as const }),
  };
}
