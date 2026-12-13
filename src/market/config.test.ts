import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getAllArticles } from '@/content';
import { configFingerprint, flattenTerms, KeywordConfig, MAX_TERMS_PER_GROUP, requestGroups, requestsPerRun } from './config';

const raw = JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8'));
const config = KeywordConfig.parse(raw);

describe('keyword configuration (data/markt-trends/zoekwoorden.json)', () => {
  it('holds 50 to 75 terms in the clusters of the assignment', () => {
    const terms = flattenTerms(config);
    expect(terms.length).toBeGreaterThanOrEqual(50);
    expect(terms.length).toBeLessThanOrEqual(75);
    expect(config.clusters.map((c) => c.id)).toEqual(['algemeen', 'advies', 'categorieen', 'schoenen', 'merken', 'seizoen']);
  });
  it('keeps every request within five terms and has no duplicate terms', () => {
    for (const g of requestGroups(config)) expect(g.termen.length).toBeLessThanOrEqual(MAX_TERMS_PER_GROUP);
    const all = flattenTerms(config).map((t) => t.term);
    expect(new Set(all).size).toBe(all.length);
  });
  it('fits the monthly budget: a complete run is far below 200 requests and below the run maximum', () => {
    expect(requestsPerRun(config)).toBeLessThanOrEqual(config.budget.perRunMaximum);
    expect(requestsPerRun(config) * 3).toBeLessThan(config.budget.maandLimiet);
    expect(config.budget.maandLimiet).toBeLessThanOrEqual(200);
  });
  it('puts the anchor in the reference group, first', () => {
    const first = requestGroups(config)[0];
    expect(first?.id).toBe(config.referentieGroep);
    expect(first?.termen).toContain('hockeystick');
  });
  it('points every landing page at a page that exists', () => {
    const slugs = new Set(getAllArticles().map((a) => a.slug));
    const exists = (path: string) => {
      if (path.startsWith('/kennis/')) return slugs.has(path.slice('/kennis/'.length));
      return existsSync(`src/app${path}/page.tsx`);
    };
    const pages = new Set([...config.clusters.flatMap((c) => c.paginas), ...flattenTerms(config).flatMap((t) => t.paginas)]);
    for (const page of pages) expect(exists(page), page).toBe(true);
  });
  it('rejects a group of six terms, an unknown reference group and a duplicate term', () => {
    const bad = (mutate: (c: typeof raw) => void) => { const c = JSON.parse(JSON.stringify(raw)); mutate(c); return KeywordConfig.safeParse(c).success; };
    expect(bad((c) => c.clusters[0].groepen[1].termen.push({ term: 'extra term' }))).toBe(false);
    expect(bad((c) => { c.referentieGroep = 'bestaat-niet'; })).toBe(false);
    expect(bad((c) => { c.clusters[0].groepen[1].termen[0].term = 'hockeystick'; })).toBe(false);
    expect(bad((c) => { c.budget.maandLimiet = 300; })).toBe(false);
    expect(bad((c) => { c.onbekendVeld = 1; })).toBe(false);
  });
  it('changes the fingerprint when the keyword list changes, not when only the explanation does', () => {
    const base = configFingerprint(config);
    const other = JSON.parse(JSON.stringify(raw)); other.clusters[0].groepen[1].termen[0].term = 'hockeystick kopen online';
    expect(configFingerprint(KeywordConfig.parse(other))).not.toBe(base);
    const same = JSON.parse(JSON.stringify(raw)); same.toelichting = 'andere tekst';
    expect(configFingerprint(KeywordConfig.parse(same))).toBe(base);
  });
});
