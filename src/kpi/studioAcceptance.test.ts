import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAY_COLUMNS } from './data';
import { studioRegistry } from './studioRegistry';

/**
 * Acceptance test of the Marketingstudio (2026-12-07): the chosen period must really change every figure, targets stay
 * visible whatever the validation says, and development, target achievement and deviation are three different calculations.
 * Synthetic data in which every period gives a different answer.
 */
type Dev = { soort: string; waarde: number | null } | null;
type Card = {
  waarde: number | null;
  poort?: string;
  oordeel: string;
  status: string;
  target: number | null;
  targetNu: number | null;
  realisatie: number | null;
  afwijking: Dev;
  ontwikkeling: Dev;
  vorige: { waarde: number; start: string; end: string } | null;
  periode: { start: string; end: string; verkort: boolean } | null;
  volgendeTarget: { maand: string; primair: number | null } | null;
  grijs: string;
};
type Period = { key: string; label: string; start: string; end: string; fullEnd: string; months: string[]; rolling?: number };
type Targets = { versie: number; vastgelegd: string; maanden: Record<string, Record<string, { primair?: number; vloer?: number; ambitie?: number }>> };
type Row = { id: string; waarde: number | null; periode?: { start: string; end: string } };
type Lib = {
  period(kind: string, ref: string): Period;
  previous(p: Period, through: string): { start: string; end: string } | null;
  windowFor(p: Period, last: string | null): { start: string; end: string; prev: { start: string; end: string } | null; verkort: boolean } | null;
  model(c: unknown, v: unknown): { range: Record<string, { first: string | null; last: string | null }> };
  evaluate(m: unknown, t: Targets | null, key: string, p: Period): Card;
  valueRaw(m: unknown, key: string, start: string, end: string): { waarde: number | null; teller: number | null; noemer: number | null; reden: string };
  value(m: unknown, key: string, start: string, end: string): { waarde: number | null; poort?: string };
  targetRange(t: Targets | null, key: string, start: string, end: string, field: string): number | null;
  development(key: string, now: number | null, before: number | null): Dev;
  behind(m: unknown, source: string, today: string): number | null;
  gateOf(key: string): string;
};
type Overview = { overview(c: unknown, v: unknown, kind: string, today: string): { rijen: Row[] } };

const win: { JhsKpi?: Lib; JhsOverview?: Overview; JhsRegistry?: unknown } = {};
for (const file of ['kpi-registry.js', 'kpi.js', 'kpi-overview.js']) new Function('window', readFileSync(`social/studio/${file}`, 'utf8'))(win);
const K = win.JhsKpi!;
const O = win.JhsOverview!;

const DAY = 86_400_000;
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const each = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
/** A day's clicks that differ per month, so every period sums to something else. */
const clicksOn = (d: string) => (d < '2026-11-01' ? 1 : d < '2026-12-01' ? 2 : 5);
const imprOn = (d: string) => clicksOn(d) * 10 + Number(d.slice(8));
const posOn = (d: string) => 3 + (Number(d.slice(8)) % 5);

function figures(opts: { sessionsTo: string; googleTo: string; position?: boolean }) {
  const dagen = each('2026-09-01', opts.sessionsTo).map((d) => [d, ...DAY_COLUMNS.slice(1).map((c) => (c === 'sessies' ? 40 + Number(d.slice(8)) : c === 'metKlik' ? 4 : 0))]);
  const google = each('2026-09-01', opts.googleTo).map((d) => (opts.position === false ? [d, clicksOn(d), imprOn(d)] : [d, clicksOn(d), imprOn(d), posOn(d)]));
  return { kpi: { versie: 1, tot: opts.sessionsTo, sessies: { ok: true, value: { dagen, uitsplitsing: null } }, google: { ok: true, value: { dagen: google } } } };
}
const sum = (from: string, to: string, f: (d: string) => number) => each(from, to).reduce((a, d) => a + f(d), 0);
const targets = (maanden: Targets['maanden']): Targets => ({ versie: 1, vastgelegd: '2026-11-28T15:32:50.958Z', maanden });

