import { describe, expect, it } from 'vitest';
import { odysseyMoney } from './odyssey';
import { daisyconMoney } from './salesMoney';
import { parseSiteClicks, siteClicksQuery } from './siteClicks';

describe('site clicks for shops without network clicks', () => {
  it('counts retailer_click per shop over Amsterdam days, visitors only', () => {
    const q = siteClicksQuery({ from: '2026-11-27', to: '2026-12-03' });
    expect(q).toContain("event = 'retailer_click'");
    expect(q).toContain("IN ('daka', 'jumbosports', 'decathlon')");
    expect(q).toContain("toDateTime('2026-12-03 00:00:00', 'Europe/Amsterdam') + INTERVAL 1 DAY");
    expect(q).toContain('$host');
    expect(() => siteClicksQuery({ from: "x'", to: '2026-12-03' })).toThrow();
  });

  it('reads a shop without a row as zero clicks', () => {
    expect(parseSiteClicks([['daka', 4]])).toEqual({ daka: 4, jumbosports: 0, decathlon: 0 });
  });

  it('shows zero amounts without orders, and keeps unknown with orders', () => {
    expect(daisyconMoney([], '1')).toEqual({ kliks: null, orders: 0, omzet: 0, commissie: 0 });
    expect(odysseyMoney({})).toEqual({ kliks: null, orders: 0, omzet: 0, commissie: 0 });
    expect(odysseyMoney({ productpagina: { conversions: 1 } })).toMatchObject({ omzet: null, commissie: null });
  });
});
