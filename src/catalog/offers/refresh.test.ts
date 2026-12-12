import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gitBlobId, mergeFile, readExports, refreshDecision, REFRESH_FILES, writeExports, type RefreshFile } from './refresh';

const offersFile: RefreshFile = { path: 'x.ts', exports: { OFFERS: { kind: 'shopMap', maps: { sticks: 'stick', shoes: 'listing' } } } };

const stick = (url: string, priceEur: number, lengths?: number[]) => ({ productUrl: url, method: 'naam', priceEur, ...(lengths && { lengths }) });
const listing = (url: string, priceEur: number, readAt: string) => ({
  shop: 'daka',
  url,
  priceEur,
  inStock: true,
  sizes: ['40', '41'],
  sizesInStock: ['41'],
  colourPages: 1,
  readAt,
});

const source = (value: unknown) => `// GENERATED\nimport type { X } from './index';\n\nexport const OFFERS: X = ${JSON.stringify(value)};\n`;

const main = {
  date: '2026-12-01',
  sticks: {
    a: stick('https://www.daka.nl/p/a', 100, [36.5]),
    b: stick('https://www.daka.nl/p/b', 120),
    c: stick('https://www.daka.nl/p/c', 80),
    d: stick('https://www.daka.nl/p/d', 90),
  },
  shoes: { s: listing('https://www.daka.nl/p/s-rood', 60, '2026-12-01') },
};
const mainSource = source(main);

const entry = (waarden: Record<string, unknown>, basis = gitBlobId(mainSource)) => ({ basis, waarden });

describe('generated files as text', () => {
  it('writes every generated file back byte for byte when nothing changes', () => {
    for (const file of REFRESH_FILES) {
      const text = readFileSync(file.path, 'utf8');
      const values = Object.fromEntries([...readExports(text).values()].map((s) => [s.name, s.value]));
      expect(writeExports(text, values)).toBe(text);
      for (const name of Object.keys(file.exports)) expect(readExports(text).has(name)).toBe(true);
    }
  });

  it('gives the same blob id as git', () => {
    // `printf 'hello\n' | git hash-object --stdin`
    expect(gitBlobId('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
  });
});

describe('mergeFile, shop offers', () => {
  const fresh = {
    date: '2026-12-12',
    sticks: {
      a: stick('https://www.daka.nl/p/a', 95, [36.5, 37.5]),
      b: stick('https://www.daka.nl/p/b', 125),
      c: stick('https://www.daka.nl/p/c-andere-pagina', 70),
      d: stick('https://www.daka.nl/p/d', 85),
      nieuw: stick('https://www.daka.nl/p/nieuw', 10),
    },
    shoes: { s: listing('https://www.daka.nl/p/s-blauw', 55, '2026-12-12') },
  };

  it('refreshes price, lengths and date of existing couplings only', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: fresh }));
    expect(outcome.applied).toBe(true);
    const value = outcome.values?.OFFERS as typeof main;
    expect(value.date).toBe('2026-12-12');
    expect(value.sticks.a).toEqual(stick('https://www.daka.nl/p/a', 95, [36.5, 37.5]));
    expect(value.sticks.b.priceEur).toBe(125);
    // Another product page is another coupling: it waits for the weekly PR, and the old price cannot keep the new date.
    expect(value.sticks).not.toHaveProperty('c');
    // A new coupling never arrives without the weekly PR.
    expect(value.sticks).not.toHaveProperty('nieuw');
    // A shoe listing may move to another colour page of the same shop.
    expect(value.shoes.s).toMatchObject({ url: 'https://www.daka.nl/p/s-blauw', priceEur: 55, readAt: '2026-12-12' });
  });

  it('keeps a listing on another host, and a listing without fresh data, with its own date', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: { ...fresh, shoes: { s: listing('https://evil.example/s', 1, '2026-12-12') } } }));
    expect((outcome.values?.OFFERS as typeof main).shoes.s).toEqual(main.shoes.s);
    const none = mergeFile(offersFile, mainSource, entry({ OFFERS: { ...fresh, shoes: {} } }));
    expect((none.values?.OFFERS as typeof main).shoes.s).toEqual(main.shoes.s);
  });

  it('leaves the file as main has it when main changed since the night', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: fresh }, gitBlobId('iets anders')));
    expect(outcome).toMatchObject({ applied: false, reason: 'main is sinds de nacht gewijzigd' });
  });

  it('leaves the file as main has it when the fresh data is older', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: { ...fresh, date: '2026-11-30' } }));
    expect(outcome.applied).toBe(false);
  });

  it('leaves the file as main has it when the feed lost more than half the couplings', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: { ...fresh, sticks: { a: fresh.sticks.a } } }));
    expect(outcome.applied).toBe(false);
    expect(outcome.reason).toContain('3 van 4');
  });

  it('holds a price that moved more than half for the weekly PR', () => {
    const jump = { ...fresh, sticks: { ...fresh.sticks, a: stick('https://www.daka.nl/p/a', 10) }, shoes: { s: listing('https://www.daka.nl/p/s-rood', 500, '2026-12-12') } };
    const value = mergeFile(offersFile, mainSource, entry({ OFFERS: jump })).values?.OFFERS as typeof main;
    // A stick shares the file date, so it goes until the PR; a listing keeps main's price with its own old date.
    expect(value.sticks).not.toHaveProperty('a');
    expect(value.shoes.s).toEqual(main.shoes.s);
  });

  it('refuses prices that are not a plain positive amount', () => {
    const outcome = mergeFile(offersFile, mainSource, entry({ OFFERS: { ...fresh, sticks: { ...fresh.sticks, a: stick('https://www.daka.nl/p/a', -5) } } }));
    expect((outcome.values?.OFFERS as typeof main).sticks).not.toHaveProperty('a');
  });
});

