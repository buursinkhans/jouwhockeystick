/**
 * The memory of the monthly Markt & Trends run: the request budget, the run log and the last valid
 * dataset. Stored sealed on the branch social-state (like the SEO report), never readable in the
 * repository. Pure functions: the script (scripts/market-trends.ts) reads, plans, fetches and writes.
 *
 * Budget rule (owner, 2026-12-13): at most 200 requests a month, retries and manual runs included,
 * and never an automatic upgrade. We count every HTTP attempt ourselves, also the ones SerpApi does
 * not charge, so our count is always at least SerpApi's.
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import { configFingerprint, requestGroups, type KeywordConfig } from './config';
import { MAX_ATTEMPTS } from './provider';

export const ANALYSIS_VERSION = 'markt-v1';
export const KEEP_RUNS = 24;

const Point = z.tuple([z.string(), z.number()]);
export const GroupSeriesSchema = z.object({
  groep: z.string(),
  termen: z.array(z.object({ term: z.string(), punten: z.array(Point) })),
  granulariteit: z.enum(['maand', 'week', 'dag']),
  opgehaald: z.string(),
  bron: z.enum(['serpapi', 'csv', 'google-officieel']),
  geenData: z.boolean().optional(),
  /** Taken over from an earlier month because this month's request failed. */
  overgenomen: z.boolean().optional(),
});
const RelatedItem = z.object({ query: z.string(), waarde: z.number(), doorbraak: z.boolean() });
export const RelatedSchema = z.object({ term: z.string(), top: z.array(RelatedItem), stijgend: z.array(RelatedItem), opgehaald: z.string(), bron: z.enum(['serpapi', 'csv', 'google-officieel']) });

export const RunRecord = z.object({
  start: z.string(),
  eind: z.string(),
  aanleiding: z.enum(['schema', 'hand']),
  provider: z.enum(['serpapi', 'csv', 'google-officieel']),
  analyseMaand: z.string().regex(/^\d{4}-\d{2}$/),
  aanvragen: z.number().int().min(0),
  budgetOverNa: z.number().int(),
  groepen: z.object({ gevraagd: z.number().int(), binnen: z.number().int() }),
  gerelateerd: z.object({ gevraagd: z.number().int(), binnen: z.number().int() }),
  fouten: z.array(z.string()).max(20),
  status: z.enum(['geslaagd', 'gedeeltelijk', 'overgeslagen', 'mislukt']),
  configVersie: z.string(),
  analyseVersie: z.string(),
});
export type RunRecord = z.infer<typeof RunRecord>;

export const Dataset = z.object({
  analyseMaand: z.string().regex(/^\d{4}-\d{2}$/),
  configVersie: z.string(),
  groepen: z.array(GroupSeriesSchema),
  gerelateerd: z.array(RelatedSchema),
});
export type Dataset = z.infer<typeof Dataset>;

export const MarketState = z.object({
  versie: z.literal(1),
  /** Requests per calendar month (YYYY-MM), counted by us, attempts included. */
  verbruik: z.record(z.string(), z.number().int().min(0)),
  runs: z.array(RunRecord).max(KEEP_RUNS),
  dataset: Dataset.nullable(),
  laatsteSucces: z.string().nullable(),
});
export type MarketState = z.infer<typeof MarketState>;

export const emptyState = (): MarketState => ({ versie: 1, verbruik: {}, runs: [], dataset: null, laatsteSucces: null });

