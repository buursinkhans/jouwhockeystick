import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ZaalsticksPage, { metadata } from '@/app/zaalsticks/ZaalsticksView';
import { MAX_DESCRIPTION_LENGTH } from '@/lib/site';
import { getIndoorProducts, isFeedImport } from '@/catalog';
import { productPath } from '@/catalog/paths';
import { applyCatalogFilters, parseCatalogFilters } from '@/catalog/filters';
import { getAllBrands } from '@/catalog';
import { ZAAL } from './zaal';
import { LENGTH_HELP } from './lengthHelp';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

/** Claims the data does not support: prices are weekly, shipping is sometimes unknown (decision log 2026-10-29). */
const OVERCLAIMS = /actuele prijs|actuele winkelprijs|altijd inclusief verzending|goedkoopst|beste prijs|korting/i;

const words = (text: string) => text.split(/\s+/).filter(Boolean);

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await ZaalsticksPage({ searchParams: Promise.resolve(params) }));
const all = getIndoorProducts(new Date(), { includeImported: true });
const checked = all.filter((p) => !isFeedImport(p));
const jsonLdTypes = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (m) => (JSON.parse(m[1] ?? '{}') as { '@type'?: string })['@type'],
  );
/** The stick cards in the "all sticks" list, in page order. */
const listed = (html: string) => [...html.slice(html.indexOf('id="alle-zaalsticks"')).matchAll(/<li[^>]*data-slug="([^"]+)"/g)].map((m) => m[1]!);

