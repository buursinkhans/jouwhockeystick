import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RetailerId } from '@/lib/retailers';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

// The page the link sits on is read from the address; the tests set it here.
let pathname: string | null = '/zaalsticks';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));
// `sent` holds the shop clicks only, as before; the impressions that come with them are in impression.test.ts.
const sent: Record<string, unknown>[] = [];
vi.mock('@/lib/analytics/track', () => ({
  trackEvent: (event: Record<string, unknown>) => {
    if (event.name !== 'retailer_impression') sent.push(event);
  },
}));

const { resetImpressions } = await import('@/lib/analytics/impressions');
const { RetailerLink } = await import('./RetailerLink');
const { ShopPromoLink } = await import('@/components/campaign/ShopPromoLink');

// One valid product page per shop; the link builders accept nothing else.
const PRODUCT_URL: Record<RetailerId, string> = {
  bolcom: 'https://www.bol.com/nl/nl/p/grays-jb-6-hockeystick/9300000304766051/',
  passasports: 'https://www.passasports.nl/grays-jb-6-27055',
  plutosport: 'https://www.plutosport.nl/grays-jb-6-hockeystick-senior',
  hockeycity: 'https://www.hockeycity.nl/estro-3-indoor.html',
  daka: 'https://www.daka.nl/p/grays-db5-sku_106828',
  decathlon: 'https://www.decathlon.nl/p/fibertec-c40-hockeystick/342694/c374m8827856',
  jumbosports: 'https://www.jumbosports.com/grays-jb-6-1234567890',
};
const RETAILER_IDS = Object.keys(PRODUCT_URL) as RetailerId[];

/** Where the sub-ID ends up in each network's link, as it is in the partner report. */
const SUB_ID: Record<RetailerId, (url: URL, expected: string) => boolean> = {
  bolcom: (url, id) => url.searchParams.get('subid') === id,
  passasports: (url, id) => (url.searchParams.get('tt') ?? '').endsWith(`_${id.replaceAll('_', '-')}`),
  plutosport: (url, id) => url.searchParams.get('clickref') === id,
  hockeycity: (url, id) => (url.searchParams.get('tt') ?? '').endsWith(`_${id.replaceAll('_', '-')}`),
  daka: (url, id) => url.searchParams.get('ws') === id,
  decathlon: (url, id) => url.searchParams.get('utm_content') === id,
  jumbosports: (url, id) => url.searchParams.get('ws') === id,
};

const props = (retailer: RetailerId, extra: Record<string, unknown> = {}) => ({
  retailer,
  brand: 'Grays',
  productName: 'Grays JB 6 Composite Hockey Stick',
  placement: 'card_chips' as const,
  productUrl: PRODUCT_URL[retailer],
  children: 'Bekijk',
  ...extra,
});

const hrefOf = (retailer: RetailerId, extra?: Record<string, unknown>) =>
  new URL(/href="([^"]+)"/.exec(renderToStaticMarkup(createElement(RetailerLink, props(retailer, extra))))![1]!.replaceAll('&amp;', '&'));

