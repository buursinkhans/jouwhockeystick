import { describe, expect, it } from 'vitest';
import { DAY_COLUMNS } from './data';
import { combine, monthClosed, standOf, updateSnapshots, type SnapshotInput } from './snapshots';
import type { Transaction } from '../affiliate/transactions';

// All figures are made up.
const day = (date: string, row: Partial<Record<(typeof DAY_COLUMNS)[number], number>>) => [date, ...DAY_COLUMNS.slice(1).map((c) => row[c] ?? 0)];
const range = (from: string, to: string) => {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
};
const tx = (id: string, date: string, status: Transaction['status'], commissie: number | null): Transaction => ({
  sleutel: `awin:p:${id}`, bestelling: id, statusDatum: null, netwerk: 'awin', programma: 'p', winkel: 'w', plek: null, geregistreerd: date, status, netwerkStatus: status, uitbetaald: 'onbekend',
  commissie, orderwaarde: null, eersteGezien: date, laatstGezien: date, laatstGewijzigd: date, historie: [],
});
const input = (over: Partial<SnapshotInput> = {}): SnapshotInput => ({
  dagen: [...range('2026-10-06', '2026-11-30').map((d) => day(d, { sessies: 10, metKlik: 1, klikken: 2 }))],
  google: range('2026-10-06', '2026-11-30').map((d): [string, number, number] => [d, 3, 100]),
  organisch: null,
  register: [],
  registerVolledig: true,
  registerVanaf: '2026-11-01',
  ...over,
});

describe('when a month is closed', () => {
  it('closes on the 4th of the next month', () => {
    expect(monthClosed('2026-11', '2026-12-03')).toBe(false);
    expect(monthClosed('2026-11', '2026-12-04')).toBe(true);
  });
});

describe('the stand of a month', () => {
  it('sums the days and computes a ratio from its numerator and denominator', () => {
    expect(standOf('GRO-01', '2026-11', input())).toMatchObject({ waarde: 300, teller: 300 });
    expect(standOf('CON-01', '2026-11', input())).toMatchObject({ teller: 30, noemer: 300, waarde: 10 });
    expect(standOf('SEO-06', '2026-11', input()).waarde).toBe(90);
  });

  it('is missing, not zero, when the series does not cover the month', () => {
    expect(standOf('GRO-01', '2026-10', input())).toMatchObject({ waarde: null, teller: null }); // starts on the 6th
    expect(standOf('SEO-01', '2026-11', input())).toMatchObject({ waarde: null });
  });

  it('has no approved sales for a month before the register started reading', () => {
    expect(standOf('AFF-01', '2026-11', input({ registerVanaf: '2026-11-15' })).waarde).toBeNull();
    expect(standOf('AFF-01', '2026-11', input({ registerVanaf: null })).waarde).toBeNull();
  });

  it('has no approved sales without a complete register', () => {
    const rows = [tx('1', '2026-11-05', 'goedgekeurd', 2)];
    expect(standOf('AFF-01', '2026-11', input({ register: rows, registerVolledig: false })).waarde).toBeNull();
    expect(standOf('AFF-01', '2026-11', input({ register: rows })).waarde).toBe(1);
    expect(standOf('AFF-02', '2026-11', input({ register: rows })).waarde).toBe(2);
  });
});

describe('the snapshots', () => {
  it('records the original once, a month after it closed, and no month that is not fully covered', () => {
    const snaps = updateSnapshots([], input(), '2026-12-10');
    expect(snaps.filter((s) => s.periode === '2026-10')).toHaveLength(0); // the series start on the 6th and no register covers October
    expect(snaps.filter((s) => s.periode === '2026-11').map((s) => s.kpiId).sort()).toEqual(['AFF-01', 'AFF-02', 'CON-01', 'GRO-01', 'SEO-02', 'SEO-06', 'WIN-02']);
    expect(snaps.find((s) => s.kpiId === 'GRO-01')).toMatchObject({ origineel: { waarde: 300, vastgelegd: '2026-12-10' }, verschil: 0 });
    expect(updateSnapshots([], input(), '2026-12-03').filter((s) => s.periode === '2026-11')).toHaveLength(0);
  });

  it('never makes a second snapshot for the same KPI, month and definition version', () => {
    const once = updateSnapshots([], input(), '2026-12-10');
    const twice = updateSnapshots(once, input(), '2026-12-11');
    expect(twice).toHaveLength(once.length);
    expect(twice.every((s) => s.origineel.vastgelegd === '2026-12-10')).toBe(true);
  });

  it('keeps the original and shows a late correction next to it', () => {
    const first = updateSnapshots([], input({ register: [tx('1', '2026-11-05', 'in_afwachting', 2)] }), '2026-12-10');
    expect(first.find((s) => s.kpiId === 'AFF-01')).toMatchObject({ origineel: { waarde: 0 } });
    const later = updateSnapshots(first, input({ register: [tx('1', '2026-11-05', 'goedgekeurd', 2)] }), '2027-01-15');
    const aff = later.find((s) => s.kpiId === 'AFF-01')!;
    expect(aff.origineel.waarde).toBe(0);
    expect(aff.actueel.waarde).toBe(1);
    expect(aff.verschil).toBe(1);
    expect(aff.correcties).toEqual([{ datum: '2027-01-15', van: 0, naar: 1 }]);
  });

  it('marks a snapshot of a KPI that is not validated yet, and keeps the last stand when the source fails later', () => {
    const snaps = updateSnapshots([], input({ register: [tx('1', '2026-11-05', 'goedgekeurd', 2)] }), '2026-12-10');
    expect(snaps.find((s) => s.kpiId === 'AFF-02')!.actueel.kwaliteit).toBe('niet_gevalideerd');
    // GRO-01 changed its definition on 2026-12-06 and is not validated for the new version; Search Console is unchanged.
    expect(snaps.find((s) => s.kpiId === 'GRO-01')!.actueel.kwaliteit).toBe('niet_gevalideerd');
    expect(snaps.find((s) => s.kpiId === 'SEO-06')!.actueel.kwaliteit).toBe('ok');
    const failed = updateSnapshots(snaps, input({ dagen: [], google: [], registerVolledig: false }), '2026-12-11');
    expect(failed.find((s) => s.kpiId === 'GRO-01')!.actueel.waarde).toBe(300);
  });

  it('computes a quarter from numerators and denominators, never from averaged percentages', () => {
    // October 10%, November 25%: the quarter is not 17,5% but total numerator over total denominator.
    const base = updateSnapshots([], input(), '2026-12-10').filter((s) => s.kpiId === 'CON-01');
    const oct = { ...base[0]!, periode: '2026-10', actueel: { ...base[0]!.actueel, teller: 10, noemer: 100, waarde: 10 } };
    const nov = { ...base[0]!, periode: '2026-11', actueel: { ...base[0]!.actueel, teller: 50, noemer: 200, waarde: 25 } };
    expect(combine([oct, nov], 'CON-01', ['2026-10', '2026-11'])).toMatchObject({ teller: 60, noemer: 300, waarde: 20 });
    expect(combine([oct, nov], 'CON-01', ['2026-10', '2026-11', '2026-12'])).toBeNull();
  });
});
