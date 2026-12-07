import { describe, expect, it } from 'vitest';
import { monthsUpTo, summaries, updateRegister, type Source } from './register';
import type { Incoming } from './transactions';

const row = (id: string, day: string, status: Incoming['status'], commissie: number | null, network: Incoming['netwerk'] = 'awin'): Incoming => ({
  sleutel: `${network}:p:${id}`, bestelling: id, statusDatum: null, netwerk: network, programma: 'p', winkel: 'w', plek: null, geregistreerd: day, status, netwerkStatus: status, uitbetaald: 'onbekend', commissie, orderwaarde: null,
});

describe('one register run', () => {
  const ok = (rows: Incoming[], seen: { from: string; to: string }[] = []): Source => ({ network: 'awin', maxDays: 30, read: async (w) => { seen.push(w); return rows; } });

  it('reads the look-back window in chunks and merges, without counting twice', async () => {
    const seen: { from: string; to: string }[] = [];
    const rows = [row('1', '2026-11-20', 'in_afwachting', 2)];
    const first = await updateRegister({ previous: [], today: '2026-12-10', lookbackDays: 90, sources: [ok(rows, seen)] });
    expect(seen.length).toBe(4); // 91 days (today and 90 before) in windows of 30
    expect(first.register).toHaveLength(1); // the same row came back in every chunk: still one transaction
    const second = await updateRegister({ previous: first.register, today: '2026-12-11', lookbackDays: 90, sources: [ok([row('1', '2026-11-20', 'goedgekeurd', 2)])] });
    expect(second.register).toHaveLength(1);
    expect(second.register[0]!.historie.map((h) => h.status)).toEqual(['in_afwachting', 'goedgekeurd']);
    expect(second.netwerken.awin).toBe('status');
  });

  it('keeps the previous rows and names only the network when a source fails', async () => {
    const before = await updateRegister({ previous: [], today: '2026-12-10', sources: [ok([row('1', '2026-11-20', 'goedgekeurd', 2)])] });
    const failing: Source = { network: 'awin', read: async () => { throw new Error('Awin /publishers/123/transactions/ gaf HTTP 500 https://api.awin.com/x?token=SECRET'); } };
    const after = await updateRegister({ previous: before.register, today: '2026-12-11', sources: [failing] });
    expect(after.register).toEqual(before.register);
    expect(after.netwerken.awin).toBe('fout');
    expect(after.fouten.join(' ')).not.toContain('SECRET');
    expect(after.fouten.join(' ')).not.toContain('https://');
  });

  it('lets the other networks go on, and marks Decathlon as totals only', async () => {
    const failing: Source = { network: 'tradetracker', read: async () => { throw new Error('inloggen gaf HTTP 403'); } };
    const result = await updateRegister({ previous: [], today: '2026-12-10', sources: [failing, ok([row('1', '2026-12-01', 'goedgekeurd', 1)])] });
    expect(result.netwerken).toMatchObject({ tradetracker: 'fout', awin: 'status', odyssey: 'totalen' });
    expect(result.register).toHaveLength(1);
  });

  it('marks a network as failed when one of its sources fails, even if another succeeded', async () => {
    const a: Source = { network: 'daisycon', read: async () => [row('1', '2026-12-01', 'goedgekeurd', 1, 'daisycon')] };
    const b: Source = { network: 'daisycon', read: async () => { throw new Error('Daisycon-export gaf HTTP 500'); } };
    expect((await updateRegister({ previous: [], today: '2026-12-10', sources: [a, b] })).netwerken.daisycon).toBe('fout');
  });
});

describe('the summaries the studio shows', () => {
  const rows = [row('1', '2026-12-05', 'goedgekeurd', 3), row('2', '2026-11-20', 'in_afwachting', 2), row('3', '2026-11-25', 'goedgekeurd', 4), row('4', '2026-10-02', 'afgekeurd', 1)];
  const register = rows.map((r) => ({ ...r, eersteGezien: '2026-12-06', laatstGezien: '2026-12-06', laatstGewijzigd: '2026-12-06', historie: [] }));
  const s = summaries(register, { awin: 'status' }, '2026-12-10');

  it('has the last 14, 30 and 90 full days and the periods before them', () => {
    expect(s.rolling.d14!).toMatchObject({ van: '2026-11-26', tot: '2026-12-09' });
    expect(s.rolling.d14Vorige!).toMatchObject({ van: '2026-11-12', tot: '2026-11-25' });
    expect(s.rolling.d14!.samenvatting.goedgekeurd.aantal).toBe(1);
    expect(s.rolling.d14Vorige!.samenvatting.goedgekeurd.aantal).toBe(1);
    expect(s.rolling.d90!.samenvatting.geregistreerd.aantal).toBe(4);
  });

  it('counts a transaction in its registration month, with today\'s status', () => {
    expect(Object.keys(s.maanden)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(s.maanden['2026-11']!.samenvatting).toMatchObject({ goedgekeurd: { aantal: 1, commissie: 4 }, in_afwachting: { aantal: 1 } });
    expect(s.maanden['2026-12']!.tot).toBe('2026-12-09');
  });

  it('shows partial network coverage in every period', () => {
    expect(s.maanden['2026-11']!.dekking.volledig).toBe(false);
    expect(s.maanden['2026-11']!.dekking.winkels.zonder).toContain('bol');
  });

  it('lists the months', () => {
    expect(monthsUpTo('2026-10', '2027-02-03')).toEqual(['2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
  });
});
