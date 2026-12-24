import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getAllProducts } from '@/catalog';
import { indexableBrandPages } from '@/catalog/brandPages';
import { indexableSeries } from '@/catalog/series';
import { getShoes } from '@/catalog/shoes';
import { isShoeBrandIndexed } from '@/catalog/shoes/brands';
import { getArticlesIncludingScheduled } from './index';
import { getBlogPostsIncludingScheduled } from './blog';
import { todayInSiteTimeZone } from './schedule';
import { articleSchema } from './types';
import { VELD, veldFaq } from './veld';
import { ZAAL } from './zaal';
import { BRAND_PROFILES, brandAnchor } from './brands';

// Scheduled content is checked too, before it goes live.
const ALL = [
  ...getArticlesIncludingScheduled().map((article) => ({
    base: '/kennis',
    article,
  })),
  ...getBlogPostsIncludingScheduled().map((article) => ({
    base: '/blog',
    article,
  })),
];

function linksIn(text: string): string[] {
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((match) => match[1] ?? '');
}

/** The anchors of the brand cards on /merken, as the page writes them. */
const BRAND_ANCHORS = new Set(BRAND_PROFILES.map((b) => brandAnchor(b.brand)));

/** The page exists and (for articles and posts) is live on `liveFrom`. */
function internalPathExists(path: string, liveFrom: string): boolean {
  const [withoutHash = '', hash] = path.split('#');
  // A brand anchor on /merken must be a brand that has a card there (decision log 2026-11-08).
  if (withoutHash === '/merken' && hash !== undefined) {
    return BRAND_ANCHORS.has(hash);
  }
  const [pathname = ''] = withoutHash.split('?');
  const [, section, slug, brandSlug] = pathname.split('/');
  if (slug === undefined) {
    return existsSync(`src/app/${section}/page.tsx`);
  }
  const liveInTime = (a: { slug: string; publishedAt: string }) =>
    a.slug === slug && a.publishedAt <= liveFrom;
  if (section === 'kennis')
    return getArticlesIncludingScheduled().some(liveInTime);
  if (section === 'blog')
    return getBlogPostsIncludingScheduled().some(liveInTime);
  // The club swap kit (2026-12-24).
  if (section === 'clubs') return slug === 'ruilen' && existsSync('src/app/clubs/ruilen/page.tsx');
  if (section === 'sticks')
    return getAllProducts().some((p) => p.slug === slug);
  // The brand pages (decision log 2026-11-23): an article may only link to one that is indexed.
  if (section === 'merken') return indexableBrandPages().some((e) => e.definition.slug === slug);
  // The series comparisons (wave 1, 2026-11-22): an article may only link to one that is indexed.
  if (section === 'vergelijk') return indexableSeries().some((e) => e.series.slug === slug);
  // The shoe section (#100): the schoenwijzer and every shoe model page.
  // A shoe brand page (decision log 2026-12-04): an article may only link to one that is indexed.
  if (section === 'hockeyschoenen' && slug === 'merk') return brandSlug !== undefined && isShoeBrandIndexed({ slug: brandSlug });
  if (section === 'hockeyschoenen')
    return slug === 'wijzer' || getShoes({ includeImported: true }).some((s) => s.slug === slug);
  return false;
}

describe('copy of the catalog landing pages', () => {
  // /sticks and /zaalsticks render the same inline links as articles.
  const pages = [
    {
      page: '/sticks',
      text: JSON.stringify([VELD, veldFaq(getAllProducts())]),
    },
    { page: '/zaalsticks', text: JSON.stringify(ZAAL) },
  ];

  it.each(pages)('$page only links to pages that exist', ({ text }) => {
    const today = todayInSiteTimeZone();
    for (const href of linksIn(text).filter((h) => h.startsWith('/'))) {
      expect(internalPathExists(href, today), href).toBe(true);
    }
  });
});

describe('articles and blog posts', () => {
  it.each(ALL)(
    '$base/$article.slug validates against the schema',
    ({ article }) => {
      expect(() => articleSchema.parse(article)).not.toThrow();
    },
  );

  it.each(ALL)(
    '$base/$article.slug only links to pages that exist and are live when it is',
    ({ article }) => {
      // A live page may only link to live pages; a scheduled page to pages live by its date.
      const today = todayInSiteTimeZone();
      const liveFrom =
        article.publishedAt > today ? article.publishedAt : today;
      const text = JSON.stringify([article.intro, article.sections]);
      for (const href of linksIn(text).filter((h) => h.startsWith('/'))) {
        expect(internalPathExists(href, liveFrom), href).toBe(true);
      }
    },
  );

  it.each(ALL)(
    '$base/$article.slug makes no "goedkoopst" or "beste prijs" claim',
    ({ article }) => {
      // CLAUDE.md, Commerce: no "goedkoopst", "beste prijs" or "scherpste prijs" (code review 2026-11-08).
      const text = JSON.stringify([article.title, article.seoTitle, article.metaDescription, article.intro, article.sections]);
      expect(text).not.toMatch(/goedkoopst|beste prijs|scherpste prijs/i);
    },
  );

  it.each(ALL)(
    '$base/$article.slug keeps sources out of the text and lists them below',
    ({ article }) => {
      // House style (docs/content-agent.md §3): no "[Bron: …]" links or
      // external links in the running text; sources go in the list below.
      const text = JSON.stringify([article.intro, article.sections]);
      expect(linksIn(text).filter((h) => h.startsWith('http'))).toEqual([]);
      expect(text).not.toContain('[Bron:');
      expect(article.sources.length).toBeGreaterThan(0);
    },
  );

  it.each(ALL)(
    '$base/$article.slug links to the stickwijzer',
    ({ article }) => {
      expect(JSON.stringify(article.sections)).toContain('](/stickwijzer)');
    },
  );

  it('uses unique slugs per section', () => {
    for (const list of [
      getArticlesIncludingScheduled(),
      getBlogPostsIncludingScheduled(),
    ]) {
      const slugs = list.map((a) => a.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });
});

describe('internal links to the shoe section', () => {
  it('accept the overview, the schoenwijzer and model pages, not made-up ones', () => {
    const today = todayInSiteTimeZone();
    for (const href of ['/hockeyschoenen', '/hockeyschoenen?type=zaal', '/hockeyschoenen/wijzer', '/hockeyschoenen/brabo-elite']) {
      expect(internalPathExists(href, today), href).toBe(true);
    }
    expect(internalPathExists('/hockeyschoenen/bestaat-niet', today)).toBe(false);
  });
});
