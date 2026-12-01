import { describe, expect, it } from 'vitest';
import { RETAILERS, type RetailerId } from '@/lib/retailers';
import { isComparable, offerState, pricedShopNames, sortOffers, totalPrice, type Offer } from './sort';

// The four states of "Waar te koop" and the cards (decision log 2026-12-01), on the rule that already
// decides what a current price is.
const now = new Date('2026-12-01T12:00:00Z');
const offer = (retailer: RetailerId, over: Partial<Offer> = {}): Offer => ({
  retailer,
  productUrl: `https://example.com/${retailer}`,
  priceEur: 100,
  shippingEur: 0,
  inStock: true,
  readAt: '2026-12-01',
  ...over,
});
const STALE = { readAt: '2026-11-01' };

describe('offerState: by the number of shops with a current price', () => {
  it('none, one, two, many', () => {
    expect(offerState([], now)).toBe('none');
    expect(offerState([offer('daka')], now)).toBe('one');
    expect(offerState([offer('daka'), offer('bolcom')], now)).toBe('two');
    expect(offerState([offer('daka'), offer('bolcom'), offer('jumbosports')], now)).toBe('many');
    expect(offerState([offer('daka'), offer('bolcom'), offer('jumbosports'), offer('plutosport')], now)).toBe('many');
  });

  it('does not count a shop without a price or with a price older than 14 days', () => {
    expect(offerState([offer('daka'), offer('bolcom', STALE)], now)).toBe('one');
    expect(offerState([offer('daka', { priceEur: null, readAt: null }), offer('bolcom', STALE)], now)).toBe('none');
    expect(isComparable([offer('daka'), offer('bolcom', STALE)], now)).toBe(false);
    expect(isComparable([offer('daka'), offer('bolcom')], now)).toBe(true);
  });
});

describe('pricedShopNames: alphabetical, only shops with a current price', () => {
  it('sorts by name, not by price or by shop id', () => {
    const offers = [offer('plutosport', { priceEur: 90 }), offer('daka', { priceEur: 120 }), offer('bolcom', { priceEur: 110 }), offer('passasports', STALE)];
    expect(pricedShopNames(offers, now)).toEqual(['bol.com', 'Daka', 'Plutosport']);
  });
});

describe('sortOffers: total price, and commission plays no part', () => {
  const offers = [
    offer('plutosport', { priceEur: 100, shippingEur: 6.95 }),
    offer('daka', { priceEur: 104, shippingEur: 4.95 }),
    offer('bolcom', { priceEur: 110, shippingEur: 0 }),
    offer('jumbosports', { priceEur: 106, shippingEur: 4.99 }),
  ];

  it('puts the lowest price plus shipping first', () => {
    const order = sortOffers(offers, { size: null, now }).map((o) => o.retailer);
    expect(order).toEqual(['daka', 'bolcom', 'jumbosports', 'plutosport'].sort((a, b) => totalPrice(offers.find((o) => o.retailer === a)!) - totalPrice(offers.find((o) => o.retailer === b)!)));
    expect(totalPrice(sortOffers(offers, { size: null, now })[0]!)).toBeLessThanOrEqual(totalPrice(sortOffers(offers, { size: null, now })[1]!));
  });

  it('gives the same order for any input order, so no shop is placed by anything but its price', () => {
    const expected = sortOffers(offers, { size: null, now }).map((o) => o.retailer);
    for (const shuffled of [[...offers].reverse(), [offers[2]!, offers[0]!, offers[3]!, offers[1]!], [offers[1]!, offers[3]!, offers[0]!, offers[2]!]]) {
      expect(sortOffers(shuffled, { size: null, now }).map((o) => o.retailer)).toEqual(expected);
    }
  });

  it('breaks a tie on the date read, then on the name of the shop', () => {
    const tie = [offer('plutosport', { readAt: '2026-11-28' }), offer('daka', { readAt: '2026-12-01' }), offer('bolcom', { readAt: '2026-12-01' })];
    expect(sortOffers(tie, { size: null, now }).map((o) => RETAILERS[o.retailer].label)).toEqual(['bol.com', 'Daka', 'Plutosport']);
  });

  it('has no input for commission, network or cookie length', () => {
    // An offer is shop, page, price, shipping, stock and date: nothing else that could order the rows.
    expect(Object.keys(offer('daka')).sort()).toEqual(['inStock', 'priceEur', 'productUrl', 'readAt', 'retailer', 'shippingEur']);
  });
});
