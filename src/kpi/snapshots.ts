/**
 * Private month snapshots of the management KPIs (opdracht 05). The daily series are read again every run and the
 * networks correct their statuses later, so a closed month is written down once (`origineel`, as it stood when the
 * month closed) and its `actueel` stand is refreshed every run. Correction and difference stay visible; a review
 * keeps the date of the stand it used. The snapshots travel sealed inside verkoop.json, never in a readable file.
 *
 * Ratios are always computed again from numerator and denominator: a quarter or a year adds the numerators and the
 * denominators of its months and divides once (`combine`), never averages monthly percentages. Missing is null,
 * never zero, and a month that the source does not fully cover gets no snapshot yet.
 * Amounts: the approved commission is an amount and therefore only exists in the sealed file.
 */
import { createHash } from 'node:crypto';
import { DAY_COLUMNS } from './data';
import { KPI_REGISTRY, SHOWS_NUMBER, effectiveValidation } from './registry';
import { summarize, type Transaction } from '../affiliate/transactions';

export type SnapshotQuality = 'ok' | 'onvolledig' | 'niet_gevalideerd';
export type Stand = { waarde: number | null; teller: number | null; noemer: number | null; tot: string | null };
export type Snapshot = {
  kpiId: string;
  periode: string;
  definitieversie: string;
  bron: string;
  /**
   * The stand when the month closed. `hash` seals the original (KPI, month, definition version, value, numerator,
   * denominator, day recorded): a later run checks it, so a change of the original cannot go unnoticed.
   */
  origineel: Stand & { vastgelegd: string; kwaliteit: SnapshotQuality; hash: string };
  actueel: Stand & { bijgewerkt: string; kwaliteit: SnapshotQuality };
  /** actueel minus origineel; null when either is missing. */
  verschil: number | null;
  /** The days WE saw the stand change (not the days the network approved or rejected anything). */
  correcties: { datum: string; van: number | null; naar: number | null }[];
  /** 'afwijkend': the original no longer matches its seal; the snapshot is left as it is and shown as a warning. */
  integriteit: 'ok' | 'afwijkend';
};

export type SnapshotInput = {
  /** The KPI day rows (src/kpi/data.ts DAY_COLUMNS order). */
  dagen: readonly (readonly (string | number)[])[];
  google: readonly (readonly [string, number, number])[];
  /** Organic sessions per day, when that part exists. */
  organisch?: readonly (readonly [string, number])[] | null;
  register: readonly Transaction[];
  /** Whether the register covers every network (see src/affiliate/transactions.ts coverage). */
  registerVolledig: boolean;
  /** The first day the register reads from (its first look-back window): earlier months are not covered and get no figure. */
  registerVanaf: string | null;
};

export const SNAPSHOT_KPIS = ['SEO-02', 'SEO-06', 'GRO-01', 'SEO-01', 'WIN-02', 'CON-01', 'AFF-01', 'AFF-02'] as const;

const lastOfMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);

/** A month is closed on the 4th of the next one: Search Console runs about three days behind. */
export function monthClosed(month: string, today: string): boolean {
  const next = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 4)).toISOString().slice(0, 10);
  return today >= next;
}

type Series = Map<string, number[]>;
const column = (name: (typeof DAY_COLUMNS)[number]) => DAY_COLUMNS.indexOf(name);

/** The sum of one column over a whole month, or null when the series does not cover every day of it. */
function monthSum(rows: Series, month: string, index: number): number | null {
  const first = `${month}-01`;
  const last = lastOfMonth(month);
  let total = 0;
  for (let t = Date.parse(`${first}T00:00:00Z`); t <= Date.parse(`${last}T00:00:00Z`); t += 86_400_000) {
    const row = rows.get(new Date(t).toISOString().slice(0, 10));
    if (!row) return null;
    total += row[index] ?? 0;
  }
  return total;
}

const ratio = (teller: number | null, noemer: number | null, factor: number) => (teller === null || noemer === null || noemer === 0 ? null : (teller / noemer) * factor);

/** The stand of one KPI for one month, from the inputs. `waarde` is null when the month is not fully covered. */
export function standOf(kpiId: string, month: string, input: SnapshotInput): Stand {
  const days: Series = new Map(input.dagen.map((r) => [String(r[0]), r.slice(1) as number[]]));
  const google: Series = new Map(input.google.map((r) => [r[0], [r[1], r[2]]]));
  const organic: Series = new Map((input.organisch ?? []).map((r) => [r[0], [r[1]]]));
  const to = lastOfMonth(month);
  const known = (teller: number | null, noemer: number | null = null, factor = 1): Stand => ({ teller, noemer, waarde: noemer === null ? teller : ratio(teller, noemer, factor), tot: teller === null ? null : to });
  switch (kpiId) {
    case 'SEO-06': return known(monthSum(google, month, 0));
    case 'SEO-02': return known(monthSum(google, month, 1));
    case 'GRO-01': return known(monthSum(days, month, column('sessies') - 1));
    case 'SEO-01': return known(input.organisch ? monthSum(organic, month, 0) : null);
    case 'WIN-02': return known(monthSum(days, month, column('klikken') - 1));
    case 'CON-01': return known(monthSum(days, month, column('metKlik') - 1), monthSum(days, month, column('sessies') - 1), 100);
    case 'AFF-01':
    case 'AFF-02': {
      if (!input.registerVolledig || !input.registerVanaf || input.registerVanaf > `${month}-01`) return { waarde: null, teller: null, noemer: null, tot: null };
      const s = summarize(input.register, `${month}-01`, to).goedgekeurd;
      // A complete register with no approved transaction in the month is a measured zero, not a missing figure.
      // A sale is an order: an order with several approved lines counts once.
      return known(kpiId === 'AFF-01' ? s.bestellingen : (s.commissie ?? 0));
    }
    default: return { waarde: null, teller: null, noemer: null, tot: null };
  }
}

