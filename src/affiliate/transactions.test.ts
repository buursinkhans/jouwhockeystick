import { describe, expect, it } from 'vitest';
import {
  ALL_SHOPS,
  chunk,
  coverage,
  lookbackWindow,
  mergeRegister,
  readAwin,
  readBol,
  readDaisycon,
  readTradeTracker,
  summarize,
  type Incoming,
} from './transactions';

// All data below is made up.
const awinRow = (id: number, status: string, commission: number, date = '2026-11-20T10:00:00') => ({
  id,
  transactionDate: date,
  commissionStatus: status,
  commissionAmount: { amount: commission, currency: 'EUR' },
  saleAmount: { amount: commission * 10, currency: 'EUR' },
  clickRefs: { clickRef: 'compare_table' },
});

describe('status translation per network', () => {
  it('translates Awin, and keeps the network status next to ours', () => {
    const rows = readAwin([awinRow(1, 'pending', 2), awinRow(2, 'approved', 3), awinRow(3, 'declined', 4), awinRow(4, 'deleted', 1), awinRow(5, 'something-new', 1)], { programma: '8342', winkel: 'plutosport' });
    expect(rows.map((r) => r.status)).toEqual(['in_afwachting', 'goedgekeurd', 'afgekeurd', 'afgekeurd', 'onbekend']);
    expect(rows[4]!.netwerkStatus).toBe('something-new');
    expect(rows[0]!.sleutel).toBe('awin:8342:1');
    expect(rows[0]!.plek).toBe('compare_table');
  });

  it('never guesses a status it does not know', () => {
    const rows = readAwin([awinRow(1, '', 2)], { programma: '8342', winkel: 'plutosport' });
    expect(rows[0]!.status).toBe('onbekend');
  });

  it('reads TradeTracker conversion transactions', () => {
    const xml = `<item xsi:type="ns1:ConversionTransaction"><ID>501</ID><registrationDate>2026-11-02T08:00:00</registrationDate><transactionStatus>accepted</transactionStatus><commission>1.50</commission><orderAmount>30</orderAmount><reference>compare-table</reference></item>
<item xsi:type="ns1:ConversionTransaction"><ID>502</ID><registrationDate>2026-11-03</registrationDate><transactionStatus>pending</transactionStatus><commission>2</commission><reference>schoenpagina</reference></item>`;
    const rows = readTradeTracker(xml, { programma: '39608', winkel: 'passahockey' });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ sleutel: 'tradetracker:39608:501', status: 'goedgekeurd', commissie: 1.5, orderwaarde: 30, plek: 'compare-table' });
    expect(rows[1]).toMatchObject({ status: 'in_afwachting', orderwaarde: null });
  });

  it('reads Daisycon parts as separate rows with their own status, and filters on the programme', () => {
    const body = [
      { id: 'T1', program_id: 3672, date: '2026-11-05', parts: [{ id: 'a', status: 'approved', commission: 1 }, { id: 'b', status: 'disapproved', commission: 2 }] },
      { id: 'T2', program_id: 7290, date: '2026-11-06', status: 'pending', commission: 5 },
    ];
    const jumbo = readDaisycon(body, { programma: '3672', winkel: 'jumbosports' });
    expect(jumbo.map((r) => [r.sleutel, r.status])).toEqual([['daisycon:3672:T1:a', 'goedgekeurd'], ['daisycon:3672:T1:b', 'afgekeurd']]);
    expect(readDaisycon(body, { programma: '7290', winkel: 'daka' }).map((r) => r.status)).toEqual(['in_afwachting']);
  });

  it('reads the bol.com order report: status, final, approved for payment', () => {
    const body = { items: [
      { orderId: 'A1', orderItemId: 'i1', orderDate: '2026-11-10', status: 'Open', statusFinal: false, approvedForPayment: false, commission: 1.2, subId: 'compare_table' },
      { orderId: 'A2', orderItemId: 'i1', orderDate: '2026-11-11', status: 'Geaccepteerd', statusFinal: true, approvedForPayment: true, commission: 2 },
      { orderId: 'A3', orderItemId: 'i1', orderDate: '2026-11-12', status: 'Geweigerd', commission: 0 },
      { orderId: 'A4', orderItemId: 'i1', orderDate: '2026-11-12', status: 'Iets nieuws' },
    ] };
    const rows = readBol(body);
    expect(rows.map((r) => r.status)).toEqual(['in_afwachting', 'goedgekeurd', 'afgekeurd', 'onbekend']);
    // approved for payment is NOT paid out: the payment process has started
    expect(rows.map((r) => r.uitbetaald)).toEqual(['nee', 'gestart', 'onbekend', 'onbekend']);
    expect(rows[3]!.commissie).toBeNull();
    expect(rows[0]!.sleutel).toBe('bol:bol:A1-i1');
  });

  it('skips rows that cannot be tracked (no id or no date) instead of counting them', () => {
    expect(readAwin([{ commissionStatus: 'approved' }, { id: 1 }], { programma: 'x', winkel: 'y' })).toEqual([]);
    expect(readBol({ items: [{ orderId: 'A', status: 'Open' }] })).toEqual([]);
  });
});

