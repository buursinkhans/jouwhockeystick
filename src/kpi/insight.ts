/**
 * The weekly analyses for the Marketingstudio (opdracht 05): the funnels and queries of src/kpi/intelligence.ts as
 * tables, plus the growth chances per landing page (src/seo/pageOpportunities.ts). Heavy, so it runs weekly or by
 * hand (scripts/weekly-insight.ts), not in every daily run, and it travels sealed (never readable on the public
 * branch). Pure part: the schema, the rows of Q01 as organic pages, and the assembly.
 *
 * The studio shows a table only when its query is validated (src/kpi/registry.ts QUERY_VALIDATION). The rows are
 * stored either way, so a validated query shows its history from the first run; the studio hides them until then.
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import { classifyPages, type GooglePage, type OrganicPage, type PageRow } from '../seo/pageOpportunities';
import { QueryPositions } from '../seo/queryPositions';
import { trafficChannel } from './intelligence';

const Cell = z.union([z.string(), z.number(), z.null()]);
const Table = z.object({
  kolommen: z.array(z.string()),
  rijen: z.array(z.array(Cell)).max(500),
});
const Result = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), tabel: Table, periode: z.object({ start: z.string(), end: z.string() }) }),
  z.object({ ok: z.literal(false), reden: z.string() }),
]);

export const Inzicht = z.object({
  versie: z.literal(1),
  gemaakt: z.string(),
  /** The period every analysis covers (Amsterdam days) and the period of equal length before it. */
  periode: z.object({ start: z.string(), end: z.string() }),
  vorige: z.object({ start: z.string(), end: z.string() }),
  /** Per analysis id (F1 to F7, Q01 to Q11): its table or the reason it failed. */
  queries: z.record(z.string(), Result),
  /** Landing pages with the Google figures, the organic figures (only when Q01 ran) and the category. */
  paginas: z.object({
    ok: z.boolean(),
    reden: z.string().optional(),
    rijen: z.array(z.any()).max(300),
    /** The exact criteria and thresholds the categories used, so the studio shows what it applied. */
    criteria: z.record(z.string(), z.string()).optional(),
    drempels: z.record(z.string(), z.any()).optional(),
  }),
  /** Search terms in the top 3, 10 and 20 (src/seo/queryPositions.ts); absent in files from before this analysis. */
  zoektermen: z.union([z.object({ ok: z.literal(true), waarde: QueryPositions }), z.object({ ok: z.literal(false), reden: z.string(), historie: QueryPositions.shape.historie.optional() })]).optional(),
});
export type Inzicht = z.infer<typeof Inzicht>;

const num = (v: unknown) => Math.max(0, Number(v) || 0);

/** Organic sessions per landing page from the rows of Q01 (landing, channel, ...): the three search channels, summed. */
export function organicFromQ01(columns: readonly string[], rows: readonly unknown[][]): OrganicPage[] {
  const at = (name: string) => columns.indexOf(name);
  const [landing, kanaal, sessies, interesse, vertoning, metVertoning, klik] = ['landing', 'kanaal', 'sessies', 'met_productinteresse', 'met_winkelvertoning', 'sessies_sinds_vertoningen', 'met_winkelklik'].map(at);
  if ([landing, kanaal, sessies, interesse, vertoning, metVertoning, klik].some((i) => i === undefined || i < 0)) return [];
  const byPage = new Map<string, OrganicPage>();
  for (const row of rows) {
    if (!['google', 'bing', 'other_search'].includes(String(row[kanaal!]))) continue;
    const path = String(row[landing!] ?? '');
    const page = byPage.get(path) ?? { path, sessies: 0, productInteresse: 0, winkelVertoning: 0, sessiesMetVertoning: 0, winkelklik: 0 };
    page.sessies += num(row[sessies!]);
    page.productInteresse += num(row[interesse!]);
    page.winkelVertoning += num(row[vertoning!]);
    page.sessiesMetVertoning += num(row[metVertoning!]);
    page.winkelklik += num(row[klik!]);
    byPage.set(path, page);
  }
  return [...byPage.values()];
}

/** The AI referrals per platform for the studio: from the landing rows is not possible, so the channel summary of Q02 is used by the studio itself. */
export const AI_NOTE = 'Een AI-referral bewijst geen vermelding in een AI-antwoord; AI-agentverkeer is geen reguliere commerciële sessie.';

export function buildPages(input: {
  google: readonly GooglePage[];
  previousGoogle: readonly GooglePage[];
  q01: { kolommen: string[]; rijen: unknown[][] } | null;
  q01Previous: { kolommen: string[]; rijen: unknown[][] } | null;
  /** Whether Q01 may be used (not "niet_gevalideerd"): only then the organic figures and their categories are used. */
  q01Mag: boolean;
  month: number;
}): PageRow[] {
  const use = input.q01Mag && input.q01 !== null;
  return classifyPages({
    google: input.google,
    previousGoogle: input.previousGoogle,
    organic: use ? organicFromQ01(input.q01!.kolommen, input.q01!.rijen) : null,
    previousOrganic: use && input.q01Previous ? organicFromQ01(input.q01Previous.kolommen, input.q01Previous.rijen) : null,
    month: input.month,
  });
}

/** Re-exported so the studio and the script share the one channel definition. */
export { trafficChannel };
