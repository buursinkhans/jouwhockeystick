/**
 * The market part of the monthly Markt & Trends analysis: per term and per cluster, how the relative
 * search interest develops, how reliable that is, the season and the next 90 days. Pure functions.
 *
 * Method (docs/markt-trends.md, "Methode"):
 * - A Trends value is a relative index (0 to 100) within one request. Periods are only compared inside
 *   one series (month on month, the last 90 days, year on year), never across requests.
 * - Clusters are compared on their change (a ratio, which has no scale), never on their size. Their only
 *   size comparison is the reference group, one request, and only for terms large enough to read.
 * - A cluster series is the mean of its terms, each first divided by its own five-year mean (index 100).
 * - 0 means "below Google's threshold", never "nobody searched". Small values carry a large rounding
 *   error (a step of 1 on a value of 3 is 33 percent), so the confidence follows the level.
 * - Every conclusion carries a confidence: hoog, middel, laag or onvoldoende data.
 */
import { monthlyMeans, PEAK_INDEX, PREPARE_WEEKS, reliabilityOf, seasonProfile, WAVE_STEP, yearConsistency, type Reliability } from '@/seo/trends';
import { flattenTerms, type FlatTerm, type KeywordConfig } from './config';
import type { Dataset } from './state';

export type Confidence = 'hoog' | 'middel' | 'laag' | 'onvoldoende data';
export type Direction = 'stijgt' | 'daalt' | 'stabiel' | 'onbekend';

/** A change smaller than this (as a ratio, both ways) is "stabiel" even for a large term. */
export const STABLE_BAND = 0.15;
/** Below this mean level in either window a comparison is not read at all. */
export const MIN_LEVEL = 2;
/** A month at least this many times the median of the twelve before, outside the usual peak months, is a possible spike. */
export const SPIKE_FACTOR = 2;
/** A term with a twelve-month mean below this, next to a group maximum above GROUP_DOMINANT, is drowned by a larger term. */
export const DROWNED_LEVEL = 3;
export const GROUP_DOMINANT = 40;
/** Months ahead in which a coming wave is reported (the 90 days plus the preparation window). */
export const LOOKAHEAD_MONTHS = 5;

const CONF_RANK: Record<Confidence, number> = { hoog: 3, middel: 2, laag: 1, 'onvoldoende data': 0 };
const CONF_OF: Confidence[] = ['onvoldoende data', 'laag', 'middel', 'hoog'];
export const minConfidence = (a: Confidence, b: Confidence): Confidence => (CONF_RANK[a] <= CONF_RANK[b] ? a : b);
export const confidenceRank = (c: Confidence) => CONF_RANK[c];
const lower = (c: Confidence): Confidence => CONF_OF[Math.max(0, CONF_RANK[c] - 1)] as Confidence;

export const addMonths = (ym: string, n: number): string => {
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7)) - 1 + n;
  const yy = y + Math.floor(m / 12);
  return `${yy}-${String((((m % 12) + 12) % 12) + 1).padStart(2, '0')}`;
};
const round = (v: number | null, digits = 2): number | null => (v === null || !Number.isFinite(v) ? null : Math.round(v * 10 ** digits) / 10 ** digits);
const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const median = (xs: readonly number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
};

/** Monthly points of a series. A week counts in the month of its middle day (start plus three days). */
export function toMonthly(points: readonly (readonly [string, number])[], granularity: 'maand' | 'week' | 'dag'): [string, number][] {
  const shifted = granularity === 'week' ? points.map(([d, v]) => [new Date(Date.parse(`${d}T00:00:00Z`) + 3 * 86_400_000).toISOString().slice(0, 10), v] as const) : points;
  return [...monthlyMeans(shifted)].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [`${k}-01`, v]);
}

/**
 * How far a comparison of two window means can be trusted. The term's own reliability (does its pattern
 * repeat, is it large enough) caps it; a low level means a large rounding error.
 */
export function comparisonConfidence(reliability: Reliability, a: number, b: number, zeroShare: number): Confidence {
  if (reliability === 'te klein') return 'onvoldoende data';
  const low = Math.min(a, b);
  if (low < MIN_LEVEL) return 'onvoldoende data';
  if (reliability === 'goed' && low >= 20 && zeroShare === 0) return 'hoog';
  if (low >= 8 && zeroShare <= 0.1) return 'middel';
  return 'laag';
}

