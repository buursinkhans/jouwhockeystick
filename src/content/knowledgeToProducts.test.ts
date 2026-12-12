import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LENGTH_GUIDE, getSizeAdvice } from '@/advice-engine/sizeAdvice';
import SticksPage from '@/app/sticks/SticksView';
import ZaalsticksPage from '@/app/zaalsticks/ZaalsticksView';
import sitemap from '@/app/sitemap';
import { getFieldProducts, getIndoorProducts } from '@/catalog';
import { inCarbonBand } from '@/catalog/carbonBands';
import { applyCatalogFilters, filterLabels, parseCatalogFilters } from '@/catalog/filters';
import { sizeAdviceFor, sizeOptions } from '@/catalog/indoorFinder';
import { lengthCounts } from '@/catalog/lengthCounts';
import { productTargetCount, productTargetHref } from '@/catalog/productLinks';
import { isJuniorStick } from '@/catalog/similar';
import { ArticleBody } from '@/components/article/ArticleBody';
import { productDestination } from '@/lib/analytics/productDestination';
import { getArticlesIncludingScheduled } from './index';
import { getBlogPostsIncludingScheduled } from './blog';
import { LENGTH_ROWS } from './articles/hockeystick-lengte-tabel';

// From knowledge articles to filtered products (2026-12-05).
const now = new Date();
const field = getFieldProducts(now, { includeImported: true });
const indoor = getIndoorProducts(now, { includeImported: true });
const everything = [...getArticlesIncludingScheduled(), ...getBlogPostsIncludingScheduled()];
const targets = everything.flatMap((article) =>
  article.sections.flatMap((section) => section.body.flatMap((block) => (typeof block !== 'string' && block.type === 'productLinks' ? block.links.map((link) => ({ slug: article.slug, ...link })) : []))),
);
const filtersOf = (href: string) => Object.fromEntries(new URL(href, 'https://x.test').searchParams);

describe('carbon and age filters', () => {
  it('counts only a percentage a brand or shop states, in ranges without overlap', () => {
    for (const product of [...field, ...indoor]) {
      const matches = (['tot-30', '31-69', '70-84', '85-plus'] as const).filter((id) => inCarbonBand(product, id));
      const carbon = product.carbonPercentage;
      expect(matches.length, product.slug).toBe(carbon && carbon.source !== 'editorial-estimate' ? 1 : 0);
    }
  });

  it('keeps junior and adult sticks apart', () => {
    const junior = applyCatalogFilters(field, { groep: 'junior' }, now);
    const adult = applyCatalogFilters(field, { groep: 'volwassen' }, now);
    expect(junior.every((p) => p.lengthsInches.value.every((l) => l < 36.5))).toBe(true);
    expect(adult.every((p) => !isJuniorStick(p))).toBe(true);
    expect(junior.length + adult.length).toBe(field.length);
  });

  it('combines filters, ignores invalid values and labels what is active', () => {
    const parsed = parseCatalogFilters({ groep: 'junior', carbon: 'tot-30', bow: 'midbow', lengte: '32' }, []);
    for (const p of applyCatalogFilters(field, parsed, now)) {
      expect(p.lengthsInches.value).toContain(32);
      expect(p.bowProfile?.value).toBe('midbow');
      expect(inCarbonBand(p, 'tot-30')).toBe(true);
      expect(isJuniorStick(p)).toBe(true);
    }
    expect(filterLabels(parsed).map((f) => f.key)).toEqual(['groep', 'lengte', 'bow', 'carbon']);
    expect(parseCatalogFilters({ carbon: '60', groep: 'baby', lengte: '<script>', bow: 'x' }, [])).toEqual({});
  });

  it('shows removable filters on a filtered list, and none without a filter', async () => {
    for (const [Page, path] of [[SticksPage, '/sticks'], [ZaalsticksPage, '/zaalsticks']] as const) {
      const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ groep: 'junior', lengte: '32' }) }));
      expect(html).toContain('aria-label="Actieve filters"');
      expect(html).toContain(`href="${path}?lengte=32#`);
      expect(html).toContain(`href="${path}?groep=junior#`);
      expect(renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))).not.toContain('aria-label="Actieve filters"');
    }
  });
});