const KINDS = ['d14', 'd30', 'd90', 'maand', 'vorigeMaand', 'kwartaal', 'vorigKwartaal', 'jaar'];
const c = figures({ sessionsTo: '2026-12-05', googleTo: '2026-12-02' });
const m = K.model(c, null);

describe('one period definition', () => {
  it('gives every period kind its own start and end, and rolling periods their own length', () => {
    const seen = new Set<string>();
    for (const kind of KINDS) {
      const p = K.period(kind, '2026-12-05');
      expect(p.key).toBe(kind);
      expect(p.start <= p.end).toBe(true);
      seen.add(`${p.start}..${p.end}`);
    }
    expect(seen.size).toBe(KINDS.length);
    const d14 = K.period('d14', '2026-12-05');
    expect(d14).toMatchObject({ start: '2026-11-22', end: '2026-12-05', rolling: 14 });
    expect(K.period('d90', '2026-12-05').start).toBe('2026-09-07');
    expect(K.period('maand', '2026-12-05')).toMatchObject({ start: '2026-12-01', end: '2026-12-05', fullEnd: '2026-12-31' });
    expect(K.period('vorigeMaand', '2026-12-05')).toMatchObject({ start: '2026-11-01', end: '2026-11-30' });
    expect(K.period('vorigKwartaal', '2026-12-05')).toMatchObject({ start: '2026-07-01', end: '2026-09-30' });
  });

  it('lets a source with a lag end at its own last day without shortening a rolling period', () => {
    const p = K.period('d14', '2026-12-05');
    expect(K.windowFor(p, '2026-12-02')).toMatchObject({ start: '2026-11-19', end: '2026-12-02', verkort: true, prev: { start: '2026-11-05', end: '2026-11-18' } });
    expect(K.windowFor(p, '2026-12-05')).toMatchObject({ start: '2026-11-22', end: '2026-12-05', verkort: false });
    expect(K.windowFor(p, null)).toBeNull();
  });

  it('really recalculates when the period changes: 14, 30 and 90 days give three different results', () => {
    const results = ['d14', 'd30', 'd90'].map((kind) => K.evaluate(m, null, 'googleKlikken', K.period(kind, '2026-12-05')));
    const clicks = results.map((r) => r.waarde);
    expect(new Set(clicks).size).toBe(3);
    expect(clicks[0]).toBe(sum('2026-11-19', '2026-12-02', clicksOn));
    expect(clicks[1]).toBe(sum('2026-11-03', '2026-12-02', clicksOn));
    expect(clicks[2]).toBe(sum('2026-09-04', '2026-12-02', clicksOn));
    const impressions = ['d14', 'd30', 'd90'].map((kind) => K.evaluate(m, null, 'vertoningen', K.period(kind, '2026-12-05')).waarde);
    expect(new Set(impressions).size).toBe(3);
    expect(impressions[1]).toBe(sum('2026-11-03', '2026-12-02', imprOn));
  });

  it('names the stretch that was really used, per source', () => {
    const card = K.evaluate(m, null, 'googleKlikken', K.period('d14', '2026-12-05'));
    expect(card.periode).toEqual({ start: '2026-11-19', end: '2026-12-02', verkort: true });
    expect(K.behind(m, 'google', '2026-12-06')).toBe(4);
    expect(K.behind(m, 'sessies', '2026-12-06')).toBe(1);
  });

  it('compares with the equally long stretch before, and agrees with the management overview for every period', () => {
    const d14 = K.evaluate(m, null, 'googleKlikken', K.period('d14', '2026-12-05'));
    expect(d14.vorige).toMatchObject({ start: '2026-11-05', end: '2026-11-18', waarde: sum('2026-11-05', '2026-11-18', clicksOn) });
    for (const kind of KINDS) {
      const row = O.overview(c, null, kind, '2026-12-06').rijen;
      for (const [id, key] of [['SEO-06', 'googleKlikken'], ['SEO-02', 'vertoningen']] as const) {
        const detail = K.evaluate(m, null, key, K.period(kind, '2026-12-05'));
        expect(row.find((r) => r.id === id)?.waarde, `${kind} ${key}`).toBe(detail.waarde);
      }
    }
  });
});

