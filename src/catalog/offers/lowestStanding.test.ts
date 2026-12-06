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

// What a click says about the lowest price, in the situations of the final review (2026-12-06).
import { clickPriceFor } from '@/lib/analytics/retailerClick';

const click = (offers: Offer[], target: Offer, size: number | null = null) => clickPriceFor(target, comparableOffers(offers, { size, now: NOW }), true);

describe('a click never says more about the lowest price than the data shows', () => {
  it('a shop with unknown shipping is never provably the lowest, even when its price alone is the lowest', () => {
    const unknown = offer('daka', 40, null);
    const known = offer('passasports', 60, 0);
    const facts = click([unknown, known], unknown);
    expect(facts).not.toHaveProperty('isStrictlyLowest');
    expect(facts).not.toHaveProperty('lowestTied');
    expect(facts).toMatchObject({ shippingKnown: false, totalShownEur: 40, isLowestShown: true });
    expect(facts).not.toHaveProperty('shippingEur');
  });

  it('keeps the lowest amount shown apart from the lowest total: a known shop beaten only on the price of an unknown one', () => {
    const known = offer('passasports', 50, 0);
    const unknownCheaper = offer('daka', 48, null);
    expect(click([known, unknownCheaper], known)).toMatchObject({ isLowestShown: false });
    expect(click([known, unknownCheaper], known)).not.toHaveProperty('isStrictlyLowest');
    expect(click([known, unknownCheaper], unknownCheaper)).toMatchObject({ isLowestShown: true });
  });

  it('is provably the lowest when the missing shipping of another shop cannot change that', () => {
    const known = offer('passasports', 50, 0);
    const unknownDearer = offer('daka', 55, null);
    expect(click([known, unknownDearer], known)).toMatchObject({ isStrictlyLowest: true, isLowestShown: true });
  });

  it('says false, without a tie, when a shop with a known total is lower', () => {
    const a = offer('passasports', 60, 0);
    const lower = offer('daka', 50, 3);
    const facts = click([a, lower], a);
    expect(facts).toMatchObject({ isStrictlyLowest: false, isLowestShown: false });
    expect(facts).not.toHaveProperty('lowestTied');
  });

  it('says false with a tie for a shared lowest total, and the amount shown is the lowest shown for both', () => {
    const a = offer('passasports', 50, 4);
    const b = offer('daka', 54, 0);
    expect(click([a, b], a)).toMatchObject({ isStrictlyLowest: false, lowestTied: true, isLowestShown: true });
    expect(click([a, b], b)).toMatchObject({ isStrictlyLowest: false, lowestTied: true, isLowestShown: true });
  });

  it('a single shop is the lowest shown, and nothing more can be said', () => {
    const only = offer('daka', 50, 0);
    const facts = click([only], only);
    expect(facts).toMatchObject({ isLowestShown: true });
    expect(facts).not.toHaveProperty('isStrictlyLowest');
  });

  it('sends nothing about prices or the lowest when no current price was shown', () => {
    const stale = offer('passasports', 40, 0, { readAt: '2026-10-01' });
    const other = offer('daka', 60, 0);
    expect(clickPriceFor(stale, comparableOffers([stale, other], { size: null, now: NOW }), false)).toEqual({});
  });

  it('holds for every combination: a claim of lowest or not lowest survives any value of the unknown shipping', () => {
    const prices = [40, 50, 60];
    const shippings = [null, 0, 5, 10];
    const completions = [0, 5, 100, 10_000];
    const all = prices.flatMap((p) => shippings.map((s) => ({ p, s })));
    for (const x of all) {
      for (const y of all) {
        for (const z of all) {
          const build = (fill: number) => [x, y, z].map((o, i) => offer((['passasports', 'daka', 'hockeycity'] as const)[i]!, o.p, o.s === null ? fill : o.s));
          const real = [x, y, z].map((o, i) => offer((['passasports', 'daka', 'hockeycity'] as const)[i]!, o.p, o.s));
          const claim = standing(real, real[0]!);
          if (claim === 'unknown') continue;
          for (const fill of completions) {
            const completed = build(fill);
            const completedClaim = standing(completed, completed[0]!);
            // The shop with unknown shipping might be filled in with any value; the claim must not change.
            expect(completedClaim === 'unknown' ? claim : completedClaim, JSON.stringify({ x, y, z, fill })).toBe(claim);
          }
        }
      }
    }
  });
});
