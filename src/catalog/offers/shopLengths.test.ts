import { describe, expect, it } from 'vitest';
import { extraShopLengths } from './shopLengths';
import type { Offer } from './sort';

const now = new Date('2026-12-10T12:00:00Z');
const offer = (over: Partial<Offer> = {}): Offer => ({
  retailer: 'passasports',
  productUrl: 'https://example.test/stick',
  priceEur: 31.95,
  shippingEur: 3.95,
  inStock: true,
  lengths: [37.5],
  readAt: '2026-12-09',
  ...over,
});

describe('extraShopLengths', () => {
  it('names a length a shop has that the product data does not', () => {
    expect(extraShopLengths([36.5], [offer()], now)).toEqual({ lengths: [37.5], shops: ['PassaHockey'], readAt: '2026-12-09' });
  });

  it('says nothing when the shops only have known lengths or no lengths', () => {
    expect(extraShopLengths([37.5], [offer()], now)).toBeNull();
    expect(extraShopLengths([36.5], [offer({ lengths: undefined })], now)).toBeNull();
  });

  it('ignores a shop without stock or with a price older than 14 days', () => {
    expect(extraShopLengths([36.5], [offer({ inStock: false })], now)).toBeNull();
    expect(extraShopLengths([36.5], [offer({ readAt: '2026-11-01' })], now)).toBeNull();
  });

  it('joins shops and lengths and keeps the oldest read date', () => {
    const result = extraShopLengths([36.5], [offer(), offer({ retailer: 'daka', lengths: [35, 36.5], readAt: '2026-12-05' })], now);
    expect(result).toEqual({ lengths: [35, 37.5], shops: ['Daka', 'PassaHockey'], readAt: '2026-12-05' });
  });
});