describe('mergeFile, sticks from a feed import', () => {
  const file = REFRESH_FILES.find((f) => f.path === 'src/catalog/imported/daka.ts')!;
  const text = readFileSync(file.path, 'utf8');
  const spans = readExports(text);
  const products = spans.get('DAKA_PRODUCTS')!.value as Record<string, unknown>[];
  const first = products[0] as Record<string, unknown> & {
    feedImport: { importedAt: string };
    priceIndicativeEur: { value: number };
    name: string;
    dakaProductUrl: string;
  };

  it('refreshes price and date but never the name or the shop page', () => {
    const fresh = {
      ...first,
      name: 'Andere naam',
      feedImport: { ...first.feedImport, importedAt: '2099-01-01' },
      priceIndicativeEur: { ...first.priceIndicativeEur, value: first.priceIndicativeEur.value * 0.9 },
    };
    const outcome = mergeFile(file, text, { basis: gitBlobId(text), waarden: { DAKA_PRODUCTS: [fresh], DAKA_IMPORT_DATE: '2099-01-01' } });
    const merged = (outcome.values?.DAKA_PRODUCTS as (typeof first)[])[0]!;
    expect(merged.priceIndicativeEur.value).toBeCloseTo(first.priceIndicativeEur.value * 0.9);
    expect(merged.feedImport.importedAt).toBe('2099-01-01');
    expect(merged.name).toBe(first.name);
    expect(outcome.values?.DAKA_IMPORT_DATE).toBe('2099-01-01');
    // Sticks without fresh data keep their own date and age out by themselves.
    expect((outcome.values?.DAKA_PRODUCTS as unknown[]).length).toBe(products.length);
  });

  it('keeps a stick whose price moved more than half', () => {
    const fresh = { ...first, feedImport: { ...first.feedImport, importedAt: '2099-01-01' }, priceIndicativeEur: { ...first.priceIndicativeEur, value: first.priceIndicativeEur.value * 3 } };
    const outcome = mergeFile(file, text, { basis: gitBlobId(text), waarden: { DAKA_PRODUCTS: [fresh] } });
    expect((outcome.values?.DAKA_PRODUCTS as unknown[])[0]).toEqual(first);
  });

  it('keeps a stick whose shop page changed', () => {
    const fresh = { ...first, dakaProductUrl: 'https://www.daka.nl/p/ander', feedImport: { ...first.feedImport, importedAt: '2099-01-01' } };
    const outcome = mergeFile(file, text, { basis: gitBlobId(text), waarden: { DAKA_PRODUCTS: [fresh] } });
    expect((outcome.values?.DAKA_PRODUCTS as unknown[])[0]).toEqual(first);
  });
});

describe('refreshDecision (reason d)', () => {
  it('rides along until the live prices are 10 days old', () => {
    expect(refreshDecision('2026-12-05', '2026-12-12', '2026-12-12').build).toBe(false);
    expect(refreshDecision('2026-12-02', '2026-12-12', '2026-12-12').build).toBe(true);
  });

  it('never builds without newer prices', () => {
    expect(refreshDecision('2026-11-01', null, '2026-12-12').build).toBe(false);
    expect(refreshDecision('2026-12-12', '2026-12-12', '2026-12-30').build).toBe(false);
  });
});
