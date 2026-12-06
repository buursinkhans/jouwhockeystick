import { describe, expect, it } from 'vitest';
import { comparableOffers, lowestStanding, type Offer } from './sort';

const NOW = new Date('2026-12-06T12:00:00Z');
const offer = (retailer: Offer['retailer'], priceEur: number | null, shippingEur: number | null, extra: Partial<Offer> = {}): Offer => ({
  retailer,
  productUrl: `https://example.test/${retailer}`,
  priceEur,
  shippingEur,
  inStock: true,
  readAt: priceEur === null ? null : '2026-12-05',
  ...extra,
});
const standing = (offers: Offer[], target: Offer, size: number | null = null) => lowestStanding(comparableOffers(offers, { size, now: NOW }), target);

describe('where one shop stands among the comparable offers (decision log 2026-12-06)', () => {
  it('lowest: a strictly lower total than every other shop', () => {
    const a = offer('passasports', 50, 0);
    const b = offer('daka', 48, 4.95);
    expect(standing([a, b], a)).toBe('lowest');
    expect(standing([a, b], b)).toBe('not_lowest');
  });

  it('tied: another shop has exactly the same lowest total, whatever the split of price and shipping', () => {
    const a = offer('passasports', 50, 4);
    const b = offer('daka', 54, 0);
    expect(standing([a, b], a)).toBe('tied');
    expect(standing([a, b], b)).toBe('tied');
    const c = offer('bolcom', 70, 0);
    expect(standing([a, b, c], a)).toBe('tied');
    expect(standing([a, b, c], c)).toBe('not_lowest');
  });

  it('not_lowest only when a shop with a known shipping has a lower total', () => {
    const a = offer('passasports', 60, 0);
    const lower = offer('daka', 50, 3);
    expect(standing([a, lower], a)).toBe('not_lowest');
  });

  it('unknown: the clicked shop has no known shipping, so its total is not complete', () => {
    const a = offer('passasports', 40, null);
    const b = offer('daka', 60, 0);
    expect(standing([a, b], a)).toBe('unknown');
  });

  it('unknown: another shop with unknown shipping might be cheaper or dearer', () => {
    const a = offer('passasports', 50, 0);
    const other = offer('daka', 48, null);
    expect(standing([a, other], a)).toBe('unknown');
  });

  it('lowest also against a shop with unknown shipping, when its price alone is already higher', () => {
    const a = offer('passasports', 50, 0);
    const other = offer('daka', 55, null);
    expect(standing([a, other], a)).toBe('lowest');
  });

  it('does not let an unknown shipping make a tie out of nothing', () => {
    const a = offer('passasports', 50, 0);
    const equalBound = offer('daka', 50, null);
    expect(standing([a, equalBound], a)).toBe('unknown');
  });

  it('unknown: one shop, nothing to compare with', () => {
    const a = offer('passasports', 50, 0);
    expect(standing([a], a)).toBe('unknown');
  });

  it('unknown: the clicked offer is not comparable (old price, out of stock, other length)', () => {
    const stale = offer('passasports', 40, 0, { readAt: '2026-10-01' });
    const outOfStock = offer('hockeycity', 40, 0, { inStock: false });
    const wrongLength = offer('jumbosports', 40, 0, { lengths: [34] });
    const other = offer('daka', 60, 0);
    expect(standing([stale, other], stale)).toBe('unknown');
    expect(standing([outOfStock, other], outOfStock)).toBe('unknown');
    expect(standing([wrongLength, other], wrongLength, 36.5)).toBe('unknown');
  });

  it('leaves out of the comparison what the visitor could not compare', () => {
    const a = offer('passasports', 50, 0);
    const staleCheaper = offer('daka', 30, 0, { readAt: '2026-10-01' });
    expect(standing([a, staleCheaper], a)).toBe('unknown');
    const b = offer('bolcom', 70, 0);
    expect(standing([a, staleCheaper, b], a)).toBe('lowest');
  });

  it('counts cents, so 24.85 equals 19.9 plus 4.95', () => {
    const a = offer('passasports', 19.9, 4.95);
    const b = offer('daka', 24.85, 0);
    expect(standing([a, b], a)).toBe('tied');
  });
});
