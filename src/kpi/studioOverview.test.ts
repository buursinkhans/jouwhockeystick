import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY_COLUMNS } from './data';
import { KPI_REGISTRY, KPI_VALIDATION, OVERVIEW_ROWS, STUDIO_KEYS, effectiveValidation } from './registry';
import { studioRegistry, studioRegistrySource } from './studioRegistry';

/** The studio's Management Overview (social/studio/kpi-overview.js), loaded the way the page loads it. All figures are made up. */
type Row = {
  id: string; naam: string; groep: string; state: string; poort: string; waarde: number | null; teller: number | null; noemer: number | null;
  vorige: number | null; verschil: { soort: string; waarde: number | null } | null; trend: (number | null)[]; labels: string[]; reden: string;
  tot: string | null; dekking: { winkelsMet: number; winkelsTotaal: number; zonder: string[]; volledig: boolean } | null;
  technisch: unknown; actualiteit: unknown[];
};
type Overview = { groepen: { naam: string; rijen: Row[] }[]; rijen: Row[] };
type Technical = { id: string; naam: string; state: string; technisch: { waarde: number | null } }[];
type Lib = { overview(c: unknown, v: unknown, kind: string, today: string): Overview; technical(c: unknown, v: unknown, kind: string, today: string): Technical; quality(c: unknown, v: unknown, today: string): { bronnen: { bron: string; status: string; detail: string }[]; verkeer: { relevant: number; technisch: number; buitenEuropa: number } | null; validatie: { kpis: Record<string, number>; queries: Record<string, number> }; volume: string } };
type KpiLib = { DEFS: Record<string, { naam: string; beperkingen: string; definitieversie?: string; registerId?: string }>; model(c: unknown, v: unknown): unknown };

function load(registry: unknown = studioRegistry()) {
  const win: { JhsKpi?: unknown; JhsRegistry?: unknown; JhsOverview?: Lib } = { JhsRegistry: registry };
  new Function('window', readFileSync('social/studio/kpi.js', 'utf8'))(win);
  new Function('window', readFileSync('social/studio/kpi-overview.js', 'utf8'))(win);
  return { K: win.JhsKpi as KpiLib, O: win.JhsOverview! };
}

const range = (from: string, to: string) => {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
};
const dayRow = (date: string, row: Partial<Record<(typeof DAY_COLUMNS)[number], number>>) => [date, ...DAY_COLUMNS.slice(1).map((c) => row[c] ?? 0)];
const cijfers = (over: Record<string, unknown> = {}) => ({
  gemaakt: '2027-01-21T05:00:00Z',
  kpi: {
    versie: 1,
    tot: '2027-01-20',
    sessies: { ok: true, value: { dagen: range('2026-11-01', '2027-01-20').map((d) => dayRow(d, { sessies: 20, metKlik: 2, klikken: 3, vergelijker: 4, technisch: 5, buitenEuropa: 10 })), uitsplitsing: null } },
    google: { ok: true, value: { dagen: range('2026-11-01', '2027-01-17').map((d) => [d, 4, 100]) } },
    ...over,
  },
});
const totals = (aantal: number, commissie: number | null) => ({ aantal, bestellingen: aantal, commissie, commissieOnbekend: 0, orderwaarde: null });
const summary = (goedgekeurd: [number, number | null], onbekend = 0) => ({
  goedgekeurd: totals(...goedgekeurd), in_afwachting: totals(1, 2), afgekeurd: totals(0, null), onbekend: totals(onbekend, null), geregistreerd: totals(goedgekeurd[0] + 1 + onbekend, null), uitbetaald: totals(0, null), betaalprocesGestart: totals(0, null), correcties: totals(0, null),
  onbekendeNetwerkStatussen: [],
});
const dekking = (zonder: string[]) => ({ winkels: { met: ['plutosport'], zonder, totaal: 7 }, transacties: { bekend: 1, totaal: 1, aandeel: 1 }, commissie: { bekend: 1, totaal: 1, aandeel: 1 }, volledig: zonder.length === 0 });
const verkoop = (zonder = ['decathlon', 'daka']) => ({
  gemaakt: '2027-01-21T05:00:00Z',
  maanden: [],
  affiliate: {
    gemaakt: '2027-01-21T05:00:00Z',
    netwerken: { awin: 'status', odyssey: 'totalen' } as Record<string, string>,
    laatsteSucces: { awin: '2027-01-21' } as Record<string, string>,
    rolling: {
      d30: { van: '2026-12-21', tot: '2027-01-20', samenvatting: summary([3, 12]), dekking: dekking(zonder) },
      d30Vorige: { van: '2026-11-21', tot: '2026-12-20', samenvatting: summary([2, 8]), dekking: dekking(zonder) },
    },
    maanden: { '2026-12': { van: '2026-12-01', tot: '2026-12-31', samenvatting: summary([2, 8]), dekking: dekking(zonder) }, '2027-01': { van: '2027-01-01', tot: '2027-01-20', samenvatting: summary([1, 4]), dekking: dekking(zonder) } },
  },
});

