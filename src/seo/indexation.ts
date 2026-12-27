/**
 * Weekly indexation check (decision log 2026-12-26): are the sitemap pages in
 * the index of Google and Bing, and are the most important ones? Read-only and
 * pure; scripts/index-check.ts fetches. Missing data is shown as "ontbreekt",
 * never as zero.
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import { blocked, type KeyPage, type Part } from '@/marketing/bingReport';

/** Below this share of the sitemap the check raises an alarm. */
export const MIN_INDEXED_SHARE = 0.8;

/** Google URL Inspection API: only the fields we read. */
export const InspectionAnswer = z.object({
  inspectionResult: z.object({
    indexStatusResult: z.object({ verdict: z.string().optional(), coverageState: z.string().optional() }).passthrough(),
  }),
});

/** Bing GetCrawlStats: one row per day. */
export const CrawlStatsAnswer = z.object({
  d: z.array(z.object({ Date: z.string(), InIndex: z.number().finite() }).passthrough()),
});

/** InIndex of the newest day, or null without rows. Bing dates are "/Date(ms)/". */
export function latestInIndex(answer: z.infer<typeof CrawlStatsAnswer>): number | null {
  const ms = (date: string) => Number(/\((-?\d+)/.exec(date)?.[1] ?? Number.NaN);
  const rows = answer.d.filter((row) => Number.isFinite(ms(row.Date))).sort((a, b) => ms(b.Date) - ms(a.Date));
  return rows[0]?.InIndex ?? null;
}

export type GooglePage = { url: string; indexed: boolean; state: string };

export type IndexInput = {
  date: string;
  sitemapCount: number;
  google: Part<GooglePage[]>;
  /** Sitemap pages Google could not answer for. */
  googleFailed: number;
  bingInIndex: Part<number>;
  keyPages: KeyPage[];
};

const path = (url: string) => new URL(url).pathname;

/** Everything that needs the owner's attention; an empty list means no alarm. */
export function alarms(input: IndexInput): string[] {
  const out: string[] = [];
  const percent = (share: number) => `${Math.round(share * 100)}%`;
  if (input.google.ok && input.google.value.length) {
    const indexed = input.google.value.filter((page) => page.indexed).length;
    const share = indexed / input.google.value.length;
    if (share < MIN_INDEXED_SHARE) out.push(`Google: ${indexed} van ${input.google.value.length} sitemappagina's geïndexeerd (${percent(share)}).`);
    for (const key of input.keyPages) {
      const page = input.google.value.find((p) => path(p.url) === key.path);
      if (page && !page.indexed) out.push(`Google: belangrijke pagina ${key.path} niet geïndexeerd (${page.state}).`);
    }
  }
  if (input.bingInIndex.ok) {
    const share = input.bingInIndex.value / input.sitemapCount;
    if (share < MIN_INDEXED_SHARE) out.push(`Bing: ${input.bingInIndex.value} pagina's in de index tegenover ${input.sitemapCount} in de sitemap (${percent(share)}).`);
  }
  for (const key of input.keyPages) {
    if (key.live.ok && blocked(key.live.value)) out.push(`Site: ${key.path} kan nu niet geïndexeerd worden (HTTP ${key.live.value.status}${key.live.value.noindex ? ', noindex' : ''}).`);
    if (key.bing.ok && !key.bing.value.crawled) out.push(`Bing: belangrijke pagina ${key.path} is nooit gecrawld.`);
  }
  return out;
}

export function formatIndexReport(input: IndexInput): string {
  const lines = [`# Indexatie ${input.date}`, '', `Sitemap: ${input.sitemapCount} pagina's. Alarm onder ${MIN_INDEXED_SHARE * 100}% of bij een belangrijke pagina die ontbreekt.`, ''];
  const found = alarms(input);
  lines.push('## Alarm', '', ...(found.length ? found.map((a) => `- ⚠️ ${a}`) : ['Geen.']), '');

  lines.push('## Google (URL Inspection)', '');
  if (!input.google.ok) lines.push(`Ontbreekt: ${input.google.reden}`, '');
  else {
    const missing = input.google.value.filter((page) => !page.indexed);
    lines.push(`${input.google.value.length - missing.length} van ${input.google.value.length} gecontroleerde pagina's geïndexeerd.${input.googleFailed ? ` Niet te controleren: ${input.googleFailed}.` : ''}`, '');
    if (missing.length) {
      lines.push('<details><summary>Niet geïndexeerd</summary>', '', '| Pagina | Reden volgens Google |', '|---|---|');
      for (const page of missing) lines.push(`| ${path(page.url)} | ${page.state.replace(/\|/g, '\\|')} |`);
      lines.push('', '</details>', '');
    }
  }

  lines.push('## Bing', '');
  lines.push(input.bingInIndex.ok ? `Pagina's in de index volgens GetCrawlStats: ${input.bingInIndex.value}. Bing zegt niet welke.` : `Ontbreekt: ${input.bingInIndex.reden}`, '');
  return lines.join('\n');
}