/** The element RetailerLink renders, with its handlers, rendered inside a real render so the hooks work. */
function rendered(component: unknown, componentProps: Record<string, unknown>): ReactElement<Record<string, (event: unknown) => void>> {
  let element!: ReactElement<Record<string, (event: unknown) => void>>;
  const Probe = () => {
    element = (component as (p: unknown) => ReactElement<Record<string, (event: unknown) => void>>)(componentProps);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return element;
}
const click = (type: string, button: number, detail: number) => ({ nativeEvent: { type, button, detail } });

beforeEach(() => {
  sent.length = 0;
  resetImpressions();
  pathname = '/zaalsticks';
});

describe('the page goes into the partner link next to the generic placement (decision log 2026-12-06)', () => {
  it.each(RETAILER_IDS)('%s: card_chips on /zaalsticks becomes zaalsticks_card_chips in the sub-ID', (retailer) => {
    expect(SUB_ID[retailer](hrefOf(retailer), 'zaalsticks_card_chips')).toBe(true);
  });

  it.each(RETAILER_IDS)('%s: the same card on /sticks and in an article keeps its own page', (retailer) => {
    pathname = '/sticks';
    expect(SUB_ID[retailer](hrefOf(retailer), 'sticks_card_chips')).toBe(true);
    pathname = '/kennis/zaalstick-budget';
    expect(SUB_ID[retailer](hrefOf(retailer), 'kennis_card_chips')).toBe(true);
  });

  it.each(RETAILER_IDS)('%s: a placement that already names its page does not change', (retailer) => {
    expect(SUB_ID[retailer](hrefOf(retailer, { placement: 'compare_table' }), 'compare_table')).toBe(true);
    expect(SUB_ID[retailer](hrefOf(retailer, { placement: 'stickwijzer' }), 'stickwijzer')).toBe(true);
  });

  it.each(RETAILER_IDS)('%s: without a known page nothing changes', (retailer) => {
    pathname = null;
    expect(SUB_ID[retailer](hrefOf(retailer), 'card_chips')).toBe(true);
    pathname = '/iets-onbekends';
    expect(SUB_ID[retailer](hrefOf(retailer), 'card_chips')).toBe(true);
  });

  it('keeps the rest of every partner link as it was: the shop, the programme and the target', () => {
    expect(hrefOf('bolcom').searchParams.get('s')).toBe('1547833');
    expect(hrefOf('passasports').origin + hrefOf('passasports').pathname).toBe('https://www.passasports.nl/tt/passa-nl/');
    expect(hrefOf('plutosport').searchParams.get('awinmid')).toBe('8342');
    expect(hrefOf('hockeycity').searchParams.get('tt')).toMatch(/^27931_/);
    expect(hrefOf('daka').searchParams.get('si')).toBe('7290');
    expect(hrefOf('jumbosports').searchParams.get('si')).toBe('3672');
    expect(hrefOf('decathlon').searchParams.get('utm_campaign')).toBe('2715');
  });

  it('opens in a new tab, as a sponsored link', () => {
    const html = renderToStaticMarkup(createElement(RetailerLink, props('daka')));
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer sponsored"');
  });
});

describe('one shop click per activation of the link', () => {
  it.each(RETAILER_IDS)('%s: a left click, a touch or Ctrl-click is one event', (retailer) => {
    const link = rendered(RetailerLink, props(retailer));
    link.props.onClick!(click('click', 0, 1));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ name: 'retailer_click', retailer, placement: 'card_chips', page: 'zaalsticks', clickType: 'pointer', linkType: 'product' });
  });

  it('Enter on the focused link is one event, marked keyboard', () => {
    rendered(RetailerLink, props('jumbosports')).props.onClick!(click('click', 0, 0));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ retailer: 'jumbosports', clickType: 'keyboard' });
  });

  it('the middle button is one event, marked aux, and only through auxclick', () => {
    const link = rendered(RetailerLink, props('plutosport'));
    link.props.onAuxClick!(click('auxclick', 1, 1));
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ retailer: 'plutosport', clickType: 'aux' });
    // A browser that also sent a click for the middle button would not count twice.
    link.props.onClick!(click('click', 1, 1));
    expect(sent).toHaveLength(1);
  });

  it('the right button and the context menu are no shop click', () => {
    const link = rendered(RetailerLink, props('bolcom'));
    link.props.onAuxClick!(click('auxclick', 2, 1));
    link.props.onClick!(click('click', 2, 1));
    expect(sent).toHaveLength(0);
    expect(link.props.onContextMenu).toBeUndefined();
  });

  it('uses one handler for both events, so the click cannot be counted by two', () => {
    const link = rendered(RetailerLink, props('decathlon'));
    expect(link.props.onClick).toBe(link.props.onAuxClick);
  });

  it('reports the network, the page and the placement, and no web address', () => {
    for (const retailer of RETAILER_IDS) {
      sent.length = 0;
      rendered(RetailerLink, props(retailer)).props.onClick!(click('click', 0, 1));
      const [event] = sent;
      expect(event).toMatchObject({ network: { bolcom: 'bol_partner', passasports: 'tradetracker', hockeycity: 'tradetracker', plutosport: 'awin', daka: 'daisycon', jumbosports: 'daisycon', decathlon: 'odyssey' }[retailer] });
      for (const value of Object.values(event!)) expect(String(value)).not.toMatch(/https?:|\/\//);
    }
  });

  it('adds the product and what the visitor saw, without inventing a missing amount', () => {
    const link = rendered(RetailerLink, props('daka', {
      product: { productSlug: 'grays-jb-6-composite', productType: 'stick' },
      price: { priceEur: 59.95, shippingKnown: false },
      offer: { position: 2, offerCount: 3, priceShown: true },
    }));
    link.props.onClick!(click('click', 0, 1));
    const [event] = sent;
    expect(event).toMatchObject({ productSlug: 'grays-jb-6-composite', productType: 'stick', priceEur: 59.95, shippingKnown: false, position: 2, offerCount: 3 });
    expect(event).not.toHaveProperty('shippingEur');
    expect(event).not.toHaveProperty('totalEur');
  });

  it('an action page is an actie, with the same click types and no product', () => {
    pathname = '/black-friday-hockey';
    const link = rendered(ShopPromoLink, { retailer: 'passasports', url: 'https://www.passasports.nl/black-friday', placement: 'blackfriday', children: 'Actie' });
    link.props.onClick!(click('click', 0, 1));
    link.props.onAuxClick!(click('auxclick', 1, 1));
    expect(sent).toHaveLength(2);
    expect(sent[0]).toMatchObject({ linkType: 'actie', productType: 'actie', page: 'blackfriday', clickType: 'pointer', network: 'tradetracker' });
    expect(sent[1]).toMatchObject({ clickType: 'aux' });
    expect(sent[0]).not.toHaveProperty('productSlug');
  });
});
