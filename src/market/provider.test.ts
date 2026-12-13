import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS, SerpApiProvider, granularityOf, groupsFromExports, parseRelated, parseTimeseries, type FetchLike } from './provider';
import type { TrendExport } from '@/seo/trends';

const KEY = 'SECRETKEY_0123456789abcdef';
const settings = { regio: 'NL', categorie: 0, taal: 'nl', periode: 'today 5-y' };
const ts = (d: string) => String(Date.parse(`${d}T00:00:00Z`) / 1000);

const body = (extra: object = {}) => ({
  interest_over_time: { timeline_data: [
    { date: 'a', timestamp: ts('2026-09-06'), values: [{ query: 'hockeystick', extracted_value: 80 }, { query: 'hockeyschoenen', extracted_value: 40 }] },
    { date: 'b', timestamp: ts('2026-09-13'), values: [{ query: 'hockeystick', extracted_value: 90 }, { query: 'hockeyschoenen', extracted_value: 0 }] },
    { date: 'c', timestamp: ts('2026-09-20'), values: [{ query: 'hockeystick', extracted_value: 70 }, { query: 'hockeyschoenen', extracted_value: 35 }], partial_data: true },
  ] },
  ...extra,
});

function fakeFetch(responses: { status: number; body?: unknown; throws?: boolean }[]) {
  const urls: string[] = [];
  const fn: FetchLike = async (url) => {
    urls.push(url);
    const r = responses[Math.min(urls.length - 1, responses.length - 1)] as { status: number; body?: unknown; throws?: boolean };
    if (r.throws) throw new Error(`boom ${url}`);
    return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body ?? {} };
  };
  return { fn, urls };
}
const make = (f: FetchLike) => new SerpApiProvider({ apiKey: KEY, fetch: f, now: () => '2026-12-05T06:41:00.000Z', wait: async () => {} });

describe('parsing a SerpApi time series', () => {
  it('reads values per term, keeps zeros as zeros and drops the incomplete last point', () => {
    const r = parseTimeseries(body(), 'g', ['hockeystick', 'hockeyschoenen'], 'now');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.termen[0]?.punten).toEqual([['2026-09-06', 80], ['2026-09-13', 90]]);
    expect(r.value.termen[1]?.punten).toEqual([['2026-09-06', 40], ['2026-09-13', 0]]);
    expect(r.value.granulariteit).toBe('week');
  });
  it('treats an "everything too small" answer as no data, not as an error and not as zeros', () => {
    const r = parseTimeseries({ error: "Google Trends hasn't returned any results for this query." }, 'g', ['x'], 'now');
    expect(r.ok && r.value.geenData).toBe(true);
    expect(r.ok && r.value.termen[0]?.punten).toEqual([]);
  });
  it('rejects a broken body and an error without leaking it', () => {
    expect(parseTimeseries({ interest_over_time: 'kapot' }, 'g', ['x'], 'now').ok).toBe(false);
    const r = parseTimeseries({ error: `Invalid API key. Your API key should be here: ${KEY}` }, 'g', ['x'], 'now');
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(KEY);
  });
  it('reads related queries, marks a breakout and keeps top and rising apart', () => {
    const r = parseRelated({ related_queries: { rising: [{ query: 'Hockeystick Maat', value: 'Breakout', extracted_value: 5000 }, { query: 'x', value: '+120%', extracted_value: 120 }], top: [{ query: 'hockeystick kind', value: 100, extracted_value: 100 }] } }, 'hockeystick', 'now');
    expect(r.ok && r.value.stijgend[0]).toEqual({ query: 'hockeystick maat', waarde: 5000, doorbraak: true });
    expect(r.ok && r.value.stijgend[1]?.doorbraak).toBe(false);
    expect(r.ok && r.value.top).toHaveLength(1);
  });
  it('detects the granularity', () => {
    expect(granularityOf(['2026-01-01', '2026-02-01', '2026-03-01'])).toBe('maand');
    expect(granularityOf(['2026-01-04', '2026-01-11', '2026-01-18'])).toBe('week');
  });
});

