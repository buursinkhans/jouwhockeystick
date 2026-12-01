import { describe, expect, it } from 'vitest';
import type { RetailerId, ShippingTerms } from '@/lib/retailers';
import { buildComparePage, describeShipping, sourceText } from './comparePage';
import type { Offer } from './offers/sort';
import type { Product } from './types';

// Every number and name on /prijsvergelijker comes from data: here from a made-up catalog (decision log 2026-12-01).
const now = new Date('2026-12-01T12:00:00Z');
const product = (slug: string) => ({ slug }) as unknown as Product;
const offer = (retailer: RetailerId, over: Partial<Offer> = {}): Offer => ({
  retailer,
  productUrl: `https://example.com/${retailer}`,
  priceEur: 100,
  shippingEur: 0,
  inStock: true,
  readAt: '2026-12-01',
  ...over,
});

const labels = { bolcom: 'Zeta', passasports: 'alfa', plutosport: 'Beta', hockeycity: 'Delta', daka: 'gamma', decathlon: 'Epsilon', jumbosports: 'Omega' };
const retailers = Object.fromEntries(Object.entries(labels).map(([id, label]) => [id, { label }])) as Record<RetailerId, { label: string }>;
const terms = (over: Partial<ShippingTerms> = {}): ShippingTerms => ({
  tiers: [{ belowEur: 50, costEur: 4.95 }, { belowEur: null, costEur: 0 }],
  sourceUrl: 'https://www.example.nl/verzenden/',
  checkedAt: '2026-11-04',
  note: '',
  ...over,
});
const shipping = Object.fromEntries(Object.keys(labels).map((id) => [id, terms()])) as Record<RetailerId, ShippingTerms>;

const OFFERS: Record<string, Offer[]> = {
  a: [offer('bolcom'), offer('daka'), offer('plutosport')],
  b: [offer('daka'), offer('bolcom', { readAt: '2026-10-01' })],
  c: [offer('daka')],
  d: [],
};
const catalog = ['a', 'b', 'c', 'd'].map(product);
const data = buildComparePage({ products: catalog, offersOf: (p) => OFFERS[p.slug] ?? [], now, updatedOn: '2026-11-30', yearlessLinks: 3, retailers, shipping });

describe('buildComparePage', () => {
  it('counts the shops from the list it is given, not from a typed number', () => {
    expect(data.shopCount).toBe(7);
    expect(buildComparePage({ products: catalog, offersOf: () => [], now, updatedOn: null, retailers: { ...retailers }, shipping }).shopCount).toBe(7);
  });

  it('puts the shops alphabetical and case-insensitive, with the names it is given', () => {
    expect(data.shops.map((s) => s.name)).toEqual(['alfa', 'Beta', 'Delta', 'Epsilon', 'gamma', 'Omega', 'Zeta']);
  });

  it('counts the sticks per shop that have a button there, current price or not', () => {
    const count = (name: string) => data.shops.find((s) => s.name === name)?.sticks;
    expect(count('gamma')).toBe(3); // daka: a, b, c
    expect(count('Zeta')).toBe(2); // bolcom: a, b (b with an old price still has its button)
    expect(count('Beta')).toBe(1); // plutosport: a
    expect(count('alfa')).toBe(0);
  });

  it('counts the sticks with two or more shops that have a current price, out of all sticks', () => {
    // a: three current prices; b: one current price (bol.com is older than 14 days); c: one; d: none.
    expect(data.comparable).toBe(1);
    expect(data.total).toBe(4);
  });

  it('changes with the catalog: a second stick with two current prices makes it two of five', () => {
    const more = [...catalog, product('e')];
    const next = buildComparePage({ products: more, offersOf: (p) => (p.slug === 'e' ? [offer('daka'), offer('bolcom')] : (OFFERS[p.slug] ?? [])), now, updatedOn: '2026-11-30', retailers, shipping });
    expect([next.comparable, next.total]).toEqual([2, 5]);
  });

  it('passes the date of the last read on and never makes one up', () => {
    expect(data.updatedOn).toBe('2026-11-30');
    expect(buildComparePage({ products: catalog, offersOf: () => [], now, updatedOn: null, retailers, shipping }).updatedOn).toBeNull();
  });

  it('carries the shipping, its source as text and the check date per shop', () => {
    expect(data.shops[0]).toMatchObject({ shipping: 'onder €50: €4,95 · vanaf €50: gratis', shippingUnknown: false, source: 'example.nl/verzenden', checkedAt: '2026-11-04' });
  });
});

describe('describeShipping: the tiers in words, onbekend where costEur is null', () => {
  it('reads a tier "up to and including" and the one above it', () => {
    expect(describeShipping(terms({ tiers: [{ belowEur: 40, inclusive: true, costEur: 4.99 }, { belowEur: null, costEur: 0 }] }))).toEqual({ text: 'tot en met €40: €4,99 · daarboven: gratis', unknown: false });
  });

  it('reads three tiers', () => {
    expect(
      describeShipping(terms({ tiers: [{ belowEur: 25, costEur: 5.95 }, { belowEur: 79, inclusive: true, costEur: 3.95 }, { belowEur: null, costEur: 0 }] })).text,
    ).toBe('onder €25: €5,95 · tot en met €79: €3,95 · daarboven: gratis');
  });

  it('says onbekend for an unknown cost and flags it', () => {
    expect(describeShipping(terms({ tiers: [{ belowEur: 25, costEur: null }, { belowEur: null, costEur: 0 }] }))).toEqual({ text: 'onder €25: onbekend · vanaf €25: gratis', unknown: true });
  });

  it('reads one fixed rate', () => {
    expect(describeShipping(terms({ tiers: [{ belowEur: null, costEur: 3.95 }] }))).toEqual({ text: '€3,95', unknown: false });
  });
});

describe('sourceText', () => {
  it('shows the page without the protocol, "www" and the trailing slash, as text', () => {
    expect(sourceText('https://www.jumbosports.com/verzenden-en-levertijd')).toBe('jumbosports.com/verzenden-en-levertijd');
    expect(sourceText('https://daisycon.com/campaigns/7290-daka-nl/')).toBe('daisycon.com/campaigns/7290-daka-nl');
    expect(sourceText('https://www.bol.com/')).toBe('bol.com');
  });
});
