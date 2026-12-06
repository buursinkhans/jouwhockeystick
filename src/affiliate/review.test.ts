import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seal } from '../marketing/seal';
import { DAY_COLUMNS } from '../kpi/data';
import { updateSnapshots, verifySnapshot, type SnapshotInput } from '../kpi/snapshots';
import { readPrevious } from './previous';
import { updateRegister, type Source } from './register';
import { safeError } from './safeError';
import { mergeRegister, readAwin, readBol, readDaisycon, summarize, type Incoming } from './transactions';

// Final review of opdracht 05. All data below is made up.
const bolItem = (order: string, item: string, status: string, commission: number | null, date = '2026-11-10', approvedForPayment = false) => ({ orderId: order, orderItemId: item, orderDate: date, status, approvedForPayment, commission, priceInclVat: 20, quantity: 1 });
const SUMMARY = (rows: Incoming[], from = '2026-11-01', to = '2026-11-30') => summarize(mergeRegister([], rows, '2026-12-01'), from, to);

describe('orders, order lines and transactions are different things', () => {
  it('bol.com: one order with three items is three transactions and one order, and reading it twice changes nothing', () => {
    const body = { items: [bolItem('A1', 'i1', 'Geaccepteerd', 1), bolItem('A1', 'i2', 'Geaccepteerd', 2), bolItem('A1', 'i3', 'Open', 3)] };
    const rows = readBol(body);
    expect(new Set(rows.map((r) => r.sleutel)).size).toBe(3); // the item id keeps the keys apart
    const once = mergeRegister([], rows, '2026-12-01');
    const twice = mergeRegister(once, readBol(body), '2026-12-02');
    expect(twice).toHaveLength(3);
    const s = summarize(twice, '2026-11-01', '2026-11-30');
    expect(s.geregistreerd).toMatchObject({ aantal: 3, bestellingen: 1 });
    // The order has lines in two statuses: it counts once in each, never twice in the same one.
    expect(s.goedgekeurd).toMatchObject({ aantal: 2, bestellingen: 1, commissie: 3 });
    expect(s.in_afwachting).toMatchObject({ aantal: 1, bestellingen: 1, commissie: 3 });
  });

  it('keeps two different orders with the same item id apart', () => {
    const rows = readBol({ items: [bolItem('A1', 'i1', 'Geaccepteerd', 1), bolItem('A2', 'i1', 'Geaccepteerd', 1)] });
    expect(SUMMARY(rows).goedgekeurd).toMatchObject({ aantal: 2, bestellingen: 2 });
  });

  it('Daisycon: the parts of one transaction are separate lines of one order, each with its own status and part commission', () => {
    const body = [{ id: 'T9', program_id: 3672, date: '2026-11-05', parts: [{ id: 'a', status: 'approved', commission: 1.5 }, { id: 'b', status: 'approved', commission: 0.5 }, { id: 'c', status: 'disapproved', commission: 2 }] }];
    const rows = readDaisycon(body, { programma: '3672', winkel: 'jumbosports' });
    expect(rows).toHaveLength(3);
    const s = SUMMARY(rows);
    expect(s.goedgekeurd).toMatchObject({ aantal: 2, bestellingen: 1, commissie: 2 }); // the part commissions add up, once
    expect(s.afgekeurd).toMatchObject({ aantal: 1, bestellingen: 1, commissie: 2 });
    expect(s.geregistreerd.bestellingen).toBe(1);
  });

  it('Daisycon: a part without an id gets its position, and a transaction without parts is one line', () => {
    const noIds = readDaisycon([{ id: 'T1', program_id: 7290, date: '2026-11-05', parts: [{ status: 'approved', commission: 1 }, { status: 'approved', commission: 1 }] }], { programma: '7290', winkel: 'daka' });
    expect(noIds.map((r) => r.sleutel)).toEqual(['daisycon:7290:T1:0', 'daisycon:7290:T1:1']);
    expect(readDaisycon([{ id: 'T2', program_id: 7290, date: '2026-11-05', status: 'pending', commission: 1 }], { programma: '7290', winkel: 'daka' }).map((r) => r.sleutel)).toEqual(['daisycon:7290:T2']);
  });

  it('does not count a part without commission as zero commission', () => {
    const rows = readDaisycon([{ id: 'T3', program_id: 7290, date: '2026-11-05', parts: [{ id: 'a', status: 'approved' }] }], { programma: '7290', winkel: 'daka' });
    expect(SUMMARY(rows).goedgekeurd).toMatchObject({ aantal: 1, commissie: null, commissieOnbekend: 1 });
  });
});

