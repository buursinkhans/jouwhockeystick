import { describe, expect, it } from 'vitest';
import { appendSnapshot, basisFrom, groupBasis, groupPrice, makeSnapshot, median, segmentOf, segmentPrice, type PriceSnapshot } from './segments';
import { brandSlug, buildLadders, countLines, facetCounts, groupByBrand, ladderEntry, parseShoeFilters, type Deps } from './brands';
import { colourFamilies } from './colours';
import { buildShoeLines } from './lines';
import { shoeAttributes } from './shoeAttributes';
import { UNKNOWN, type Shoe, type ShoeListing } from './types';

// Price segments on list price, and the shoe finder (decision log 2026-12-04). Made-up prices; the rules are the owner's.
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
const zaal = { value: 'zaal' as const, source: 'partner-shop' as const, sourceLabel: 'x', lastVerifiedAt: '2026-12-03' };

function depsFor(shoes: Shoe[], prices: Record<string, ShoeListing[]>, list: Record<string, number> = {}, colours: Record<string, string> = {}): Deps {
  const listingsOf = (slug: string) => prices[slug] ?? [];
  return {
    shoeOf: (slug) => shoes.find((s) => s.slug === slug),
    listingsOf,
    offersOf: (s) => listingsOf(s.slug).map((l) => ({ retailer: l.shop, productUrl: l.url, priceEur: l.priceEur, shippingEur: 0, inStock: true, readAt: l.readAt })),
    basisOf: basisFrom((slug) => list[slug] ?? null, listingsOf),
    coloursOf: (slug) => colourFamilies(colours[slug]),
    history: [],
    now: new Date('2026-12-04T12:00:00Z'),
  };
}

describe('segment limits on list price (owner, 2026-12-04)', () => {
  it('cuts senior list prices at 75 and 125 euro', () => {
    expect([74.99, 75, 124.99, 125].map((p) => segmentOf(p, 'senior'))).toEqual(['instap', 'midden', 'midden', 'top']);
  });
  it('cuts junior list prices at 50 and 80 euro', () => {
    expect([49.99, 50, 79.99, 80].map((p) => segmentOf(p, 'junior'))).toEqual(['instap', 'midden', 'midden', 'top']);
  });
  it('takes the middle of an even number of values', () => {
    expect(median([])).toBeNull();
    expect(median([10, 30])).toBe(20);
    expect(median([30, 10, 20])).toBe(20);
  });
});

describe('segment price', () => {
  const shoes = [shoe('a-x-heren', 'X Heren'), shoe('a-x-dames', 'X Dames')];
  const prices: Record<string, ShoeListing[]> = { 'a-x-heren': [listing(90), listing(80)], 'a-x-dames': [listing(100)] };
  const line = buildShoeLines(shoes, (slug) => prices[slug] ?? []).lines[0]!;
  const snap = (date: string, senior: number): PriceSnapshot => ({ date, lines: { [line.key]: { senior } } });

  it('keeps a discounted top shoe in top: the list price counts, not the shop price', () => {
    const deps = depsFor(shoes, prices, { 'a-x-heren': 139.95, 'a-x-dames': 139.95 });
    expect(groupPrice(line, 'senior', deps.basisOf)).toBe(139.95);
    expect(groupBasis(line, 'senior', deps.basisOf)).toBe('adviesprijs');
    expect(ladderEntry(line, 'senior', deps)!.segment).toBe('top');
  });

  it('falls back to the lowest shop price without a list price, takes the highest over the versions, and says so', () => {
    const deps = depsFor(shoes, prices);
    // Heren 80 (lowest of 90 and 80), dames 100: the highest counts (owner, 2026-12-04).
    expect(groupPrice(line, 'senior', deps.basisOf)).toBe(100);
    expect(groupBasis(line, 'senior', deps.basisOf)).toBe('winkelprijs');
    expect(makeSnapshot([line], deps.basisOf, '2026-12-04').lines[line.key]).toEqual({ senior: 100 });
  });

  it('uses the current prices without a snapshot, the one snapshot with one, and only the last four', () => {
    const { basisOf } = depsFor(shoes, prices);
    expect(segmentPrice([], line, 'senior', basisOf)).toBe(100);
    expect(segmentPrice([snap('2026-11-27', 50)], line, 'senior', basisOf)).toBe(50);
    const history = [snap('2026-11-06', 10), snap('2026-11-13', 60), snap('2026-11-20', 70), snap('2026-11-27', 80), snap('2026-12-04', 90)];
    expect(segmentPrice(history, line, 'senior', basisOf)).toBe(75);
  });

  it('keeps eight snapshots and replaces a second run of the same date', () => {
    let history: PriceSnapshot[] = [];
    for (let i = 1; i <= 10; i += 1) history = appendSnapshot(history, snap(`2026-10-${String(i).padStart(2, '0')}`, i));
    expect(history).toHaveLength(8);
    history = appendSnapshot(history, snap('2026-10-10', 99));
    expect(history).toHaveLength(8);
    expect(history.at(-1)!.lines[line.key]).toEqual({ senior: 99 });
  });
});

