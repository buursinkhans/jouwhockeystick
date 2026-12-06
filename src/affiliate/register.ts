/**
 * One run of the affiliate register (opdracht 05): reads the look-back window per network, merges it into the
 * previous register and builds the summaries the studio shows. The calls are injected (`Source.read`), so it can be
 * tested without a network. Nothing here writes a file or logs an amount: a failure names the network and the
 * HTTP status only.
 */
import { safeError } from './safeError';
import { chunk, coverage, lookbackWindow, mergeRegister, summarize, type Coverage, type Incoming, type NetworkId, type NetworkState, type Summary, type Transaction } from './transactions';

export type Source = {
  network: NetworkId;
  /** Chunk size in days for a network that limits one request (Awin: 31 days). */
  maxDays?: number;
  read: (window: { from: string; to: string }) => Promise<Incoming[]>;
};

export type RunResult = {
  register: Transaction[];
  /** 'status' when every source of the network was read, 'fout' when one failed, 'totalen' for Odyssey. */
  netwerken: Record<string, NetworkState>;
  /** The networks that were read completely in this run. Their `laatsteSucces` moves to today; the others keep their old day. */
  geslaagd: string[];
  fouten: string[];
};

const why = (e: unknown) => safeError(e);

/**
 * Reads every source over the look-back window and merges what it got. A source that fails changes nothing for its
 * network (the previous rows stay as they were) and is reported; the other networks go on. The look-back is
 * configurable and is the only thing read: no frequent full history (networks can still correct older transactions;
 * a manual run with a longer window catches those, see docs/audits/posthog-2027-phase05-handover.md).
 */
export async function updateRegister(input: { previous: readonly Transaction[]; today: string; lookbackDays?: number; sources: readonly Source[] }): Promise<RunResult> {
  const window = lookbackWindow(input.today, input.lookbackDays);
  let register = [...input.previous];
  const netwerken: Record<string, NetworkState> = { odyssey: 'totalen' };
  const fouten: string[] = [];
  const failedNetworks = new Set<string>();
  for (const source of input.sources) {
    const incoming: Incoming[] = [];
    try {
      for (const part of chunk(window.from, window.to, source.maxDays ?? 30)) incoming.push(...(await source.read(part)));
    } catch (e) {
      netwerken[source.network] = 'fout';
      failedNetworks.add(source.network);
      fouten.push(`${source.network}: ${why(e)}`);
      continue;
    }
    if (netwerken[source.network] !== 'fout') netwerken[source.network] = 'status';
    register = mergeRegister(register, incoming, input.today);
  }
  const geslaagd = [...new Set(input.sources.map((x) => x.network))].filter((n) => !failedNetworks.has(n));
  return { register, netwerken, geslaagd, fouten };
}

export type PeriodSummary = { van: string; tot: string; samenvatting: Summary; dekking: Coverage };

const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const DAY = 86_400_000;

/** The calendar months from `first` up to the month of `today`, as YYYY-MM. */
export function monthsUpTo(first: string, today: string): string[] {
  const out: string[] = [];
  let [y, m] = [Number(first.slice(0, 4)), Number(first.slice(5, 7)) - 1];
  const end = today.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    if (key > end) break;
    out.push(key);
    if (++m > 11) { m = 0; y++; }
  }
  return out;
}

const lastOfMonth = (month: string) => day(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0));

/**
 * What the studio shows: the last 14, 30 and 90 full days and the 14, 30 and 90 before those (for the
 * comparison), and every calendar month with the transactions REGISTERED in it, all with the status as it stands today.
 * The date a transaction is reported on is its registration date; a late approval changes the status of an older
 * month, which is why the studio shows "stand op <datum>" with every figure.
 */
export function summaries(register: readonly Transaction[], networks: Record<string, NetworkState>, today: string, firstMonth = '2026-10') {
  const yesterday = Date.parse(`${today}T00:00:00Z`) - DAY;
  const make = (from: string, to: string): PeriodSummary => {
    const samenvatting = summarize(register, from, to);
    return { van: from, tot: to, samenvatting, dekking: coverage(networks, samenvatting) };
  };
  const rolling: Record<string, PeriodSummary> = {};
  for (const n of [14, 30, 90]) {
    rolling[`d${n}`] = make(day(yesterday - (n - 1) * DAY), day(yesterday));
    rolling[`d${n}Vorige`] = make(day(yesterday - (2 * n - 1) * DAY), day(yesterday - n * DAY));
  }
  const maanden: Record<string, PeriodSummary> = {};
  for (const month of monthsUpTo(firstMonth, today)) {
    const to = lastOfMonth(month) > day(yesterday) ? day(yesterday) : lastOfMonth(month);
    maanden[month] = make(`${month}-01`, to);
  }
  return { rolling, maanden };
}
