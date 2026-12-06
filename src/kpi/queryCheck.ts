/**
 * The manual query check (opdracht 05, validation gate): runs each analysis query once over a short period and
 * reports ONLY whether it ran and how many rows it returned, never a value. The log of a public repository must
 * never hold a figure. "Ran" is technical validation; whether the numbers are right is a second step (a person
 * puts one control figure next to a known number) and is recorded in src/kpi/registry.ts by a reviewed commit.
 */
import { FUNNELS, INTELLIGENCE_QUERIES, funnelQuery } from './intelligence';
import { SHOP_QUERIES, shopQuery } from './shopQueries';

export type CheckLine = { id: string; ok: boolean; rows: number | null; ms: number; fout: string };
export type Run = (query: string, name: string) => Promise<unknown[][]>;

const shorten = (message: string) => message.replace(/https?:\/\/\S+/g, '[adres]').replace(/\s+/g, ' ').slice(0, 200);

/** Every query with its id, over `start`..`end` (Amsterdam days) and the first full day of the impressions as `since`. */
export function allQueries(start: string, end: string, since: string): { id: string; query: string }[] {
  return [
    ...SHOP_QUERIES.map((q) => ({ id: q.id, query: shopQuery(q, since) })),
    ...FUNNELS.map((f) => ({ id: f.id, query: funnelQuery(f, start, end) })),
    ...INTELLIGENCE_QUERIES.map((q) => ({ id: q.id, query: q.build(start, end, since) })),
  ];
}

/** Runs them one after the other (PostHog allows only a few at once) and never throws: a failure is a line. */
export async function runChecks(queries: readonly { id: string; query: string }[], run: Run, only?: readonly string[]): Promise<CheckLine[]> {
  const out: CheckLine[] = [];
  for (const { id, query } of queries) {
    if (only && only.length && !only.includes(id)) continue;
    const begin = Date.now();
    try {
      const rows = await run(query, `querycontrole-${id}`);
      out.push({ id, ok: true, rows: rows.length, ms: Date.now() - begin, fout: '' });
    } catch (e) {
      out.push({ id, ok: false, rows: null, ms: Date.now() - begin, fout: shorten(e instanceof Error ? e.message : 'onbekende fout') });
    }
  }
  return out;
}

/** One log line per query: the id, the outcome, the row count and the time. No figures. */
export const formatLine = (l: CheckLine) => `${l.id}: ${l.ok ? `uitgevoerd, ${l.rows} rijen` : `mislukt (${l.fout})`}, ${l.ms} ms`;
