import { describe, expect, it } from 'vitest';
import { getShoeLines, getShoes } from './index';
import { buildShoeLines, lineKey } from './lines';
import { UNKNOWN, type Shoe, type ShoeListing } from './types';

// Model lines (decision log 2026-12-03). Brands and model names as they are in the catalog of 2026-12-03.
function shoe(slug: string, brand: string, model: string, extra: Partial<Shoe> = {}): Shoe {
  return {
    id: slug, slug, brand, model, category: UNKNOWN, ageGroup: 'senior',
    surfaceWater: UNKNOWN, surfaceSand: UNKNOWN, surfaceSemiWaterHybrid: UNKNOWN, indoorNonMarking: UNKNOWN,
    fitForefoot: UNKNOWN, fitHeel: UNKNOWN, fitInstep: UNKNOWN, weight: UNKNOWN, sizesAndWidths: UNKNOWN,
    removableInsole: UNKNOWN, cushioning: UNKNOWN, support: UNKNOWN, protection: UNKNOWN, moistureProtection: UNKNOWN,
    durability: UNKNOWN, evidenceLimits: [], eans: [], ...extra,
  };
}
const listing = (shop: ShoeListing['shop'], priceEur: number): ShoeListing => ({
  shop, url: `https://example.com/${shop}`, priceEur, inStock: true, sizes: ['40'], sizesInStock: ['40'], colourPages: 1, readAt: '2026-12-03',
});
const veld = { value: 'veld' as const, source: 'partner-shop' as const, sourceLabel: 'Plutosport', lastVerifiedAt: '2026-12-03' };
const zaal = { value: 'zaal' as const, source: 'partner-shop' as const, sourceLabel: 'PassaHockey', lastVerifiedAt: '2026-12-03' };

describe('model lines', () => {
  it('puts adidas Fabela Rise Dames and Fabela Rise in one line, with versions, price range and shops of both', () => {
    const shoes = [shoe('adidas-fabela-rise-dames', 'adidas', 'Fabela Rise Dames', { category: veld }), shoe('adidas-fabela-rise', 'adidas', 'Fabela Rise')];
    const prices: Record<string, ShoeListing[]> = { 'adidas-fabela-rise-dames': [listing('plutosport', 79.99)], 'adidas-fabela-rise': [listing('jumbosports', 89.99), listing('daka', 84.95)] };
    const { lines } = buildShoeLines(shoes, (slug) => prices[slug] ?? []);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      brand: 'adidas', name: 'Fabela Rise', priceMinEur: 79.99, priceMaxEur: 89.99, shops: ['daka', 'jumbosports', 'plutosport'], category: 'veld', categoryConflict: false,
      versions: [{ label: 'Dames', slugs: ['adidas-fabela-rise-dames'] }, { label: 'Algemeen', slugs: ['adidas-fabela-rise'] }],
    });
  });

  it('keeps Gel-Peake 3 Junior and Gel-Peake Junior apart: another generation, listed as a doubt', () => {
    const result = buildShoeLines([shoe('asics-gel-peake-3-junior', 'ASICS', 'Gel-Peake 3 Junior', { ageGroup: 'junior' }), shoe('asics-gel-peake-junior', 'ASICS', 'Gel-Peake Junior', { ageGroup: 'junior' })], () => []);
    expect(result.lines.map((l) => l.name)).toEqual(['Gel-Peake', 'Gel-Peake 3']);
    expect(result.lines.every((l) => l.versions[0]?.label === 'Junior')).toBe(true);
    expect(result.doubts).toEqual([{ keys: ['asics|gel-peake', 'asics|gel-peake 3'], names: ['ASICS Gel-Peake', 'ASICS Gel-Peake 3'] }]);
  });

  it('drops colour, edition and closure from the line, and keeps heren, dames and junior as versions', () => {
    expect(lineKey({ brand: 'Grays', model: 'Stealth 1.0 Zwart/Oranje' })).toBe(lineKey({ brand: 'Grays', model: 'Stealth 1.0' }));
    expect(lineKey({ brand: 'adidas', model: 'Fabela Rise Limited Edition' })).toBe(lineKey({ brand: 'adidas', model: 'Fabela Rise' }));
    expect(lineKey({ brand: 'Brabo', model: 'Tribute Velcro Jr' })).toBe(lineKey({ brand: 'Brabo', model: 'Tribute' }));
    expect(lineKey({ brand: 'ASICS', model: 'Sky Elite FF 4 Heren' })).toBe(lineKey({ brand: 'ASICS', model: 'Sky Elite FF 4 Dames' }));
    expect(lineKey({ brand: 'ASICS', model: 'Sky Elite FF 4' })).not.toBe(lineKey({ brand: 'ASICS', model: 'Sky Elite FF 3' }));
  });

  it('makes a line unknown when its versions disagree on field or indoor, and reports it', () => {
    const result = buildShoeLines([shoe('a-heren', 'ASICS', 'Court Hunter FF Heren', { category: zaal }), shoe('a-dames', 'ASICS', 'Court Hunter FF Dames', { category: veld })], () => []);
    expect(result.lines[0]).toMatchObject({ category: 'onbekend', categoryConflict: true });
    expect(result.conflicts).toEqual(['ASICS Court Hunter FF']);
  });

  it('puts every shoe of the catalog in exactly one line', () => {
    const lines = getShoeLines();
    const slugs = lines.flatMap((l) => l.slugs);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.length).toBe(getShoes({ includeImported: true }).length);
    expect(lines.length).toBeLessThan(slugs.length);
  });
});

describe('field or indoor confirmed by hand (decision log 2026-12-04)', () => {
  it('makes Osaka Ryu (without "Court") a field shoe, and leaves Ryu Court to the name rule', async () => {
    const { getShoeBySlug } = await import('./index');
    expect(getShoeBySlug('osaka-ryu-ftw00049')?.category).toMatchObject({ value: 'veld', source: 'editorial-estimate' });
    expect(getShoeBySlug('osaka-ryu-court')?.category.value).not.toBe('veld');
  });
});

describe('shop words in names (decision log 2026-12-04)', () => {
  it('puts the Decathlon spellings in the line of the model: sport, colours, "voor volwassenen" and "Ff4" do not split it', () => {
    const key = (model: string) => lineKey({ brand: 'ASICS', model });
    expect(key('Volleybalschoenen Sky Elite Ff4 Heren Wit/Blauw/Groen')).toBe(key('Sky Elite FF 4 Heren'));
    expect(key('Volleybalschoenen Voor Volwassenen – Gel Spike Grijs En Wit')).toBe(key('Volleybalschoenen Gel Spike Wit/Zwart'));
    // "Gel-Peake 3" keeps its hyphen, and a different cut stays a different line.
    expect(key('Gel-Peake 3')).toBe(key('Gel-Peake 3 Dames'));
    expect(key('Sky Elite FF MT 4 Dames')).not.toBe(key('Sky Elite FF 4 Dames'));
  });
});

describe('colour names that split a model (SEO check 2026-12-10)', () => {
  it('joins hyphenated colours and "Transformative Teal", and keeps hyphenated model names', () => {
    const key = (model: string) => lineKey({ brand: 'Osaka', model });
    for (const model of ['Furo Play Fluorescent-Lime', 'Furo Play White-Raspberry', 'Furo Play Transformative Teal']) {
      expect(key(model), model).toBe(key('Furo Play'));
    }
    expect(key('Gel-Peake')).toContain('gel-peake');
  });
});