/** The direction of a ratio. The band widens for small values: a change inside the rounding error is no change. */
export function directionOf(ratio: number | null, low: number, confidence: Confidence): Direction {
  if (ratio === null || confidence === 'onvoldoende data') return 'onbekend';
  const band = Math.max(STABLE_BAND, low > 0 ? 1 / low : 1);
  if (ratio >= 1 + band) return 'stijgt';
  if (ratio <= 1 / (1 + band)) return 'daalt';
  return 'stabiel';
}

export type Comparison = { nu: number | null; vorige: number | null; verhouding: number | null; richting: Direction; betrouwbaarheid: Confidence };

function compare(now: readonly number[], before: readonly number[], reliability: Reliability): Comparison {
  if (!now.length || !before.length) return { nu: null, vorige: null, verhouding: null, richting: 'onbekend', betrouwbaarheid: 'onvoldoende data' };
  const a = mean(now);
  const b = mean(before);
  const zeros = [...now, ...before].filter((v) => v === 0).length / (now.length + before.length);
  const conf = comparisonConfidence(reliability, a, b, zeros);
  const ratio = b > 0 ? a / b : null;
  return { nu: round(a, 1), vorige: round(b, 1), verhouding: round(ratio), richting: directionOf(ratio, Math.min(a, b), conf), betrouwbaarheid: ratio === null ? 'onvoldoende data' : conf };
}

export type TermMetric = {
  term: string;
  cluster: string;
  groep: string;
  bron: string;
  /** The series is from an earlier month (this month's request failed). */
  overgenomen: boolean;
  betrouwbaarheid: Reliability;
  gelijkenis: number | null;
  /** Mean of the last twelve complete months, on the scale of its own request (only for comparisons within the group). */
  niveau12m: number | null;
  maand: Comparison & { verwachtSeizoen: number | null; zonderSeizoen: number | null };
  dagen90: Comparison;
  jaar: Comparison;
  dagen90Jaar: Comparison;
  piek: boolean;
  verdronken: boolean;
  piekmaanden: number[];
};

/** All terms of the dataset that are in the configuration (a CSV export may hold others; those are skipped). */
export function termMetrics(config: KeywordConfig, dataset: Dataset): TermMetric[] {
  const flat = new Map(flattenTerms(config).map((t) => [t.term, t]));
  const month = dataset.analyseMaand;
  const out: TermMetric[] = [];
  const seen = new Set<string>();
  // Prefer a SerpApi group over a CSV group for the same term.
  const groups = [...dataset.groepen].sort((a, b) => Number(a.bron === 'csv') - Number(b.bron === 'csv'));
  for (const g of groups) {
    const groupMax = Math.max(0, ...g.termen.map((t) => mean(toMonthly(t.punten, g.granulariteit).filter(([d]) => d.slice(0, 7) <= month).slice(-12).map(([, v]) => v))));
    for (const t of g.termen) {
      const conf = flat.get(t.term);
      if (!conf || seen.has(t.term)) continue;
      seen.add(t.term);
      out.push(metricOf(t.term, conf, g, t.punten, month, groupMax));
    }
  }
  return out;
}