describe('/zaalsticks copy', () => {
  it('keeps the search title and has the H1 of 2026-12-10, with the head term', async () => {
    expect(ZAAL.seoTitle).toBe('Zaalhockeystick kiezen en kopen: zaalsticks vergeleken');
    expect(ZAAL.title).toBe('Zaalhockeystick kiezen en vergelijken');
    expect(ZAAL.title).toMatch(/zaalhockeystick/i);
    expect(JSON.stringify(metadata.title)).toContain(ZAAL.seoTitle);
    expect(metadata.alternates?.canonical).toMatch(/\/zaalsticks$/);
    const html = await render();
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it('has a meta description that fits and claims only what the data supports', () => {
    expect(ZAAL.metaDescription.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(ZAAL.metaDescription).toMatch(/zaalhockeystick/i);
    expect(ZAAL.metaDescription).toMatch(/kopen/);
    expect(ZAAL.metaDescription).toMatch(/wekelijks bijgewerkte/);
    expect(ZAAL.metaDescription).not.toMatch(OVERCLAIMS);
  });

  it('answers the main question in a short intro with the partner-link disclosure, without promising advice', () => {
    expect(words(ZAAL.intro).length).toBeLessThanOrEqual(80);
    expect(ZAAL.intro.startsWith('Een zaalhockeystick is gemaakt voor')).toBe(true);
    expect(ZAAL.intro).not.toMatch(/korter|lichter/i);
    expect(ZAAL.intro).toMatch(/partnerlinks/);
    expect(ZAAL.intro).not.toMatch(/stickwijzer/i);
    expect(ZAAL.stickwijzerNote).toMatch(/alleen advies voor veldsticks/);
    expect(ZAAL.stickwijzerNote).toMatch(/\]\(\/stickwijzer\)/);
  });

  it('words the buying question from the visitor, with the partner-link disclosure', () => {
    const buying = ZAAL.faq.items.find((item) => /kopen/.test(item.question));
    expect(buying?.question).toBe('Waar kun je een zaalhockeystick kopen?');
    expect(buying?.answer).toMatch(/partnerlinks/);
    expect(buying?.answer).toMatch(/de winkel is de verkoper/);
    expect(buying?.answer).not.toMatch(/\bbeste\b|voordelig|aanrader|bestel nu|nu kopen/i);
  });

  it('stays honest: no overclaims, no best stick, no exclamation mark or dash in running text, no old finder', () => {
    const price = ZAAL.faq.price.answer(20, '€30', '€250');
    expect(price).toMatch(/inclusief verzendkosten als we die kennen/);
    const texts = [
      ZAAL.intro,
      ZAAL.stickwijzerNote,
      ZAAL.levels.intro,
      ZAAL.list.sortNote(7),
      ZAAL.filterNotes.level(1, 2),
      ZAAL.filterNotes.bow(1),
      LENGTH_HELP.help,
      price,
      ...ZAAL.howWeWork.items,
      ...ZAAL.faq.items.map((i) => i.answer),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(OVERCLAIMS);
      expect(text).not.toMatch(/(?<!geen )beste zaalstick|aanrader|!/i);
      expect(text).not.toMatch(/ [–—] /);
      expect(text).not.toMatch(/drie vragen|keuzehulp/i);
    }
  });
});

describe('/zaalsticks without a filter (and without JavaScript)', () => {
  it('has the filters on top, both anchors, the structured data and the change date', async () => {
    const html = await render();
    expect(html).toContain('id="zaal-selector-heading"');
    expect(html).toContain('id="alle-zaalsticks"');
    expect(html).toContain('action="/zaalsticks#alle-zaalsticks"');
    expect(html.indexOf('id="zaal-selector-heading"')).toBeLessThan(html.indexOf(ZAAL.levels.heading));
    expect([...jsonLdTypes(html)].sort()).toEqual(['Article', 'BreadcrumbList', 'FAQPage', 'ItemList']);
    expect(ZAAL.updatedAt).toBe('2026-12-10');
    expect(html).toContain('"dateModified":"2026-12-10"');
    expect(html).toContain('<time dateTime="2026-12-10">10-12-2026</time>');
    expect(html).toContain(ZAAL.sizeHelp.summary);
    expect(html).toContain('href="/kennis/hockeystick-lengte-tabel"');
  });

  it('shows how many levels are our estimate and how many sticks miss a bow profile', async () => {
    const html = await render();
    const estimated = all.filter((p) => p.experienceLevel.source === 'editorial-estimate').length;
    expect(html).toContain(ZAAL.filterNotes.level(estimated, all.length));
    expect(html).toContain(ZAAL.filterNotes.bow(all.filter((p) => !p.bowProfile).length));
  });

  it('has every hand-checked stick as a crawlable link, and no shop-feed stick in the first load', async () => {
    const html = await render();
    for (const product of checked) expect(html, product.slug).toContain(`href="${productPath(product)}"`);
    for (const product of all.filter(isFeedImport)) expect(html, product.slug).not.toContain(`href="${productPath(product)}"`);
    expect(html).toContain(`Toon ook ${all.length - checked.length} sticks`);
  });
});

describe('/zaalsticks with a filter', () => {
  const brands = getAllBrands(new Date(), 'zaal', { includeImported: true });
  const expected = (params: Record<string, string>) => applyCatalogFilters(all, parseCatalogFilters(params, brands), new Date()).map((p) => p.slug);

  it('lists only sticks in the chosen length, never a longer one', async () => {
    const params = { lengte: '33' };
    const html = await render(params);
    const slugs = listed(html);
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) expect(all.find((p) => p.slug === slug)!.lengthsInches.value, slug).toContain(33);
    expect(slugs).toHaveLength(Math.min(48, expected(params).length));
  });

  it('combines the filters, includes shop-feed sticks and leaves out the landing blocks and their markup', async () => {
    const params = { lengte: '36.5', budget: '100' };
    const html = await render(params);
    const slugs = listed(html);
    const all365 = expected(params);
    for (const slug of slugs) expect(all365, slug).toContain(slug);
    expect(html).toContain(ZAAL.list.filtered(all365.length));
    expect(html).not.toContain(ZAAL.levels.heading);
    expect(html).not.toContain(ZAAL.faq.heading);
    expect(jsonLdTypes(html)).toEqual(['BreadcrumbList']);
    expect(html).toContain('Wis filters');
  });

  it('pages a long list and keeps the filter in the page links', async () => {
    const params = { lengte: '36.5' };
    expect(expected(params).length).toBeGreaterThan(48);
    const html = await render({ ...params, pagina: '2' });
    expect(listed(html)[0]).toBeDefined();
    expect(html).toContain('href="/zaalsticks?lengte=36.5#alle-zaalsticks"');
  });

  it('says so when nothing fits, without loosening the filter', async () => {
    const params = { lengte: '24', niveau: 'ervaren' };
    expect(expected(params)).toHaveLength(0);
    const html = await render(params);
    expect(html).toContain(ZAAL.list.none);
    expect(listed(html)).toHaveLength(0);
  });
});
