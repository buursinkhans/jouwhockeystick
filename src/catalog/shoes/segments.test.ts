import { describe, expect, it } from 'vitest';
import { appendSnapshot, groupPrice, makeSnapshot, median, segmentOf, segmentPrice, type PriceSnapshot } from './segments';
import { buildLadders, brandSlug, ladderEntry } from './brands';
import { buildShoeLines } from './lines';
import { UNKNOWN, type Shoe, type ShoeListing } from './types';

// Price segments (decision log 2026-12-04). Made-up prices; the rules are the owner's.
function shoe(slug: string, model: string, extra: Partial<Shoe> = {}): Shoe {
  return {
    id: slug, slug, brand: 'adidas', model, category: UNKNOWN, ageGroup: 'senior',
    surfaceWater: UNKNOWN, surfaceSand: UNKNOWN, surfaceSemiWaterHybrid: UNKNOWN, indoorNonMarking: UNKNOWN,
    fitForefoot: UNKNOWN, fitHeel: UNKNOWN, fitInstep: UNKNOWN, weight: UNKNOWN, sizesAndWidths: UNKNOWN,
    removableInsole: UNKNOWN, cushioning: UNKNOWN, support: UNKNOWN, protection: UNKNOWN, moistureProtection: UNKNOWN,
    durability: UNKNOWN, evidenceLimits: [], eans: [], feedImport: { feeds: ['passahockey'], importedAt: '2026-12-03' }, ...extra,
  };
}
const listing = (priceEur: number): ShoeListing => ({
  shop: 'passasports', url: 'https://www.passasports.nl/x', priceEur, inStock: true, sizes: ['40'], sizesInStock: ['40'], colourPages: 1, readAt: '2026-12-03',
});

describe('segment limits', () => {
  it('cuts senior prices at 55 and 85 euro', () => {
    expect([54.99, 55, 84.99, 85].map((p) => segmentOf(p, 'senior'))).toEqual(['instap', 'midden', 'midden', 'top']);
  });
  it('cuts junior prices at 40 and 60 euro', () => {
    expect([39.99, 40, 59.99, 60].map((p) => segmentOf(p, 'junior'))).toEqual(['instap', 'midden', 'midden', 'top']);
  });
  it('takes the middle of an even number of values', () => {
    expect(median([])).toBeNull();
    expect(median([10, 30])).toBe(20);
    expect(median([30, 10, 20])).toBe(20);
  });
});

describe('segment price over snapshots', () => {
  const shoes = [shoe('a-x-heren', 'X Heren'), shoe('a-x-dames', 'X Dames')];
  const prices: Record<string, ShoeListing[]> = { 'a-x-heren': [listing(90), listing(80)], 'a-x-dames': [listing(100)] };
  const listingsOf = (slug: string) => prices[slug] ?? [];
  const line = buildShoeLines(shoes, listingsOf).lines[0]!;
  const snap = (date: string, senior: number): PriceSnapshot => ({ date, lines: { [line.key]: { senior } } });

  it('takes the median of the lowest price per version now', () => {
    expect(groupPrice(line, 'senior', listingsOf)).toBe(90);
    expect(makeSnapshot([line], listingsOf, '2026-12-04').lines[line.key]).toEqual({ senior: 90 });
  });

  it('uses the current prices without a snapshot, and the one snapshot with one', () => {
    expect(segmentPrice([], line, 'senior', listingsOf)).toBe(90);
    expect(segmentPrice([snap('2026-11-27', 50)], line, 'senior', listingsOf)).toBe(50);
  });

  it('uses only the last four snapshots', () => {
    const history = [snap('2026-11-06', 10), snap('2026-11-13', 60), snap('2026-11-20', 70), snap('2026-11-27', 80), snap('2026-12-04', 90)];
    expect(segmentPrice(history, line, 'senior', listingsOf)).toBe(75);
  });

  it('keeps eight snapshots and replaces a second run of the same date', () => {
    let history: PriceSnapshot[] = [];
    for (let i = 1; i <= 10; i += 1) history = appendSnapshot(history, snap(`2026-10-${String(i).padStart(2, '0')}`, i));
    expect(history).toHaveLength(8);
    expect(history[0]!.date).toBe('2026-10-03');
    history = appendSnapshot(history, snap('2026-10-10', 99));
    expect(history).toHaveLength(8);
    expect(history.at(-1)!.lines[line.key]).toEqual({ senior: 99 });
  });
});

describe('ladders', () => {
  const shoes = [shoe('a-kind-junior', 'Zed Junior', { ageGroup: 'junior' }), shoe('a-beide', 'Beide'), shoe('a-beide-junior', 'Beide Junior', { ageGroup: 'junior' })];
  const prices: Record<string, ShoeListing[]> = { 'a-kind-junior': [listing(45)], 'a-beide': [listing(90)], 'a-beide-junior': [listing(30)] };
  const listingsOf = (slug: string) => prices[slug] ?? [];
  const lines = buildShoeLines(shoes, listingsOf).lines;
  const deps = {
    shoeOf: (slug: string) => shoes.find((s) => s.slug === slug),
    listingsOf,
    offersOf: (s: Shoe) => (prices[s.slug] ?? []).map((l) => ({ retailer: l.shop, productUrl: l.url, priceEur: l.priceEur, shippingEur: 0, inStock: true, readAt: l.readAt })),
    history: [],
    now: new Date('2026-12-04T12:00:00Z'),
  };

  it('shows a junior-only line in the junior ladder only, and a mixed line in both with its own price', () => {
    const ladders = buildLadders(lines, {}, deps);
    const names = (group: string) => ladders.find((l) => l.group === group)!;
    expect(Object.values(names('senior').segments).flat().map((e) => e.line.name)).toEqual(['Beide']);
    expect(names('senior').segments.top[0]!.segmentPriceEur).toBe(90);
    expect(Object.values(names('junior').segments).flat().map((e) => e.line.name).sort()).toEqual(['Beide', 'Zed']);
    expect(names('junior').segments.instap[0]!.segmentPriceEur).toBe(30);
    expect(names('junior').segments.midden[0]!.line.name).toBe('Zed');
  });

  it('leaves a line with unknown field or indoor out of a filtered list', () => {
    expect(buildLadders(lines, { type: 'veld' }, deps)).toEqual([]);
  });

  it('shows no amount when the prices are older than 14 days, and keeps the segment', () => {
    const old = { ...deps, now: new Date('2027-01-30T12:00:00Z') };
    const entry = ladderEntry(lines.find((l) => l.name === 'Beide')!, 'senior', old)!;
    expect(entry.priceRange).toBeNull();
    expect(entry.segment).toBe('top');
  });

  it('writes a brand as a slug without capitals and spaces', () => {
    expect(['ASICS', 'adidas', 'The Indian Maharadja'].map(brandSlug)).toEqual(['asics', 'adidas', 'the-indian-maharadja']);
  });
});
