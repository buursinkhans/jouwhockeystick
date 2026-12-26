import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HockeyschoenenPage, { metadata as overviewMetadata } from '@/app/hockeyschoenen/HockeyschoenenView';
import ShoePage, { generateMetadata, generateStaticParams } from '@/app/hockeyschoenen/[slug]/page';
import { getIndexedShoeBrands, getShoeBrands, shoeBrandPath } from '@/catalog/shoes/brands';
import sitemap from '@/app/sitemap';
import { getCuratedShoes, getImportedShoes, getShoeBySlug, getShoeListings, shoePath } from '@/catalog/shoes';
import { shoeCertainty } from '@/catalog/shoes/certainty';
import { getShoeOffers } from '@/catalog/shoes/offers';
import { UNKNOWN, type Shoe } from '@/catalog/shoes/types';
import { plainText } from '@/components/article/inlineMarkup';
import { SHIPPING, shippingCostEur } from '@/lib/retailers';
import { SITE_URL } from '@/lib/site';
import { HOCKEYSCHOENEN, NON_MARKING_WARNING, checksFor } from './hockeyschoenen';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

/** Phase 2 of /hockeyschoenen (decision log 2026-11-01). */
const overview = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(await HockeyschoenenPage({ searchParams: Promise.resolve(query) }));
const modelPage = async (slug: string) => renderToStaticMarkup(await ShoePage({ params: Promise.resolve({ slug }) }));
const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]!) as Record<string, unknown>);
const curated = (slug: string) => getCuratedShoes().find((s) => s.slug === slug)!;

/** Claims the keuzemodel forbids (§8, §3.3) and the site never makes. */
const FORBIDDEN = /beste (hockey)?schoen|voorkomt (enkel)?blessures|gegarandeerd|perfecte pasvorm|\d+\s?% match|gripscore|goedkoopste? (winkel|prijs|aanbieding)|beste prijs|korting/i;

afterEach(() => vi.useRealTimers());

describe('model certainty (laag C per model)', () => {
  it('rates feed models as insufficient and checked models by what is confirmed', () => {
    for (const shoe of getImportedShoes()) expect(shoeCertainty(shoe), shoe.slug).toBe('onvoldoende-informatie');
    // Surface or non-marking confirmed by the brand: good basis, no fit data needed (owner, 2026-11-01).
    expect(shoeCertainty(curated('grays-aerocage-x10'))).toBe('goede-onderbouwing');
    expect(shoeCertainty(curated('brabo-force-zaal'))).toBe('goede-onderbouwing');
    // Non-marking only estimated from the photo: conditional.
    expect(shoeCertainty(curated('osaka-furo-court'))).toBe('voorwaardelijk');
    // No surface claim: conditional; field or indoor unknown: insufficient.
    expect(shoeCertainty(curated('brabo-elite'))).toBe('voorwaardelijk');
    const x10: Shoe = curated('grays-aerocage-x10');
    expect(shoeCertainty({ ...x10, surfaceWater: UNKNOWN, surfaceSand: UNKNOWN })).toBe('voorwaardelijk');
    expect(shoeCertainty({ ...x10, category: UNKNOWN })).toBe('onvoldoende-informatie');
  });

  it('warns on every indoor shoe whose non-marking sole is not confirmed by brand or shop', async () => {
    for (const slug of ['osaka-furo-court', 'the-indian-maharadja-pro-slim-indoor']) {
      const html = await modelPage(slug);
      expect(html, slug).toContain(NON_MARKING_WARNING.inschatting);
      expect(html, slug).toContain('Voorwaardelijk');
    }
    // Confirmed by Brabo: no warning of its own (cards of similar models may carry theirs).
    const brabo = await modelPage('brabo-force-zaal');
    expect(brabo).not.toContain(NON_MARKING_WARNING.inschatting);
    expect(brabo).not.toContain(NON_MARKING_WARNING.onbekend);
    expect(await modelPage('grays-aerocage-x10')).not.toContain('non-marking is');
    const feedIndoor = getImportedShoes().find((s) => s.category.value === 'zaal')!;
    expect(await modelPage(feedIndoor.slug)).toContain(NON_MARKING_WARNING.onbekend);
    // And on the cards in the overview.
    expect(await overview({ type: 'zaal' })).toContain('Niet bevestigd dat de zool non-marking is.');
  });
});