describe('list price and colour from the feeds', () => {
  it('takes the highest regular price over the shops (owner, 2026-12-04), and flags a spread over 25%', () => {
    const table = {
      '1': [{ shop: 'passasports' as const, listPriceEur: 99.95, colours: ['wit' as const] }],
      '2': [{ shop: 'jumbosports' as const, listPriceEur: 99.99 }, { shop: 'hockeycity' as const, listPriceEur: 130, colours: ['roze' as const] }],
    };
    const result = shoeAttributes({ eans: ['1', '2'] }, [], table);
    expect(result.listPriceEur).toBe(130);
    expect(result.colours).toEqual(['wit', 'roze']);
    expect(result.listPriceSpread).toContain('hockeycity €130');
  });
  it('reads main colours from shop colour texts', () => {
    expect(colourFamilies('Wit/Oranje')).toEqual(['wit', 'oranje']);
    expect(colourFamilies('Core Black / Cloud White')).toEqual(['wit', 'zwart']);
    expect(colourFamilies('Lucky')).toEqual([]);
  });
});

describe('the shoe finder', () => {
  const shoes = [
    shoe('a-zed-junior', 'Zed Junior', { ageGroup: 'junior', category: zaal }),
    shoe('a-beide-heren', 'Beide Heren', { category: zaal }),
    shoe('a-beide-dames', 'Beide Dames', { category: zaal }),
    shoe('a-beide-junior', 'Beide Junior', { ageGroup: 'junior', category: zaal }),
    shoe('a-uni', 'Uni'),
  ];
  const prices: Record<string, ShoeListing[]> = Object.fromEntries(shoes.map((s) => [s.slug, [listing(40)]]));
  const deps = depsFor(shoes, prices, { 'a-zed-junior': 60, 'a-beide-heren': 130, 'a-beide-dames': 130, 'a-beide-junior': 45, 'a-uni': 70 }, { 'a-beide-dames': 'Roze/Wit', 'a-uni': 'Zwart' });
  const lines = buildShoeLines(shoes, deps.listingsOf).lines;

  it('shows a junior-only line in the junior ladder only, and a mixed line in both with its own segment', () => {
    const ladders = buildLadders(lines, {}, deps);
    const names = (group: string) => ladders.find((l) => l.group === group)!;
    expect(Object.values(names('senior').segments).flat().map((e) => e.line.name).sort()).toEqual(['Beide', 'Uni']);
    expect(names('senior').segments.top[0]!.line.name).toBe('Beide');
    expect(names('junior').segments.instap[0]!.line.name).toBe('Beide');
    expect(names('junior').segments.midden[0]!.line.name).toBe('Zed');
  });

  it('counts unisex for heren and dames, and keeps junior apart', () => {
    expect(countLines(lines, { wie: 'heren' }, deps)).toBe(2);
    expect(countLines(lines, { wie: 'dames' }, deps)).toBe(2);
    expect(countLines(lines, { wie: 'junior' }, deps)).toBe(2);
  });

  it('filters on colour, and counts an unknown field/indoor line as field, never as indoor (owner, 2026-12-04)', () => {
    expect(countLines(lines, { kleur: 'roze' }, deps)).toBe(1);
    expect(countLines(lines, { type: 'zaal' }, deps)).toBe(2);
    expect(countLines(lines, { type: 'veld' }, deps)).toBe(1);
    expect(countLines(lines, { type: 'alle' }, deps)).toBe(3);
  });

  it('counts what every option would leave, the other choices kept', () => {
    const facets = facetCounts(lines, { wie: 'junior' }, deps, groupByBrand(lines));
    expect(facets.budget).toEqual([{ value: 'instap', count: 1 }, { value: 'midden', count: 1 }, { value: 'top', count: 0 }]);
    expect(facets.kleur).toEqual([]);
  });

  it('reads the choices from the address and drops anything unknown; "leeftijd=junior" still works', () => {
    expect(parseShoeFilters({ wie: 'dames', type: 'zaal', budget: 'top', kleur: 'roze', merk: 'adidas' }, ['adidas'])).toEqual({ wie: 'dames', type: 'zaal', budget: 'top', kleur: 'roze', merk: 'adidas' });
    expect(parseShoeFilters({ wie: 'kat', type: 'alle', kleur: 'paarsblauw', merk: 'nike' }, ['adidas'])).toEqual({ type: 'alle' });
    expect(parseShoeFilters({ leeftijd: 'junior' }, [])).toEqual({ wie: 'junior' });
  });

  it('shows no amount when the prices are older than 14 days, and keeps the segment', () => {
    const old = { ...deps, now: new Date('2027-01-30T12:00:00Z') };
    const entry = ladderEntry(lines.find((l) => l.name === 'Beide')!, 'senior', old)!;
    expect(entry.priceRange).toBeNull();
    expect(entry.segment).toBe('top');
  });

  it('puts the brand\'s own list price before the shops\'', () => {
    const own = basisFrom(() => 149.95, () => [listing(60)]);
    expect(own('x')).toEqual({ priceEur: 149.95, kind: 'adviesprijs' });
  });

  it('writes a brand as a slug without capitals and spaces', () => {
    expect(['ASICS', 'adidas', 'The Indian Maharadja'].map(brandSlug)).toEqual(['asics', 'adidas', 'the-indian-maharadja']);
  });
});
