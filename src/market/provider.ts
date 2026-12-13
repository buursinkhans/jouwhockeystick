/**
 * Where the Trends figures come from. One small interface, so the source can change without the
 * analysis changing: SerpApi now (owner, 2026-12-13), the hand-made CSV exports as the fallback,
 * and later the official Google Trends API (an alpha for a few testers in 2026; not available yet).
 *
 * Rules for every provider:
 * - A value is a relative index of 0 to 100 within ONE request, never a number of searches.
 * - A point Google marks as incomplete (the running week or month) is dropped, never read.
 * - An error never contains the API key, the request URL or the response body (the logs are public).
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import type { TrendExport } from '@/seo/trends';

export type Point = [date: string, value: number];
export type Granularity = 'maand' | 'week' | 'dag';

export type TermSeries = { term: string; punten: Point[] };
export type GroupSeries = {
  groep: string;
  termen: TermSeries[];
  granulariteit: Granularity;
  /** ISO timestamp of the fetch (or the export day of a CSV). */
  opgehaald: string;
  bron: ProviderId;
  /** Google gave no data for this request (every term too small): the terms are unknown, not zero. */
  geenData?: boolean;
};

export type RelatedItem = { query: string; waarde: number; doorbraak: boolean };
export type Related = { term: string; top: RelatedItem[]; stijgend: RelatedItem[]; opgehaald: string; bron: ProviderId };

export type ProviderId = 'serpapi' | 'csv' | 'google-officieel';

export type Settings = { regio: string; categorie: number; taal: string; periode: string };

/**
 * `pogingen`: HTTP requests that were sent, retries included. The run counts every attempt against its own
 * budget, also when the provider would not charge it (SerpApi does not charge failed searches; we count them anyway).
 */
export type Result<T> = { ok: true; value: T; pogingen: number } | { ok: false; reden: string; pogingen: number };

export interface TrendsProvider {
  readonly id: ProviderId;
  readonly naam: string;
  /** `maxAttempts`: the most HTTP attempts this request may use (the run's budget left); at least 1. */
  timeseries(groep: string, termen: readonly string[], settings: Settings, maxAttempts?: number): Promise<Result<GroupSeries>>;
  related(term: string, settings: Settings, maxAttempts?: number): Promise<Result<Related>>;
  /** What the provider says is left this month; null when it cannot tell. Must not cost a request. */
  remaining(): Promise<{ over: number; limiet: number } | null>;
}

// ---------------------------------------------------------------- SerpApi

export const SERPAPI_ENDPOINT = 'https://serpapi.com/search.json';
export const SERPAPI_ACCOUNT = 'https://serpapi.com/account.json';
/** Attempts per request: the first try and at most two retries, only after a network error, 429 or 5xx. */
export const MAX_ATTEMPTS = 3;

export type FetchLike = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const TimelineValue = z.object({ query: z.string().optional(), extracted_value: z.number().optional(), value: z.union([z.string(), z.number()]).optional() });
const TimelinePoint = z.object({ timestamp: z.union([z.string(), z.number()]), values: z.array(TimelineValue), partial_data: z.boolean().optional() });
const TimeseriesBody = z.object({
  search_metadata: z.object({ status: z.string().optional() }).passthrough().optional(),
  error: z.string().optional(),
  interest_over_time: z.object({ timeline_data: z.array(TimelinePoint) }).passthrough().optional(),
});
const RelatedRow = z.object({ query: z.string(), value: z.union([z.string(), z.number()]).optional(), extracted_value: z.number().optional() });
const RelatedBody = z.object({
  error: z.string().optional(),
  related_queries: z.object({ rising: z.array(RelatedRow).optional(), top: z.array(RelatedRow).optional() }).passthrough().optional(),
});
const AccountBody = z.object({ plan_searches_left: z.number().optional(), total_searches_left: z.number().optional(), searches_per_month: z.number().optional() }).passthrough();

/** Google answers an all-zero request with this error: no data, not a failure of the service. */
const NO_DATA = /hasn'?t returned any results|no results/i;

const isoOfTimestamp = (ts: string | number) => new Date(Number(ts) * 1000).toISOString().slice(0, 10);

export function granularityOf(dates: readonly string[]): Granularity {
  if (dates.length < 2) return 'maand';
  const gaps = dates.slice(1).map((d, i) => (Date.parse(d) - Date.parse(dates[i] as string)) / 86_400_000).sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)] ?? 0;
  return median >= 27 ? 'maand' : median >= 6 ? 'week' : 'dag';
}

