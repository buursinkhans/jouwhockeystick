/**
 * Order and freshness of shop offers, without any price data, so the size
 * choice in the browser can re-sort without loading the catalog
 * (docs/spec/prijsvergelijking.md §2).
 */
import { RETAILERS, type RetailerId } from '@/lib/retailers';

export type Offer = {
  retailer: RetailerId;
  /** Shop's product page; the tracking link is built in src/lib/retailers.ts. */
  productUrl: string;
  /** Current feed price incl. btw; null when the feed gave none. */
  priceEur: number | null;
  /** Shipping for one stick from the shop's public terms; null = unknown. */
  shippingEur: number | null;
  inStock: boolean;
  /** Lengths in inches in stock, when the feed says; absent = unknown. */
  lengths?: readonly number[];
  /** YYYY-MM-DD the price was read; null without a price. */
  readAt: string | null;
};

/**
 * The offers of every stick in one advice, by product slug. The server looks
 * them up (offersForAdvice), so the feeds never ship to the browser.
 */
export type AdviceOffers = Readonly<Record<string, readonly Offer[]>>;

/** Older prices lose their amount: only the button stays (rule 5 of the spec). */
export const MAX_PRICE_AGE_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

/** A price we may show: read at most MAX_PRICE_AGE_DAYS before `now`. */
export function isPriceFresh(offer: Offer, now: Date): boolean {
  if (offer.priceEur === null || !offer.readAt) return false;
  return isReadDateFresh(offer.readAt, now);
}

/** The date rule of isPriceFresh on its own (YYYY-MM-DD), also for the daily publishing check. */
export function isReadDateFresh(readAt: string, now: Date): boolean {
  // Whole calendar days: read on the 13th is still current on the 27th.
  const today = Date.parse(now.toISOString().slice(0, 10));
  const age = (today - Date.parse(readAt)) / DAY_MS;
  return age >= -1 && age <= MAX_PRICE_AGE_DAYS;
}

/**
 * The date to judge freshness by in the browser (code review 2026-11-08).
 * Stick pages are static: the server rendered them with the build date. After
 * mount the browser's own date takes over when it is later, so a price that
 * has passed 14 days since the build loses its amount and its badge. A
 * browser clock behind the build date is ignored: it could only show more.
 */
export function freshnessNow(serverIso: string, browserMs: number): Date {
  const server = Date.parse(serverIso);
  return new Date(Number.isFinite(server) && browserMs <= server ? server : browserMs);
}

/** Price plus shipping; unknown shipping counts as 0 here and says so on the page. */
export const totalPrice = (offer: Offer) => (offer.priceEur ?? 0) + (offer.shippingEur ?? 0);

/** True when the shop has this length, or when the feed does not say which lengths it has. */
export function hasLength(offer: Offer, size: number | null): boolean {
  if (size === null || !offer.lengths) return true;
  return offer.lengths.some((length) => Math.abs(length - size) < 0.01);
}

/**
 * The order of "Waar te koop" (spec §2 rule 1):
 * 1. shops with a current price that have the chosen length, by total price;
 * 2. shops with a current price without that length (or out of stock);
 * 3. shops without a price or with a price older than 14 days.
 * Same total: the price read most recently first, then by name. Never by
 * commission, network or cookie length.
 */
export function sortOffers(offers: readonly Offer[], { size, now }: { size: number | null; now: Date }): Offer[] {
  const group = (o: Offer) => (!isPriceFresh(o, now) ? 2 : o.inStock && hasLength(o, size) ? 0 : 1);
  return [...offers].sort(
    (a, b) =>
      group(a) - group(b) ||
      (group(a) < 2 ? totalPrice(a) - totalPrice(b) : 0) ||
      (b.readAt ?? '').localeCompare(a.readAt ?? '') ||
      RETAILERS[a.retailer].label.localeCompare(RETAILERS[b.retailer].label),
  );
}

/**
 * The one "Laagste prijs" rule (owner, 2026-11-09), for the badge in "Waar te
 * koop" and the label on a card alike: the first of the comparable offers
 * (current price, in stock, sorted) has known shipping and a total strictly
 * lower than every other comparable offer. One shop, unknown shipping on the
 * first, or any tie: no "Laagste prijs". Price only, never fee.
 */
export function isStrictlyLowest(comparable: readonly Offer[]): boolean {
  const [top, ...rest] = comparable;
  if (!top || top.shippingEur === null || rest.length === 0) return false;
  return rest.every((o) => totalPrice(top) < totalPrice(o));
}

/** The offers a visitor can compare: a current price, in stock, in the chosen length. The set the "Laagste totaalprijs" rule looks at. */
export const comparableOffers = (offers: readonly Offer[], { size, now }: { size: number | null; now: Date }): Offer[] =>
  offers.filter((o) => isPriceFresh(o, now) && o.inStock && hasLength(o, size));

/**
 * Where one offer stands among the comparable ones, in four states the statistics must keep apart
 * (decision log 2026-12-06):
 * - 'lowest': provably the strictly lowest total (the rule of the "Laagste totaalprijs" badge);
 * - 'tied': another shop has exactly the same lowest total;
 * - 'not_lowest': provably not the lowest, a shop with a known shipping has a lower total;
 * - 'unknown': cannot be said: not one of the comparable offers, its own shipping unknown, nothing to
 *   compare with, or a shop with unknown shipping whose total may or may not be lower.
 * A shop with unknown shipping counts with its price only (a lower bound), so it can never make
 * another offer look cheaper than it provably is.
 */