describe('the register: no double counting, late changes, corrections', () => {
  const winkel = { programma: '8342', winkel: 'plutosport' };
  const day1 = readAwin([awinRow(1, 'pending', 2), awinRow(2, 'pending', 3)], winkel);

  it('adds new transactions once, however often the same run is read', () => {
    const first = mergeRegister([], day1, '2026-12-01');
    const again = mergeRegister(first, day1, '2026-12-02');
    expect(again).toHaveLength(2);
    expect(again[0]!.eersteGezien).toBe('2026-12-01');
    expect(again[0]!.laatstGezien).toBe('2026-12-02');
    expect(again[0]!.historie).toHaveLength(1);
    expect(summarize(again, '2026-11-01', '2026-11-30').geregistreerd.aantal).toBe(2);
  });

  it('records a late approval as a step, not as a new sale', () => {
    const first = mergeRegister([], day1, '2026-12-01');
    const later = mergeRegister(first, readAwin([awinRow(1, 'approved', 2), awinRow(2, 'pending', 3)], winkel), '2026-12-20');
    expect(later).toHaveLength(2);
    expect(later[0]).toMatchObject({ status: 'goedgekeurd', laatstGewijzigd: '2026-12-20' });
    expect(later[0]!.historie.map((h) => h.status)).toEqual(['in_afwachting', 'goedgekeurd']);
    const s = summarize(later, '2026-11-01', '2026-11-30');
    expect(s.goedgekeurd.aantal).toBe(1);
    expect(s.in_afwachting.aantal).toBe(1);
  });

  it('handles a rejection after an approval and a financial correction of the commission', () => {
    let r = mergeRegister([], readAwin([awinRow(1, 'approved', 5)], winkel), '2026-12-01');
    r = mergeRegister(r, readAwin([awinRow(1, 'approved', 4)], winkel), '2026-12-05');
    expect(r[0]!.commissie).toBe(4);
    expect(r[0]!.historie).toHaveLength(2);
    r = mergeRegister(r, readAwin([awinRow(1, 'declined', 4)], winkel), '2026-12-09');
    const s = summarize(r, '2026-11-01', '2026-11-30');
    expect(s.goedgekeurd.aantal).toBe(0);
    expect(s.afgekeurd).toMatchObject({ aantal: 1, commissie: 4 });
  });

  it('keeps a transaction the network stops listing, with its last known state', () => {
    const first = mergeRegister([], day1, '2026-12-01');
    const later = mergeRegister(first, [day1[0]!], '2026-12-10');
    expect(later).toHaveLength(2);
    expect(later.find((t) => t.sleutel === 'awin:8342:2')).toMatchObject({ status: 'in_afwachting', laatstGezien: '2026-12-01' });
  });

  it('does not mix two networks or two programmes that use the same transaction id', () => {
    const a = readAwin([awinRow(7, 'approved', 1)], winkel);
    const b = readAwin([awinRow(7, 'approved', 1)], { programma: '9999', winkel: 'andere' });
    expect(mergeRegister(mergeRegister([], a, '2026-12-01'), b, '2026-12-01')).toHaveLength(2);
  });
});

