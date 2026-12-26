import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Product } from '@/catalog/types';
import type { Offer } from '@/catalog/offers/sort';
import { RETAILERS, SHIPPING, retailerNames } from '@/lib/retailers';
import { INTRO, VERGELIJKEN } from '@/content/vergelijken';
import type * as CatalogModule from '@/catalog';
import type * as OffersModule from '@/catalog/offers';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

// /prijsvergelijker (decision log 2026-12-01, phase 2). The page reads a made-up catalog here, so every number
// on it has to come from data: three sticks, two shops, a known date of the last feed read.
const today = new Date().toISOString().slice(0, 10);
const FAKE = ['a', 'b', 'c'].map((slug) => ({ slug }) as unknown as Product);
const OFFERS: Record<string, Offer[]> = {
  a: [
    { retailer: 'bolcom', productUrl: 'https://example.com/1', priceEur: 100, shippingEur: 0, inStock: true, readAt: today },
    { retailer: 'daka', productUrl: 'https://example.com/2', priceEur: 90, shippingEur: 4.95, inStock: true, readAt: today },
  ],
  b: [{ retailer: 'daka', productUrl: 'https://example.com/3', priceEur: 80, shippingEur: 4.95, inStock: true, readAt: today }],
  c: [],
};

vi.mock('@/catalog', async (importOriginal) => ({ ...(await importOriginal<typeof CatalogModule>()), getAllProducts: () => FAKE }));
vi.mock('@/catalog/offers', async (importOriginal) => ({
  ...(await importOriginal<typeof OffersModule>()),
  getOffers: (product: { slug: string }) => OFFERS[product.slug] ?? [],
}));
vi.mock('@/catalog/feedDates', () => ({ getFeedReadDates: () => ({ from: '2026-11-25', to: '2026-11-30' }) }));
// The tracking component runs in the browser; here it only has to render nothing.
vi.mock('@/components/compare/CompareViewTracking', () => ({ CompareViewTracking: () => null }));

const { default: VergelijkenPage } = await import('./page');
const html = renderToStaticMarkup(createElement(VergelijkenPage));
const plain = (markup: string) =>
  markup
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ');
const text = plain(html);
const sectionText = (id: string) => {
  const start = html.lastIndexOf('<section', html.indexOf(`id="${id}"`));
  return plain(html.slice(start, html.indexOf('</section>', start)));
};

describe('the page: structure and SEO', () => {
  it('has one H1 and answers the question in the intro, in far fewer than 80 words', () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(VERGELIJKEN.h1);
    expect(INTRO.split(/\s+/).length).toBeLessThan(80);
    expect(INTRO).toMatch(/partnerwinkels/);
    expect(INTRO).toMatch(/inclusief verzending/);
    expect(text).toContain(INTRO);
  });

  it('has headings in question form, with the number of shops from retailers.ts', () => {
    const headings = [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map((m) => m[1] as string);
    expect(headings.length).toBeGreaterThanOrEqual(9);
    for (const heading of headings) expect(heading, heading).toMatch(/\?$/);
    expect(headings).toContain(`Welke ${Object.keys(RETAILERS).length} partnerwinkels vergelijken we?`);
  });

  it('links to /methodiek and /interesse, and to the stickwijzer and the overview', () => {
    for (const href of ['/methodiek', '/interesse', '/stickwijzer', '/sticks']) expect(html).toContain(`href="${href}"`);
  });

  it('has structured data of the kind /methodiek has: one WebPage with its dates', () => {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1] as string));
    // Next to the breadcrumb data of the breadcrumb component: no other kind.
    const kinds = blocks.map((block) => block['@type']).sort();
    expect(kinds).toEqual(['BreadcrumbList', 'WebPage']);
    expect(blocks.find((block) => block['@type'] === 'WebPage')).toMatchObject({ datePublished: VERGELIJKEN.publishedAt, dateModified: '2026-11-30' });
  });
});