/** The month the analysis is about: the last complete calendar month before `today` (YYYY-MM-DD). */
export function analysisMonth(today: string): string {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

export type Plan =
  | { doen: false; reden: string }
  | {
      doen: true;
      analyseMaand: string;
      groepen: { id: string; termen: string[] }[];
      gerelateerd: string[];
      /** Attempts this run may use at most, retries included. */
      maxPogingen: number;
      /** Groups of this month that are already in the dataset and are reused, not fetched again. */
      hergebruikt: string[];
      opmerking: string | null;
    };

export type PlanArgs = { today: string; force: boolean; providerOver: number | null };

/**
 * What this run should fetch. Nothing when this month's dataset is complete for the same configuration (a
 * second run would only spend budget), unless `force`. Requests already fetched this month are reused.
 * A request only starts when the worst case (all retries) still fits in the budget.
 */
export function planRun(config: KeywordConfig, state: MarketState, args: PlanArgs): Plan {
  const month = analysisMonth(args.today);
  const usageMonth = args.today.slice(0, 7);
  const used = state.verbruik[usageMonth] ?? 0;
  const left = Math.min(config.budget.maandLimiet - used, args.providerOver ?? Number.POSITIVE_INFINITY);
  const cap = Math.min(config.budget.perRunMaximum, left);
  if (cap < MAX_ATTEMPTS) return { doen: false, reden: `Onvoldoende budget: ${Math.max(0, left)} aanvragen over deze maand (er moeten er minstens ${MAX_ATTEMPTS} vrij zijn voor één aanvraag met herhalingen).` };

  const fingerprint = configFingerprint(config);
  const groups = requestGroups(config);
  const related = config.gerelateerd.termen.slice(0, config.gerelateerd.maxPerRun).map((t) => t.toLowerCase());
  const sameMonth = state.dataset && state.dataset.analyseMaand === month && state.dataset.configVersie === fingerprint ? state.dataset : null;
  const haveGroups = new Set(sameMonth ? sameMonth.groepen.filter((g) => !g.overgenomen && g.bron !== 'csv').map((g) => g.groep) : []);
  const haveRelated = new Set(sameMonth ? sameMonth.gerelateerd.map((r) => r.term) : []);
  const complete = groups.every((g) => haveGroups.has(g.id)) && related.every((t) => haveRelated.has(t));
  if (complete && !args.force) return { doen: false, reden: `De analyse over ${month} is al volledig met deze zoekwoordenlijst. Een nieuwe run zou alleen budget kosten.` };

  const todoGroups = args.force ? groups : groups.filter((g) => !haveGroups.has(g.id));
  const todoRelated = args.force ? related : related.filter((t) => !haveRelated.has(t));
  // Every request needs at least one attempt; retries are limited to what is left while fetching (src/market/run.ts).
  const fits = Math.floor(cap);
  const pickedGroups = todoGroups.slice(0, fits);
  const pickedRelated = todoRelated.slice(0, Math.max(0, fits - pickedGroups.length));
  const dropped = todoGroups.length + todoRelated.length - pickedGroups.length - pickedRelated.length;
  return {
    doen: true,
    analyseMaand: month,
    groepen: pickedGroups,
    gerelateerd: pickedRelated,
    maxPogingen: cap,
    hergebruikt: args.force ? [] : groups.filter((g) => haveGroups.has(g.id)).map((g) => g.id),
    opmerking: dropped > 0 ? `${dropped} aanvragen passen niet in het budget van deze run en volgen bij de volgende run.` : null,
  };
}

/**
 * The dataset after a run: what was fetched now, what was already there for this month, and, for a group
 * that is still missing, the series of the previous dataset (marked `overgenomen`), so a failure never
 * loses data that was valid before.
 */
export function mergeDataset(config: KeywordConfig, previous: Dataset | null, month: string, fetched: { groepen: Dataset['groepen']; gerelateerd: Dataset['gerelateerd'] }): Dataset {
  const fingerprint = configFingerprint(config);
  const byId = new Map<string, Dataset['groepen'][number]>();
  if (previous) for (const g of previous.groepen) byId.set(g.groep, previous.analyseMaand === month ? g : { ...g, overgenomen: true });
  for (const g of fetched.groepen) byId.set(g.groep, g);
  const wanted = new Set(requestGroups(config).map((g) => g.id));
  const related = new Map<string, Dataset['gerelateerd'][number]>();
  if (previous && previous.analyseMaand === month) for (const r of previous.gerelateerd) related.set(r.term, r);
  for (const r of fetched.gerelateerd) related.set(r.term, r);
  return {
    analyseMaand: month,
    configVersie: fingerprint,
    // Groups no longer in the configuration are dropped; CSV groups only stay when nothing better is there.
    groepen: [...byId.values()].filter((g) => wanted.has(g.groep) || g.bron === 'csv'),
    gerelateerd: [...related.values()],
  };
}

/** Adds a run to the log (newest last, at most KEEP_RUNS) and books its requests on the usage month. */
export function recordRun(state: MarketState, run: RunRecord, usageMonth: string, dataset: Dataset | null): MarketState {
  const verbruik = { ...state.verbruik, [usageMonth]: (state.verbruik[usageMonth] ?? 0) + run.aanvragen };
  // Keep twelve months of usage; older months say nothing about the budget.
  const keep = Object.keys(verbruik).sort().slice(-12);
  return {
    versie: 1,
    verbruik: Object.fromEntries(keep.map((k) => [k, verbruik[k] as number])),
    runs: [...state.runs, run].slice(-KEEP_RUNS),
    dataset: dataset ?? state.dataset,
    laatsteSucces: run.status === 'geslaagd' || run.status === 'gedeeltelijk' ? run.eind : state.laatsteSucces,
  };
}
