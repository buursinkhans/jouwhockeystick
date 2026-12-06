import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Offer } from '@/catalog/offers/sort';
import { impressionKey } from '@/lib/analytics/retailerClick';

const pathname = '/sticks/grays-test';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));
const sent: Record<string, unknown>[] = [];
vi.mock('@/lib/analytics/track', () => ({ trackEvent: (event: Record<string, unknown>) => sent.push(event) }));

const { RetailerLink } = await import('@/components/ui/RetailerLink');
const { OfferCardSummary } = await import('./OfferCardSummary');
const { OfferRows } = await import('./OfferRows');
const { resetImpressions } = await import('@/lib/analytics/impressions');

// What each shop button is told about its block (opdracht 03): shops available, buttons presented, shops with a price.
const today = new Date().toISOString().slice(0, 10);
const offer = (o: Partial<Offer> & Pick<Offer, 'retailer' | 'productUrl'>): Offer => ({
  priceEur: 200,
  shippingEur: 0,
  inStock: true,
  readAt: today,
  ...o,
});
const BOL = { retailer: 'bolcom' as const, productUrl: 'https://www.bol.com/nl/nl/p/x/9300000000000001/' };
const PASSA = { retailer: 'passasports' as const, productUrl: 'https://www.passasports.nl/x-1' };
const DAKA = { retailer: 'daka' as const, productUrl: 'https://www.daka.nl/p/x-sku_1' };
const HC = { retailer: 'hockeycity' as const, productUrl: 'https://www.hockeycity.nl/x.html' };

/** Every RetailerLink in a rendered element tree. */
function linksIn(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  const found: ReactElement<Record<string, unknown>>[] = [];
  const walk = (n: ReactNode) => {
    Children.forEach(n, (child) => {
      if (!isValidElement(child)) return;
      const el = child as ReactElement<{ children?: ReactNode }>;
      if (el.type === RetailerLink) found.push(el as ReactElement<Record<string, unknown>>);
      walk(el.props.children);
    });
  };
  walk(node);
  return found;
}