describe('targets', () => {
  const owner = targets({
    '2026-12': { googleKlikken: { primair: 100, vloer: 50, ambitie: 200 } },
    '2027-01': { googleKlikken: { primair: 100 } },
    '2027-03': { vergelijker: { primair: 25 }, wijzerStart: { primair: 20 }, googleCtr: { primair: 3 } },
  });

  it('counts a sum pro rata over exactly the days of the period, also across a month boundary', () => {
    expect(K.targetRange(owner, 'googleKlikken', '2026-12-01', '2026-12-05', 'primair')).toBeCloseTo((100 * 5) / 31);
    expect(K.targetRange(owner, 'googleKlikken', '2026-12-25', '2027-01-07', 'primair')).toBeCloseTo((100 * 7) / 31 + (100 * 7) / 31);
    expect(K.targetRange(owner, 'googleKlikken', '2026-11-20', '2026-12-05', 'primair')).toBeNull();
  });

  it('never lowers a percentage target for a short period, and needs the same level in every month', () => {
    expect(K.targetRange(owner, 'vergelijker', '2027-03-01', '2027-03-03', 'primair')).toBe(25);
    expect(K.targetRange(owner, 'vergelijker', '2027-03-01', '2027-03-31', 'primair')).toBe(25);
    expect(K.targetRange(owner, 'vergelijker', '2027-02-20', '2027-03-05', 'primair')).toBeNull();
    const mixed = targets({ '2027-03': { vergelijker: { primair: 25 } }, '2027-04': { vergelijker: { primair: 30 } } });
    expect(K.targetRange(mixed, 'vergelijker', '2027-03-15', '2027-04-15', 'primair')).toBeNull();
  });

  it('shows a target set by the owner for a KPI that is not validated, without a measured value or judgement', () => {
    const t = targets({ '2026-12': { vergelijker: { primair: 15 }, googleKlikken: { primair: 100 } } });
    const card = K.evaluate(m, t, 'vergelijker', K.period('maand', '2026-12-05'));
    expect(K.gateOf('vergelijker')).toBe('niet_gevalideerd');
    expect(card.targetNu).toBe(15);
    expect(card.waarde).toBeNull();
    expect(card).toMatchObject({ oordeel: 'niet_gevalideerd', realisatie: null, afwijking: null, ontwikkeling: null, vorige: null, status: 'grijs' });
  });

  it('says there is no target when none is set, names the next one and invents nothing', () => {
    const card = K.evaluate(m, owner, 'vergelijker', K.period('maand', '2026-12-05'));
    expect(card.targetNu).toBeNull();
    expect(card.volgendeTarget).toMatchObject({ maand: '2027-03', primair: 25 });
    const ctr = K.evaluate(m, owner, 'googleCtr', K.period('maand', '2026-12-05'));
    expect(ctr.oordeel).toBe('geen_target');
    expect(ctr.grijs).toContain('Geen target ingesteld');
    expect(ctr.realisatie).toBeNull();
  });

  it('does not touch the stored versions: reading a target changes nothing', () => {
    const before = JSON.stringify(owner);
    K.evaluate(m, owner, 'googleKlikken', K.period('d30', '2026-12-05'));
    expect(JSON.stringify(owner)).toBe(before);
  });
});

