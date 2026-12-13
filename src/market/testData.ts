/** Synthetic Trends series for tests only. Never real market data and never shown as such. */
import type { GroupSeries, Point } from './provider';

/** Monthly points from `from` (YYYY-MM) for `count` months, value from a function of the month index (0 = first). */
export function monthly(from: string, count: number, value: (i: number, month: number) => number): Point[] {
  const out: Point[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  for (let i = 0; i < count; i += 1) {
    out.push([`${y}-${String(m).padStart(2, '0')}-01`, Math.max(0, Math.min(100, Math.round(value(i, m))))]);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** A clear yearly pattern: high in August and September, low in winter, a mean near 50. */
export const seasonal = (month: number, base = 50, amp = 40) => base + amp * Math.cos(((month - 8.5) / 12) * 2 * Math.PI);

export function group(id: string, terms: Record<string, Point[]>, overrides: Partial<GroupSeries> = {}): GroupSeries {
  return { groep: id, termen: Object.entries(terms).map(([term, punten]) => ({ term, punten })), granulariteit: 'maand', opgehaald: '2026-12-05T06:41:00.000Z', bron: 'serpapi', ...overrides };
}