/** Calls a component inside a real render, so hooks work, and gives the element tree it returns. */
function treeOf(component: unknown, props: Record<string, unknown>): ReactNode {
  let tree: ReactNode = null;
  const Probe = () => {
    tree = (component as (p: unknown) => ReactNode)(props);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return tree;
}

const card = (offers: Offer[]) =>
  linksIn(treeOf(OfferCardSummary, { brand: 'Grays', productName: 'Grays Test', item: { productSlug: 'grays-test', productType: 'stick', checked: true }, placement: 'catalogus', offers, compareHref: '/sticks/grays-test', indicativeEur: 180 }));
const rows = (offers: Offer[], visible: number) =>
  linksIn(treeOf(OfferRows, { brand: 'Grays', productName: 'Grays Test', item: { productSlug: 'grays-test', productType: 'stick', checked: true }, placement: 'compare_table', offers, nowIso: new Date().toISOString(), visible, more: { kind: 'expand' }, detail: 'full' }));
const offerOf = (link: ReactElement<Record<string, unknown>>) => link.props.offer as Record<string, unknown>;

beforeEach(() => {
  sent.length = 0;
  resetImpressions();
});

describe('a product card with several shops presents one button', () => {
  it('only the presented shop is a shop button; the others are not registered', () => {
    const links = card([offer({ ...BOL, priceEur: 260 }), offer({ ...PASSA, priceEur: 250 }), offer({ ...DAKA, priceEur: 240 })]);
    expect(links).toHaveLength(1);
    expect(links[0]!.props.retailer).toBe('daka');
    expect(offerOf(links[0]!)).toMatchObject({ position: 1, offerCount: 3, presentedCount: 1, pricedCount: 3, priceShown: true });
  });

  it('a card with one shop registers that shop: available 1, presented 1', () => {
    const links = card([offer({ ...PASSA })]);
    expect(links).toHaveLength(1);
    expect(offerOf(links[0]!)).toMatchObject({ position: 1, offerCount: 1, presentedCount: 1, pricedCount: 1 });
  });

  it('shops without a current price count as available and presented, not as priced', () => {
    const links = card([offer({ ...BOL, priceEur: null, readAt: null }), offer({ ...PASSA, priceEur: 250 })]);
    expect(offerOf(links[0]!)).toMatchObject({ offerCount: 2, presentedCount: 1, pricedCount: 1 });
  });
});

describe('the rows of "Waar te koop"', () => {
  const four = [offer({ ...BOL, priceEur: 240 }), offer({ ...PASSA, priceEur: 250 }), offer({ ...DAKA, priceEur: 260 }), offer({ ...HC, priceEur: 270 })];

  it('only the open rows are shop buttons: 2 of 4 folded, nothing hidden is rendered, so nothing is registered', () => {
    const links = rows(four, 2);
    expect(links.map((l) => l.props.retailer)).toEqual(['bolcom', 'passasports']);
    expect(links.map((l) => offerOf(l))).toEqual([
      expect.objectContaining({ position: 1, offerCount: 4, presentedCount: 2, pricedCount: 4 }),
      expect.objectContaining({ position: 2, offerCount: 4, presentedCount: 2, pricedCount: 4 }),
    ]);
  });

  it('a page that shows all shops presents all of them', () => {
    const links = rows(four, 99);
    expect(links).toHaveLength(4);
    expect(offerOf(links[3]!)).toMatchObject({ position: 4, offerCount: 4, presentedCount: 4 });
  });

  it('the same product in a card and in a table are two places, so two impressions', () => {
    const inCard = card(four)[0]!;
    const inTable = rows(four, 99)[0]!;
    const key = (l: ReactElement<Record<string, unknown>>) =>
      impressionKey({ retailer: l.props.retailer as string, brand: 'Grays', productName: 'Grays Test', placement: l.props.placement as 'catalogus', linkType: 'product', ...(l.props.product as object), ...(l.props.offer as object), ...(l.props.price as object) });
    expect(key(inCard)).not.toBe(key(inTable));
  });
});

describe('the impression says the same as the click (same context, no other price or position)', () => {
  it('one shop button: the impression made by a click and the click have the same properties', () => {
    const [link] = rows([offer({ ...BOL, priceEur: 240 }), offer({ ...PASSA, priceEur: 250, shippingEur: null })], 2);
    let element!: ReactElement<{ onClick: (e: unknown) => void }>;
    const Probe = () => {
      element = (RetailerLink as unknown as (p: unknown) => ReactElement<{ onClick: (e: unknown) => void }>)(link!.props);
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    element.props.onClick({ nativeEvent: { type: 'click', button: 0, detail: 1 } });

    expect(sent.map((e) => e.name)).toEqual(['retailer_impression', 'retailer_click']);
    const { trigger, ...impression } = sent[0]!;
    const { clickType, ...click } = sent[1]!;
    delete impression.name;
    delete click.name;
    expect(trigger).toBe('click');
    expect(clickType).toBe('pointer');
    expect(impression).toEqual(click);
    expect(click).toMatchObject({ retailer: 'bolcom', position: 1, offerCount: 2, presentedCount: 2, pricedCount: 2, productSlug: 'grays-test', productType: 'stick', priceEur: 240, totalShownEur: 240, shippingKnown: true });
  });

  it('a second click does not add a second impression', () => {
    const [link] = rows([offer({ ...BOL })], 2);
    let element!: ReactElement<{ onClick: (e: unknown) => void }>;
    const Probe = () => {
      element = (RetailerLink as unknown as (p: unknown) => ReactElement<{ onClick: (e: unknown) => void }>)(link!.props);
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    for (let i = 0; i < 3; i++) element.props.onClick({ nativeEvent: { type: 'click', button: 0, detail: 1 } });
    expect(sent.filter((e) => e.name === 'retailer_impression')).toHaveLength(1);
    expect(sent.filter((e) => e.name === 'retailer_click')).toHaveLength(3);
  });

  it('a right-click makes no impression and no click', () => {
    const [link] = rows([offer({ ...BOL })], 2);
    let element!: ReactElement<{ onClick: (e: unknown) => void }>;
    const Probe = () => {
      element = (RetailerLink as unknown as (p: unknown) => ReactElement<{ onClick: (e: unknown) => void }>)(link!.props);
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    element.props.onClick({ nativeEvent: { type: 'auxclick', button: 2, detail: 1 } });
    expect(sent).toEqual([]);
  });
});

// Final review of opdracht 03: when does a changed context count as another thing seen?
const { retailerContext } = await import('@/lib/analytics/retailerClick');
const { clickPriceFor } = await import('@/lib/analytics/retailerClick');
const stateKey = (over: Record<string, unknown> = {}, price: Record<string, unknown> = {}, offerOver: Record<string, unknown> = {}) =>
  impressionKey(
    retailerContext({
      retailer: 'passasports',
      brand: 'Grays',
      productName: 'Grays Test',
      placement: 'compare_table',
      linkType: 'product',
      network: 'tradetracker',
      offer: { position: 2, offerCount: 4, presentedCount: 4, pricedCount: 4, priceShown: true, ...offerOver },
      product: { productSlug: 'grays-test', productType: 'stick', checked: true },
      price: { priceEur: 100, shippingEur: 0, totalShownEur: 100, shippingKnown: true, isStrictlyLowest: false, ...price },
      ...over,
    }),
  );

describe('what counts as another impression (key of the thing seen)', () => {
  it('a size or length choice that changes nothing the visitor sees is not a new impression', () => {
    expect(stateKey()).toBe(stateKey());
  });

  it('a changed number of buttons or shops is not: opening a folded block does not count its open rows again', () => {
    expect(stateKey({}, {}, { presentedCount: 2 })).toBe(stateKey({}, {}, { presentedCount: 4 }));
    expect(stateKey({}, {}, { offerCount: 3 })).toBe(stateKey({}, {}, { offerCount: 4 }));
  });

  it('a changed amount, shipping or position is another impression', () => {
    expect(stateKey({}, { priceEur: 110, totalShownEur: 110 })).not.toBe(stateKey());
    expect(stateKey({}, { shippingEur: 4.95, totalShownEur: 104.95 })).not.toBe(stateKey());
    // The same total with another split of price and shipping is a different line on the button.
    expect(stateKey({}, { priceEur: 95, shippingEur: 5, totalShownEur: 100 })).not.toBe(stateKey());
    expect(stateKey({}, {}, { position: 1 })).not.toBe(stateKey());
  });

  it('unknown shipping against known shipping is another impression', () => {
    const unknown = { priceEur: 100, totalShownEur: 100, shippingKnown: false };
    expect(stateKey({}, { shippingEur: undefined, ...unknown })).not.toBe(stateKey());
  });

  it('a changed standing among the shops (the badge appears or goes) is another impression', () => {
    const lowest = stateKey({}, { isStrictlyLowest: true });
    const notLowest = stateKey({}, { isStrictlyLowest: false });
    const tied = stateKey({}, { isStrictlyLowest: false, lowestTied: true });
    const unknown = stateKey({}, { isStrictlyLowest: undefined });
    expect(new Set([lowest, notLowest, tied, unknown]).size).toBe(4);
  });

  it('a changed number of shops with a price is another impression', () => {
    expect(stateKey({}, {}, { pricedCount: 3 })).not.toBe(stateKey({}, {}, { pricedCount: 4 }));
  });

  it('the same product in two commercial blocks is two impressions', () => {
    expect(stateKey({ placement: 'card_chips' })).not.toBe(stateKey({ placement: 'compare_table' }));
    expect(stateKey({ placement: 'stickwijzer' })).not.toBe(stateKey({ placement: 'compare_table' }));
  });

  it('another shop or another product is another impression', () => {
    expect(stateKey({ retailer: 'daka' })).not.toBe(stateKey());
    expect(stateKey({ product: { productSlug: 'other', productType: 'stick', checked: true } })).not.toBe(stateKey());
  });
});

describe('lowest total price: impression and click agree, and unknown shipping is never provably the lowest', () => {
  const impressionAndClick = (offers: Offer[], index: number) => {
    sent.length = 0;
    resetImpressions();
    const link = rows(offers, 99)[index]!;
    let element!: ReactElement<{ onClick: (e: unknown) => void }>;
    const Probe = () => {
      element = (RetailerLink as unknown as (p: unknown) => ReactElement<{ onClick: (e: unknown) => void }>)(link.props);
      return null;
    };
    renderToStaticMarkup(createElement(Probe));
    element.props.onClick({ nativeEvent: { type: 'click', button: 0, detail: 1 } });
    const impression = sent.find((e) => e.name === 'retailer_impression')!;
    const click = sent.find((e) => e.name === 'retailer_click')!;
    return { impression, click };
  };

  it('unknown shipping on the cheapest price: no isStrictlyLowest, on both events', () => {
    const offers = [offer({ ...BOL, priceEur: 100, shippingEur: null }), offer({ ...PASSA, priceEur: 105, shippingEur: 0 })];
    const first = impressionAndClick(offers, 0);
    expect(first.click).not.toHaveProperty('isStrictlyLowest');
    expect(first.impression).not.toHaveProperty('isStrictlyLowest');
    expect(first.click).toMatchObject({ shippingKnown: false, totalShownEur: 100 });
    expect(first.click).not.toHaveProperty('shippingEur');
  });

  it('free shipping is 0, a provably lower total is the lowest, a higher one is provably not', () => {
    const offers = [offer({ ...BOL, priceEur: 100, shippingEur: 0 }), offer({ ...PASSA, priceEur: 100, shippingEur: 4.95 })];
    const low = impressionAndClick(offers, 0);
    expect(low.click).toMatchObject({ shippingEur: 0, shippingKnown: true, isStrictlyLowest: true });
    const high = impressionAndClick(offers, 1);
    expect(high.click).toMatchObject({ isStrictlyLowest: false });
    expect(high.click).not.toHaveProperty('lowestTied');
  });

  it('an equal total is shared: false with lowestTied, on both events', () => {
    const offers = [offer({ ...BOL, priceEur: 100, shippingEur: 0 }), offer({ ...PASSA, priceEur: 95, shippingEur: 5 })];
    const a = impressionAndClick(offers, 0);
    expect(a.click).toMatchObject({ isStrictlyLowest: false, lowestTied: true });
    expect(a.impression).toMatchObject({ isStrictlyLowest: false, lowestTied: true });
  });

  it('the impression and the click carry the same price facts as clickPriceFor gives', () => {
    const offers = [offer({ ...BOL, priceEur: 99.999, shippingEur: 0 }), offer({ ...PASSA, priceEur: 120, shippingEur: 4.95 })];
    const { impression, click } = impressionAndClick(offers, 1);
    const expected = clickPriceFor(offers[1]!, offers, true);
    for (const key of ['priceEur', 'shippingEur', 'totalShownEur', 'shippingKnown', 'isStrictlyLowest', 'isLowestShown'] as const) {
      expect(impression[key]).toEqual(expected[key]);
      expect(click[key]).toEqual(expected[key]);
    }
  });
});