describe('development, target achievement and deviation are three different calculations', () => {
  /** Clicks: 4 in the 14 days before, 1 in the 14 days of the period, target 10 for those 14 days. */
  const days = each('2027-01-01', '2027-02-14');
  const dagen = days.map((d) => [d, ...DAY_COLUMNS.slice(1).map(() => 0)]);
  const google = days.map((d) => [d, ['2027-01-18', '2027-01-20', '2027-01-22', '2027-01-24'].includes(d) ? 1 : d === '2027-02-10' ? 1 : 0, 10]);
  const small = K.model({ kpi: { versie: 1, tot: '2027-02-14', sessies: { ok: true, value: { dagen, uitsplitsing: null } }, google: { ok: true, value: { dagen: google } } } }, null);
  const t = targets({ '2027-02': { googleKlikken: { primair: 20 } } });

  it('keeps -75% development, 10% achievement and -90% deviation apart', () => {
    const card = K.evaluate(small, t, 'googleKlikken', K.period('d14', '2027-02-14'));
    expect(card.waarde).toBe(1);
    expect(card.vorige?.waarde).toBe(4);
    expect(card.ontwikkeling).toEqual({ soort: 'pct', waarde: -75 });
    expect(card.targetNu).toBeCloseTo(10);
    expect(card.realisatie).toBeCloseTo(0.1);
    expect(card.afwijking).toEqual({ soort: 'pct', waarde: -90 });
  });

  it('uses percentage points for percentages and never an infinite growth from zero', () => {
    expect(K.development('googleCtr', 3.5, 2)).toEqual({ soort: 'punt', waarde: 1.5 });
    expect(K.development('googleKlikken', 5, 0)).toEqual({ soort: 'nieuw', waarde: null });
    expect(K.development('googleKlikken', 0, 0)).toEqual({ soort: 'gelijk', waarde: null });
    expect(K.development('googleKlikken', null, 4)).toBeNull();
    expect(K.development('googleKlikken', 4, null)).toBeNull();
  });
});

describe('Search Console: CTR and average position', () => {
  const to = '2026-12-02';
  it('computes CTR from the totals, never as an average of daily percentages', () => {
    const r = K.valueRaw(m, 'googleCtr', '2026-11-19', to);
    const clicks = sum('2026-11-19', to, clicksOn);
    const impressions = sum('2026-11-19', to, imprOn);
    expect(r.waarde).toBeCloseTo((clicks / impressions) * 100);
    const naive = each('2026-11-19', to).reduce((a, d) => a + (clicksOn(d) / imprOn(d)) * 100, 0) / 14;
    expect(Math.abs((r.waarde ?? 0) - naive)).toBeGreaterThan(0.05);
  });

  it('weights the position by impressions, not an unweighted average of daily averages', () => {
    const r = K.valueRaw(m, 'googlePositie', '2026-11-19', to);
    const weighted = sum('2026-11-19', to, (d) => posOn(d) * imprOn(d)) / sum('2026-11-19', to, imprOn);
    const plain = sum('2026-11-19', to, posOn) / 14;
    expect(r.waarde).toBeCloseTo(weighted);
    expect(Math.abs((r.waarde ?? 0) - plain)).toBeGreaterThan(0.01);
  });

  it('leaves the position unknown, never zero, when older files have none', () => {
    const old = K.model(figures({ sessionsTo: '2026-12-05', googleTo: '2026-12-02', position: false }), null);
    const r = K.valueRaw(old, 'googlePositie', '2026-11-19', to);
    expect(r.waarde).toBeNull();
    expect(r.reden).toContain('ontbreekt');
  });

  it('shows CTR as an existing KPI (same formula as before) and keeps the position out until it is checked', () => {
    expect(K.gateOf('googleCtr')).toBe('bestaand');
    expect(K.gateOf('googlePositie')).toBe('niet_gevalideerd');
    expect(K.value(m, 'googlePositie', '2026-11-19', to).waarde).toBeNull();
    expect(K.value(m, 'googleCtr', '2026-11-19', to).waarde).not.toBeNull();
  });
});