describe('one register, no second one in the studio', () => {
  it('has a generated studio file that equals the register, so a change in one without the other fails', () => {
    expect(readFileSync('social/studio/kpi-registry.js', 'utf8').replace(/\r\n/g, '\n')).toBe(studioRegistrySource());
  });

  it('gives every studio KPI with a register id the register\'s name', () => {
    const { K } = load();
    for (const [id, key] of Object.entries(STUDIO_KEYS)) {
      const reg = KPI_REGISTRY.find((k) => k.id === id)!;
      expect(K.DEFS[key]!.naam, `${key} / ${id}`).toBe(reg.name);
      expect(K.DEFS[key]!.registerId).toBe(id);
      expect(K.DEFS[key]!.beperkingen).toBe(reg.limits);
      expect(K.DEFS[key]!.definitieversie).toBe(reg.definitionVersion);
    }
  });

  it('fails when the studio keeps a different name than the register', () => {
    const tampered = studioRegistry();
    (tampered.kpis as Record<string, { name: string }>)['GRO-01']!.name = 'Websitebezoeken';
    const { K } = load(tampered);
    const reg = KPI_REGISTRY.find((k) => k.id === 'GRO-01')!;
    // The runtime override follows the register, so the check that matters is the static name of the studio source:
    const source = readFileSync('social/studio/kpi.js', 'utf8');
    expect(source).toContain(`bezoeken: def('${reg.name}'`);
    expect(K.DEFS.bezoeken!.naam).toBe('Websitebezoeken'); // the register wins at runtime, and the test above catches the static drift
  });

  it('lists exactly the eight primary KPIs of the owner, in two groups', () => {
    expect(OVERVIEW_ROWS.map((r) => r.id)).toEqual(['SEO-02', 'SEO-06', 'GRO-01', 'SEO-01', 'WIN-02', 'CON-01', 'AFF-01', 'AFF-02']);
    expect(OVERVIEW_ROWS.map((r) => r.id).sort()).toEqual(KPI_REGISTRY.filter((k) => k.tier === 'management').map((k) => k.id).sort());
    expect(OVERVIEW_ROWS.filter((r) => r.groep === 'Groei & vindbaarheid')).toHaveLength(4);
    expect(OVERVIEW_ROWS.filter((r) => r.groep === 'Commercie & rendement')).toHaveLength(4);
  });

  it('has a validation state for every primary KPI', () => {
    for (const r of OVERVIEW_ROWS) expect(KPI_VALIDATION[r.id], r.id).toBeDefined();
  });
});

/** A register in which every primary KPI and every query is validated for its CURRENT definition version: for the tests of the numbers. */
function validatedRegistry() {
  const reg = JSON.parse(JSON.stringify(studioRegistry()));
  for (const id of Object.keys(reg.kpis)) {
    if (reg.kpis[id].validatie) reg.kpis[id].validatie = { state: 'gevalideerd', sinds: '2027-02-01', opmerking: '', voorVersie: reg.kpis[id].definitionVersion };
  }
  for (const id of Object.keys(reg.queries)) reg.queries[id].validatie = { state: 'gevalideerd', sinds: '2027-02-01', opmerking: '', voorVersie: null };
  return reg;
}
const withState = (state: string, ids: string[]) => {
  const reg = validatedRegistry();
  for (const id of ids) reg.kpis[id].validatie.state = state;
  return reg;
};