function metricOf(term: string, conf: FlatTerm, g: Dataset['groepen'][number], points: readonly (readonly [string, number])[], month: string, groupMax: number): TermMetric {
  const monthly = toMonthly(points, g.granulariteit).filter(([d]) => d.slice(0, 7) <= month);
  const byMonth = new Map(monthly.map(([d, v]) => [d.slice(0, 7), v]));
  const values = monthly.map(([, v]) => v);
  const running = addMonths(month, 1);
  const consistency = values.length ? yearConsistency(monthly, running) : null;
  const reliability = reliabilityOf(values, consistency);
  const get = (ym: string) => byMonth.get(ym);
  const one = (ym: string) => (get(ym) === undefined ? [] : [get(ym) as number]);
  const last12 = values.slice(-12);

  // Month on month, and what the season alone would have done (profile of the years before this one).
  const maand = compare(one(month), one(addMonths(month, -1)), reliability);
  const pastProfile = seasonProfile(monthly, `${month.slice(0, 4)}-01`);
  const mi = Number(month.slice(5, 7)) - 1;
  const expected = pastProfile ? (pastProfile.index[mi] as number) / (pastProfile.index[(mi + 11) % 12] as number) : null;
  const zonder = maand.verhouding !== null && expected ? maand.verhouding / expected : null;

  // The last 90 days: 13 weeks (or 3 months), against the 13 before and the same 13 a year earlier.
  const raw = points.filter(([d]) => d.slice(0, 7) <= month).map(([, v]) => v);
  const span = g.granulariteit === 'week' ? 13 : g.granulariteit === 'maand' ? 3 : 90;
  const yearBack = g.granulariteit === 'week' ? 52 : g.granulariteit === 'maand' ? 12 : 364;
  const win = (endOffset: number) => (raw.length >= endOffset + span ? raw.slice(raw.length - endOffset - span, raw.length - endOffset) : []);

  const fullProfile = reliability === 'te klein' ? null : seasonProfile(monthly, running);
  const peaks = fullProfile ? fullProfile.index.map((v, i) => ({ v, m: i + 1 })).filter((x) => x.v >= PEAK_INDEX).sort((a, b) => b.v - a.v).slice(0, 4).map((x) => x.m).sort((a, b) => a - b) : [];
  const prev12 = values.slice(-13, -1);
  const med = median(prev12);
  const current = get(month);
  const isPeakMonth = peaks.includes(mi + 1);
  const spike = current !== undefined && med !== null && current >= 5 && current >= SPIKE_FACTOR * Math.max(med, 1) && !isPeakMonth;
  const level = last12.length ? mean(last12) : null;

  return {
    term,
    cluster: conf.cluster,
    groep: g.groep,
    bron: g.bron,
    overgenomen: !!g.overgenomen,
    betrouwbaarheid: reliability,
    gelijkenis: round(consistency),
    niveau12m: round(level, 1),
    maand: { ...maand, betrouwbaarheid: spike ? lower(maand.betrouwbaarheid) : maand.betrouwbaarheid, verwachtSeizoen: round(expected), zonderSeizoen: round(zonder) },
    dagen90: compare(win(0), win(span), reliability),
    jaar: compare(one(month), one(addMonths(month, -12)), reliability),
    dagen90Jaar: compare(win(0), win(yearBack), reliability),
    piek: spike,
    verdronken: level !== null && level < DROWNED_LEVEL && groupMax >= GROUP_DOMINANT && reliability !== 'goed',
    piekmaanden: peaks,
  };
}

// ---------------------------------------------------------------- Clusters

export type ClusterComparison = { verhouding: number | null; richting: Direction; betrouwbaarheid: Confidence; termen: number };

/**
 * The change of a cluster: the median ratio of its readable terms (each term weighs the same; a ratio has
 * no scale, so terms from different requests may be combined this way). Agreement between terms decides
 * the confidence: two terms that point opposite ways give "laag".
 */
export function clusterComparison(items: readonly Comparison[]): ClusterComparison {
  const usable = items.filter((c) => c.verhouding !== null && c.betrouwbaarheid !== 'onvoldoende data');
  if (!usable.length) return { verhouding: null, richting: 'onbekend', betrouwbaarheid: 'onvoldoende data', termen: 0 };
  const ratio = median(usable.map((c) => c.verhouding as number)) as number;
  const directions = usable.map((c) => c.richting);
  const best = usable.map((c) => c.betrouwbaarheid).sort((a, b) => CONF_RANK[b] - CONF_RANK[a]);
  const typical = best[Math.floor((best.length - 1) / 2)] as Confidence;
  const majority = (['stijgt', 'daalt', 'stabiel'] as Direction[]).map((d) => ({ d, n: directions.filter((x) => x === d).length })).sort((a, b) => b.n - a.n)[0] as { d: Direction; n: number };
  const agree = majority.n / usable.length;
  let conf: Confidence = usable.length === 1 ? minConfidence(typical, 'middel') : agree >= 0.67 ? typical : 'laag';
  if (usable.length >= 2 && agree < 0.5) conf = 'laag';
  // Terms that do not agree: the direction follows the median ratio with the normal band.
  const richting = usable.length === 1 ? (directions[0] as Direction) : agree >= 0.67 ? majority.d : directionOf(ratio, 100, conf);
  return { verhouding: round(ratio), richting, betrouwbaarheid: conf, termen: usable.length };
}

export type SeasonOutlook = {
  /** Twelve numbers, January first; the mean month is 100. Null with too little history. */
  profiel: number[] | null;
  piekmaanden: number[];
  /** The next three months against the analysis month (1.0 = the same), with the lowest and highest of the past years. */
  verwachting: { maand: string; verhouding: number; laagste: number; hoogste: number }[];
  volgendeGolf: { maand: string; wekenTot: number; voorbereidenVanaf: string; voorbereidenTot: string; fase: 'nu voorbereiden' | 'binnenkort plannen' | 'golf loopt of is dichtbij' } | null;
  jaren: number;
};

