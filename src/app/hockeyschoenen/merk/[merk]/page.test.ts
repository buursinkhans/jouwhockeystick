import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { getImportedShoes, shoePath } from '@/catalog/shoes';
import { getShoeBrands, shoeBrandPath } from '@/catalog/shoes/brands';
import { formerShoeBrandSlugs } from '@/catalog/shoes/formerBrands';
import { generateMetadata as modelMetadata } from '@/app/hockeyschoenen/[slug]/page';
import ShoeBrandPage from './ShoeBrandView';
import { dynamicParams, generateMetadata, generateStaticParams } from './page';

// These tests cover the site with affiliate links on, so turning them back on stays safe; the live state (off) is tested in src/lib/affiliateSwitch.test.ts.
vi.mock('@/lib/affiliateSwitch', () => ({ AFFILIATE_LINKS_ENABLED: true }));

// Brand pages (decision log 2026-12-04).
const render = async (merk: string, query: Record<string, string> = {}) =>
  renderToStaticMarkup(await ShoeBrandPage({ params: Promise.resolve({ merk }), searchParams: Promise.resolve(query) }));

describe('shoe brand pages', () => {
  it('exist for every brand with lines, and any other address is a 404', async () => {
    expect(generateStaticParams().map((p) => p.merk).sort()).toEqual([...getShoeBrands().map((b) => b.slug), ...formerShoeBrandSlugs()].sort());
    expect(dynamicParams).toBe(false);
    await expect(ShoeBrandPage({ params: Promise.resolve({ merk: 'onbekend-merk' }), searchParams: Promise.resolve({}) })).rejects.toThrow();
  });

  it('redirect to the shoe section once a brand has no lines left', async () => {
    const history = [{ date: '2026-01-01', lines: { 'Verdwenen Merk|model': { senior: 50 }, 'adidas|model': { senior: 60 } } }];
    expect(formerShoeBrandSlugs(history)).toEqual(['verdwenen-merk']);
    for (const merk of formerShoeBrandSlugs()) {
      await expect(render(merk)).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT;replace;/hockeyschoenen;307') });
    }
  });

  it('are indexable, canonical without parameters, while a feed model page stays noindex', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ merk: 'adidas' }) });
    expect(meta.alternates?.canonical).toBe(shoeBrandPath('adidas'));
    expect(meta.robots).toBeUndefined();
    expect(String(meta.title && typeof meta.title === 'object' ? (meta.title as { absolute: string }).absolute : meta.title)).toContain('adidas hockeyschoenen');
    const feed = getImportedShoes()[0]!;
    const feedMeta = await modelMetadata({ params: Promise.resolve({ slug: feed.slug }) });
    expect(feedMeta.robots).toMatchObject({ index: false });
    expect(shoePath(feed)).not.toContain('/merk/');
  });

  it('show one H1, three segments, the explanation and an ItemList without reviews, and no "beste"', async () => {
    const html = await render('adidas');
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const text of ['Instap', 'Midden', 'Top', 'Adviesprijs', 'zegt niets over de kwaliteit', 'Partnerlink', 'Vind je hockeyschoen']) expect(html, text).toContain(text);
    const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]!) as Record<string, unknown>);
    expect(jsonLd.map((j) => j['@type'])).toContain('ItemList');
    expect(JSON.stringify(jsonLd)).not.toMatch(/Review|Rating/);
    expect(html).not.toMatch(/\bbeste\b|korting|voorkomt blessures|gegarandeerd/i);
  });

  it('keeps junior apart, and every choice is a plain link that keeps the others', async () => {
    const html = await render('adidas', { wie: 'junior' });
    expect(html).toContain('>Junior <span');
    expect(html).not.toContain('Heren en dames <span');
    // The next step (veld of zaal) keeps the junior choice in its links.
    expect(html).toContain('href="/hockeyschoenen/merk/adidas?wie=junior&amp;type=zaal"');
    // One H1 and no eyebrow repeating the section name.
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain('class="eyebrow"');
  });

  it('keeps a discounted top shoe in top: the segment is on list price, not on the shop price', async () => {
    const html = await render('adidas', { budget: 'top' });
    expect(html).toContain('Adviesprijs vanaf €125');
  });
});
