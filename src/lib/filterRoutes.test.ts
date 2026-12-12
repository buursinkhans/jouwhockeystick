import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG_FILTER_KEYS } from '@/catalog/filters';
import { FILTERED_PAGES, FILTERED_SEGMENT, SHOE_FILTER_KEYS, STICK_FILTER_KEYS, filterRedirects, filterRewrites, filterVaryHeaders, needsFullNavigation } from './filterRoutes';

// Static landing pages, dynamic filtered views (decision log 2026-12-12).
describe('filter routes', () => {
  it('route every stick filter key and the page number', () => {
    expect([...STICK_FILTER_KEYS].sort()).toEqual([...CATALOG_FILTER_KEYS, 'pagina'].sort());
  });

  it('route every key the shoe choices read', () => {
    const source = readFileSync('src/catalog/shoes/brands.ts', 'utf8');
    const parser = source.slice(source.indexOf('export function parseShoeFilters'), source.indexOf('/** The query string of a set of choices'));
    const read = [...parser.matchAll(/one\('([a-z]+)'\)/g)].map((m) => m[1]);
    expect([...SHOE_FILTER_KEYS].sort()).toEqual([...new Set(read)].sort());
  });

  it('send any one filter key to the dynamic view under the same page', () => {
    const rewrites = filterRewrites();
    expect(rewrites).toContainEqual({ source: '/zaalsticks', has: [{ type: 'query', key: 'lengte' }], destination: `/zaalsticks/${FILTERED_SEGMENT}` });
    expect(rewrites).toContainEqual({ source: '/hockeyschoenen/merk/:merk', has: [{ type: 'query', key: 'type' }], destination: `/hockeyschoenen/merk/:merk/${FILTERED_SEGMENT}` });
    expect(rewrites.every((r) => r.has.length === 1)).toBe(true);
    expect(rewrites).toHaveLength(FILTERED_PAGES.reduce((n, p) => n + p.keys.length, 0));
  });

  it('have a static page without searchParams and a filtered page for each source', () => {
    for (const { source } of FILTERED_PAGES) {
      const dir = `src/app${source.replace(':merk', '[merk]')}`;
      const page = readFileSync(`${dir}/page.tsx`, 'utf8');
      expect(page, dir).toContain('export const revalidate = 86400;');
      expect(page, dir).not.toMatch(/searchParams\s*}/);
      expect(existsSync(`${dir}/${FILTERED_SEGMENT}/page.tsx`), dir).toBe(true);
    }
  });

  it('are wired into next.config.ts before the pages', () => {
    const config = readFileSync('next.config.ts', 'utf8');
    expect(config).toContain('beforeFiles: filterRewrites()');
    expect(config).toContain('...filterRedirects()');
    expect(config).toContain('...filterVaryHeaders()');
  });

  it('send a direct visit to the internal address to the public page', () => {
    expect(filterRedirects()).toContainEqual({ source: `/sticks/${FILTERED_SEGMENT}`, destination: '/sticks', permanent: true });
  });

  it('make the CDN keep a cached copy per filter choice (Netlify-Vary), not per tracking parameter', () => {
    expect(filterVaryHeaders()).toContainEqual({
      source: '/hockeyschoenen',
      headers: [{ key: 'Netlify-Vary', value: 'query=wie|leeftijd|type|budget|kleur|merk' }],
    });
    expect(filterVaryHeaders().map((h) => h.source)).toEqual(FILTERED_PAGES.map((p) => p.source));
  });

  it('open a filtered catalog address as a full page load, and nothing else', () => {
    const origin = 'https://jouwhockeystick.nl';
    const full = (href: string) => needsFullNavigation(new URL(href, origin), origin);
    expect(full('/hockeyschoenen?wie=dames')).toBe(true);
    expect(full('/hockeyschoenen/merk/adidas?type=zaal')).toBe(true);
    expect(full('/zaalsticks?lengte=36#alle-zaalsticks')).toBe(true);
    expect(full('/sticks?pagina=2')).toBe(true);
    expect(full('/hockeyschoenen')).toBe(false);
    expect(full('/hockeyschoenen?utm_source=x')).toBe(false);
    expect(full('/sticks/grays-jb6-composite?lengte=36')).toBe(false);
    expect(full('/hockeyschoenen/wijzer?type=zaal')).toBe(false);
    expect(full('https://example.com/sticks?lengte=36')).toBe(false);
  });
});
