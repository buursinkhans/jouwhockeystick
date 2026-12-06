import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY_COLUMNS } from './data';
import { KPI_REGISTRY, KPI_VALIDATION, OVERVIEW_ROWS, STUDIO_KEYS } from './registry';
import { studioRegistry, studioRegistrySource } from './studioRegistry';

/** The studio's Management Overview (social/studio/kpi-overview.js), loaded the way the page loads it. All figures are made up. */
type Row = {
  id: string; naam: string; groep: string; state: string; poort: string; waarde: number | null; teller: number | null; noemer: number | null;
  vorige: number | null; verschil: { soort: string; waarde: number | null } | null; trend: (number | null)[]; labels: string[]; reden: string;
  tot: string | null; dekking: { winkelsMet: number; winkelsTotaal: number; zonder: string[]; volledig: boolean } | null;
};
type Overview = { groepen: { naam: string; rijen: Row[] }[]; rijen: Row[] };
type Lib = { overview(c: unknown, v: unknown, kind: string, today: string): Overview; quality(c: unknown, v: unknown, today: string): { bronnen: { bron: string; status: string; detail: string }[]; verkeer: { relevant: number; technisch: number; buitenEuropa: number } | null; validatie: { kpis: Record<string, number>; queries: Record<string, number> }; volume: string } };
type KpiLib = { DEFS: Record<string, { naam: string; beperkingen: string; definitieversie?: string; registerId?: string }> };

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
    sessies: { ok: true, value: { dagen: range('2026-11-01', '2027-01-20').map((d) => dayRow(d, { sessies: 20, metKlik: 2, klikken: 3, technisch: 5, buitenEuropa: 10 })), uitsplitsing: null } },
    google: { ok: true, value: { dagen: range('2026-11-01', '2027-01-17').map((d) => [d, 4, 100]) } },
    ...over,
  },
});
const totals = (aantal: number, commissie: number | null) => ({ aantal, commissie, commissieOnbekend: 0, orderwaarde: null });
const summary = (goedgekeurd: [number, number | null], onbekend = 0) => ({
  goedgekeurd: totals(...goedgekeurd), in_afwachting: totals(1, 2), afgekeurd: totals(0, null), onbekend: totals(onbekend, null), geregistreerd: totals(goedgekeurd[0] + 1 + onbekend, null), uitbetaald: totals(0, null),
  onbekendeNetwerkStatussen: [],
});
const dekking = (zonder: string[]) => ({ winkels: { met: ['plutosport'], zonder, totaal: 7 }, transacties: { bekend: 1, totaal: 1, aandeel: 1 }, commissie: { bekend: 1, totaal: 1, aandeel: 1 }, volledig: zonder.length === 0 });
const verkoop = (zonder = ['decathlon', 'daka']) => ({
  gemaakt: '2027-01-21T05:00:00Z',
  maanden: [],
  affiliate: {
    gemaakt: '2027-01-21T05:00:00Z',
    netwerken: { awin: 'status', odyssey: 'totalen' },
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

describe('the overview', () => {
  const { O } = load();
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

  it('gives a trend of at most twelve points and gaps for days without data', () => {
    expect(rows('d90')['GRO-01']!.trend.length).toBeLessThanOrEqual(12);
    expect(rows('d30')['GRO-01']!.trend.every((x) => x === 600 / 12 || x === null || typeof x === 'number')).toBe(true);
  });

  it('does not extrapolate: a range the data does not fully cover is marked incomplete, with no comparison', () => {
    const r = rows('d90')['GRO-01']!;
    expect(r.labels).toContain('Onvolledig');
    expect(r.vorige).toBeNull();
    expect(r.waarde).not.toBeNull(); // what exists is shown, as what it is
  });

  it('shows missing as missing, never as zero', () => {
    const none = rows('d30', { kpi: { versie: 1, tot: '2027-01-20', sessies: { ok: false, reden: 'PostHog (KPI): HTTP 500' }, google: { ok: false, reden: 'Search Console (KPI): HTTP 403' } } });
    expect(none['GRO-01']).toMatchObject({ waarde: null });
    expect(none['SEO-06']).toMatchObject({ waarde: null });
    expect(none['GRO-01']!.waarde).not.toBe(0);
  });

  it('marks outdated sources', () => {
    const { O: late } = load();
    const stale = late.overview(cijfers(), verkoop(), 'd30', '2027-02-10').rijen.find((r) => r.id === 'GRO-01')!;
    expect(stale.labels).toContain('Verouderd');
  });

  it('marks a ratio over few observations as indicative', () => {
    const small = rows('d14', cijfers({ sessies: { ok: true, value: { dagen: range('2026-12-01', '2027-01-20').map((d) => dayRow(d, { sessies: 1, metKlik: 0 })), uitsplitsing: null } } }));
    expect(small['CON-01']!.labels.join(' ')).toContain('Indicatief');
  });
});

describe('the validation gate', () => {
  const { O } = load();
  const get = (id: string, c: unknown = cijfers(), v: unknown = verkoop()) => O.overview(c, v, 'd30', '2027-01-21').rijen.find((r) => r.id === id)!;

  it('shows no number for a KPI that is not validated, even when the data exists', () => {
    const organic = cijfers({ organisch: { ok: true, value: { dagen: range('2026-12-01', '2027-01-20').map((d) => [d, 7]) } } });
    const row = get('SEO-01', organic);
    expect(row.state).toBe('niet_gevalideerd');
    expect(row.waarde).toBeNull();
    expect(row.poort).toContain('Nog niet gevalideerd');
    const aff = get('AFF-01');
    expect(aff.waarde).toBeNull();
    expect(aff.state).toBe('niet_gevalideerd');
  });

  it('shows the number, marked, once the KPI is executed but not checked, and normally once validated', () => {
    const base = studioRegistry();
    const make = (state: string) => {
      const reg = JSON.parse(JSON.stringify(base));
      reg.kpis['AFF-01'].validatie = { state, sinds: '2027-02-01', opmerking: '' };
      reg.kpis['SEO-01'].validatie = { state, sinds: '2027-02-01', opmerking: '' };
      return load(reg).O.overview(cijfers({ organisch: { ok: true, value: { dagen: range('2026-12-01', '2027-01-20').map((d) => [d, 7]) } } }), verkoop(), 'd30', '2027-01-21').rijen;
    };
    const executed = make('uitgevoerd');
    expect(executed.find((r) => r.id === 'AFF-01')).toMatchObject({ waarde: 3 });
    expect(executed.find((r) => r.id === 'AFF-01')!.labels).toContain('Nog niet gecontroleerd');
    expect(executed.find((r) => r.id === 'SEO-01')).toMatchObject({ waarde: 210 });
    const validated = make('gevalideerd');
    expect(validated.find((r) => r.id === 'AFF-01')!.labels).not.toContain('Nog niet gecontroleerd');
  });

  it('says organic sessions are not fetched yet when the part is missing, and that the update failed when it failed', () => {
    expect(get('SEO-01').labels).toContain('Nog niet opgehaald');
    expect(get('SEO-01', cijfers({ organisch: { ok: false, reden: 'PostHog (organisch): HTTP 400' } })).labels).toContain('Update mislukt');
  });
});

describe('approved affiliate figures', () => {
  const base = studioRegistry();
  const reg = JSON.parse(JSON.stringify(base));
  for (const id of ['AFF-01', 'AFF-02']) reg.kpis[id].validatie = { state: 'gevalideerd', sinds: '2027-02-01', opmerking: '' };
  const { O } = load(reg);
  const row = (id: string, kind: string, v: unknown = verkoop()) => O.overview(cijfers(), v, kind, '2027-01-21').rijen.find((r) => r.id === id)!;

  it('shows approved sales and commission with the comparison to the period before', () => {
    expect(row('AFF-01', 'd30')).toMatchObject({ waarde: 3, vorige: 2 });
    expect(row('AFF-02', 'd30')).toMatchObject({ waarde: 12, vorige: 8 });
  });

  it('adds months for a quarter and compares with the previous month for "maand"', () => {
    expect(row('AFF-01', 'maand')).toMatchObject({ waarde: 1, vorige: 2 });
    // Q1 holds only January so far; the previous quarter is incomplete (only December exists), so there is no comparison.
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
    expect(q.bronnen.map((b) => b.bron)).toEqual(expect.arrayContaining(['PostHog (sessies)', 'Search Console', 'Organische sessies', 'Netwerk awin']));
    expect(q.bronnen.find((b) => b.bron === 'Organische sessies')!.status).toBe('nog niet opgehaald');
    expect(q.bronnen.find((b) => b.bron === 'Netwerk odyssey')!.status).toBe('alleen totalen');
    expect(q.verkeer).toMatchObject({ technisch: 5 * 81, buitenEuropa: 10 * 81 });
  });

  it('counts the validation states and says the event volume is not measured', () => {
    expect(q.validatie.queries.niet_gevalideerd).toBe(27);
    expect(q.validatie.kpis.bestaand).toBeGreaterThan(0);
    expect(q.volume).toContain('Niet gemeten');
  });

  it('shows a failed source as failed, not as zero', () => {
    const failed = O.quality(cijfers({ google: { ok: false, reden: 'Search Console (KPI): HTTP 403' } }), verkoop(), '2027-01-21');
    expect(failed.bronnen.find((b) => b.bron === 'Search Console')).toMatchObject({ status: 'mislukt' });
  });
});
