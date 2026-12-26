import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getAllProducts } from '@/catalog';
import { getOffers, isComparable } from '@/catalog/offers';
import { getTrustFacts } from '@/catalog/trustFacts';
import { RETAILERS, type RetailerId } from '@/lib/retailers';
import { ProofFacts } from './ProofFacts';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

// The bar of counted facts on the homepage (decision log 2026-12-01): both shop numbers are counted, not typed.
const now = new Date();
const facts = getTrustFacts(now);
const html = renderToStaticMarkup(createElement(ProofFacts, { facts }));
const value = (label: string) => new RegExp(`<dt[^>]*>(?:<a[^>]*>)?${label}(?:</a>)?</dt><dd[^>]*>(\\d+)</dd>`).exec(html)?.[1];

describe('ProofFacts: partner shops and comparable sticks', () => {
  it('counts the partner shops from src/lib/retailers.ts', () => {
    expect(facts.shops).toBe(Object.keys(RETAILERS).length);
    expect(value('partnerwinkels naast elkaar')).toBe(String(Object.keys(RETAILERS).length));
  });

  it('counts the sticks with two or more shops that have a current price, with the rule of "Waar te koop"', () => {
    const counted = getAllProducts(now, { includeImported: true }).filter((p) => isComparable(getOffers(p), now)).length;
    expect(facts.comparableSticks).toBe(counted);
    expect(counted).toBeGreaterThan(0);
    expect(value('sticks bij 2 of meer winkels te vergelijken')).toBe(String(counted));
  });

  it('links the label of the partner shops to /prijsvergelijker, and no other label', () => {
    expect(html).toMatch(/<dt[^>]*><a [^>]*href="\/prijsvergelijker"[^>]*>partnerwinkels naast elkaar<\/a><\/dt>/);
    expect(html.match(/href="\/prijsvergelijker"/g)).toHaveLength(1);
  });

  it('never counts more comparable sticks than there are sticks, and says when the prices were read', () => {
    expect(facts.comparableSticks).toBeLessThanOrEqual(getAllProducts(now, { includeImported: true }).length);
    expect(html).toMatch(/Prijzen wekelijks bijgewerkt, laatst \d{2}-\d{2}-\d{4}/);
  });

  it('makes no claim the data does not carry: no reviews, ratings or "beste"', () => {
    expect(html).not.toMatch(/beste|reviews?|sterren|goedkoopst/i);
  });
});

describe('the placement codes of the new measurement', () => {
  const pages: Record<RetailerId, string> = {
    bolcom: 'https://www.bol.com/nl/nl/p/x/9300000000000001/',
    passasports: 'https://www.passasports.nl/x-1',
    plutosport: 'https://www.plutosport.nl/x-1',
    hockeycity: 'https://www.hockeycity.nl/x-1.html',
    daka: 'https://www.daka.nl/p/x-sku_1',
    decathlon: 'https://www.decathlon.nl/p/x/1/2',
    jumbosports: 'https://www.jumbosports.com/x-3453367022',
  };

  it('builds a tracking link for every shop with compare_table and card_chips', () => {
    for (const placement of ['compare_table', 'card_chips'] as const) {
      for (const [id, productUrl] of Object.entries(pages) as [RetailerId, string][]) {
        const url = RETAILERS[id].getUrl({ productName: 'x', brand: 'Grays', placement, productUrl });
        expect(url, `${id} ${placement}`).not.toBeNull();
        // The code travels with the link (TradeTracker writes the underscore as a dash).
        expect(decodeURIComponent(url ?? ''), `${id} ${placement}`).toMatch(new RegExp(placement.replace('_', '[_-]')));
      }
    }
  });
});
