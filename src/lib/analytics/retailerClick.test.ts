import { describe, expect, it } from 'vitest';
import { affiliateSubId, RETAILER_NETWORK, RETAILERS } from '../retailers';
import { clickTypeOf, shownPrice } from './retailerClick';
import { SHOP_PAGES, shopPageOf } from './shopPage';

describe('how a shop link was activated', () => {
  it('tells a click, the keyboard and the middle button apart, and ignores the rest', () => {
    expect(clickTypeOf({ type: 'click', button: 0, detail: 1 })).toBe('pointer');
    expect(clickTypeOf({ type: 'click', button: 0, detail: 2 })).toBe('pointer');
    expect(clickTypeOf({ type: 'click', button: 0, detail: 0 })).toBe('keyboard');
    expect(clickTypeOf({ type: 'auxclick', button: 1, detail: 1 })).toBe('aux');
    expect(clickTypeOf({ type: 'auxclick', button: 2, detail: 1 })).toBeNull();
    expect(clickTypeOf({ type: 'click', button: 2, detail: 1 })).toBeNull();
    expect(clickTypeOf({ type: 'click', button: 1, detail: 1 })).toBeNull();
  });
});

describe('what the visitor saw at the shop', () => {
  const price = { priceEur: 59.95, shippingEur: 3.95 };

  it('sends price, shipping and the total shown when all are known', () => {
    expect(shownPrice(price, { priceShown: true, standing: 'lowest' })).toEqual({
      priceEur: 59.95,
      shippingEur: 3.95,
      totalShownEur: 63.9,
      shippingKnown: true,
      isStrictlyLowest: true,
    });
  });

  it('keeps the four states of the lowest price apart, and unknown is no value at all', () => {
    expect(shownPrice(price, { priceShown: true, standing: 'lowest' })).toMatchObject({ isStrictlyLowest: true });
    expect(shownPrice(price, { priceShown: true, standing: 'not_lowest' })).toMatchObject({ isStrictlyLowest: false });
    const tied = shownPrice(price, { priceShown: true, standing: 'tied' });
    expect(tied).toMatchObject({ isStrictlyLowest: false, lowestTied: true });
    const unknown = shownPrice(price, { priceShown: true, standing: 'unknown' });
    expect(unknown).not.toHaveProperty('isStrictlyLowest');
    expect(unknown).not.toHaveProperty('lowestTied');
    expect(shownPrice(price, { priceShown: true, standing: 'not_lowest' })).not.toHaveProperty('lowestTied');
  });

  it('free shipping is zero, unknown shipping is absent: they never look alike', () => {
    expect(shownPrice({ priceEur: 80, shippingEur: 0 }, { priceShown: true, standing: 'unknown' })).toMatchObject({ shippingEur: 0, totalShownEur: 80, shippingKnown: true });
    const unknown = shownPrice({ priceEur: 80, shippingEur: null }, { priceShown: true, standing: 'unknown' });
    // The amount on screen is the price alone, and the property says so.
    expect(unknown).toEqual({ priceEur: 80, totalShownEur: 80, shippingKnown: false });
    expect(unknown).not.toHaveProperty('shippingEur');
  });

  it('sends nothing when no price was on screen or the shop has none', () => {
    expect(shownPrice(price, { priceShown: false, standing: 'lowest' })).toEqual({});
    expect(shownPrice({ priceEur: null, shippingEur: 3.95 }, { priceShown: true, standing: 'lowest' })).toEqual({});
  });

  it('rounds to cents, so a sum of two prices carries no float noise', () => {
    expect(shownPrice({ priceEur: 19.9, shippingEur: 4.95 }, { priceShown: true, standing: 'unknown' }).totalShownEur).toBe(24.85);
  });
});

describe('the page a link sits on', () => {
  it('names the kind of page from the address', () => {
    const pages: Record<string, string> = {
      '/': 'home',
      '/sticks': 'sticks',
      '/sticks/': 'sticks',
      '/sticks/grays-jb6-composite': 'stickpagina',
      '/zaalsticks': 'zaalsticks',
      '/stickwijzer': 'stickwijzer',
      '/stickwijzer/advies': 'stickwijzer',
      '/vergelijk': 'vergelijk',
      '/vergelijk/grays-jb-serie': 'versus',
      '/merken/grays': 'merk',
      '/kennis/zaalstick-budget': 'kennis',
      '/blog/hockeystick-kopen': 'blog',
      '/hockeyschoenen': 'hockeyschoenen',
      '/hockeyschoenen/merk/asics': 'schoenmerk',
      '/hockeyschoenen/wijzer': 'schoenwijzer',
      '/hockeyschoenen/asics-gel-peake-3': 'schoenpagina',
      '/zoeken': 'zoeken',
      '/black-friday-hockey': 'blackfriday',
      '/over-ons': 'overig',
    };
    for (const [path, page] of Object.entries(pages)) expect(shopPageOf(path), path).toBe(page);
    expect(shopPageOf(null)).toBeNull();
    for (const page of Object.values(pages)) expect(SHOP_PAGES).toContain(page);
  });
});

describe('the sub-ID of a partner link', () => {
  it('puts the page in front of a generic placement only, within the characters and length the networks already take', () => {
    expect(affiliateSubId('card_chips', 'zaalsticks')).toBe('zaalsticks_card_chips');
    expect(affiliateSubId('card_chips', 'schoenmerk')).toBe('schoenmerk_card_chips');
    for (const page of SHOP_PAGES.filter((p) => p !== 'overig')) {
      const id = affiliateSubId('card_chips', page);
      expect(id).toMatch(/^[a-z]+_card_chips$/);
      expect(id.length).toBeLessThanOrEqual(40);
    }
  });

  it('leaves every other placement and an unknown page as it was', () => {
    for (const placement of ['compare_table', 'stickwijzer', 'schoenpagina', 'schoenwijzer', 'versus', 'artikel', 'blackfriday', 'zaalkeuze', 'productpagina', 'catalogus']) {
      expect(affiliateSubId(placement, 'zaalsticks')).toBe(placement);
    }
    expect(affiliateSubId('card_chips', null)).toBe('card_chips');
    expect(affiliateSubId('card_chips', 'overig')).toBe('card_chips');
  });

  it('names a network for every shop', () => {
    expect(Object.keys(RETAILER_NETWORK).sort()).toEqual(Object.keys(RETAILERS).sort());
  });
});
