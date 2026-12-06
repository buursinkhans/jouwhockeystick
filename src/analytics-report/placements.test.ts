import { describe, expect, it } from 'vitest';
import { OLD_CARD_PLACEMENTS, placementComponent, placementComponentSql } from './placements';
import { placementLabel } from './sales';
import { RETAILER_PLACEMENTS, shopPageTrackingUrl } from '@/lib/retailers';
import { SHOP_PAGES, SHOP_PAGE_RULES, shopPageOf, shopPageSql } from '@/lib/analytics/shopPage';

describe('placements before and after 2026-12-01, read as one place (decision log 2026-12-06)', () => {
  it('reads the old stick page rows and the new ones as the same component', () => {
    expect(placementComponent('productpagina')).toBe('compare_table');
    expect(placementComponent('compare_table')).toBe('compare_table');
  });

  it('reads the old card places and card_chips as the product card button', () => {
    for (const placement of OLD_CARD_PLACEMENTS) expect(placementComponent(placement), placement).toBe('card_chips');
    expect(placementComponent('card_chips')).toBe('card_chips');
  });

  it('keeps places that did not change, and tells the Black Friday action page from its cards', () => {
    for (const placement of ['stickwijzer', 'schoenpagina', 'schoenwijzer', 'versus'] as const) expect(placementComponent(placement)).toBe(placement);
    expect(placementComponent('blackfriday', 'actie')).toBe('actie_link');
    expect(placementComponent('blackfriday', 'product')).toBe('card_chips');
    expect(placementComponent('iets-nieuws')).toBe('other');
    expect(placementComponent(null)).toBe('other');
  });

  it('knows every allowed placement', () => {
    for (const placement of RETAILER_PLACEMENTS) expect(placementComponent(placement, 'product'), placement).not.toBe('other');
  });

  it('gives the same reading in HogQL, and leaves an unknown value as it was', () => {
    const sql = placementComponentSql();
    expect(sql).toContain("= 'productpagina', 'compare_table'");
    for (const placement of OLD_CARD_PLACEMENTS) expect(sql).toContain(`'${placement}'`);
    expect(sql).toContain("'actie_link'");
    expect(sql.endsWith("coalesce(toString(properties.placement), ''))")).toBe(true);
  });
});

describe('the page of an older event, from its address', () => {
  it('has one rule per kind of page, in the same list the browser uses', () => {
    const pages = new Set(SHOP_PAGE_RULES.map((rule) => rule.page));
    for (const page of SHOP_PAGES) if (page !== 'overig' && page !== 'home') expect(pages, page).toContain(page);
  });

  it('writes every rule into the HogQL, in the same order, with the trailing slash dropped', () => {
    const sql = shopPageSql('toString(properties.$pathname)');
    let from = 0;
    for (const rule of SHOP_PAGE_RULES) {
      const at = sql.indexOf(`'${rule.page}'`, from);
      expect(at, `${rule.path} ${rule.match}`).toBeGreaterThan(from);
      from = at;
    }
    expect(sql).toContain("replaceRegexpOne(toString(properties.$pathname), '/+$', '')");
    expect(sql.endsWith(", 'overig')")).toBe(true);
  });

  it('does not make up a page the address does not say', () => {
    expect(shopPageOf('/over-ons')).toBe('overig');
    expect(shopPageOf('/iets/anders')).toBe('overig');
  });
});

describe('the report of the partner networks keeps what was sent', () => {
  it('reads TradeTracker\'s hyphen like the underscore: the same places, no longer "Overig"', () => {
    expect(placementLabel('card-chips')).toBe(placementLabel('card_chips'));
    expect(placementLabel('compare-table')).toBe(placementLabel('compare_table'));
    expect(placementLabel('compare-table')).not.toMatch(/Overig/);
  });

  it('reads a sub-ID with a page, in both spellings', () => {
    expect(placementLabel('zaalsticks_card_chips')).toBe('Zaalsticks: productkaart, winkelknop');
    expect(placementLabel('zaalsticks-card-chips')).toBe('Zaalsticks: productkaart, winkelknop');
    expect(placementLabel('schoenmerk_card_chips')).toBe('Schoenenmerkpagina: productkaart, winkelknop');
    expect(placementLabel('kennis_card_chips')).toBe('Kennisartikel: productkaart, winkelknop');
  });

  it('leaves an old sub-ID without a page as it was, and does not invent one', () => {
    expect(placementLabel('card_chips')).toContain('pagina niet bekend');
    expect(placementLabel('catalogus')).toBe('Catalogus');
    expect(placementLabel('productpagina')).toBe('Stickpagina (oude plek, tot 1 dec)');
    expect(placementLabel(null)).toMatch(/Overig/);
    expect(placementLabel('onbekend_card_chips')).toMatch(/Overig/);
  });
});

describe('the action link of HockeyCity (P2-6)', () => {
  it('turns "_" in the placement into "-", as the product links do, so the reference stays one part of tt', () => {
    const url = new URL(shopPageTrackingUrl('hockeycity', 'https://www.hockeycity.nl/sale.html', 'card_chips')!);
    const parts = (url.searchParams.get('tt') ?? '').split('_');
    expect(parts).toHaveLength(4);
    expect(parts[3]).toBe('card-chips');
  });
});
