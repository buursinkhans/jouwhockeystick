/**
 * Size budget for the built site (technical advice 2026-12-12, point 3). The
 * code review of 2026-12-12 found 3.2 MB of catalog code in the browser on
 * article pages, by hand. This check runs in CI after `next build`
 * (scripts/bundle-budget.ts) and fails when a page or chunk grows past its
 * budget, so such a regression shows up in the pull request.
 *
 * Sizes are gzip, in bytes: what a visitor actually downloads. One limit is uncompressed (htmlRaw):
 * that is what Bing measures ("HTML size is too long") and what the browser has to parse.
 */

export const BUDGET = {
  /**
   * JavaScript a modern browser loads at once (the script tags without noModule). Was at most 216 KB
   * on 2026-12-26; the limit leaves about 10% room.
   */
  pageJs: 240 * 1024,
  /** Any single JavaScript chunk, also one loaded later. The catalog chunk was 2.3 MB before 2026-12-12; now at most 128 KB. */
  chunk: 200 * 1024,
  /** The HTML of a prerendered page. /sticks was the largest at 98 KB on 2026-12-12. */
  html: 120 * 1024,
  /** The same HTML uncompressed. /sticks was 1,402 KB before the card classes of 2026-12-26 and 812 KB after. */
  htmlRaw: 1200 * 1024,
} as const;

export type PageSize = { route: string; jsBytes: number; htmlBytes: number; htmlRawBytes: number };
export type ChunkSize = { file: string; bytes: number };
export type Finding = { kind: 'pageJs' | 'chunk' | 'html' | 'htmlRaw'; name: string; bytes: number; budget: number };

/** The same-origin script files a modern browser loads for a page: without the noModule polyfills. */
export function scriptSources(html: string): string[] {
  const tags = [...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"[^>]*>/g)];
  return [...new Set(tags.filter((m) => !/\snomodule\b/i.test(m[0])).map((m) => m[1]!))];
}

export function overBudget(pages: readonly PageSize[], chunks: readonly ChunkSize[]): Finding[] {
  return [
    ...pages.filter((p) => p.jsBytes > BUDGET.pageJs).map((p) => ({ kind: 'pageJs' as const, name: p.route, bytes: p.jsBytes, budget: BUDGET.pageJs })),
    ...pages.filter((p) => p.htmlBytes > BUDGET.html).map((p) => ({ kind: 'html' as const, name: p.route, bytes: p.htmlBytes, budget: BUDGET.html })),
    ...pages.filter((p) => p.htmlRawBytes > BUDGET.htmlRaw).map((p) => ({ kind: 'htmlRaw' as const, name: p.route, bytes: p.htmlRawBytes, budget: BUDGET.htmlRaw })),
    ...chunks.filter((c) => c.bytes > BUDGET.chunk).map((c) => ({ kind: 'chunk' as const, name: c.file, bytes: c.bytes, budget: BUDGET.chunk })),
  ].sort((a, b) => b.bytes / b.budget - a.bytes / a.budget);
}

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

const KIND_LABEL: Record<Finding['kind'], string> = {
  pageJs: 'JavaScript bij het laden',
  html: 'HTML',
  htmlRaw: 'HTML ongecomprimeerd',
  chunk: 'Los JavaScript-bestand',
};

/** The report in Dutch, for the CI log and the job summary. */
export function budgetReport(pages: readonly PageSize[], chunks: readonly ChunkSize[], top = 5): string {
  const findings = overBudget(pages, chunks);
  const heaviest = <T,>(list: readonly T[], size: (t: T) => number) => [...list].sort((a, b) => size(b) - size(a)).slice(0, top);
  const lines = [
    '## Laadsnelheid: omvang van de site',
    '',
    findings.length === 0
      ? `Alles binnen het budget (${pages.length} pagina's, ${chunks.length} JavaScript-bestanden, gzip).`
      : `**${findings.length} keer boven het budget.** Kijk welke import de groei veroorzaakt voordat je merget.`,
    '',
    ...(findings.length > 0
      ? ['| Wat | Waar | Omvang | Budget |', '|---|---|---|---|', ...findings.map((f) => `| ${KIND_LABEL[f.kind]} | \`${f.name}\` | ${kb(f.bytes)} | ${kb(f.budget)} |`), '']
      : []),
    '| Zwaarste pagina\'s (JavaScript) | Omvang |',
    '|---|---|',
    ...heaviest(pages, (p) => p.jsBytes).map((p) => `| \`${p.route}\` | ${kb(p.jsBytes)} |`),
    '',
    '| Zwaarste pagina\'s (HTML) | Omvang |',
    '|---|---|',
    ...heaviest(pages, (p) => p.htmlBytes).map((p) => `| \`${p.route}\` | ${kb(p.htmlBytes)} |`),
    '',
    `Budget per pagina: ${kb(BUDGET.pageJs)} JavaScript en ${kb(BUDGET.html)} HTML (ongecomprimeerd ${kb(BUDGET.htmlRaw)}); per los bestand ${kb(BUDGET.chunk)} (src/perf/budget.ts).`,
  ];
  return lines.join('\n') + '\n';
}