describe('shoe offers', () => {
  it('turn the feed listings into offers with the shops’ shipping, and no inch lengths', () => {
    for (const shoe of getCuratedShoes()) {
      const listings = getShoeListings(shoe.slug);
      const offers = getShoeOffers(shoe);
      expect(offers.map((o) => o.retailer), shoe.slug).toEqual(listings.map((l) => l.shop));
      for (const offer of offers) {
        expect(offer.shippingEur).toBe(shippingCostEur(SHIPPING[offer.retailer], offer.priceEur!));
        expect(offer.lengths).toBeUndefined();
      }
    }
  });
});

describe('/hockeyschoenen overview', () => {
  it('answers the main question in the first 80 words and has unique metadata', () => {
    const first80 = plainText(HOCKEYSCHOENEN.intro).split(/\s+/).slice(0, 80).join(' ').toLowerCase();
    expect(first80).toContain('welke hockeyschoenen');
    for (const word of ['veld', 'zaal', 'non-marking', 'pasvorm']) expect(first80).toContain(word);
    expect(overviewMetadata.alternates?.canonical).toBe('/hockeyschoenen');
    expect(HOCKEYSCHOENEN.metaDescription.length).toBeLessThanOrEqual(158);
  });

  it('shows the brand grid first and the checked models with their badge, with one H1', async () => {
    const html = await overview();
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const brand of getShoeBrands()) expect(html, brand.slug).toContain(`href="${shoeBrandPath(brand.brand)}"`);
    for (const shoe of getCuratedShoes()) expect(html).toContain(`href="${shoePath(shoe)}"`);
    expect(html.indexOf('Per merk')).toBeLessThan(html.indexOf(HOCKEYSCHOENEN.checked.heading));
    expect(html).toContain('Gecontroleerd');
    expect(html).toContain('Pascontrole');
    expect(html).not.toMatch(FORBIDDEN);
  });

  it('links no feed model on the overview: they are on the brand pages', async () => {
    const html = await overview();
    for (const shoe of getImportedShoes()) expect(html, shoe.slug).not.toContain(`href="${shoePath(shoe)}"`);
    expect(html).not.toContain('aanbod-schoenen.json');
  });

  it('filters on field or indoor and on age, and never counts an unknown kind as a match', async () => {
    const html = await overview({ type: 'zaal', wie: 'heren' });
    const zaalSenior = getCuratedShoes().filter((s) => s.category.value === 'zaal' && s.ageGroup === 'senior');
    expect(zaalSenior.length).toBeGreaterThan(0);
    expect(html).toContain(`${HOCKEYSCHOENEN.checked.heading} <span class="font-normal text-lijngrijs">(${zaalSenior.length})`);
    for (const shoe of getCuratedShoes().filter((s) => !zaalSenior.includes(s))) expect(html, shoe.slug).not.toContain(`href="${shoePath(shoe)}"`);
    expect(html).toContain('aria-current="page"');
  });
});