describe('the overview (with every KPI validated)', () => {
  const { O } = load(validatedRegistry());
  const rows = (kind: string, c: unknown = cijfers(), v: unknown = verkoop()) => Object.fromEntries(O.overview(c, v, kind, '2027-01-21').rijen.map((r) => [r.id, r]));

  it('has eight rows in two groups, with the names of the register', () => {
    const o = O.overview(cijfers(), verkoop(), 'd30', '2027-01-21');
    expect(o.groepen.map((g) => [g.naam, g.rijen.length])).toEqual([['Groei & vindbaarheid', 4], ['Commercie & rendement', 4]]);
    expect(o.rijen.map((r) => r.naam)).toEqual(['Google-vertoningen', 'Google-klikken', 'Relevante sessies', 'Organische sessies (zoekmachines)', 'Winkelklikken', 'Commerciële sessieconversie', 'Goedgekeurde affiliateverkopen', 'Goedgekeurde affiliatecommissies']);
  });

  it('computes values from the real days and compares equal stretches', () => {
    const r = rows('d30');
    expect(r['GRO-01']).toMatchObject({ waarde: 600, vorige: 600 });
    expect(r['GRO-01']!.verschil).toEqual({ soort: 'pct', waarde: 0 });
    expect(r['CON-01']).toMatchObject({ teller: 60, noemer: 600, waarde: 10 });
    expect(r['WIN-02']!.waarde).toBe(90);
  });

  it('reads Google up to its own last day, not up to the sessions', () => {
    const g = rows('d14')['SEO-06']!;
    expect(g.tot).toBe('2027-01-17');
    expect(g.waarde).toBe(56);
    expect(rows('d14')['GRO-01']!.tot).toBe('2027-01-20');
  });

  it('gives a trend of at most twelve points', () => {
    expect(rows('d90')['GRO-01']!.trend.length).toBeLessThanOrEqual(12);
  });

  it('does not extrapolate: a range the data does not fully cover is marked incomplete, with no comparison', () => {
    const r = rows('d90')['GRO-01']!;
    expect(r.labels).toContain('Onvolledig');
    expect(r.vorige).toBeNull();
    expect(r.waarde).not.toBeNull();
  });

  it('shows missing as missing, never as zero', () => {
    const none = rows('d30', { kpi: { versie: 1, tot: '2027-01-20', sessies: { ok: false, reden: 'PostHog (KPI): HTTP 500' }, google: { ok: false, reden: 'Search Console (KPI): HTTP 403' } } });
    expect(none['GRO-01']!.waarde).toBeNull();
    expect(none['SEO-06']!.waarde).toBeNull();
  });

  it('marks outdated sources and ratios over few observations', () => {
    expect(O.overview(cijfers(), verkoop(), 'd30', '2027-02-10').rijen.find((r) => r.id === 'GRO-01')!.labels).toContain('Verouderd');
    const small = rows('d14', cijfers({ sessies: { ok: true, value: { dagen: range('2026-11-01', '2027-01-20').map((d) => dayRow(d, { sessies: 1, metKlik: 0 })), uitsplitsing: null } } }));
    expect(small['CON-01']!.labels.join(' ')).toContain('Indicatief');
  });
});

