import { describe, expect, it } from 'vitest';
import { getAllProducts } from '@/catalog';
import { getOffers } from '@/catalog/offers';
import { getShoes } from '@/catalog/shoes';
import { getShoeOffers } from '@/catalog/shoes/offers';
import { AFFILIATE_LINKS_ENABLED } from './affiliateSwitch';
import { RETAILERS, SHOP_LINK_REL, clickNetwork, shopPageUrl, type RetailerId } from './retailers';
import { BLACK_FRIDAY_PROMOS } from '@/content/blackFriday';

/** Anything that lets a shop or a network see that a visitor came through us. */
const TRACKING = /partner\.bol\.com|awin1\.com|\/tt\/|tradetracker|partner\.daka\.nl|ds1\.nl|[?&](tt|utm_[a-z]+|subid|clickref|ws|wi|awc)=/i;
/** The site says or implies that it earns something on a purchase. */
const FEE_CLAIM = /partnerlinks?\b(?!\))|krijgen (wij|we) (dan )?een (kleine )?vergoeding|een klein bedrag van de winkel|ons een vergoeding|betalen ons per aankoop|zo verdienen we geld|affiliatenetwerk (TradeTracker|Awin|Daisycon|Odyssey)/i;

// Runs only while the switch is off (decision log 2026-12-26). With it on, the other tests cover the tracking links.
describe.skipIf(AFFILIATE_LINKS_ENABLED)('affiliate links are off', () => {
  it('gives every shop button of every stick and shoe a plain link to the shop', () => {
    const offers = [...getAllProducts(new Date(), { includeImported: true }).flatMap((p) => getOffers(p)), ...getShoes({ includeImported: true }).flatMap((s) => getShoeOffers(s))];
    expect(offers.length).toBeGreaterThan(500);
    const seen = new Set<RetailerId>();
    const bad: string[] = [];
    for (const { retailer, productUrl } of offers) {
      const url = RETAILERS[retailer].getUrl({ productName: 'x', brand: 'Grays', placement: 'productpagina', productUrl });
      if (url === null || TRACKING.test(url) || (productUrl && url !== productUrl)) bad.push(`${retailer}: ${url}`);
      seen.add(retailer);
    }
    expect(bad).toEqual([]);
    expect([...seen].sort()).toEqual(Object.keys(RETAILERS).sort());
  });

  it('keeps the bol.com search and the action pages plain too, and still refuses a foreign page', () => {
    const search = RETAILERS.bolcom.getUrl({ productName: 'JDH X93', brand: 'JDH', placement: 'catalogus' });
    expect(search).toBe('https://www.bol.com/nl/nl/s/?searchtext=JDH+X93+hockeystick');
    for (const p of BLACK_FRIDAY_PROMOS) expect(shopPageUrl(p.retailer, p.url, 'blackfriday')).toBe(p.url);
    expect(shopPageUrl('daka', 'https://example.com/sale', 'blackfriday')).toBeNull();
    expect(RETAILERS.daka.getUrl({ productName: 'x', brand: 'Grays', placement: 'catalogus', productUrl: 'https://example.com/p/x' })).toBeNull();
  });

  it('marks no link as sponsored and reports no network', () => {
    expect(SHOP_LINK_REL).toBe('noopener noreferrer nofollow');
    expect(clickNetwork('bolcom')).toBeUndefined();
  });

  it('says nowhere in the site texts that we earn a fee', async () => {
    const modules = import.meta.glob<Record<string, unknown>>(['../content/**/*.ts', './site.ts', '!../content/**/*.test.ts']);
    expect(Object.keys(modules).length).toBeGreaterThan(40);
    const bad: string[] = [];
    for (const [file, load] of Object.entries(modules)) {
      const text = JSON.stringify(Object.values(await load())) ?? '';
      const hit = FEE_CLAIM.exec(text.replaceAll('/methodiek#partnerlinks', '').replaceAll('"partnerLinks":', ''));
      if (hit) bad.push(`${file}: …${text.slice(Math.max(0, hit.index - 60), hit.index + 80)}…`);
    }
    expect(bad).toEqual([]);
  });
});