describe('the page: every number, name and date comes from data', () => {
  it('names the number of shops from retailers.ts and says "bij 1 van de 3 sticks" for the made-up catalog', () => {
    const shops = Object.keys(RETAILERS).length;
    expect(text).toContain(`We kijken bij ${shops} partnerwinkels`);
    expect(text).toContain(`We vergelijken ${shops} partnerwinkels, niet elke winkel in Nederland.`);
    // a has two shops with a current price, b one, c none.
    expect(text).toContain('Bij 1 van de 3 sticks staat een vergelijking van twee of meer winkels.');
  });

  it('shows the date of the last feed read, in the header, in the line at the end and in the data', () => {
    expect(text).toContain('Laatste update: 30-11-2026.');
    expect(html).toContain('dateTime="2026-11-30"');
  });

  it('puts the shop cards in alphabetical order, one per shop of retailers.ts, with the count of sticks of the made-up catalog', () => {
    const cards = [...html.matchAll(/<li class="card[^"]*">([\s\S]*?)<\/li>/g)].map((m) => m[1] as string);
    const names = cards.map((card) => /<h3[^>]*>([^<]*)<\/h3>/.exec(card)?.[1]);
    expect(names).toEqual(retailerNames());
    const cardOf = (name: string) => cards[names.indexOf(name)]!.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    expect(cardOf('Daka')).toContain('2 sticks uit onze catalogus');
    expect(cardOf('bol.com')).toContain('1 stick uit onze catalogus');
    expect(cardOf('Plutosport')).toContain('0 sticks uit onze catalogus');
  });

  it('gives the shipping of every shop from SHIPPING, with the source as text and the check date', () => {
    for (const [id, terms] of Object.entries(SHIPPING)) {
      expect(text, id).toContain(`Nagekeken op`);
      expect(text, id).toContain(new URL(terms.sourceUrl).hostname.replace(/^www\./, ''));
    }
    expect(text).toContain('onder €25: onbekend');
    expect(text).toContain('Wat onbekend is, staat erbij');
  });

  it('gives all shop cards the same look', () => {
    const classes = [...html.matchAll(/<li class="(card[^"]*)">/g)].map((m) => m[1]);
    expect(classes).toHaveLength(Object.keys(RETAILERS).length);
    expect(new Set(classes).size).toBe(1);
    expect(classes[0]).toContain('h-full');
  });
});

describe('the page: no logos, no shop links, no claims', () => {
  it('has no image at all and no link to any shop or other website, only to this site and to the contact address', () => {
    expect(html).not.toMatch(/<img\b|<svg\b[^>]*class="[^"]*logo/i);
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1] as string);
    for (const href of hrefs) expect(href, href).toMatch(/^(\/|#|mailto:)/);
    for (const { label } of Object.values(RETAILERS)) expect(html.toLowerCase()).not.toMatch(new RegExp(`href="https?://[^"]*${label.toLowerCase().replace(/[^a-z]/g, '')}`));
  });

  it('never says "beste prijs", "korting", "goedkoopste van Nederland", "commissie" or a percentage, outside the list of what we do not do', () => {
    // That list names two of the words on purpose: "Geen \"beste prijs\"-claims en geen kortingsbedragen".
    const outside = text.replace(sectionText('niet'), ' ');
    expect(outside).not.toMatch(/beste prijs|beste stick|korting|goedkoopste van nederland|commissie|schaarste|tijdsdruk|%|nog \d+ op voorraad|reviews?\b/i);
    expect(text).not.toMatch(/commissie|goedkoopste van nederland|%/i);
  });

  it('lists what we do not do, as the owner wrote it', () => {
    expect(sectionText('niet')).toContain('Geen "beste prijs"-claims en geen kortingsbedragen of doorgestreepte prijzen.');
    expect(sectionText('niet')).toContain('Geen winkel hoger zetten omdat die meer betaalt.');
    expect(sectionText('niet')).toContain('Geen betaling of bestelling via onze site.');
  });

  it('says that the fee plays no part and that nothing is sold here', () => {
    expect(text).toContain('De vergoeding die een winkel ons betaalt speelt geen rol in de volgorde, de aanbeveling of de tekst.');
    expect(text).toContain('Wij verkopen niets.');
    expect(text).toContain('De winkel is de verkoper.');
  });

  it('says honestly where the text and the practice differ: the Daka exception, with its number from data', () => {
    // The made-up catalog has no Daka link without a model year in DAKA_OFFERS only if the real file has none; the sentence follows the data.
    expect(text).toMatch(/Eén uitzondering: bij Daka koppelen we ook op merk en model als het modeljaar in de feed ontbreekt en er maar één kandidaat is\. Dat geldt nu voor \d+ sticks?\./);
  });
});
