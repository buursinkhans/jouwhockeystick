import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { getAllProducts } from '@/catalog';
import { getOffers, offerState, pricedOffers } from '@/catalog/offers';
import { OFFER_TEXT } from '@/content/offers';
import { RETAILERS, type RetailerId } from '@/lib/retailers';
import type { Offer } from '@/catalog/offers/sort';
import { StickyCompareBar } from './StickyCompareBar';
import { OfferRows } from './OfferRows';
import { WhereToBuy } from './WhereToBuy';

// "Waar te koop" in its four states, the sticky bar and the same look for every shop button
// (decision log 2026-12-01). The real catalog gives a stick for each state.
const now = new Date();
const products = getAllProducts(now, { includeImported: true });
const withState = (state: ReturnType<typeof offerState>, extra: (offers: Offer[]) => boolean = () => true) =>
  products.find((p) => offerState(getOffers(p), now) === state && extra(getOffers(p)));

const render = (product: NonNullable<ReturnType<typeof withState>>, variant: 'full' | 'compact') =>
  renderToStaticMarkup(createElement(WhereToBuy, { product, offers: getOffers(product), placement: 'compare_table', variant }));
const rows = (html: string) => html.match(/>Bekijk prijs bij /g)?.length ?? 0;

describe('"Waar te koop": the four states', () => {
  it('three or more shops: a full comparison, no "only at" text', () => {
    const product = withState('many');
    expect(product).toBeDefined();
    const html = render(product!, 'full');
    expect(rows(html)).toBeGreaterThanOrEqual(3);
    expect(html).not.toContain('Alleen bij');
    expect(html).not.toContain(OFFER_TEXT.compareOnlyWhere);
  });

  it('two shops: two rows in the same style, no "only at" text', () => {
    const product = withState('two', (offers) => offers.length === 2);
    expect(product).toBeDefined();
    const html = render(product!, 'full');
    expect(rows(html)).toBe(2);
    expect(html).not.toContain('Alleen bij');
  });

  it('one shop: says so, says why we do not compare, and has no "Laagste" label', () => {
    const product = withState('one', (offers) => offers.length === 1);
    expect(product).toBeDefined();
    const shop = RETAILERS[getOffers(product!)[0]!.retailer].label;
    for (const variant of ['full', 'compact'] as const) {
      const html = render(product!, variant);
      expect(html).toContain(`Alleen bij ${shop} gevonden.`);
      expect(html).toContain(OFFER_TEXT.compareOnlyWhere);
      expect(html).not.toContain(OFFER_TEXT.lowestBadge);
      expect(rows(html)).toBe(1);
    }
  });

  it('one shop with a current price while others have none: says what is known, keeps every shop row', () => {
    const product = withState('one', (offers) => offers.length > 1);
    if (!product) return; // the catalog may hold no such stick
    const html = render(product, 'full');
    expect(html).toMatch(/Alleen bij .+ een actuele prijs gevonden\./);
    expect(rows(html)).toBe(getOffers(product).length);
  });

  it('no shop with a current price: no comparison text and no "Laagste" label; the shops keep their buttons', () => {
    const product = withState('none', (offers) => offers.length > 0);
    if (!product) return; // the catalog may hold no such stick
    const html = render(product, 'full');
    expect(html).not.toContain('Alleen bij');
    expect(html).not.toContain(OFFER_TEXT.lowestBadge);
    expect(html).toContain('Bekijk prijs');
  });

  it('no shop at all: the plain message', () => {
    const product = withState('none', (offers) => offers.length === 0);
    if (!product) return;
    expect(render(product, 'full')).toContain(OFFER_TEXT.noneOnPage);
  });

  it('every stick with shops names the label "Laagste totaalprijs" at most once, and never "goedkoopst" or "beste prijs"', () => {
    for (const product of products.filter((p) => getOffers(p).length > 1).slice(0, 40)) {
      const html = render(product, 'full');
      expect(html.split(`>${OFFER_TEXT.lowestBadge}<`).length - 1).toBeLessThanOrEqual(1);
      expect(html).not.toMatch(/goedkoopst(?!e standaardoptie)|beste prijs|<s>|line-through|% korting|nog \d+ op voorraad/i);
    }
  });
});