describe('approved for payment is not paid out', () => {
  it('reads the bol.com approval for payment as "payment started", never as paid', () => {
    const rows = readBol({ items: [bolItem('A1', 'i1', 'Geaccepteerd', 4, '2026-11-10', true)] });
    expect(rows[0]!.uitbetaald).toBe('gestart');
    const s = SUMMARY(rows);
    expect(s.uitbetaald.aantal).toBe(0);
    expect(s.uitbetaald.commissie).toBeNull();
    expect(s.betaalprocesGestart).toMatchObject({ aantal: 1, commissie: 4 });
    expect(s.goedgekeurd.aantal).toBe(1); // still an approved line, as before
  });

  it('counts a line as paid only when the network says it was paid', () => {
    const rows = readAwin([{ id: 1, transactionDate: '2026-11-02', commissionStatus: 'approved', commissionAmount: { amount: 3 }, paidToPublisher: true }, { id: 2, transactionDate: '2026-11-03', commissionStatus: 'approved', commissionAmount: { amount: 5 }, paidToPublisher: false }], { programma: '8342', winkel: 'plutosport' });
    const s = SUMMARY(rows);
    expect(s.uitbetaald).toMatchObject({ aantal: 1, commissie: 3 });
    expect(s.goedgekeurd.commissie).toBe(8);
  });
});

describe('cancellations and negative corrections', () => {
  const winkel = { programma: '8342', winkel: 'plutosport' };
  const awin = (id: number, status: string, amount: number) => ({ id, transactionDate: '2026-11-03', commissionStatus: status, commissionAmount: { amount }, saleAmount: { amount: amount * 10 } });

  it('moves a cancelled sale out of the approved figures and into the rejected ones, without a second sale', () => {
    let r = mergeRegister([], readAwin([awin(1, 'approved', 5)], winkel), '2026-12-01');
    r = mergeRegister(r, readAwin([awin(1, 'deleted', 5)], winkel), '2026-12-10');
    const s = summarize(r, '2026-11-01', '2026-11-30');
    expect(s.goedgekeurd).toMatchObject({ aantal: 0, bestellingen: 0 });
    expect(s.afgekeurd).toMatchObject({ aantal: 1, bestellingen: 1, commissie: 5 });
    expect(s.geregistreerd.aantal).toBe(1);
  });

  it('nets a negative correction off the commission of its status but never counts it as a sale', () => {
    const rows = readAwin([awin(1, 'approved', 5), awin(2, 'approved', -2)], winkel);
    const s = SUMMARY(rows);
    expect(s.goedgekeurd).toMatchObject({ aantal: 1, bestellingen: 1, commissie: 3 });
    expect(s.geregistreerd.aantal).toBe(1);
    expect(s.correcties).toMatchObject({ aantal: 1, commissie: -2 });
  });

  it('records a financial correction of the amount as a step in the history and keeps one line', () => {
    let r = mergeRegister([], readAwin([awin(1, 'approved', 5)], winkel), '2026-12-01');
    r = mergeRegister(r, readAwin([awin(1, 'approved', 4)], winkel), '2026-12-09');
    expect(r).toHaveLength(1);
    expect(r[0]!.historie.map((h) => h.commissie)).toEqual([5, 4]);
    expect(summarize(r, '2026-11-01', '2026-11-30').goedgekeurd).toMatchObject({ aantal: 1, commissie: 4 });
  });
});

describe('registration date, approval date and observation date are different things', () => {
  const winkel = { programma: '8342', winkel: 'plutosport' };
  it('keeps a late approval in the month of the registration, and stores the network\'s own approval date apart', () => {
    const row = { id: 1, transactionDate: '2026-11-28T10:00:00', commissionStatus: 'approved', validationDate: '2027-01-12T08:00:00', commissionAmount: { amount: 2 } };
    const r = mergeRegister(mergeRegister([], readAwin([{ ...row, commissionStatus: 'pending', validationDate: undefined }], winkel), '2026-12-01'), readAwin([row], winkel), '2027-01-13');
    expect(r[0]).toMatchObject({ geregistreerd: '2026-11-28', statusDatum: '2027-01-12', laatstGewijzigd: '2027-01-13' });
    expect(summarize(r, '2026-11-01', '2026-11-30').goedgekeurd.aantal).toBe(1);
    expect(summarize(r, '2027-01-01', '2027-01-31').goedgekeurd.aantal).toBe(0);
    // the observation days in the history are ours, the approval day is the network's
    expect(r[0]!.historie.map((h) => h.datum)).toEqual(['2026-12-01', '2027-01-13']);
  });

  it('has no network approval date for a pending transaction or a network that does not send one', () => {
    expect(readAwin([{ id: 1, transactionDate: '2026-11-02', commissionStatus: 'pending', validationDate: '2026-11-05' }], winkel)[0]!.statusDatum).toBeNull();
    expect(readBol({ items: [bolItem('A', 'i', 'Geaccepteerd', 1)] })[0]!.statusDatum).toBeNull();
  });
});

