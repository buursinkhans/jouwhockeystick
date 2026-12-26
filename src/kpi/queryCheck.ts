/**
 * The manual query check (opdracht 05, validation gate): runs each analysis query once over a short period and
 * reports ONLY whether it ran and how many rows it returned, never a value. The log of a public repository must
 * never hold a figure. "Ran" is technical validation; whether the numbers are right is a second step (a person
 * puts one control figure next to a known number) and is recorded in src/kpi/registry.ts by a reviewed commit.
 */
import { safeError } from '../affiliate/safeError';
import { FUNNELS, INTELLIGENCE_QUERIES, OBSERVATION_LIST, funnelQuery } from './intelligence';
import { engagedDaysQuery, engagedPagesQuery, organicQuery } from './data';
import { SHOP_QUERIES, shopQuery } from './shopQueries';

export type CheckLine = { id: string; ok: boolean; rows: number | null; ms: number; fout: string; /** Q10 only: the first and last day of each observation, no counts. */ dagen?: string[] };
export type Run = (query: string, name: string) => Promise<unknown[][]>;

const shorten = (error: unknown) => safeError(error, 200);

/** Every query with its id, over `start`..`end` (Amsterdam days) and the first full day of the impressions as `since`. */
export function allQueries(start: string, end: string, since: string): { id: string; query: string }[] {
  return [
    ...SHOP_QUERIES.map((q) => ({ id: q.id, query: shopQuery(q, since) })),
    { id: 'ORG', query: organicQuery(start, end) },
    { id: 'ENG-DAG', query: engagedDaysQuery(start, end) },
    { id: 'ENG-PAG', query: engagedPagesQuery(start, end) },
    ...FUNNELS.map((f) => ({ id: f.id, query: funnelQuery(f, start, end) })),
    ...INTELLIGENCE_QUERIES.map((q) => ({ id: q.id, query: q.build(start, end, since) })),
  ];
}

/**
 * PostHog describes a rejected query in a `detail` field ("Unsupported function ...", "Syntax error at ..."): text about OUR
 * query, never data. Only for HTTP 400 and only that one field, scrubbed and cut: enough to find the fault, nothing else of the answer.
 */
export function postHogDetail(error: unknown): string | null {
  const message = error instanceof Error ? error.message : '';
  if (!/PostHog-query mislukt \(HTTP 400\)/.test(message)) return null;
  const detail = message.match(/"detail"\s*:\s*"([^"]*)"/)?.[1];
  return detail ? safeError(new Error(detail), 240) : null;
}

/**
 * Q10 (first observation per event, property and value) is the one analysis whose answer is a date, not a figure: the
 * first and the last day an event or property was seen. Those two days are what establishes a go-live and a first full
 * day, and they say nothing about volume. The count in the last column never leaves the runner.
 */
export function firstSeenLines(rows: unknown[][]): string[] {
  const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : 'niet waargenomen');
  const row = rows[0] ?? [];
  return OBSERVATION_LIST.map((o, i) => `${o.event} | ${o.waarneming} | eerste dag ${day(row[2 * i])} | laatste dag ${day(row[2 * i + 1])}`);
}

/** Runs them one after the other (PostHog allows only a few at once) and never throws: a failure is a line. */
export async function runChecks(queries: readonly { id: string; query: string }[], run: Run, only?: readonly string[]): Promise<CheckLine[]> {
  const out: CheckLine[] = [];
  for (const { id, query } of queries) {
    if (only && only.length && !only.includes(id)) continue;
    const begin = Date.now();
    try {
      const rows = await run(query, `querycontrole-${id}`);
      out.push({ id, ok: true, rows: rows.length, ms: Date.now() - begin, fout: '', ...(id === 'Q10' ? { dagen: firstSeenLines(rows) } : {}) });
    } catch (e) {
      const detail = postHogDetail(e);
      out.push({ id, ok: false, rows: null, ms: Date.now() - begin, fout: shorten(e) + (detail ? ` | PostHog: ${detail}` : '') });
    }
  }
  return out;
}

/** One log line per query: the id, the outcome, the row count and the time. No figures. */
export const formatLine = (l: CheckLine) => `${l.id}: ${l.ok ? `uitgevoerd, ${l.rows} rijen` : `mislukt (${l.fout})`}, ${l.ms} ms`;