describe('the validation gate: only validated figures are management figures (final review)', () => {
  const organic = cijfers({ organisch: { ok: true, value: { dagen: range('2026-11-01', '2027-01-20').map((d) => [d, 7]) } } });
  const view = (reg: unknown, c: unknown = organic, kind = 'd30') => {
    const { O } = load(reg);
    return O.overview(c, verkoop(), kind, '2027-01-21').rijen;
  };
  const get = (rows: ReturnType<typeof view>, id: string) => rows.find((r) => r.id === id)!;

  it('shows no number, no comparison, no trend and no detail value for a KPI that is not validated', () => {
    const row = get(view(withState('niet_gevalideerd', ['SEO-01'])), 'SEO-01');
    expect(row).toMatchObject({ waarde: null, teller: null, noemer: null, vorige: null, verschil: null });
    expect(row.trend).toEqual([]);
    expect(row.poort).toContain('Nog niet gevalideerd');
  });

  it('shows no number either for a KPI that was executed but not checked', () => {
    for (const id of ['SEO-01', 'GRO-01', 'AFF-01', 'AFF-02']) {
      const row = get(view(withState('uitgevoerd', [id])), id);
      expect(row, id).toMatchObject({ waarde: null, vorige: null, verschil: null });
      expect(row.trend, id).toEqual([]);
      expect(row.poort, id).toContain('inhoudelijk nog niet gecontroleerd');
      expect(row.technisch, id).not.toBeNull(); // what was calculated is kept for the technical view only
    }
  });

  it('keeps the calculated value in the technical view, apart from the management row', () => {
    const { O } = load(withState('uitgevoerd', ['GRO-01']));
    const technical = O.technical(cijfers(), verkoop(), 'd30', '2027-01-21');
    const gro = technical.find((t) => t.id === 'GRO-01')!;
    expect(gro.technisch.waarde).toBe(600);
    expect(gro.state).toBe('uitgevoerd');
    expect(O.overview(cijfers(), verkoop(), 'd30', '2027-01-21').rijen.find((r) => r.id === 'GRO-01')!.waarde).toBeNull();
    // a validated KPI is not in the technical view
    expect(technical.find((t) => t.id === 'SEO-06')).toBeUndefined();
  });

  it('shows the number normally for validated and for accepted existing KPIs', () => {
    expect(get(view(validatedRegistry()), 'GRO-01').waarde).toBe(600);
    const reg = withState('bestaand', ['GRO-01']);
    expect(get(view(reg), 'GRO-01').waarde).toBe(600);
  });

  it('marks a validated figure over a small sample as indicative, and a count of few orders too', () => {
    const rows = view(validatedRegistry());
    expect(get(rows, 'AFF-01').labels).toContain('Indicatief (weinig waarnemingen)'); // 3 orders
    const small = view(validatedRegistry(), cijfers({ sessies: { ok: true, value: { dagen: range('2026-11-01', '2027-01-20').map((d) => dayRow(d, { sessies: 1, metKlik: 0 })), uitsplitsing: null } } }), 'd14');
    expect(get(small, 'CON-01').labels.join(' ')).toContain('Indicatief');
  });

  it('carries the states given on 2026-12-07 for the current definition versions, and keeps the rest not validated', () => {
    const reg = studioRegistry();
    expect(reg.kpis['GRO-01']!.validatie).toMatchObject({ state: 'gevalideerd', voorVersie: 'v3 (filter van 2026-12-06)' });
    expect(reg.kpis['CON-01']!.validatie).toMatchObject({ state: 'gevalideerd', voorVersie: 'v2 (filter van 2026-12-06)' });
    expect(reg.kpis['SEO-01']!.validatie).toMatchObject({ state: 'gevalideerd', voorVersie: 'v2' });
    expect(reg.kpis['WIN-02']!.validatie).toMatchObject({ state: 'gevalideerd', voorVersie: 'v2' });
    // Search Console is unchanged since it was accepted
    expect(reg.kpis['SEO-02']!.validatie).toMatchObject({ state: 'bestaand' });
    expect(reg.kpis['SEO-06']!.validatie).toMatchObject({ state: 'bestaand' });
    // the comparison and the shop figures are not checked yet
    expect(reg.kpis['ENG-01']!.validatie).toMatchObject({ state: 'niet_gevalideerd' });
    expect(reg.kpis['AFF-01']!.validatie).toMatchObject({ state: 'niet_gevalideerd' });
  });

  it('demotes a validated KPI by itself when its definition version differs from the one it was checked for', () => {
    const v = { ...KPI_VALIDATION, 'GRO-01': { ...KPI_VALIDATION['GRO-01']!, voorVersie: 'v2' } };
    const demoted = effectiveValidation('GRO-01', v)!;
    expect(demoted.state).toBe('niet_gevalideerd');
    expect(demoted.opmerking).toContain('Definitie gewijzigd');
  });

  it('demotes any validated KPI as soon as its definition version moves on', () => {
    const v = { ...KPI_VALIDATION, 'SEO-02': { state: 'gevalideerd' as const, sinds: '2027-02-01', opmerking: '', voorVersie: 'v1' } };
    expect(effectiveValidation('SEO-02', v)!.state).toBe('gevalideerd');
    const moved = { ...v, 'SEO-02': { ...v['SEO-02']!, voorVersie: 'v0' } };
    expect(effectiveValidation('SEO-02', moved)!.state).toBe('niet_gevalideerd');
  });

  it('is applied by default: with the real register only the Google figures and the checked KPIs show a number', () => {
    const rows = view(studioRegistry());
    expect(rows.filter((r) => r.waarde !== null).map((r) => r.id)).toEqual(['SEO-02', 'SEO-06', 'GRO-01', 'SEO-01', 'WIN-02', 'CON-01']);
    // the affiliate rows wait for the networks
    expect(rows.filter((r) => r.waarde === null).map((r) => r.id)).toEqual(['AFF-01', 'AFF-02']);
  });

  it('also holds for the cards, trend and targets of the studio (the same calculation)', () => {
    const { K } = load(studioRegistry());
    const m = K.model(cijfers(), null) as unknown;
    const gated = (K as unknown as { value: (m: unknown, key: string, a: string, b: string) => { waarde: number | null; poort?: string }; evaluate: (m: unknown, t: null, k: string, p: unknown) => { status: string; grijs: string; waarde: number | null }; period: (k: string, r: string) => unknown; trend14: (m: unknown, k: string) => unknown; valueRaw: (m: unknown, k: string, a: string, b: string) => { waarde: number | null } });
    expect(gated.value(m, 'vergelijker', '2027-01-01', '2027-01-20')).toMatchObject({ waarde: null, poort: 'niet_gevalideerd' });
    expect(gated.trend14(m, 'vergelijker')).toBeNull();
    const card = gated.evaluate(m, null, 'vergelijker', gated.period('maand', '2027-01-20'));
    expect(card).toMatchObject({ waarde: null, status: 'grijs' });
    expect(card.grijs).toContain('Nog niet gevalideerd');
    // the raw value exists only for the technical view
    expect(gated.valueRaw(m, 'vergelijker', '2027-01-01', '2027-01-20').waarde).not.toBeNull();
    // Google is unchanged and keeps its numbers
    expect(gated.value(m, 'googleKlikken', '2027-01-01', '2027-01-17').waarde).not.toBeNull();
  });

  it('says organic sessions are not fetched yet when the part is missing, and that the update failed when it failed', () => {
    const { O } = load(validatedRegistry());
    const row = (c: unknown) => O.overview(c, verkoop(), 'd30', '2027-01-21').rijen.find((r) => r.id === 'SEO-01')!;
    expect(row(cijfers()).labels).toContain('Nog niet opgehaald');
    expect(row(cijfers({ organisch: { ok: false, reden: 'PostHog (organisch): HTTP 400' } })).labels).toContain('Update mislukt');
  });
});