/** Reads a SerpApi time-series body into one group. Exported for tests; never throws. */
export function parseTimeseries(body: unknown, groep: string, termen: readonly string[], now: string): Result<GroupSeries> {
  const parsed = TimeseriesBody.safeParse(body);
  if (!parsed.success) return { ok: false, reden: 'Onverwacht antwoord van SerpApi (vorm klopt niet).', pogingen: 0 };
  const b = parsed.data;
  if (b.error && NO_DATA.test(b.error)) {
    return { ok: true, pogingen: 0, value: { groep, termen: termen.map((term) => ({ term, punten: [] })), granulariteit: 'week', opgehaald: now, bron: 'serpapi', geenData: true } };
  }
  if (b.error) return { ok: false, reden: 'SerpApi meldde een fout bij deze aanvraag.', pogingen: 0 };
  const timeline = b.interest_over_time?.timeline_data;
  if (!timeline || timeline.length === 0) return { ok: false, reden: 'SerpApi gaf geen tijdreeks terug.', pogingen: 0 };
  const complete = timeline.filter((p) => !p.partial_data);
  const series: TermSeries[] = termen.map((term, index) => ({
    term,
    punten: complete.map((p) => {
      const v = p.values.find((x) => (x.query ?? '').toLowerCase() === term) ?? p.values[index];
      const raw = v?.extracted_value ?? (typeof v?.value === 'number' ? v.value : Number(String(v?.value ?? '').replace('<1', '0')));
      return [isoOfTimestamp(p.timestamp), Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0] as Point;
    }),
  }));
  const dates = series[0]?.punten.map(([d]) => d) ?? [];
  if (dates.some((d, i) => i > 0 && d <= (dates[i - 1] as string))) return { ok: false, reden: 'De datums van SerpApi staan niet op volgorde.', pogingen: 0 };
  return { ok: true, pogingen: 0, value: { groep, termen: series, granulariteit: granularityOf(dates), opgehaald: now, bron: 'serpapi' } };
}

const relatedItem = (r: z.infer<typeof RelatedRow>): RelatedItem => {
  const label = String(r.value ?? '');
  return { query: r.query.toLowerCase().slice(0, 100), waarde: r.extracted_value ?? 0, doorbraak: label !== '' && !/[%\d]/.test(label) };
};

export function parseRelated(body: unknown, term: string, now: string): Result<Related> {
  const parsed = RelatedBody.safeParse(body);
  if (!parsed.success) return { ok: false, reden: 'Onverwacht antwoord van SerpApi (vorm klopt niet).', pogingen: 0 };
  const b = parsed.data;
  if (b.error && NO_DATA.test(b.error)) return { ok: true, pogingen: 0, value: { term, top: [], stijgend: [], opgehaald: now, bron: 'serpapi' } };
  if (b.error) return { ok: false, reden: 'SerpApi meldde een fout bij deze aanvraag.', pogingen: 0 };
  const rq = b.related_queries ?? {};
  return { ok: true, pogingen: 0, value: { term, top: (rq.top ?? []).slice(0, 25).map(relatedItem), stijgend: (rq.rising ?? []).slice(0, 25).map(relatedItem), opgehaald: now, bron: 'serpapi' } };
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type SerpApiOptions = { apiKey: string; fetch?: FetchLike; now?: () => string; wait?: (ms: number) => Promise<void>; timeoutMs?: number };

export class SerpApiProvider implements TrendsProvider {
  readonly id = 'serpapi' as const;
  readonly naam = 'SerpApi Google Trends API';
  private readonly key: string;
  private readonly doFetch: FetchLike;
  private readonly now: () => string;
  private readonly wait: (ms: number) => Promise<void>;
  private readonly timeoutMs: number;

  constructor(options: SerpApiOptions) {
    if (!options.apiKey || options.apiKey.length < 16) throw new Error('SERPAPI_API_KEY ontbreekt of is te kort.');
    this.key = options.apiKey;
    this.doFetch = options.fetch ?? (globalThis.fetch as unknown as FetchLike);
    this.now = options.now ?? (() => new Date().toISOString());
    this.wait = options.wait ?? sleep;
    this.timeoutMs = options.timeoutMs ?? 60_000;
  }

  /** One search with retries. Returns the body or a reason; the URL (with the key) never leaves this method. */
  private async search(params: Record<string, string>, maxAttempts: number): Promise<{ body: unknown; pogingen: number } | { reden: string; pogingen: number }> {
    const url = `${SERPAPI_ENDPOINT}?${new URLSearchParams({ engine: 'google_trends', ...params, api_key: this.key }).toString()}`;
    let reden = 'Geen antwoord van SerpApi.';
    const attempts = Math.max(1, Math.min(MAX_ATTEMPTS, Math.floor(maxAttempts)));
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        const res = await this.doFetch(url, { signal: AbortSignal.timeout(this.timeoutMs) });
        if (res.ok) return { body: await res.json(), pogingen: attempt };
        if (res.status === 401 || res.status === 403) return { reden: `SerpApi weigerde de sleutel (HTTP ${res.status}). Controleer het secret SERPAPI_API_KEY.`, pogingen: attempt };
        if (res.status !== 429 && res.status < 500) {
          // A 400 with a JSON error (for example "no results") is read by the caller.
          try {
            return { body: await res.json(), pogingen: attempt };
          } catch {
            return { reden: `SerpApi gaf HTTP ${res.status}.`, pogingen: attempt };
          }
        }
        reden = res.status === 429 ? 'SerpApi: limiet per uur of per maand bereikt (HTTP 429).' : `SerpApi gaf HTTP ${res.status}.`;
      } catch {
        reden = 'Netwerkfout of time-out bij SerpApi.';
      }
      if (attempt < attempts) await this.wait(2000 * 2 ** (attempt - 1));
    }
    return { reden, pogingen: attempts };
  }

  async timeseries(groep: string, termen: readonly string[], s: Settings, maxAttempts: number = MAX_ATTEMPTS): Promise<Result<GroupSeries>> {
    const r = await this.search({ q: termen.join(','), geo: s.regio, date: s.periode, data_type: 'TIMESERIES', hl: s.taal, cat: String(s.categorie) }, maxAttempts);
    if ('reden' in r) return { ok: false, reden: r.reden, pogingen: r.pogingen };
    const parsed = parseTimeseries(r.body, groep, termen, this.now());
    return { ...parsed, pogingen: r.pogingen };
  }

  async related(term: string, s: Settings, maxAttempts: number = MAX_ATTEMPTS): Promise<Result<Related>> {
    const r = await this.search({ q: term, geo: s.regio, date: 'today 12-m', data_type: 'RELATED_QUERIES', hl: s.taal, cat: String(s.categorie) }, maxAttempts);
    if ('reden' in r) return { ok: false, reden: r.reden, pogingen: r.pogingen };
    const parsed = parseRelated(r.body, term, this.now());
    return { ...parsed, pogingen: r.pogingen };
  }

  /** The free account endpoint: SerpApi does not count it as a search. */
  async remaining(): Promise<{ over: number; limiet: number } | null> {
    try {
      const res = await this.doFetch(`${SERPAPI_ACCOUNT}?${new URLSearchParams({ api_key: this.key }).toString()}`, { signal: AbortSignal.timeout(this.timeoutMs) });
      if (!res.ok) return null;
      const a = AccountBody.safeParse(await res.json());
      if (!a.success) return null;
      const over = a.data.total_searches_left ?? a.data.plan_searches_left;
      return over === undefined ? null : { over, limiet: a.data.searches_per_month ?? 0 };
    } catch {
      return null;
    }
  }
}