describe('links from articles', () => {
  it('has links, and every one opens a list that applies exactly its filters and has results', () => {
    expect(targets.length).toBeGreaterThan(20);
    for (const target of targets) {
      const href = productTargetHref(target.to);
      expect(productDestination(href)?.destinationType, href).toBe('lijst');
      if (target.to.category === 'schoenen') {
        expect(productTargetCount(target.to), href).toBeGreaterThan(0);
        continue;
      }
      const list = target.to.category === 'veld' ? field : indoor;
      const parsed = parseCatalogFilters(filtersOf(href), [...new Set(list.map((p) => p.brand))]);
      expect(Object.keys(parsed).sort(), href).toEqual(Object.keys(target.to.filters).sort());
      const matches = applyCatalogFilters(list, parsed, now);
      expect(matches.length, `${target.slug}: ${href}`).toBeGreaterThan(0);
      const count = productTargetCount(target.to, now);
      if (count !== undefined) expect(count, href).toBe(matches.length);
      else expect(target.to.filters.budget).toBeDefined();
    }
  });

  it('never leads from a children\'s article to adult sticks, or from indoor advice to field sticks', () => {
    for (const target of targets.filter((t) => t.slug === 'zaalstick-voor-kinderen')) {
      expect(target.to).toMatchObject({ category: 'zaal', filters: { groep: 'junior' } });
    }
    for (const target of targets.filter((t) => t.slug.startsWith('zaalstick') || t.slug === 'veldstick-zaalhockey')) {
      expect(target.to.category).toBe('zaal');
    }
  });

  it('renders as plain links without visible markup', () => {
    for (const article of everything) {
      const html = renderToStaticMarkup(createElement(ArticleBody, { article }));
      const text = html.replace(/<[^>]+>/g, ' ');
      expect(text, article.slug).not.toMatch(/\]\(\/|<a |\*\*/);
    }
  });

  it('adds no filtered address to the sitemap', () => {
    expect(sitemap().filter((entry) => entry.url.includes('?'))).toEqual([]);
  });
});

describe('the length table and the calculator', () => {
  it('links every advised size of every row to the field sticks in that length', () => {
    LENGTH_GUIDE.forEach((band, i) => {
      const cell = LENGTH_ROWS[i]![1];
      const links = typeof cell === 'object' ? (cell.links ?? []) : [];
      expect(links.map((l) => l.href)).toEqual(band.sizes.map((s) => `/sticks?lengte=${s}#alle-veldsticks`));
      for (const size of band.sizes) expect(lengthCounts(field)[size], String(size)).toBe(applyCatalogFilters(field, { lengte: size }, now).length);
    });
  });

  it('gives for every whole height the same advice as the stickwijzer, with a list that has sticks', () => {
    const counts = lengthCounts(field);
    for (let height = 95; height <= 210; height++) {
      const advice = sizeAdviceFor(height)!;
      expect(advice).toEqual(getSizeAdvice(height));
      const band = LENGTH_GUIDE.find((b) => height <= b.maxCm)!;
      expect(band.sizes).toContain(advice.primaryInch);
      const [first] = sizeOptions(advice, Object.keys(counts).map(Number));
      expect(first!.available, String(height)).toBe(true);
    }
    expect(sizeAdviceFor(94)).toBeNull();
    expect(sizeAdviceFor(211)).toBeNull();
  });
});

describe('product destinations for the statistics', () => {
  it('reads the type and the filters from an internal link, and nothing else', () => {
    expect(productDestination('/sticks?lengte=34&carbon=tot-30#alle-veldsticks')).toEqual({ destinationPage: '/sticks', destinationType: 'lijst', filterTypes: 'carbon,lengte', filterValues: 'tot-30,34' });
    expect(productDestination('/merken/grays')?.destinationType).toBe('merk');
    expect(productDestination('/sticks/grays-db8-composite')?.destinationType).toBe('product');
    expect(productDestination('/vergelijk/grays-jb-serie')?.destinationType).toBe('vergelijking');
    for (const href of ['/stickwijzer', '/hockeyschoenen/wijzer', '/kennis/low-bow-vs-mid-bow', 'https://example.com/sticks', '//example.com/sticks']) {
      expect(productDestination(href), href).toBeNull();
    }
  });
});
