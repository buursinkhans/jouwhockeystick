import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GeoData } from './geo';

/** geo.js and the review library, loaded the way the page loads them. Every figure here is made up. */
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const win: Json = {};
new Function('window', readFileSync('social/studio/geo.js', 'utf8'))(win);
new Function('window', readFileSync('social/studio/kpi-review.js', 'utf8'))(win);
const G = win.JhsGeo as Json;
const R = win.JhsReview as Json;

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const START = '2026-11-01';
/** 60 days: the first 30 with 10 AI impressions and 1 click a day, the last 30 with 20 and 1; totals 100 and 10. */
const data: GeoData = {
  versie: 1,
  opgehaald: '2027-01-01T04:00:00Z',
  fout: null,
  laatsteTotaal: addDays(START, 60),
  laatsteAi: addDays(START, 59),
  dagen: Array.from({ length: 61 }, (_, i) => (i === 60 ? [addDays(START, i), 500, 5000, null, null] : [addDays(START, i), 10, 100, 1, i < 30 ? 10 : 20])),
  paginaVanaf: START,
  paginas: [['/sticks/een-heel-lange-naam-van-een-hockeystick-junior-2026', 'veld', 1], ['/kennis/lengte', 'kennis', 0]],
  paginaDagen: [
    [addDays(START, 5), 0, 1, 40],
    [addDays(START, 35), 0, 2, 100],
    [addDays(START, 36), 1, 0, 35],
  ],
};

describe('GEO calculations in the studio', () => {
  const r = G.report(data, 30);

  it('ends at the last AI day and compares with an equally long period before', () => {
    expect(r.current).toEqual({ start: addDays(START, 30), end: addDays(START, 59) });
    expect(r.previous).toEqual({ start: START, end: addDays(START, 29) });
    expect(r.comparable).toBe(true);
  });

  it('computes CTR and shares from period totals, without adding AI to the totals', () => {
    expect(r.totals).toMatchObject({ aiClicks: 30, aiImpressions: 600, clicks: 300, impressions: 3000 });
    expect(r.totals.ctr).toBeCloseTo(30 / 600);
    expect(r.totals.shareClicks).toBeCloseTo(0.1);
    expect(r.totals.shareImpressions).toBeCloseTo(0.2);
    expect(r.previousTotals.ctr).toBeCloseTo(0.1);
  });

  it('gives no ratio without a denominator', () => {
    const empty = G.totals({ ...data, dagen: [[START, 0, 0, 0, 0]] }, { start: START, end: START });
    expect([empty.ctr, empty.shareClicks, empty.shareImpressions]).toEqual([null, null, null]);
    expect(G.percent(null)).toBe('–');
  });

  it('gives no comparison when the earlier period is not covered', () => {
    const long = G.report(data, 90);
    expect(long.comparable).toBe(false);
    expect(long.totals.days).toBe(60);
    expect(long.previousTotals).toBeNull();
    expect(long.pages[0].previous).toBeNull();
  });

  it('counts unique pages and splits commercial from informational', () => {
    expect(r.totals.urls).toBe(2);
    expect(r.commercial).toMatchObject({ impressions: 100, previousImpressions: 40, urls: 1 });
    expect(r.informational).toMatchObject({ impressions: 35, previousImpressions: 0 });
    expect(r.pages.filter((p: Json) => G.matches(p, 'product'))).toHaveLength(1);
  });

  it('shows small changes as counts, not percentages', () => {
    expect(G.countChange(8, 4)).toBe('+4 (was 4)');
    expect(G.countChange(60, 40)).toBe('+50% (was 40)');
    expect(G.countChange(3, 0)).toBe('nieuw (was 0)');
    expect(G.rateChange(0.2, 0.1, 10, 100)).toBe('te weinig om te vergelijken');
  });

  it('flags no data, an old read and a failed read apart', () => {
    expect(G.status(data, '2027-01-01T08:00:00Z')).toEqual({ noData: false, failed: null, oldData: false, oldRead: false });
    expect(G.status({ ...data, fout: 'GEO: HTTP 500' }, '2027-02-01T08:00:00Z')).toEqual({ noData: false, failed: 'GEO: HTTP 500', oldData: true, oldRead: true });
    expect(G.status({ ...data, laatsteAi: null }, '2027-01-01T08:00:00Z').noData).toBe(true);
  });
});

describe('GEO in the management review package', () => {
  const geo = G.packet({ ok: true, value: data }, 30, '2027-01-01T08:00:00Z');
  const input = { now: '2027-01-01T08:00:00Z', today: '2027-01-01', rows: [], reviews: [], actions: [] };

  it('carries the figures and the rule against adding them up', () => {
    const packet = R.buildPacket({ ...input, geo });
    expect(packet.geo.nu).toMatchObject({ aiKlikken: 30, aiVertoningen: 600, googleKlikken: 300 });
    expect(packet.geo.soortGegevens).toContain('tel ze nooit op');
  });

  it('is not blocked by a long page address of the site, and still blocks a long token', () => {
    expect(R.scanForLeaks(JSON.stringify(R.buildPacket({ ...input, geo }), null, 1))).toEqual([]);
    expect(R.scanForLeaks(`"${'a1B2'.repeat(12)}"`)).not.toEqual([]);
    expect(R.scanForLeaks(`"/${'abcdef0123'.repeat(5)}"`)).not.toEqual([]);
  });

  it('still works without GEO data, so existing reviews stay valid', () => {
    expect(R.buildPacket(input).geo.beschikbaar).toBe(false);
    expect(G.packet(undefined, 30, input.now).beschikbaar).toBe(false);
    expect(R.validateReview(JSON.stringify(R.EXAMPLE_REVIEW), { kpiIds: ['SEO-06', 'SEO-07', 'WIN-02'], today: '2027-01-18' }).ok).toBe(true);
  });
});
