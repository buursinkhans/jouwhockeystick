import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Dagcijfers } from '@/marketing/dailyMetrics';
import { seal, unseal } from '@/marketing/seal';
import { configFingerprint, KeywordConfig, requestGroups } from './config';
import { buildReport, clusterMatcher, MarktRapport, monthName, statusLine, type ReportArgs } from './report';
import { emptyState, recordRun, type Dataset, type RunRecord } from './state';
import { group, monthly, seasonal } from './testData';

// DEMO: synthetic Trends series. Never presented as market data.
const config = KeywordConfig.parse(JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8')));
const dataset = (): Dataset => ({
  analyseMaand: '2026-11', configVersie: configFingerprint(config),
  groepen: requestGroups(config).map((g, gi) => group(g.id, Object.fromEntries(g.termen.map((t, ti) => [t, monthly('2021-12', 60, (i, m) => seasonal(m, 40 + ((gi + ti) % 3) * 8, 25) * (i >= 48 ? 1.1 : 1))])))),
  gerelateerd: [{ term: 'hockeystick', opgehaald: 'x', bron: 'serpapi', top: [], stijgend: [{ query: 'hockeystick carbon 95', waarde: 4000, doorbraak: true }, { query: 'ijshockey stick nhl', waarde: 900, doorbraak: false }] }],
});
const run: RunRecord = { start: 'a', eind: '2026-12-05T07:00:00.000Z', aanleiding: 'schema', provider: 'serpapi', analyseMaand: '2026-11', aanvragen: 23, budgetOverNa: 177, groepen: { gevraagd: 15, binnen: 15 }, gerelateerd: { gevraagd: 8, binnen: 1 }, fouten: [], status: 'geslaagd', configVersie: 'v', analyseVersie: 'markt-v1' };
const args = (over: Partial<ReportArgs> = {}): ReportArgs => ({
  config, dataset: dataset(), state: recordRun(emptyState(), run, '2026-12', dataset()), run, today: '2026-12-05', now: '2026-12-05T07:00:00.000Z', providerName: 'SerpApi', providerOver: 227, own: null, warnings: [], ...over,
});

describe('the report', () => {
  it('is valid against its schema and covers the 15 sections the studio draws', () => {
    const r = buildReport(args());
    expect(MarktRapport.safeParse(r).success).toBe(true);
    expect(r.clusters).toHaveLength(6);
    expect(r.termen.length).toBeGreaterThan(50);
    expect(r.clusters.every((c) => c.seizoen.profiel !== null)).toBe(true);
    expect(r.samenvatting.aannames.join(' ')).toMatch(/relatieve index/);
  });
  it('reports usage, completeness and the last success', () => {
    const r = buildReport(args());
    expect(r.run).toMatchObject({ status: 'geslaagd', aanvragenDezeRun: 23, verbruiktDezeMaand: 23, maandLimiet: 200, budgetOver: 177, providerOver: 227, verwachtPerMaand: 23 });
    expect(r.run.volledigheid.groepen).toEqual({ binnen: 15, totaal: 15 });
    expect(r.run.laatsteSucces).toBe('2026-12-05T07:00:00.000Z');
    expect(r.kosten.eurPerMaand).toBe(0);
  });
  it('proposes new keywords without adding them, and drops off-topic ones', () => {
    const r = buildReport(args());
    expect(r.voorstellen.map((p) => p.query)).toEqual(['hockeystick carbon 95']);
    expect(r.voorstellen[0]?.cluster).toBe('advies');
  });
  it('warns about a failed run and keeps the last valid data visible', () => {
    const failed: RunRecord = { ...run, status: 'mislukt', aanvragen: 3, fouten: ['Groep x: SerpApi gaf HTTP 500.'] };
    const old = dataset();
    old.analyseMaand = '2026-10';
    const state = recordRun(recordRun(emptyState(), run, '2026-11', old), failed, '2026-12', null);
    const r = buildReport(args({ run: failed, state, dataset: old, warnings: ['De ophaalrun mislukte.'] }));
    expect(r.run.status).toBe('mislukt');
    expect(r.analyseMaand).toBe('2026-10');
    expect(r.run.laatsteSucces).toBe('2026-12-05T07:00:00.000Z');
    expect(r.run.fouten).toHaveLength(1);
    expect(r.run.waarschuwingen).toHaveLength(1);
  });
  it('marks series that were taken over from an earlier run', () => {
    const ds = dataset();
    ds.groepen[2] = { ...(ds.groepen[2] as NonNullable<(typeof ds.groepen)[number]>), overgenomen: true };
    const r = buildReport(args({ dataset: ds }));
    expect(r.run.overgenomen).toEqual([ds.groepen[2]?.groep]);
    expect(r.termen.some((t) => t.overgenomen)).toBe(true);
    expect(r.kwaliteit.opmerkingen.join(' ')).toMatch(/overgenomen/);
  });
  it('without Search Console there is no comparison with our own results, and it says so', () => {
    const r = buildReport(args());
    expect(r.eigen).toBeNull();
    expect(r.signalen.filter((s) => s.code !== 'geen-landingspagina')).toEqual([]);
    expect(r.samenvatting.interpretaties.join(' ')).toMatch(/Zonder Search Console/);
  });
  it('matches a search text to a cluster by the configured order', () => {
    const match = clusterMatcher(config);
    expect(match('hockeyschoenen adidas dames')).toBe('schoenen');
    expect(match('zaalstick kind 36 inch')).toBe('categorieen');
    expect(match('carbon hockeystick 95')).toBe('advies');
    expect(match('pizza bestellen')).toBeNull();
  });
  it('is readable after sealing and not before: nothing in the sealed file shows a figure', () => {
    const r = buildReport(args());
    const sealed = seal({ state: args().state, rapport: r }, 'een-testsleutel-van-genoeg-tekens');
    const file = JSON.stringify({ versie: 1, gemaakt: sealed.gemaakt, maand: '2026-11', versleuteld: sealed });
    expect(file).not.toContain('hockeystick');
    expect(file).not.toContain('Zaalsticks');
    expect((unseal(sealed, 'een-testsleutel-van-genoeg-tekens') as { rapport: unknown }).rapport).toEqual(JSON.parse(JSON.stringify(r)));
  });
  it('names the month in Dutch and prints a status line without figures', () => {
    expect(monthName('2026-11')).toBe('november 2026');
    const line = statusLine(run, 23, 200);
    expect(line).toBe('Markt & Trends 2026-11: geslaagd via serpapi, 23 aanvragen deze run, 23 van 200 deze maand.');
  });
});

describe('compatibility with the daily figures', () => {
  const base = { versie: 1, gemaakt: '2026-12-08T04:31:00Z', site: 'jouwhockeystick.nl', posthog: { ok: false, reden: 'x' }, google: { ok: false, reden: 'x' }, bing: { ok: false, reden: 'x' } };
  it('accepts a report, a failed part and an older file without the part', () => {
    expect(Dagcijfers.safeParse({ ...base, markt: { ok: true, value: buildReport(args()) } }).success).toBe(true);
    expect(Dagcijfers.safeParse({ ...base, markt: { ok: false, reden: 'x' } }).success).toBe(true);
    expect(Dagcijfers.safeParse(base).success).toBe(true);
  });
});