describe('a failing network never leaks an answer, and never shows old figures as current', () => {
  it('cuts everything the other side sent from an error, and removes addresses and tokens', () => {
    expect(safeError(new Error('Awin /publishers/1/transactions/ gaf HTTP 500: {"commission": 123.45, "email": "a@b.c"}'))).toBe('Awin /publishers/1/transactions/ gaf HTTP 500');
    expect(safeError(new Error('Inloggen bij Google mislukt (HTTP 401): invalid_grant secret-detail'))).toBe('Inloggen bij Google mislukt (HTTP 401)');
    expect(safeError(new Error('getConversionTransactions gaf HTTP 500: Sessie van jan@example.com is verlopen'))).not.toContain('jan@example.com');
    expect(safeError(new Error('fetch https://x.example/a?token=SECRET mislukt'))).not.toMatch(/SECRET|https/);
    expect(safeError(new Error('Authorization: Bearer abc.def.ghi was refused'))).not.toContain('abc.def.ghi');
    expect(safeError('geen Error')).toBe('onbekende fout');
  });

  it('puts only the network and a safe message in the failure list of a run', async () => {
    const failing: Source = { network: 'tradetracker', read: async () => { throw new Error('getConversionTransactions gaf HTTP 500: <faultstring>commissie 87,50 voor klant 4411</faultstring>'); } };
    const run = await updateRegister({ previous: [], today: '2026-12-10', sources: [failing] });
    expect(run.fouten).toEqual(['tradetracker: getConversionTransactions gaf HTTP 500']);
    expect(run.fouten.join(' ')).not.toMatch(/87,50|4411|faultstring/);
  });

  it('keeps the previous rows, marks the network as failed and does not count it as succeeded', async () => {
    const ok: Source = { network: 'awin', read: async () => [{ sleutel: 'awin:1:1', netwerk: 'awin', programma: '1', winkel: 'plutosport', plek: null, bestelling: '1', statusDatum: null, geregistreerd: '2026-11-20', status: 'goedgekeurd', netwerkStatus: 'approved', uitbetaald: 'onbekend', commissie: 2, orderwaarde: null }] };
    const first = await updateRegister({ previous: [], today: '2026-12-10', sources: [ok] });
    expect(first.geslaagd).toEqual(['awin']);
    const failing: Source = { network: 'awin', read: async () => { throw new Error('Awin gaf HTTP 503'); } };
    const second = await updateRegister({ previous: first.register, today: '2026-12-11', sources: [failing] });
    expect(second.register).toEqual(first.register);
    expect(second.geslaagd).toEqual([]);
    expect(second.netwerken.awin).toBe('fout');
  });
});

describe('the previous sealed file: absent, readable or unreadable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'prev-'));
  const file = join(dir, 'vorig.json');
  const body = { affiliate: { register: [{ sleutel: 'awin:1:1' }], vanaf: '2026-08-01', netwerken: { awin: 'status' }, laatsteSucces: { awin: '2026-12-01' } }, snapshots: [{ kpiId: 'GRO-01' }] };

  it('starts empty only when there is no file', () => {
    expect(readPrevious(undefined, 'sleutel-sleutel-1').staat).toBe('geen');
    expect(readPrevious(join(dir, 'bestaat-niet.json'), 'sleutel-sleutel-1').staat).toBe('geen');
  });

  it('continues from a file that opens, with its register, snapshots and last success days', () => {
    writeFileSync(file, JSON.stringify(seal(body, 'sleutel-sleutel-1')));
    const p = readPrevious(file, 'sleutel-sleutel-1');
    expect(p).toMatchObject({ staat: 'leesbaar', vanaf: '2026-08-01', laatsteSucces: { awin: '2026-12-01' } });
    expect(p.register).toHaveLength(1);
    expect(p.snapshots).toHaveLength(1);
  });

  it('calls a file that exists but cannot be opened unreadable, so the run can refuse to overwrite the history', () => {
    expect(readPrevious(file, 'een-andere-sleutel-9').staat).toBe('onleesbaar');
    writeFileSync(file, 'dit is geen json');
    expect(readPrevious(file, 'sleutel-sleutel-1').staat).toBe('onleesbaar');
  });

  it('is checked by the daily script before any network is asked, and writes nothing when unreadable', () => {
    const script = readFileSync('scripts/daily-sales.ts', 'utf8').replace(/\r\n/g, '\n');
    const check = script.indexOf("previous.staat === 'onleesbaar'");
    expect(check).toBeGreaterThan(0);
    expect(check).toBeLessThan(script.indexOf('tradeTrackerSession()'));
    expect(script.slice(check, check + 400)).toMatch(/return;/);
    expect(script.slice(check, check + 400)).not.toContain('writeFileSync');
  });
});