describe('validation gate in the older tables', () => {
  it('blocks the engagement figures and the clicks-with-visit count with the register entry of their definition', () => {
    for (const key of ['vergelijker', 'wijzerStart', 'wijzerVoltooid', 'resultaatCtr']) {
      expect(K.gateOf(key), key).toBe('niet_gevalideerd');
      const card = K.evaluate(m, null, key, K.period('maand', '2026-12-05'));
      expect(card.waarde, key).toBeNull();
      expect(card.ontwikkeling, key).toBeNull();
      expect(card.realisatie, key).toBeNull();
      expect(card.oordeel, key).toBe('niet_gevalideerd');
    }
    expect(K.gateOf('sessiesMetKlik')).toBe(K.gateOf('partnerCtr'));
  });

  it('says what is the cause instead of one "not judged" for everything', () => {
    const t = targets({ '2026-12': { googleKlikken: { primair: 100 } } });
    expect(K.evaluate(m, t, 'top10', K.period('maand', '2026-12-05')).oordeel).toBe('niet_gevalideerd'); // measured weekly since the search-term analysis, not yet validated
    expect(K.evaluate(m, t, 'googleCtr', K.period('maand', '2026-12-05')).oordeel).toBe('geen_target');
    expect(K.evaluate(m, t, 'vergelijker', K.period('maand', '2026-12-05')).oordeel).toBe('niet_gevalideerd');
    expect(K.evaluate(K.model(null, null), t, 'googleKlikken', K.period('maand', '2026-12-05')).oordeel).toBe('niet_beschikbaar');
  });

  it('does not apply a rolling period to figures that only exist per calendar month, and says so', () => {
    const sales = { gemaakt: '2026-12-05T09:00:00Z', maanden: [{ maand: '2026-12', van: '2026-12-01', to: '2026-12-05', partners: { bol: { kliks: 50, orders: 12, omzet: null, commissie: 100 } } }] };
    const withSales = K.model(c, sales);
    const rolling = K.evaluate(withSales, null, 'verkopen', K.period('d14', '2026-12-05'));
    expect(rolling.waarde).toBeNull();
    expect(rolling.oordeel).toBe('periode_niet_beschikbaar');
    expect(rolling.grijs).toContain('kalendermaand');
    expect(K.evaluate(withSales, null, 'verkopen', K.period('maand', '2026-12-05')).waarde).toBe(12);
  });
});

describe('wiring in the studio page', () => {
  const studio = readFileSync('social/studio/index.html', 'utf8');
  const tab = readFileSync('social/studio/kpi-tab.js', 'utf8');
  it('shows the six columns the owner needs and the cause per card', () => {
    for (const head of ['Werkelijk', 'Target', 'Vorige periode', 'Ontwikkeling', 'Realisatie', 'Status']) expect(tab).toContain(`>${head}</th>`);
    expect(tab).toContain('Geen target ingesteld');
    expect(tab).not.toContain('Niet beoordeeld');
  });
  it('passes the time of the Studio copy to the freshness table', () => {
    expect(studio).toContain('kopie: fig.kopie || null');
    expect(tab).toContain('Kopie in de Studio');
  });
});

describe('daily file format', () => {
  it('reads a Search Console day with and without the position, so older sealed files keep working', async () => {
    const { KpiSearchDay } = await import('./data');
    expect(KpiSearchDay.safeParse(['2026-12-01', 3, 120]).success).toBe(true);
    expect(KpiSearchDay.safeParse(['2026-12-01', 3, 120, 4.62]).success).toBe(true);
    expect(KpiSearchDay.safeParse(['2026-12-01', 3]).success).toBe(false);
  });
});

describe('freshness of the daily file (warning at the top of KPI)', () => {
  const lib = () => {
    const win: { JhsKpi?: unknown; JhsRegistry?: unknown } = { JhsRegistry: studioRegistry() };
    new Function('window', readFileSync('social/studio/kpi.js', 'utf8'))(win);
    return win.JhsKpi as { freshness(made: string | null, copied: string | null, nowMs: number): { stale: boolean; late: string[]; fileHours: number | null; copyHours: number | null } };
  };
  const now = Date.parse('2026-12-07T10:00:00Z');
  const ago = (h: number) => new Date(now - h * 3_600_000).toISOString();
  it('is quiet when both the file and the copy are within a normal gap', () => {
    expect(lib().freshness(ago(6), ago(3), now)).toMatchObject({ stale: false, late: [] });
    expect(lib().freshness(ago(19), ago(15), now).stale).toBe(false);
  });
  it('warns when the file is older than 20 hours (a missed run)', () => {
    const r = lib().freshness(ago(34), ago(3), now);
    expect(r.stale).toBe(true);
    expect(r.late).toContain('bestand');
  });
  it('warns when the copy is older than 16 hours', () => {
    expect(lib().freshness(ago(10), ago(17), now).late).toContain('kopie');
  });
  it('warns when the time of the file is unknown, and never warns about an unknown copy alone', () => {
    expect(lib().freshness(null, ago(1), now)).toMatchObject({ stale: true, late: ['onbekend'] });
    expect(lib().freshness(ago(2), null, now).stale).toBe(false);
  });
});
