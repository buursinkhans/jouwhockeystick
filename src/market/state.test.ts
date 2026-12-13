import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configFingerprint, KeywordConfig, requestGroups } from './config';
import { MAX_ATTEMPTS, type GroupSeries, type Related, type Result, type TrendsProvider } from './provider';
import { fetchPlanned } from './run';
import { analysisMonth, emptyState, mergeDataset, planRun, recordRun, type Dataset, type RunRecord } from './state';
import { group, monthly } from './testData';

const config = KeywordConfig.parse(JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8')));
const groupsWanted = requestGroups(config).length;
const run = (over: Partial<RunRecord> = {}): RunRecord => ({ start: 'a', eind: '2026-12-05T07:00:00.000Z', aanleiding: 'schema', provider: 'serpapi', analyseMaand: '2026-11', aanvragen: 23, budgetOverNa: 177, groepen: { gevraagd: groupsWanted, binnen: groupsWanted }, gerelateerd: { gevraagd: 8, binnen: 8 }, fouten: [], status: 'geslaagd', configVersie: 'v', analyseVersie: 'markt-v1', ...over });
const full = (month: string): Dataset => ({
  analyseMaand: month, configVersie: configFingerprint(config),
  groepen: requestGroups(config).map((g) => group(g.id, Object.fromEntries(g.termen.map((t) => [t, monthly('2021-12', 60, () => 10)])))),
  gerelateerd: config.gerelateerd.termen.slice(0, config.gerelateerd.maxPerRun).map((term) => ({ term, top: [], stijgend: [], opgehaald: 'x', bron: 'serpapi' as const })),
});

describe('analysis month', () => {
  it('is the last complete calendar month', () => {
    expect(analysisMonth('2026-12-05')).toBe('2026-11');
    expect(analysisMonth('2027-01-05')).toBe('2026-12');
    expect(analysisMonth('2026-12-31')).toBe('2026-11');
  });
});

describe('planning a run: budget and double runs', () => {
  it('plans a complete first run: every group and the related queries, within the run maximum', () => {
    const plan = planRun(config, emptyState(), { today: '2026-12-05', force: false, providerOver: null });
    expect(plan.doen).toBe(true);
    if (!plan.doen) return;
    expect(plan.groepen).toHaveLength(groupsWanted);
    expect(plan.gerelateerd).toHaveLength(config.gerelateerd.maxPerRun);
    expect(plan.opmerking).toBeNull();
    expect(plan.groepen[0]?.id).toBe(config.referentieGroep);
  });
  it('skips a second run in the same month with the same configuration: no request is wasted', () => {
    const state = recordRun(emptyState(), run(), '2026-12', full('2026-11'));
    const again = planRun(config, state, { today: '2026-12-20', force: false, providerOver: null });
    expect(again.doen).toBe(false);
  });
  it('fetches only what is missing after a partial run', () => {
    const partial = full('2026-11');
    partial.groepen = partial.groepen.slice(0, 5);
    partial.gerelateerd = [];
    const state = recordRun(emptyState(), run({ status: 'gedeeltelijk' }), '2026-12', partial);
    const plan = planRun(config, state, { today: '2026-12-10', force: false, providerOver: null });
    expect(plan.doen && plan.groepen).toHaveLength(groupsWanted - 5);
    expect(plan.doen && plan.hergebruikt).toHaveLength(5);
  });
  it('plans a new run in a new month and when the keyword list changed', () => {
    const state = recordRun(emptyState(), run(), '2026-12', full('2026-11'));
    expect(planRun(config, state, { today: '2027-01-05', force: false, providerOver: null }).doen).toBe(true);
    const other = KeywordConfig.parse({ ...JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8')), versie: 'xyz' });
    other.clusters[0]!.groepen[1]!.termen[0]!.term = 'nieuwe term';
    expect(planRun(other, state, { today: '2026-12-20', force: false, providerOver: null }).doen).toBe(true);
  });
  it('lets a manual run force a refetch, but the budget still applies', () => {
    const state = recordRun(emptyState(), run(), '2026-12', full('2026-11'));
    expect(planRun(config, state, { today: '2026-12-20', force: true, providerOver: null }).doen).toBe(true);
    const nearLimit = { ...state, verbruik: { '2026-12': 199 } };
    const blocked = planRun(config, nearLimit, { today: '2026-12-20', force: true, providerOver: null });
    expect(blocked.doen).toBe(false);
  });
  it('never plans beyond the monthly limit, the run maximum or what the provider says is left', () => {
    const used = { ...emptyState(), verbruik: { '2026-12': 190 } };
    const plan = planRun(config, used, { today: '2026-12-05', force: false, providerOver: null });
    expect(plan.doen && plan.maxPogingen).toBe(10);
    expect(plan.doen && plan.groepen.length + plan.gerelateerd.length).toBeLessThanOrEqual(10);
    expect(plan.doen && plan.opmerking).toMatch(/volgen bij de volgende run/);
    const providerLow = planRun(config, emptyState(), { today: '2026-12-05', force: false, providerOver: 7 });
    expect(providerLow.doen && providerLow.maxPogingen).toBe(7);
    expect(planRun(config, emptyState(), { today: '2026-12-05', force: false, providerOver: 2 }).doen).toBe(false);
  });
  it('counts usage per calendar month: a new month starts at zero', () => {
    const state = recordRun(emptyState(), run({ aanvragen: 60 }), '2026-12', null);
    expect(state.verbruik['2026-12']).toBe(60);
    const plan = planRun(config, state, { today: '2027-01-05', force: false, providerOver: null });
    expect(plan.doen && plan.maxPogingen).toBe(config.budget.perRunMaximum);
  });
});

describe('keeping the last valid dataset', () => {
  it('keeps earlier groups, marked as taken over, when this month\'s request failed', () => {
    const old = full('2026-10');
    const fresh = group(config.referentieGroep, { hockeystick: monthly('2021-12', 60, () => 33) });
    const merged = mergeDataset(config, old, '2026-11', { groepen: [fresh], gerelateerd: [] });
    expect(merged.analyseMaand).toBe('2026-11');
    expect(merged.groepen).toHaveLength(groupsWanted);
    expect(merged.groepen.filter((g) => g.overgenomen)).toHaveLength(groupsWanted - 1);
    expect(merged.groepen.find((g) => g.groep === config.referentieGroep)?.overgenomen).toBeUndefined();
  });
  it('a failed run books its attempts and keeps the dataset and the last success', () => {
    const ok = recordRun(emptyState(), run(), '2026-12', full('2026-11'));
    const failed = recordRun(ok, run({ status: 'mislukt', aanvragen: 3, eind: '2026-12-12T07:00:00.000Z' }), '2026-12', null);
    expect(failed.verbruik['2026-12']).toBe(26);
    expect(failed.dataset?.analyseMaand).toBe('2026-11');
    expect(failed.laatsteSucces).toBe('2026-12-05T07:00:00.000Z');
    expect(failed.runs).toHaveLength(2);
  });
  it('keeps at most 24 runs and 12 months of usage', () => {
    let s = emptyState();
    for (let i = 0; i < 30; i += 1) s = recordRun(s, run(), `2025-${String((i % 12) + 1).padStart(2, '0')}`, null);
    expect(s.runs).toHaveLength(24);
    expect(Object.keys(s.verbruik).length).toBeLessThanOrEqual(12);
  });
});

describe('fetching within the budget (fake provider)', () => {
  function fake(opts: { fail?: (id: string) => string | null; attempts?: number } = {}) {
    const calls: string[] = [];
    const p: TrendsProvider = {
      id: 'serpapi', naam: 'fake',
      async timeseries(id, termen, _s, max = MAX_ATTEMPTS): Promise<Result<GroupSeries>> {
        calls.push(`ts:${id}`);
        const reden = opts.fail?.(id);
        const used = Math.min(opts.attempts ?? 1, max);
        return reden ? { ok: false, reden, pogingen: used } : { ok: true, pogingen: used, value: group(id, Object.fromEntries(termen.map((t) => [t, monthly('2021-12', 60, () => 10)]))) };
      },
      async related(term, _s, max = MAX_ATTEMPTS): Promise<Result<Related>> {
        void max;
        calls.push(`rel:${term}`);
        return { ok: true, pogingen: 1, value: { term, top: [], stijgend: [], opgehaald: 'x', bron: 'serpapi' } };
      },
      async remaining() { return null; },
    };
    return { p, calls };
  }
  const plan = () => { const p = planRun(config, emptyState(), { today: '2026-12-05', force: false, providerOver: null }); if (!p.doen) throw new Error('plan'); return p; };

  it('fetches everything planned and counts the attempts', async () => {
    const { p, calls } = fake();
    const r = await fetchPlanned(p, config, plan());
    expect(r.groepen).toHaveLength(groupsWanted);
    expect(r.pogingen).toBe(calls.length);
    expect(r.fouten).toEqual([]);
  });
  it('a failed group does not stop the others and its attempts count', async () => {
    const { p } = fake({ fail: (id) => (id === 'kopen' ? 'SerpApi gaf HTTP 500.' : null), attempts: MAX_ATTEMPTS });
    const r = await fetchPlanned(p, config, plan());
    expect(r.fouten).toHaveLength(1);
    expect(r.groepen.length).toBeGreaterThan(0);
  });
  it('hands the provider only the attempts that are left, so retries cannot exceed the run budget', async () => {
    const seen: number[] = [];
    const { p } = fake();
    const spy: TrendsProvider = { ...p, timeseries: async (id, t, st, max) => { seen.push(max ?? -1); return p.timeseries(id, t, st, max); } };
    await fetchPlanned(spy, config, { ...plan(), maxPogingen: 4 });
    expect(seen.slice(0, 3)).toEqual([3, 3, 2]);
  });
  it('stops at once when the key is refused or the limit is reached', async () => {
    const { p, calls } = fake({ fail: () => 'SerpApi weigerde de sleutel (HTTP 401).' });
    const r = await fetchPlanned(p, config, plan());
    expect(calls).toHaveLength(1);
    expect(r.groepen).toEqual([]);
  });
  it('never uses more attempts than the run budget, even when every request retries', async () => {
    const { p, calls } = fake({ attempts: MAX_ATTEMPTS });
    const small = { ...plan(), maxPogingen: MAX_ATTEMPTS * 2 + 1 };
    const r = await fetchPlanned(p, config, small);
    expect(calls).toHaveLength(3);
    expect(r.pogingen).toBeLessThanOrEqual(small.maxPogingen);
  });
});