describe('totals per status', () => {
  const winkel = { programma: '8342', winkel: 'plutosport' };
  const register = mergeRegister([], [
    ...readAwin([awinRow(1, 'approved', 2), awinRow(2, 'pending', 3), awinRow(3, 'declined', 4, '2026-11-25T00:00:00'), awinRow(4, 'mystery', 1)], winkel),
    ...readBol({ items: [{ orderId: 'B', orderItemId: '1', orderDate: '2026-11-21', status: 'Geaccepteerd', approvedForPayment: true, commission: 6 }, { orderId: 'C', orderItemId: '1', orderDate: '2026-11-22', status: 'Open' }] }),
  ], '2026-12-01');

  it('shows registered, pending, approved, rejected, unknown and paid apart, and they add up', () => {
    const s = summarize(register, '2026-11-01', '2026-11-30');
    expect(s.geregistreerd.aantal).toBe(6);
    expect(s.in_afwachting.aantal + s.goedgekeurd.aantal + s.afgekeurd.aantal + s.onbekend.aantal).toBe(6);
    expect(s.goedgekeurd).toMatchObject({ aantal: 2, commissie: 8 });
    expect(s.uitbetaald.aantal).toBe(0); // bol says only that the payment process started
    expect(s.betaalprocesGestart.aantal).toBe(1);
    expect(s.onbekendeNetwerkStatussen).toEqual(['awin: mystery']);
  });

  it('keeps unknown commission unknown, not zero', () => {
    const s = summarize(register, '2026-11-01', '2026-11-30');
    expect(s.in_afwachting.commissie).toBe(3);
    expect(s.in_afwachting.commissieOnbekend).toBe(1);
    expect(summarize(register, '2025-01-01', '2025-01-31').goedgekeurd.commissie).toBeNull();
  });

  it('counts by registration date only', () => {
    expect(summarize(register, '2026-11-25', '2026-11-25').geregistreerd.aantal).toBe(1);
  });

  it('never presents partial network coverage as complete', () => {
    const s = summarize(register, '2026-11-01', '2026-11-30');
    const partial = coverage({ awin: 'status', bol: 'status', tradetracker: 'geen', daisycon: 'fout', odyssey: 'totalen' }, s);
    expect(partial.winkels.met.sort()).toEqual(['bol', 'plutosport']);
    expect(partial.winkels.zonder).toContain('decathlon');
    expect(partial.winkels.totaal).toBe(ALL_SHOPS.length);
    expect(partial.volledig).toBe(false);
    expect(partial.transacties).toMatchObject({ bekend: 5, totaal: 6 });
    const all = coverage({ awin: 'status', bol: 'status', tradetracker: 'status', daisycon: 'status', odyssey: 'status' }, summarize(register.filter((t) => t.status !== 'onbekend'), '2026-11-01', '2026-11-30'));
    expect(all.volledig).toBe(true);
  });

  it('has no coverage share without transactions', () => {
    const c = coverage({}, summarize([], '2026-11-01', '2026-11-30'));
    expect(c.transacties.aandeel).toBeNull();
    expect(c.commissie.aandeel).toBeNull();
  });
});

describe('the look-back window', () => {
  it('is configurable and defaults to 120 days', () => {
    expect(lookbackWindow('2026-12-10')).toEqual({ from: '2026-08-12', to: '2026-12-10' });
    expect(lookbackWindow('2026-12-10', 30)).toEqual({ from: '2026-11-10', to: '2026-12-10' });
  });
  it('is cut in windows a network accepts, without gaps or overlap', () => {
    const windows = chunk('2026-08-12', '2026-12-10', 30);
    expect(windows[0]!.from).toBe('2026-08-12');
    expect(windows.at(-1)!.to).toBe('2026-12-10');
    for (let i = 1; i < windows.length; i++) {
      expect(Date.parse(windows[i]!.from) - Date.parse(windows[i - 1]!.to)).toBe(86_400_000);
    }
    expect(Math.max(...windows.map((w) => (Date.parse(w.to) - Date.parse(w.from)) / 86_400_000 + 1))).toBeLessThanOrEqual(30);
  });
});

describe('incoming rows carry no personal data', () => {
  it('has only transaction, programme, place, date, status and amounts', () => {
    const [row] = readAwin([{ ...awinRow(1, 'approved', 2), customerCountry: 'NL', publisherUrl: 'x', email: 'a@b.c' }], { programma: 'x', winkel: 'y' }) as Incoming[];
    expect(Object.keys(row!).sort()).toEqual(['bestelling', 'commissie', 'geregistreerd', 'netwerk', 'netwerkStatus', 'orderwaarde', 'plek', 'programma', 'sleutel', 'status', 'statusDatum', 'uitbetaald', 'winkel']);
  });
});
