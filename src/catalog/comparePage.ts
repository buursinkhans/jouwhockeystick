import { RETAILERS, SHIPPING, type RetailerId, type ShippingTerms } from '@/lib/retailers';
import { isComparable, type Offer } from './offers/sort';
import type { Product } from './types';

/**
 * Everything /prijsvergelijker says with a number, a name or a date (decision log 2026-12-01, phase 2):
 * counted or read from data, never typed. A pure function, so a test can feed it a made-up catalog.
 * The page calls it with the real catalog, the real offers and the real date of the last feed read.
 */
export type ShopCard = {
  id: RetailerId;
  name: string;
  /** Sticks of our catalog this shop sells (it has a button), all kinds. */
  sticks: number;
  /** "onder €25: €5,95 · tot en met €79: €3,95 · daarboven: gratis"; unknown parts say "onbekend". */
  shipping: string;
  /** True when a part of the shipping is unknown. */
  shippingUnknown: boolean;
  /** The page the terms were read on, as text without a link (the page names no shop links). */
  source: string;
  /** YYYY-MM-DD */
  checkedAt: string;
};

export type ComparePageData = {
  shopCount: number;
  /** Alphabetical, case-insensitive. */
  shops: ShopCard[];
  /** Sticks with a current price at two or more shops (the same count as the bar of facts) and all sticks. */
  comparable: number;
  total: number;
  /** YYYY-MM-DD of the last feed read in the repository; null when the repository holds none. */
  updatedOn: string | null;
  /** Links made on brand and model although the shop's feed names no model year (Daka only, decision 2026-11-04). */
  yearlessLinks: number;
};

const euro = (amount: number) => (Number.isInteger(amount) ? `€${amount}` : `€${amount.toFixed(2).replace('.', ',')}`);

/** What a shipping tier costs, in words: gratis, an amount, or onbekend. */
const cost = (costEur: number | null) => (costEur === null ? 'onbekend' : costEur === 0 ? 'gratis' : euro(costEur));

/** The tiers of a shop's shipping terms as one line, from the same data the prices are sorted on. */
export function describeShipping(terms: ShippingTerms): { text: string; unknown: boolean } {
  const parts: string[] = [];
  let previous: { belowEur: number; inclusive: boolean } | null = null;
  for (const tier of terms.tiers) {
    const price = cost(tier.costEur);
    if (tier.belowEur === null) {
      parts.push(previous === null ? price : previous.inclusive ? `daarboven: ${price}` : `vanaf ${euro(previous.belowEur)}: ${price}`);
    } else {
      parts.push(tier.inclusive ? `tot en met ${euro(tier.belowEur)}: ${price}` : `onder ${euro(tier.belowEur)}: ${price}`);
      previous = { belowEur: tier.belowEur, inclusive: tier.inclusive === true };
    }
  }
  return { text: parts.join(' · '), unknown: terms.tiers.some((tier) => tier.costEur === null) };
}

/** "jumbosports.com/verzenden-en-levertijd": the page of the terms, as text. */
export function sourceText(url: string): string {
  try {
    const { hostname, pathname } = new URL(url);
    return `${hostname.replace(/^www\./, '')}${pathname === '/' ? '' : pathname.replace(/\/$/, '')}`;
  } catch {
    return url;
  }
}

export function buildComparePage({
  products,
  offersOf,
  now,
  updatedOn,
  yearlessLinks = 0,
  retailers = RETAILERS,
  shipping = SHIPPING,
}: {
  products: readonly Product[];
  offersOf: (product: Product) => readonly Offer[];
  now: Date;
  updatedOn: string | null;
  yearlessLinks?: number;
  retailers?: Record<RetailerId, { label: string }>;
  shipping?: Record<RetailerId, ShippingTerms>;
}): ComparePageData {
  const ids = Object.keys(retailers) as RetailerId[];
  const shops = ids
    .map((id): ShopCard => {
      const terms = shipping[id];
      const described = describeShipping(terms);
      return {
        id,
        name: retailers[id].label,
        sticks: products.filter((product) => offersOf(product).some((offer) => offer.retailer === id)).length,
        shipping: described.text,
        shippingUnknown: described.unknown,
        source: sourceText(terms.sourceUrl),
        checkedAt: terms.checkedAt,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }));
  return {
    shopCount: ids.length,
    shops,
    comparable: products.filter((product) => isComparable([...offersOf(product)], now)).length,
    total: products.length,
    updatedOn,
    yearlessLinks,
  };
}
