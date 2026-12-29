import { describe, expect, it } from 'vitest';
import { collectGeo, geoCategory, withRetry, type GeoRequest, type GeoRow } from './geo';

// Every figure here is made up.
const row = (keys: string[], clicks: number, impressions: number): GeoRow => ({ keys, clicks, impressions });
const classify = (path: string) => geoCategory(path, (slug) => slug === 'zaal-stick');
const NOW = '2027-01-10T04:00:00.000Z';

function fake(answers: { total: GeoRow[]; ai: GeoRow[]; pages?: GeoRow[] }) {
  const requests: GeoRequest[] = [];
  const query = async (body: GeoRequest) => {
    requests.push(body);
    if (body.dimensions.includes('page')) return body.startRow ? [] : (answers.pages ?? []);
    return body.scope ? answers.ai : answers.total;
  };
  return { query, requests };
}

describe('collectGeo', () => {
  const total = [row(['2027-01-01'], 5, 100), row(['2027-01-02'], 6, 120), row(['2027-01-04'], 2, 50), row(['2027-01-06'], 3, 60)];
  const ai = [row(['2027-01-02'], 1, 10), row(['2027-01-04'], 0, 4)];

  it('asks for the generative AI scope with the same search type, and reads the whole history', async () => {
    const f = fake({ total, ai });
    await collectGeo(f.query, '2027-01-10', classify, NOW);
    expect(f.requests.map((r) => [r.type, r.scope, r.dimensions.join()])).toEqual([
      ['web', undefined, 'date'],
      ['web', 'generativeAi', 'date'],
      ['web', 'generativeAi', 'date,page'],
    ]);
    expect(f.requests[0]?.startDate).toBe('2026-05-18');
    expect(f.requests[0]?.endDate).toBe('2027-01-10');
  });

  it('keeps the AI figures apart from the totals, with a real zero inside the AI range and unknown outside it', async () => {
    const data = await collectGeo(fake({ total, ai }).query, '2027-01-10', classify, NOW);
    expect(data.dagen).toEqual([
      ['2027-01-01', 5, 100, null, null],
      ['2027-01-02', 6, 120, 1, 10],
      ['2027-01-03', 0, 0, 0, 0],
      ['2027-01-04', 2, 50, 0, 4],
      ['2027-01-05', 0, 0, null, null],
      ['2027-01-06', 3, 60, null, null],
    ]);
    expect([data.laatsteTotaal, data.laatsteAi]).toEqual(['2027-01-06', '2027-01-04']);
  });

  it('gives the same result when it runs again, and follows a later correction', async () => {
    const first = await collectGeo(fake({ total, ai }).query, '2027-01-10', classify, NOW);
    const again = await collectGeo(fake({ total, ai }).query, '2027-01-10', classify, NOW);
    expect(again).toEqual(first);
    const corrected = await collectGeo(fake({ total, ai: [row(['2027-01-02'], 2, 12), ...ai.slice(1)] }).query, '2027-01-10', classify, NOW);
    expect(corrected.dagen).toHaveLength(first.dagen.length);
    expect(corrected.dagen[1]).toEqual(['2027-01-02', 6, 120, 2, 12]);
  });

  it('adds two addresses of one page up once and classifies it', async () => {
    const pages = [
      row(['2027-01-02', 'https://jouwhockeystick.nl/sticks/zaal-stick'], 1, 3),
      row(['2027-01-02', 'https://jouwhockeystick.nl/sticks/zaal-stick?x=1'], 0, 2),
      row(['2027-01-04', 'https://jouwhockeystick.nl/kennis/lengte/'], 0, 1),
    ];
    const data = await collectGeo(fake({ total, ai, pages }).query, '2027-01-10', classify, NOW);
    expect(data.paginas).toEqual([['/sticks/zaal-stick', 'zaal', 1], ['/kennis/lengte', 'kennis', 0]]);
    expect(data.paginaDagen).toEqual([['2027-01-02', 0, 1, 5], ['2027-01-04', 1, 0, 1]]);
  });

  it('says there is no AI data instead of showing zeros', async () => {
    const data = await collectGeo(fake({ total, ai: [] }).query, '2027-01-10', classify, NOW);
    expect(data.laatsteAi).toBeNull();
    expect(data.dagen.every((d) => d[3] === null && d[4] === null)).toBe(true);
  });

  it('refuses an answer in which the scope was ignored', async () => {
    const same = Array.from({ length: 7 }, (_, i) => row([`2027-01-0${i + 1}`], 1, 20));
    await expect(collectGeo(fake({ total: same, ai: same }).query, '2027-01-10', classify, NOW)).rejects.toThrow('genegeerd');
  });

  it('passes an API error on', async () => {
    await expect(collectGeo(async () => { throw new Error('HTTP 500'); }, '2027-01-10', classify, NOW)).rejects.toThrow('HTTP 500');
  });
});

describe('geoCategory', () => {
  it.each([
    ['/sticks', 'veld', false],
    ['/sticks/gefilterd', 'veld', false],
    ['/sticks/veld-stick', 'veld', true],
    ['/aanbod/zaal-stick', 'zaal', true],
    ['/zaalsticks', 'zaal', false],
    ['/hockeyschoenen/merk/asics', 'schoen', false],
    ['/hockeyschoenen/een-model', 'schoen', true],
    ['/kennis/iets', 'kennis', false],
    ['/blog/iets', 'kennis', false],
    ['/vergelijk/a-vs-b', 'vergelijker', false],
    ['/prijsvergelijker', 'vergelijker', false],
    ['/stickwijzer', 'wijzer', false],
    ['/merken/osaka', 'merk', false],
    ['/', 'overig', false],
  ])('%s', (path, categorie, product) => {
    expect(classify(path)).toEqual({ categorie, product });
  });
});

describe('withRetry', () => {
  const response = (status: number) => new Response(null, { status });
  const noWait = async () => {};
  it('tries again on 429 and server errors, and stops after three attempts', async () => {
    let calls = 0;
    expect((await withRetry(async () => response(++calls < 3 ? 503 : 200), noWait)).status).toBe(200);
    calls = 0;
    expect((await withRetry(async () => { calls++; return response(429); }, noWait)).status).toBe(429);
    expect(calls).toBe(3);
  });
  it('does not retry a refusal', async () => {
    let calls = 0;
    await withRetry(async () => { calls++; return response(403); }, noWait);
    expect(calls).toBe(1);
  });
});