const sealOf = (kpiId: string, periode: string, versie: string, o: Stand & { vastgelegd: string }) =>
  createHash('sha256').update([kpiId, periode, versie, o.waarde, o.teller, o.noemer, o.vastgelegd].join('|')).digest('hex').slice(0, 24);
export const verifySnapshot = (s: Snapshot) => s.origineel.hash === sealOf(s.kpiId, s.periode, s.definitieversie, s.origineel);

const definition = (id: string) => KPI_REGISTRY.find((k) => k.id === id);
const quality = (kpiId: string, stand: Stand): SnapshotQuality =>
  stand.waarde === null ? 'onvolledig' : SHOWS_NUMBER.includes(effectiveValidation(kpiId)?.state ?? 'niet_gevalideerd') ? 'ok' : 'niet_gevalideerd';

/**
 * Brings the snapshots up to date. For every closed month and KPI: no snapshot yet and a full stand: create it with
 * the original stand; a snapshot that exists: refresh `actueel` and note a correction when the value changed. A month the
 * source does not fully cover yet gets nothing (never a partial "original"); a snapshot is never created twice
 * (unique on KPI, month and definition version) and never deleted.
 */
export function updateSnapshots(existing: readonly Snapshot[], input: SnapshotInput, today: string, firstMonth = '2026-10'): Snapshot[] {
  const out = existing.map((s) => ({ ...s, correcties: [...s.correcties] }));
  const byKey = new Map(out.map((s) => [`${s.kpiId}|${s.periode}|${s.definitieversie}`, s]));
  let [y, m] = [Number(firstMonth.slice(0, 4)), Number(firstMonth.slice(5, 7))];
  for (;;) {
    const month = `${y}-${String(m).padStart(2, '0')}`;
    if (!monthClosed(month, today)) break;
    for (const id of SNAPSHOT_KPIS) {
      const def = definition(id);
      if (!def) continue;
      const stand = standOf(id, month, input);
      const key = `${id}|${month}|${def.definitionVersion}`;
      const known = byKey.get(key);
      if (!known) {
        if (stand.waarde === null) continue;
        const created: Snapshot = {
          kpiId: id, periode: month, definitieversie: def.definitionVersion, bron: def.source,
          origineel: { ...stand, vastgelegd: today, kwaliteit: quality(id, stand), hash: sealOf(id, month, def.definitionVersion, { ...stand, vastgelegd: today }) },
          actueel: { ...stand, bijgewerkt: today, kwaliteit: quality(id, stand) },
          verschil: 0, correcties: [], integriteit: 'ok',
        };
        out.push(created);
        byKey.set(key, created);
      } else if (!verifySnapshot(known)) {
        // The original does not match its seal: leave the snapshot untouched and mark it.
        known.integriteit = 'afwijkend';
      } else if (stand.waarde !== null) {
        if (stand.waarde !== known.actueel.waarde) known.correcties.push({ datum: today, van: known.actueel.waarde, naar: stand.waarde });
        known.actueel = { ...stand, bijgewerkt: today, kwaliteit: quality(id, stand) };
        known.verschil = known.origineel.waarde === null ? null : Math.round((stand.waarde - known.origineel.waarde) * 100) / 100;
      }
      // A known snapshot whose stand is missing now keeps its last stand; the failed update is shown elsewhere.
    }
    if (++m > 12) { m = 1; y++; }
  }
  return out.sort((a, b) => a.periode.localeCompare(b.periode) || a.kpiId.localeCompare(b.kpiId));
}

/**
 * A quarter or a year from its months: numerators and denominators are added and a ratio is computed once.
 * `stand` chooses the original or the current figures; null when any month is missing.
 */
export function combine(snapshots: readonly Snapshot[], kpiId: string, months: readonly string[], stand: 'origineel' | 'actueel' = 'actueel'): Stand | null {
  const def = definition(kpiId);
  if (!def) return null;
  const rows = months.map((month) => snapshots.find((s) => s.kpiId === kpiId && s.periode === month && s.definitieversie === def.definitionVersion));
  if (!rows.length || rows.some((r) => !r || r[stand].teller === null)) return null;
  const teller = rows.reduce((sum, r) => sum + (r![stand].teller ?? 0), 0);
  const noemers = rows.map((r) => r![stand].noemer);
  const noemer = noemers.every((n) => n === null) ? null : noemers.some((n) => n === null) ? undefined : noemers.reduce((sum: number, n) => sum + (n ?? 0), 0);
  if (noemer === undefined) return null;
  return { teller, noemer, waarde: noemer === null ? teller : ratio(teller, noemer, 100), tot: lastOfMonth(months.at(-1)!) };
}