// ---------------------------------------------------------------- The official API (not available yet)

/**
 * A place for the official Google Trends API. It was an alpha for a limited group of testers when this was
 * built; until the owner has access it always says so and costs nothing. Fill in timeseries() and related()
 * with the same output, and nothing else in the analysis has to change.
 */
export class GoogleTrendsOfficialProvider implements TrendsProvider {
  readonly id = 'google-officieel' as const;
  readonly naam = 'Officiële Google Trends API (nog niet aangesloten)';
  async timeseries(): Promise<Result<GroupSeries>> {
    return { ok: false, reden: 'De officiële Google Trends API is nog niet aangesloten.', pogingen: 0 };
  }
  async related(): Promise<Result<Related>> {
    return { ok: false, reden: 'De officiële Google Trends API is nog niet aangesloten.', pogingen: 0 };
  }
  async remaining() {
    return null;
  }
}

// ---------------------------------------------------------------- CSV fallback

/**
 * The hand-made CSV exports (data/trends/, docs/seo-trends-import.md) as groups. Each export is one request
 * of Google Trends, so its terms share a scale, exactly like a group of SerpApi. Only the newest export per
 * theme is used. No related queries: the CSV of "Interesse in de loop van de tijd" does not hold them.
 */
export function groupsFromExports(exports: readonly TrendExport[]): GroupSeries[] {
  const latest = new Map<string, TrendExport>();
  for (const e of exports) {
    const seen = latest.get(e.thema);
    if (!seen || e.geexporteerd > seen.geexporteerd) latest.set(e.thema, e);
  }
  return [...latest.values()]
    .sort((a, b) => a.thema.localeCompare(b.thema))
    .map((e) => {
      // The month of the export was still running: that point is incomplete, like Google's partial_data.
      const running = e.geexporteerd.slice(0, 7);
      return {
        groep: `csv-${e.thema}`,
        termen: e.termen.map((t) => ({ term: t.term.toLowerCase(), punten: t.punten.filter(([d]) => e.granulariteit !== 'maand' || d.slice(0, 7) < running).map(([d, v]) => [d, v] as Point) })),
        granulariteit: e.granulariteit,
        opgehaald: `${e.geexporteerd}T00:00:00.000Z`,
        bron: 'csv' as const,
      };
    });
}
