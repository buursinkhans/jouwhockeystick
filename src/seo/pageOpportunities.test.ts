import { describe, expect, it } from 'vitest';
import { CATEGORY_CRITERIA, PAGE_THRESHOLDS, classifyPages, seasonOf, type GooglePage, type OrganicPage } from './pageOpportunities';

// All figures are made up.
const g = (path: string, impressions: number, clicks: number, position: number): GooglePage => ({ path, impressions, clicks, position });
const o = (path: string, sessies: number, winkelklik: number, productInteresse = 0): OrganicPage => ({ path, sessies, winkelklik, productInteresse, winkelVertoning: 0, sessiesMetVertoning: 0 });
const classify = (over: Partial<Parameters<typeof classifyPages>[0]> = {}) => classifyPages({ google: [], previousGoogle: [], organic: null, previousOrganic: null, month: 12, ...over });
const of = (rows: ReturnType<typeof classify>, path: string) => rows.find((r) => r.pagina === path)!;

describe('the six categories and their criteria', () => {
  it('has a written criterion for every category', () => {
    expect(Object.keys(CATEGORY_CRITERIA).sort()).toEqual(['Aandacht nodig', 'Conversiekans', 'Eerste pagina bereiken', 'Groeipagina', 'Groeipotentieel', 'Snel resultaat']);
    for (const text of Object.values(CATEGORY_CRITERIA)) expect(text.length).toBeGreaterThan(40);
  });

  it('Snel resultaat: position 4 to 10, enough impressions, CTR under the median', () => {
    const rows = classify({ google: [g('/a', 500, 5, 6), g('/b', 500, 50, 6), g('/c', 500, 25, 2), g('/d', 500, 20, 8)] });
    expect(of(rows, '/a').categorieen).toContain('Snel resultaat');
    expect(of(rows, '/b').categorieen).not.toContain('Snel resultaat'); // CTR 10% is above the median
    expect(of(rows, '/c').categorieen).not.toContain('Snel resultaat'); // already position 2
  });

  it('Eerste pagina bereiken: position 10,01 to 20 with at least 50 impressions', () => {
    const rows = classify({ google: [g('/a', 60, 1, 12), g('/b', 40, 1, 12), g('/c', 600, 9, 22)] });
    expect(of(rows, '/a').categorieen).toEqual(['Eerste pagina bereiken']);
    expect(of(rows, '/b').categorieen).toEqual([]);
    expect(of(rows, '/c').categorieen).toEqual([]);
  });

  it('Groeipotentieel: impressions up 25% on a previous period that had enough', () => {
    const rows = classify({ google: [g('/a', 130, 2, 30), g('/b', 120, 2, 30), g('/c', 60, 1, 30)], previousGoogle: [g('/a', 100, 2, 30), g('/b', 100, 2, 30), g('/c', 10, 0, 30)] });
    expect(of(rows, '/a').categorieen).toContain('Groeipotentieel');
    expect(of(rows, '/b').categorieen).not.toContain('Groeipotentieel');
    expect(of(rows, '/c').categorieen).not.toContain('Groeipotentieel'); // 10 to 60 is not a trend
  });

  it('Conversiekans needs enough sessions and a site average that means something', () => {
    const many = [o('/a', 60, 0), o('/b', 100, 20), o('/c', 40, 6)];
    const rows = classify({ organic: many, previousOrganic: [] });
    expect(of(rows, '/a').categorieen).toContain('Conversiekans'); // 0% against a site average of 13%
    expect(of(rows, '/b').categorieen).not.toContain('Conversiekans');
    const few = classify({ organic: [o('/a', 40, 0), o('/b', 20, 4)], previousOrganic: [] });
    expect(of(few, '/a').categorieen).not.toContain('Conversiekans'); // the site average rests on 60 sessions
  });

  it('Groeipagina and Aandacht nodig compare organic sessions with the previous period', () => {
    const rows = classify({ organic: [o('/up', 130, 0), o('/down', 70, 0), o('/same', 100, 0), o('/tiny', 6, 0)], previousOrganic: [o('/up', 100, 0), o('/down', 100, 0), o('/same', 100, 0), o('/tiny', 2, 0)] });
    expect(of(rows, '/up').categorieen).toContain('Groeipagina');
    expect(of(rows, '/down').categorieen).toContain('Aandacht nodig');
    expect(of(rows, '/same').categorieen).toEqual([]);
    expect(of(rows, '/tiny').categorieen).toEqual([]); // 2 to 6 is not a trend
  });

  it('Aandacht nodig also follows a fall in Google clicks, once', () => {
    const rows = classify({ google: [g('/a', 300, 30, 5)], previousGoogle: [g('/a', 300, 60, 5)], organic: [o('/a', 60, 0)], previousOrganic: [o('/a', 100, 0)] });
    expect(of(rows, '/a').categorieen.filter((c) => c === 'Aandacht nodig')).toHaveLength(1);
  });
});

describe('small numbers, missing sources and seasons', () => {
  it('says "onvoldoende data" instead of guessing', () => {
    const rows = classify({ google: [g('/a', 20, 1, 6)] });
    expect(of(rows, '/a')).toMatchObject({ oordeel: 'onvoldoende data', categorieen: [] });
  });

  it('gives no category that needs PostHog while the organic data is missing, and says why', () => {
    const rows = classify({ google: [g('/a', 500, 5, 6)] });
    expect(of(rows, '/a').organisch).toBeNull();
    expect(of(rows, '/a').noten.join(' ')).toContain('gevalideerd');
  });

  it('keeps Google clicks and sessions apart: a page can have sessions without Google data and the other way round', () => {
    const rows = classify({ google: [g('/g', 100, 1, 5)], organic: [o('/s', 40, 0)] });
    expect(of(rows, '/g').organisch).toBeNull();
    expect(of(rows, '/s').google).toBeNull();
  });

  it('marks a fall outside the season', () => {
    const prev = [o('/zaalsticks', 100, 0)];
    const now = [o('/zaalsticks', 50, 0)];
    expect(of(classify({ organic: now, previousOrganic: prev, month: 6 }), '/zaalsticks').noten.join(' ')).toContain('Buiten het zaalseizoen');
    expect(of(classify({ organic: now, previousOrganic: prev, month: 12 }), '/zaalsticks').noten.join(' ')).not.toContain('Buiten het');
  });

  it('knows the kind of page', () => {
    expect(seasonOf('/zaalsticks')).toBe('zaal');
    expect(seasonOf('/sticks/grays-gx')).toBe('veld');
    expect(seasonOf('/over-ons')).toBe('overig');
  });

  it('has configurable thresholds', () => {
    const strict = { ...PAGE_THRESHOLDS, minImpressions: 1000 };
    expect(of(classify({ google: [g('/a', 500, 5, 6), g('/b', 500, 50, 6)], thresholds: strict }), '/a').categorieen).toEqual([]);
  });
});