export type ClusterMetric = {
  id: string;
  naam: string;
  termen: number;
  leesbareTermen: number;
  maand: ClusterComparison;
  maandZonderSeizoen: ClusterComparison;
  dagen90: ClusterComparison;
  jaar: ClusterComparison;
  dagen90Jaar: ClusterComparison;
  /** The cluster index per month (each term against its own five-year mean = 100), the last 60 months. */
  reeks: [string, number][];
  seizoen: SeasonOutlook;
};

const DAY = 86_400_000;
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

export function seasonOutlook(series: readonly (readonly [string, number])[], month: string, today: string): SeasonOutlook {
  const running = addMonths(month, 1);
  const profile = seasonProfile(series, running);
  if (!profile) return { profiel: null, piekmaanden: [], verwachting: [], volgendeGolf: null, jaren: 0 };
  const byMonth = new Map(series.map(([d, v]) => [d.slice(0, 7), v]));
  const mi = Number(month.slice(5, 7)) - 1;
  const base = profile.index[mi] as number;
  const verwachting = [1, 2, 3].map((k) => {
    const target = addMonths(month, k);
    const ti = Number(target.slice(5, 7)) - 1;
    // Per complete year: the same step, from the analysis month to the target month.
    const steps = profile.jaren
      .map((y) => {
        const from = byMonth.get(`${y}-${month.slice(5, 7)}`);
        const toYear = y + Math.floor((mi + k) / 12);
        const to = byMonth.get(`${toYear}-${target.slice(5, 7)}`);
        return from && to !== undefined && from > 0 ? to / from : null;
      })
      .filter((x): x is number => x !== null);
    return { maand: target, verhouding: round(base > 0 ? (profile.index[ti] as number) / base : 1) as number, laagste: round(steps.length ? Math.min(...steps) : 1) as number, hoogste: round(steps.length ? Math.max(...steps) : 1) as number };
  });
  let wave: SeasonOutlook['volgendeGolf'] = null;
  for (let k = 1; k <= LOOKAHEAD_MONTHS && !wave; k += 1) {
    const target = addMonths(month, k);
    const ti = Number(target.slice(5, 7)) - 1;
    // A wave: a clear rise (WAVE_STEP) into a month above the yearly mean, not a small step out of a trough.
    if ((profile.index[ti] as number) < 100 || (profile.index[ti] as number) - (profile.index[(ti + 11) % 12] as number) < WAVE_STEP) continue;
    const first = `${target}-01`;
    const weeks = Math.round((Date.parse(`${first}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / (7 * DAY));
    if (weeks < 0) continue;
    const t0 = Date.parse(`${first}T00:00:00Z`);
    wave = {
      maand: target,
      wekenTot: weeks,
      voorbereidenVanaf: isoDay(t0 - PREPARE_WEEKS.from * 7 * DAY),
      voorbereidenTot: isoDay(t0 - PREPARE_WEEKS.to * 7 * DAY),
      fase: weeks > PREPARE_WEEKS.from ? 'binnenkort plannen' : weeks >= PREPARE_WEEKS.to ? 'nu voorbereiden' : 'golf loopt of is dichtbij',
    };
  }
  const peaks = profile.index.map((v, i) => ({ v, m: i + 1 })).filter((x) => x.v >= PEAK_INDEX).sort((a, b) => b.v - a.v).slice(0, 4).map((x) => x.m).sort((a, b) => a - b);
  return { profiel: profile.index, piekmaanden: peaks, verwachting, volgendeGolf: wave, jaren: profile.jaren.length };
}

/** The scale-free cluster series: each readable term divided by its own mean, then averaged per month. */
export function clusterSeries(config: KeywordConfig, dataset: Dataset, metrics: readonly TermMetric[], clusterId: string): [string, number][] {
  const readable = new Set(metrics.filter((m) => m.cluster === clusterId && m.betrouwbaarheid !== 'te klein').map((m) => m.term));
  const perMonth = new Map<string, number[]>();
  for (const g of dataset.groepen) {
    for (const t of g.termen) {
      if (!readable.has(t.term)) continue;
      readable.delete(t.term);
      const monthly = toMonthly(t.punten, g.granulariteit).filter(([d]) => d.slice(0, 7) <= dataset.analyseMaand);
      const m = mean(monthly.map(([, v]) => v));
      if (m <= 0) continue;
      for (const [d, v] of monthly) perMonth.set(d, [...(perMonth.get(d) ?? []), (v / m) * 100]);
    }
  }
  return [...perMonth].sort(([a], [b]) => a.localeCompare(b)).map(([d, vs]) => [d, Math.round(mean(vs) * 10) / 10] as [string, number]).slice(-60);
}

export function clusterMetrics(config: KeywordConfig, dataset: Dataset, metrics: readonly TermMetric[], today: string): ClusterMetric[] {
  return config.clusters.map((c) => {
    const own = metrics.filter((m) => m.cluster === c.id);
    const reeks = clusterSeries(config, dataset, metrics, c.id);
    const zonder = own.map((m) => ({ ...m.maand, verhouding: m.maand.zonderSeizoen, richting: directionOf(m.maand.zonderSeizoen, Math.min(m.maand.nu ?? 0, m.maand.vorige ?? 0), m.maand.betrouwbaarheid) }));
    return {
      id: c.id,
      naam: c.naam,
      termen: own.length,
      leesbareTermen: own.filter((m) => m.betrouwbaarheid !== 'te klein').length,
      maand: clusterComparison(own.map((m) => m.maand)),
      maandZonderSeizoen: clusterComparison(zonder),
      dagen90: clusterComparison(own.map((m) => m.dagen90)),
      jaar: clusterComparison(own.map((m) => m.jaar)),
      dagen90Jaar: clusterComparison(own.map((m) => m.dagen90Jaar)),
      reeks,
      seizoen: seasonOutlook(reeks, dataset.analyseMaand, today),
    };
  });
}

// ---------------------------------------------------------------- Reference: the only size comparison

export type ReferenceRow = { term: string; cluster: string; tovAnker: number | null; betrouwbaarheid: Confidence };

/**
 * Sizes from the reference group (one request, so one scale): each term's twelve-month mean against the
 * anchor's. A term below MIN_LEVEL is "onvoldoende data". This is relative interest, never a volume.
 */
export function referenceSizes(config: KeywordConfig, metrics: readonly TermMetric[], anchor = 'hockeystick'): ReferenceRow[] {
  // The CSV fallback names its reference export "csv-referentie".
  const ref = metrics.filter((m) => m.groep === config.referentieGroep || m.groep === `csv-${config.referentieGroep}`);
  const a = ref.find((m) => m.term === anchor);
  if (!a || !a.niveau12m) return [];
  return ref
    .filter((m) => m.term !== anchor)
    .map((m) => {
      const level = m.niveau12m ?? 0;
      const conf: Confidence = level < MIN_LEVEL ? 'onvoldoende data' : level >= 20 ? 'hoog' : level >= 8 ? 'middel' : 'laag';
      return { term: m.term, cluster: m.cluster, tovAnker: conf === 'onvoldoende data' ? null : round(level / (a.niveau12m as number)), betrouwbaarheid: conf };
    });
}

// ---------------------------------------------------------------- New keyword proposals

/** Related queries that are off-topic for this site (ice hockey, the "hockey stick" graph, games). */
export const OFF_TOPIC = /\b(ijshockey|ice|nhl|grafiek|graph|curve|klimaat|fortnite|minecraft|roblox|lego)\b/i;

export type Proposal = { query: string; bron: string; soort: 'stijgend' | 'top'; waarde: number; doorbraak: boolean; cluster: string | null };

/**
 * New keyword candidates from the related queries: not monitored yet and on topic. They are never added to
 * the monitoring automatically: the owner decides (docs/markt-trends.md, "Zoekwoorden beheren").
 */
export function proposals(config: KeywordConfig, dataset: Dataset, matchCluster: (q: string) => string | null, max = 15): Proposal[] {
  const known = new Set(flattenTerms(config).map((t) => t.term));
  const seen = new Set<string>();
  const out: Proposal[] = [];
  for (const r of dataset.gerelateerd) {
    const items = [...r.stijgend.map((i) => ({ ...i, soort: 'stijgend' as const })), ...r.top.map((i) => ({ ...i, soort: 'top' as const }))];
    for (const i of items) {
      const q = i.query.trim().toLowerCase();
      if (!q || known.has(q) || seen.has(q) || OFF_TOPIC.test(q) || q.length > 80) continue;
      seen.add(q);
      out.push({ query: q, bron: r.term, soort: i.soort, waarde: i.waarde, doorbraak: i.doorbraak, cluster: matchCluster(q) });
    }
  }
  // Rising first (a breakout first), then the largest.
  return out.sort((a, b) => Number(b.soort === 'stijgend') - Number(a.soort === 'stijgend') || Number(b.doorbraak) - Number(a.doorbraak) || b.waarde - a.waarde).slice(0, max);
}