describe('approved affiliate figures (validated register)', () => {
  const { O } = load(validatedRegistry());
  const row = (id: string, kind: string, v: unknown = verkoop(), today = '2027-01-21') => O.overview(cijfers(), v, kind, today).rijen.find((r) => r.id === id)!;

  it('counts orders, not lines: an order with two approved lines is one sale', () => {
    const v = verkoop();
    const s = v.affiliate.rolling.d30!.samenvatting as unknown as { goedgekeurd: { aantal: number; bestellingen: number } };
    s.goedgekeurd = { ...totals(3, 12), aantal: 5, bestellingen: 3 };
    expect(row('AFF-01', 'd30', v).waarde).toBe(3);
  });

  it('shows approved sales and commission with the comparison to the period before', () => {
    expect(row('AFF-01', 'd30')).toMatchObject({ waarde: 3, vorige: 2 });
    expect(row('AFF-02', 'd30')).toMatchObject({ waarde: 12, vorige: 8 });
  });

  it('adds months for a quarter and compares with the previous month for "maand"', () => {
    expect(row('AFF-01', 'maand')).toMatchObject({ waarde: 1, vorige: 2 });
    expect(row('AFF-01', 'kwartaal')).toMatchObject({ waarde: 1, vorige: null });
  });

  it('always shows how many shops the networks cover and never calls partial coverage complete', () => {
    const r = row('AFF-01', 'd30');
    expect(r.dekking).toMatchObject({ winkelsMet: 1, winkelsTotaal: 7, volledig: false });
    expect(r.labels).toContain('Gedeeltelijke netwerkdekking');
    expect(r.reden).toContain('niet hetzelfde als uitbetaald');
  });

  it('is not marked partial only when every shop reports a status', () => {
    expect(row('AFF-01', 'd30', verkoop([])).labels).not.toContain('Gedeeltelijke netwerkdekking');
  });

  it('warns that the figures are not fully current when a network failed, and keeps the previous figures', () => {
    const v = verkoop([]);
    v.affiliate.netwerken = { awin: 'status', tradetracker: 'fout', odyssey: 'totalen' };
    v.affiliate.laatsteSucces = { awin: '2027-01-21', tradetracker: '2027-01-17' };
    const r = row('AFF-01', 'd30', v);
    expect(r.waarde).toBe(3); // the previous reliable figures stay
    expect(r.labels).toContain('Niet volledig actueel');
    expect(r.labels.join(' ')).toContain('TradeTracker');
    expect(r.labels.join(' ')).toContain('laatste succes 2027-01-17');
    expect(r.actualiteit).toHaveLength(1);
  });

  it('also warns for a network that last succeeded days ago, even without an error', () => {
    const v = verkoop([]);
    v.affiliate.netwerken = { awin: 'status' };
    v.affiliate.laatsteSucces = { awin: '2027-01-15' };
    expect(row('AFF-01', 'd30', v).labels).toContain('Niet volledig actueel');
    v.affiliate.laatsteSucces = { awin: '2027-01-21' };
    expect(row('AFF-01', 'd30', v).labels).not.toContain('Niet volledig actueel');
  });

  it('keeps a zero commission distinct from missing figures', () => {
    const v = verkoop();
    (v.affiliate.rolling.d30!.samenvatting as unknown as { goedgekeurd: unknown }).goedgekeurd = totals(0, null);
    expect(row('AFF-02', 'd30', v).waarde).toBe(0);
    expect(row('AFF-02', 'd30', null as unknown as ReturnType<typeof verkoop>).waarde).toBeNull();
  });

  it('points at the unknown statuses instead of hiding them', () => {
    const v = verkoop();
    v.affiliate.rolling.d30!.samenvatting = summary([3, 12], 2);
    expect(row('AFF-01', 'd30', v).labels.join(' ')).toContain('2 met onbekende status');
  });
});