describe('from "Hoe we vergelijken" to /prijsvergelijker (decision log 2026-12-01)', () => {
  it('has a link in the foldout under every "Waar te koop"', () => {
    const product = withState('many')!;
    const html = render(product, 'full');
    const foldout = html.slice(html.indexOf('<details'), html.indexOf('</details>'));
    expect(foldout).toContain(OFFER_TEXT.howWeCompare);
    expect(foldout).toMatch(/href="\/prijsvergelijker"[^>]*>\s*Zo vergelijken we/);
  });
});

describe('the same look for every shop button', () => {
  const URLS: Record<RetailerId, string> = {
    bolcom: 'https://www.bol.com/nl/nl/p/x/9300000000000001/',
    passasports: 'https://www.passasports.nl/x-1',
    plutosport: 'https://www.plutosport.nl/x-1',
    hockeycity: 'https://www.hockeycity.nl/x-1.html',
    daka: 'https://www.daka.nl/p/x-sku_1',
    decathlon: 'https://www.decathlon.nl/p/x/1/2',
    jumbosports: 'https://www.jumbosports.com/x-3453367022',
  };
  const offerOf = (retailer: RetailerId, priceEur: number): Offer => ({
    retailer,
    productUrl: URLS[retailer],
    priceEur,
    shippingEur: 0,
    inStock: true,
    readAt: now.toISOString().slice(0, 10),
  });
  const classesOf = (retailers: RetailerId[]) => {
    const html = renderToStaticMarkup(
      createElement(OfferRows, {
        brand: 'Grays',
        productName: 'Grays Test',
        placement: 'compare_table',
        offers: retailers.map((retailer, index) => offerOf(retailer, 100 + index * 10)),
        nowIso: now.toISOString(),
        visible: 7,
        detail: 'full',
      }),
    );
    return [...html.matchAll(/<a [^>]*class="([^"]*)"/g)].map((m) => m[1] as string);
  };
  const ids = Object.keys(URLS) as RetailerId[];

  it('gives every shop below the first row the same classes, whichever shop it is', () => {
    const forward = classesOf(ids);
    const backward = classesOf([...ids].reverse());
    expect(forward).toHaveLength(7);
    expect(new Set(forward.slice(1)).size).toBe(1);
    expect(new Set(backward.slice(1)).size).toBe(1);
    expect(forward.slice(1)[0]).toBe(backward.slice(1)[0]);
  });

  it('only the top row (the lowest total) has a heavier border: no shop gets a different look', () => {
    for (const first of ids) {
      const classes = classesOf([first, ...ids.filter((id) => id !== first)]);
      expect(classes[0]).toContain('border-2');
      expect(classes.slice(1).every((c) => !c.includes('border-2'))).toBe(true);
    }
  });
});

describe('the bar at the bottom of a stick page on a phone', () => {
  it('names the number of shops, jumps to "Waar te koop" and is for a phone only', () => {
    const html = renderToStaticMarkup(createElement(StickyCompareBar, { count: 3, targetId: 'waar-te-koop', placement: 'sticky_bar' }));
    expect(html).toContain('Vergelijk 3 winkels');
    expect(html).toContain('href="#waar-te-koop"');
    expect(html).toContain('lg:hidden');
  });

  it('is only on the page of a stick with at least two shops that have a current price', async () => {
    const { ProductDetail } = await import('@/components/catalog/ProductDetail');
    const two = withState('two')!;
    const one = withState('one')!;
    const none = withState('none')!;
    const page = (product: typeof two) => renderToStaticMarkup(createElement(ProductDetail, { product }));
    expect(page(two)).toContain(`Vergelijk ${pricedOffers(getOffers(two), now).length} winkels`);
    expect(page(one)).not.toContain('Vergelijk 1 winkels');
    expect(page(one)).not.toMatch(/Vergelijk \d+ winkels/);
    expect(page(none)).not.toMatch(/Vergelijk \d+ winkels/);
  });
});
