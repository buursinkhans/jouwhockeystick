import { describe, expect, it } from 'vitest';
import type { Offer } from '@/catalog/offers/sort';
import type { Product } from '@/catalog/types';
import { getAllProducts } from '@/catalog/index';
import { getOffers } from '@/catalog/offers/index';
import { parseShopClicks, shopClicksQuery, shopStickScore } from './shopScore';

const now = new Date('2026-12-12T08:00:00Z');
const offer = (retailer: Offer['retailer'], priceEur: number | null, readAt = '2026-12-10', shippingEur: number | null = 0): Offer => ({
  retailer,
  productUrl: `https://example.nl/${retailer}`,
  priceEur,
  shippingEur,
  inStock: true,
  readAt,
});
const p = (slug: string) => ({ slug }) as Product;

describe('shopStickScore', () => {
  const offers: Record<string, Offer[]> = {
    a: [offer('daka', 90), offer('bolcom', 100)],
    b: [offer('daka', 100), offer('bolcom', 100)], // a tie: nobody is lowest
    c: [offer('jumbosports', 50)], // one shop: not lowest, only
    d: [offer('daka', 40, '2026-11-01'), offer('passasports', 60)], // Daka's price is too old to count
    e: [offer('plutosport', 30, '2026-12-10', null), offer('hockeycity', 35)], // unknown shipping on top: no lowest
  };
  const score = shopStickScore(Object.keys(offers).map(p), (product) => offers[product.slug]!, now);

  it('counts sticks with a current price, comparable or alone', () => {
    expect(score.winkels.daka).toEqual({ sticks: 2, vergelijkbaar: 2, laagste: 1, alleen: 0 });
    expect(score.winkels.bol).toEqual({ sticks: 2, vergelijkbaar: 2, laagste: 0, alleen: 0 });
    expect(score.winkels.jumbosports).toEqual({ sticks: 1, vergelijkbaar: 0, laagste: 0, alleen: 1 });
    expect(score.winkels.passahockey).toEqual({ sticks: 1, vergelijkbaar: 0, laagste: 0, alleen: 1 });
    expect(score.winkels.plutosport!.laagste).toBe(0);
    expect(score.winkels.hockeycity!.laagste).toBe(0);
    expect(score.sticksTotaal).toBe(5);
  });

  it('runs on the real catalog with all seven shops', () => {
    const real = shopStickScore(getAllProducts(now, { includeImported: true }), getOffers, now);
    expect(Object.keys(real.winkels).sort()).toEqual(['bol', 'daka', 'decathlon', 'hockeycity', 'jumbosports', 'passahockey', 'plutosport']);
    const lowest = Object.values(real.winkels).reduce((n, s) => n + s.laagste, 0);
    expect(lowest).toBeLessThanOrEqual(real.sticksTotaal);
  });
});

describe('shop clicks', () => {
  it('asks for all seven shops and maps them to the partner ids', () => {
    const q = shopClicksQuery({ from: '2026-12-01', to: '2026-12-07' });
    expect(q).toContain("'bolcom'");
    expect(q).toContain("'passasports'");
    expect(parseShopClicks([['bolcom', 4], ['passasports', '2'], ['onbekend', 9]])).toMatchObject({ bol: 4, passahockey: 2, daka: 0 });
  });

  it('refuses a malformed period', () => {
    expect(() => shopClicksQuery({ from: "2026-12-01' OR 1=1", to: '2026-12-07' })).toThrow();
  });
});