describe('data quality', () => {
  const { O } = load();
  const q = O.quality(cijfers(), verkoop(), '2027-01-21');

  it('lists every source with a status, and the traffic that was left out', () => {
    expect(q.bronnen.map((b) => b.bron)).toEqual(expect.arrayContaining(['PostHog (sessies)', 'Search Console', 'Organische sessies']));
    expect(q.bronnen.find((b) => b.bron === 'Organische sessies')!.status).toBe('nog niet opgehaald');
    expect(q.bronnen.find((b) => b.bron.includes('Odyssey'))!.status).toBe('alleen totalen');
    expect(q.verkeer).toMatchObject({ technisch: 5 * 81, buitenEuropa: 10 * 81 });
  });

  it('shows each network with its last success, and a failed one as failed', () => {
    const v = verkoop();
    v.affiliate.netwerken = { awin: 'status', bol: 'fout', odyssey: 'totalen' };
    v.affiliate.laatsteSucces = { awin: '2027-01-21', bol: '2027-01-12' };
    const lines = O.quality(cijfers(), v, '2027-01-21').bronnen;
    expect(lines.find((b) => b.bron === 'Netwerk bol.com')).toMatchObject({ status: 'mislukt' });
    expect(lines.find((b) => b.bron === 'Netwerk bol.com')!.detail).toContain('2027-01-12');
    expect(lines.find((b) => b.bron === 'Netwerk bol.com')!.detail).toContain('niet volledig actueel');
    expect(lines.find((b) => b.bron.startsWith('Netwerk Awin'))!.status).toBe('bijgewerkt');
  });

  it('reports a snapshot whose original no longer matches its seal', () => {
    const v = verkoop() as unknown as { snapshots: { integriteit: string }[] };
    v.snapshots = [{ integriteit: 'ok' }, { integriteit: 'afwijkend' }];
    expect(O.quality(cijfers(), v, '2027-01-21').bronnen.find((b) => b.bron === 'Maandsnapshots')).toMatchObject({ status: 'afwijkend' });
  });

  it('counts the validation states and says the event volume is not measured', () => {
    expect(q.validatie.queries.niet_gevalideerd).toBe(28);
    expect(q.validatie.kpis.bestaand).toBeGreaterThan(0);
    expect(q.volume).toContain('Niet gemeten');
  });

  it('shows a failed source as failed, not as zero', () => {
    const failed = O.quality(cijfers({ google: { ok: false, reden: 'Search Console (KPI): HTTP 403' } }), verkoop(), '2027-01-21');
    expect(failed.bronnen.find((b) => b.bron === 'Search Console')).toMatchObject({ status: 'mislukt' });
  });
});