describe('snapshots: the original cannot be overwritten unnoticed', () => {
  const range = (from: string, to: string) => {
    const out: string[] = [];
    for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
    return out;
  };
  const input = (sessions: number): SnapshotInput => ({
    dagen: range('2026-10-06', '2026-11-30').map((d) => [d, ...DAY_COLUMNS.slice(1).map((c) => (c === 'sessies' ? sessions : 0))]),
    google: range('2026-10-06', '2026-11-30').map((d): [string, number, number] => [d, 3, 100]),
    organisch: null, register: [], registerVolledig: true, registerVanaf: '2026-11-01',
  });

  it('seals the original, and a tampered original is left untouched and flagged', () => {
    const snaps = updateSnapshots([], input(10), '2026-12-10');
    const gro = snaps.find((s) => s.kpiId === 'GRO-01')!;
    expect(verifySnapshot(gro)).toBe(true);
    const tampered = snaps.map((s) => (s.kpiId === 'GRO-01' ? { ...s, origineel: { ...s.origineel, waarde: 999 } } : s));
    expect(verifySnapshot(tampered.find((s) => s.kpiId === 'GRO-01')!)).toBe(false);
    const after = updateSnapshots(tampered, input(12), '2027-01-10');
    const flagged = after.find((s) => s.kpiId === 'GRO-01')!;
    expect(flagged.integriteit).toBe('afwijkend');
    expect(flagged.origineel.waarde).toBe(999); // not repaired and not overwritten silently
    expect(flagged.actueel.waarde).toBe(gro.actueel.waarde); // and not refreshed either
  });

  it('changes only the current stand on a late correction, repeated runs make no duplicates, and the seal still holds', () => {
    const first = updateSnapshots([], input(10), '2026-12-10');
    const later = updateSnapshots(updateSnapshots(first, input(12), '2027-01-10'), input(12), '2027-01-11');
    expect(later.filter((s) => s.periode === '2026-11')).toHaveLength(first.filter((s) => s.periode === '2026-11').length);
    const gro = later.find((s) => s.kpiId === 'GRO-01')!;
    expect(gro.origineel.waarde).toBe(first.find((s) => s.kpiId === 'GRO-01')!.origineel.waarde);
    expect(gro.actueel.waarde).toBeGreaterThan(gro.origineel.waarde!);
    expect(gro.correcties).toHaveLength(1);
    expect(gro.integriteit).toBe('ok');
    expect(verifySnapshot(gro)).toBe(true);
  });

  it('puts a sale in the month of its registration, not of its approval, and counts orders', () => {
    const lines: Incoming[] = readBol({ items: [bolItem('A1', 'i1', 'Geaccepteerd', 1, '2026-11-28'), bolItem('A1', 'i2', 'Geaccepteerd', 1, '2026-11-28')] });
    const register = mergeRegister([], lines, '2027-01-12'); // seen and approved only in January
    const snaps = updateSnapshots([], { ...input(10), register, registerVolledig: true, registerVanaf: '2026-11-01' }, '2027-01-12');
    const aff = snaps.find((s) => s.kpiId === 'AFF-01' && s.periode === '2026-11')!;
    expect(aff.actueel.waarde).toBe(1); // one order with two lines
    expect(snaps.find((s) => s.kpiId === 'AFF-01' && s.periode === '2026-12')?.actueel.waarde ?? 0).toBe(0);
  });

  it('does not turn a missing month into zero', () => {
    const snaps = updateSnapshots([], { ...input(10), dagen: [], google: [] }, '2026-12-10');
    expect(snaps.find((s) => s.kpiId === 'GRO-01')).toBeUndefined();
  });
});
