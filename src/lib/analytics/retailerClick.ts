import { lowestStanding, totalPrice, type LowestStanding, type Offer } from '@/catalog/offers/sort';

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
  /**
   * The amount on screen was the lowest (or the shared lowest) of the amounts the visitor could compare. This
   * is about what was shown: a shop with unknown shipping is shown with its price alone, so it can be the
   * lowest shown amount without being provably the lowest total (`isStrictlyLowest` then stays absent).
   */
  isLowestShown?: boolean;
};

const cents = (value: number) => Math.round(value * 100) / 100;

/** The price facts of the offer as shown; nothing without a current price on screen. */
export function shownPrice(
  offer: Pick<Offer, 'priceEur' | 'shippingEur'>,
  { priceShown, standing, lowestShown }: { priceShown: boolean; standing: LowestStanding; lowestShown?: boolean },
): ClickPrice {
  if (!priceShown || offer.priceEur === null) return {};
  const shippingKnown = offer.shippingEur !== null;
  return {
    priceEur: cents(offer.priceEur),
    totalShownEur: cents(offer.priceEur + (offer.shippingEur ?? 0)),
    shippingKnown,
    ...(offer.shippingEur !== null && { shippingEur: cents(offer.shippingEur) }),
    ...(standing !== 'unknown' && { isStrictlyLowest: standing === 'lowest' }),
    ...(standing === 'tied' && { lowestTied: true as const }),
    ...(lowestShown !== undefined && { isLowestShown: lowestShown }),
  };
}

const inCents = (euro: number) => Math.round(euro * 100);

/** Whether the amount shown for this offer is the lowest shown among the comparable ones (ties count); undefined when it is not one of them. */
export function isLowestShown(comparable: readonly Offer[], offer: Offer): boolean | undefined {
  if (!comparable.includes(offer)) return undefined;
  return inCents(totalPrice(offer)) <= Math.min(...comparable.map((o) => inCents(totalPrice(o))));
}

/**
 * The price facts of a click, from the offers the visitor could compare. The one place that decides what
 * a click says about the lowest price, for the rows of "Waar te koop" and for the product card, so the two
 * cannot differ: provably the lowest total, provably not, shared, or unknown (a missing shipping can
 * change the answer), next to whether the amount shown was the lowest shown.
 */
export function clickPriceFor(offer: Offer, comparable: readonly Offer[], priceShown: boolean): ClickPrice {
  return shownPrice(offer, { priceShown, standing: lowestStanding(comparable, offer), lowestShown: isLowestShown(comparable, offer) });
}
