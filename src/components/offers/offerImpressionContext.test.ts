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