export type LowestStanding = 'lowest' | 'tied' | 'not_lowest' | 'unknown';

const inCents = (euro: number) => Math.round(euro * 100);

export function lowestStanding(comparable: readonly Offer[], offer: Offer): LowestStanding {
  if (!comparable.includes(offer) || offer.shippingEur === null) return 'unknown';
  const others = comparable.filter((o) => o !== offer);
  if (others.length === 0) return 'unknown';
  const mine = inCents(totalPrice(offer));
  const exact = others.filter((o) => o.shippingEur !== null);
  if (exact.some((o) => inCents(totalPrice(o)) < mine)) return 'not_lowest';
  if (others.every((o) => inCents(totalPrice(o)) > mine)) return 'lowest';
  const mayBeLower = others.some((o) => o.shippingEur === null && inCents(totalPrice(o)) <= mine);
  if (!mayBeLower && exact.some((o) => inCents(totalPrice(o)) === mine)) return 'tied';
  return 'unknown';
}

/** Whether the top row of a sorted list gets the "Laagste prijs" badge, in the chosen length (isStrictlyLowest). */
export function hasLowestBadge(sorted: readonly Offer[], { size, now }: { size: number | null; now: Date }): boolean {
  const comparable = sorted.filter((o) => isPriceFresh(o, now) && o.inStock && hasLength(o, size));
  return comparable[0] !== undefined && comparable[0] === sorted[0] && isStrictlyLowest(comparable);
}

/** Lowest total of the shops with a current price (in this length when given); null when none. */
export function lowestTotal(offers: readonly Offer[], { size, now }: { size: number | null; now: Date }): number | null {
  const totals = offers.filter((o) => isPriceFresh(o, now) && o.inStock && hasLength(o, size)).map(totalPrice);
  return totals.length ? Math.min(...totals) : null;
}

/** What the feeds say about one length across the shops (UX phase 4, 2026-11-08). */
export type SizeStock = {
  /** Shops with a current price that list this length in stock. */
  inSize: number;
  /** Shops with a current price in stock whose feed gives no lengths. */
  unknown: number;
  /** Shops with a current price in stock (any length). */
  stocked: number;
  /** All shops in the block. */
  total: number;
  /** Read dates of the shops counted in `inSize`. */
  readAt: string[];
};

/**
 * Stock in the advised length, only from feeds read at most 14 days ago: an
 * older feed says nothing about today. Never a delivery promise; the shop
 * confirms stock after the click.
 */
export function sizeStock(offers: readonly Offer[], { size, now }: { size: number; now: Date }): SizeStock {
  const stocked = offers.filter((o) => isPriceFresh(o, now) && o.inStock);
  const inSize = stocked.filter((o) => o.lengths && hasLength(o, size));
  return {
    inSize: inSize.length,
    unknown: stocked.filter((o) => !o.lengths).length,
    stocked: stocked.length,
    total: offers.length,
    readAt: inSize.flatMap((o) => (o.readAt ? [o.readAt] : [])),
  };
}

/**
 * The price on a product card and the price the /zaalsticks filters use, so
 * both always agree (2026-11-09): the lowest current total of the shops in
 * stock, else the indicative price. "Laagste prijs" with the same rule as
 * the badge (isStrictlyLowest); otherwise "Prijs".
 */
export type CardPrice =
  | { kind: 'shop'; offer: Offer; totalEur: number; lowest: boolean }
  | { kind: 'indicative'; totalEur: number | null };

export function cardPrice(offers: readonly Offer[], indicativeEur: number | null, now: Date): CardPrice {
  const sorted = sortOffers(offers, { size: null, now });
  const current = sorted.filter((o) => isPriceFresh(o, now) && o.inStock);
  const [first] = current;
  if (!first) return { kind: 'indicative', totalEur: indicativeEur };
  return { kind: 'shop', offer: first, totalEur: totalPrice(first), lowest: isStrictlyLowest(current) };
}

/** The shops with a current price (read at most MAX_PRICE_AGE_DAYS ago): the ones a visitor can compare. */
export const pricedOffers = (offers: readonly Offer[], now: Date): Offer[] => offers.filter((o) => isPriceFresh(o, now));

/**
 * What "Waar te koop" and the card can honestly say about one stick (decision log 2026-12-01),
 * by the number of shops with a current price: 'many' (3 or more) and 'two' are compared, 'one'
 * has nothing to compare with, 'none' has shops without a current price, or no shop at all.
 */
export type OfferState = 'many' | 'two' | 'one' | 'none';

export function offerState(offers: readonly Offer[], now: Date): OfferState {
  const count = pricedOffers(offers, now).length;
  return count >= 3 ? 'many' : count === 2 ? 'two' : count === 1 ? 'one' : 'none';
}

/** The names of the shops with a current price, alphabetical: never in an order that suggests a preference. */
export function pricedShopNames(offers: readonly Offer[], now: Date): string[] {
  return pricedOffers(offers, now)
    .map((o) => RETAILERS[o.retailer].label)
    .sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' }));
}

/** True when the stick can be compared: at least two shops with a current price. */
export const isComparable = (offers: readonly Offer[], now: Date): boolean => pricedOffers(offers, now).length >= 2;