describe('shoe model page', () => {
  it('has one H1, the status, the checks, the sources, "Waar te koop" and the fit check', async () => {
    const html = await modelPage('grays-aerocage-x10');
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const text of ['Basis en zekerheid', 'Goede onderbouwing', HOCKEYSCHOENEN.model.checkHeading, HOCKEYSCHOENEN.model.specsHeading, 'Waar te koop', 'Pascontrole']) {
      expect(html).toContain(text);
    }
    expect(html).toContain('rock-solid stability on both water- and sand-based turfs');
    expect(html).toContain('href="https://www.grays-hockey.com/products/aerocage-x10-shoe"');
    // Shop links carry the shoe placement; the shop is the seller.
    expect(html).toMatch(/passasports[^"]*schoenpagina|schoenpagina[^"]*passasports/i);
    expect(html).toContain('de winkel is de verkoper');
    expect(html).toContain('voor één paar');
  });

  it('never makes a forbidden claim on any checked model page', async () => {
    for (const shoe of getCuratedShoes()) expect(await modelPage(shoe.slug), shoe.slug).not.toMatch(FORBIDDEN);
  });

  it('describes only visible, current prices in the structured data, and never a review or rating', async () => {
    const html = await modelPage('grays-aerocage-x10');
    const product = jsonLd(html).find((d) => d['@type'] === 'Product')!;
    expect(JSON.stringify(product)).not.toMatch(/Review|AggregateRating|ratingValue/);
    expect(product.offers).toBeDefined();
    // More than 14 days after the feed was read the amounts disappear, and so does the Product block:
    // without offers (and without reviews) Google counts it as an invalid item (decision log 2026-11-12).
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-06-01'));
    expect(jsonLd(await modelPage('grays-aerocage-x10')).find((d) => d['@type'] === 'Product')).toBeUndefined();
  });

  it('keeps feed models out of Google and checked models in', async () => {
    const feedShoe = getImportedShoes()[0]!;
    const feedMeta = await generateMetadata({ params: Promise.resolve({ slug: feedShoe.slug }) });
    expect(feedMeta.robots).toMatchObject({ index: false, follow: true });
    const checkedMeta = await generateMetadata({ params: Promise.resolve({ slug: 'brabo-elite' }) });
    expect(checkedMeta.robots).toBeUndefined();
    expect(checkedMeta.alternates?.canonical).toBe('/hockeyschoenen/brabo-elite');
    expect(await modelPage(feedShoe.slug)).toContain(HOCKEYSCHOENEN.model.feedNotice);
    expect(generateStaticParams()).toHaveLength(getCuratedShoes().length + getImportedShoes().length);
  });

  it('lists what is still to check instead of showing unknowns as strengths', () => {
    const elite = checksFor(curated('brabo-elite'));
    expect(elite.join(' ')).toMatch(/water, zand of semi-water/);
    expect(elite.join(' ')).toMatch(/pasvorm bij voorvoet, hiel en wreef/);
    expect(checksFor(curated('osaka-furo-court')).join(' ')).toMatch(/non-marking/);
    expect(checksFor(curated('brabo-force-zaal')).join(' ')).not.toMatch(/non-marking/);
    expect(checksFor(curated('asics-gel-peake-3')).join(' ')).toMatch(/van de winkel, niet van het merk/);
    expect(checksFor(getShoeBySlug(getImportedShoes()[0]!.slug)!)[0]).toMatch(/nog niet gecontroleerd/);
  });
});

describe('navigation, sitemap and llms.txt', () => {
  it('lists the overview, the indexed brand pages and the checked models in the sitemap, not the feed models', () => {
    const urls = sitemap().map((e) => e.url);
    const indexed = new Set(getIndexedShoeBrands().map((b) => b.slug));
    for (const brand of getShoeBrands()) expect(urls.includes(`${SITE_URL}${shoeBrandPath(brand.brand)}`), brand.slug).toBe(indexed.has(brand.slug));
    expect(urls).toContain(`${SITE_URL}/hockeyschoenen`);
    for (const shoe of getCuratedShoes()) expect(urls).toContain(`${SITE_URL}${shoePath(shoe)}`);
    for (const shoe of getImportedShoes()) expect(urls).not.toContain(`${SITE_URL}${shoePath(shoe)}`);
  });

  it('links the section from the menu, the footer and quietly from the stickwijzer result', () => {
    for (const file of ['src/components/layout/Header.tsx', 'src/components/layout/Footer.tsx', 'src/components/stickwijzer/QuizResult.tsx', 'src/app/llms.txt/route.ts']) {
      expect(readFileSync(file, 'utf8'), file).toContain('/hockeyschoenen');
    }
    expect(readFileSync('src/components/stickwijzer/QuizResult.tsx', 'utf8')).toContain('Ook nieuwe hockeyschoenen nodig?');
    // Not on the homepage hero.
    expect(readFileSync('src/app/page.tsx', 'utf8')).not.toContain('/hockeyschoenen');
  });
});

describe('non-marking estimate in the property table', () => {
  it('never shows an estimated non-marking sole as confirmed', async () => {
    const html = await modelPage('osaka-furo-court');
    expect(html).toMatch(/Non-marking zool<\/dt><dd[^>]*><span>Aangenomen \(inschatting, niet bevestigd\)<\/span>/);
    expect(await modelPage('brabo-force-zaal')).toMatch(/Non-marking zool<\/dt><dd[^>]*><span>Bevestigd<\/span>/);
  });
});