describe('SerpApi provider: requests, retries and errors', () => {
  it('asks one request per group with the settings and the key only in the URL', async () => {
    const { fn, urls } = fakeFetch([{ status: 200, body: body() }]);
    const r = await make(fn).timeseries('g', ['hockeystick', 'hockeyschoenen'], settings);
    expect(r.ok && r.pogingen).toBe(1);
    const u = new URL(urls[0] as string);
    expect(u.searchParams.get('engine')).toBe('google_trends');
    expect(u.searchParams.get('q')).toBe('hockeystick,hockeyschoenen');
    expect(u.searchParams.get('geo')).toBe('NL');
    expect(u.searchParams.get('date')).toBe('today 5-y');
    expect(u.searchParams.get('data_type')).toBe('TIMESERIES');
  });
  it('retries a 5xx up to the maximum, counts every attempt and succeeds on a later one', async () => {
    const { fn, urls } = fakeFetch([{ status: 503 }, { status: 200, body: body() }]);
    const r = await make(fn).timeseries('g', ['hockeystick', 'hockeyschoenen'], settings);
    expect(urls).toHaveLength(2);
    expect(r.ok && r.pogingen).toBe(2);
  });
  it('gives up after MAX_ATTEMPTS and reports all of them', async () => {
    const { fn, urls } = fakeFetch([{ status: 500 }]);
    const r = await make(fn).timeseries('g', ['x'], settings);
    expect(urls).toHaveLength(MAX_ATTEMPTS);
    expect(r).toMatchObject({ ok: false, pogingen: MAX_ATTEMPTS });
  });
  it('does not retry a refused key and never repeats the key in the reason', async () => {
    const { fn, urls } = fakeFetch([{ status: 401, body: { error: KEY } }]);
    const r = await make(fn).timeseries('g', ['x'], settings);
    expect(urls).toHaveLength(1);
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(KEY);
  });
  it('survives a network error without leaking the URL (which holds the key)', async () => {
    const { fn } = fakeFetch([{ status: 0, throws: true }]);
    const r = await make(fn).related('hockeystick', settings);
    expect(r).toMatchObject({ ok: false, pogingen: MAX_ATTEMPTS });
    expect(JSON.stringify(r)).not.toContain(KEY);
    expect(JSON.stringify(r)).not.toContain('serpapi.com');
  });
  it('requires a plausible key', () => {
    expect(() => new SerpApiProvider({ apiKey: '' })).toThrow();
    expect(() => new SerpApiProvider({ apiKey: 'kort' })).toThrow();
  });
  it('reads what is left from the free account endpoint', async () => {
    const { fn, urls } = fakeFetch([{ status: 200, body: { searches_per_month: 250, plan_searches_left: 240, total_searches_left: 240 } }]);
    expect(await make(fn).remaining()).toEqual({ over: 240, limiet: 250 });
    expect(urls[0]).toContain('/account.json');
    expect(await make(fakeFetch([{ status: 500 }]).fn).remaining()).toBeNull();
  });
});

describe('CSV fallback groups', () => {
  const exp = (thema: string, geexporteerd: string): TrendExport => ({
    versie: 1, thema, rol: 'thema', regio: 'NL', zoektype: 'web', categorie: 'alle', granulariteit: 'maand', periode: { start: '2021-10-01', end: '2026-12-01' }, geexporteerd, bron: 'test',
    termen: [{ term: 'Zaal', punten: [['2026-10-01', 5], ['2026-11-01', 6], ['2026-12-01', 100]] }], genegeerd: [],
  });
  it('uses the newest export per theme and drops the month that was still running', () => {
    const groups = groupsFromExports([exp('zaal', '2026-11-25'), exp('zaal', '2026-12-06')]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.bron).toBe('csv');
    expect(groups[0]?.termen[0]?.term).toBe('zaal');
    expect(groups[0]?.termen[0]?.punten.map(([d]) => d)).toEqual(['2026-10-01', '2026-11-01']);
  });
});
