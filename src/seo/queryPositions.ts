import '@/lib/zodSetup';
import { z } from 'zod';
import { CATEGORY_WORDS, INTENT_WORDS, QUERY_POSITIONS } from './seoConfig';
import { classifyBrand, normalizeQuery } from './opportunities';

/**
 * Search terms in the top 3, 10 and 20 (weekly analysis).
 *
 * Pure functions: Search Console rows in, a small sealed summary out. No term text of private visitors is involved (Search Console
 * terms are public queries); only the terms that are counted get a cluster, and at most `maxReview` unknown terms are kept for review.
 */

export type TermRow = { query: string; clicks: number; impressions: number; position: number };
export type CatalogTerms = { brands: readonly string[]; models: readonly { brand: string; name: string }[] };

export const CLUSTERS = ['sticks', 'zaalsticks', 'junior', 'schoenen', 'productadvies', 'merken', 'modellen', 'commerciele-intentie'] as const;
export type Cluster = (typeof CLUSTERS)[number];

export const CLUSTER_LABELS: Record<Cluster, string> = {
  sticks: 'Sticks',
  zaalsticks: 'Zaalsticks',
  junior: 'Junior',
  schoenen: 'Schoenen',
  productadvies: 'Productadvies',
  merken: 'Merken',
  modellen: 'Modellen',
  'commerciele-intentie': 'Commerciële intentie',
};

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** A brand written "The Indian Maharadja" is searched as "indian maharadja". */
const brandKey = (text: string) => squash(text.toLowerCase().replace(/^the[\s-]+/, ''));

/** Words that tie a term to hockey itself. */
const HOCKEY_CONTEXT = /^(hockey\w*|\w*hockeystick\w*|sticks?|\w+sticks?|keeper\w*|scheenbeschermer\w*|mondbeschermer\w*)$/;
const hasHockeyContext = (words: readonly string[]) => words.some((word) => HOCKEY_CONTEXT.test(word));

type Model = { brand: string; tokens: string[]; code: boolean };

export type Matcher = {
  brands: readonly string[];
  ambiguous: ReadonlySet<string>;
  models: readonly Model[];
};

/** Build the matching tables once from the catalog (brand names, model names without brand and filler words). */
export function buildMatcher(catalog: CatalogTerms, config: { ambiguousBrands: readonly string[]; modelStopWords: readonly string[] } = QUERY_POSITIONS): Matcher {
  const stop = new Set(config.modelStopWords);
  const brands = [...new Set(catalog.brands.map((brand) => brandKey(brand)).filter(Boolean))];
  const models: Model[] = [];
  for (const { brand, name } of catalog.models) {
    const brandSquash = brandKey(brand);
    const brandWords = new Set(wordsOf(brand));
    const tokens = wordsOf(name).filter((word) => word.length > 1 && !brandWords.has(word) &&!stop.has(word) && !/^\d{1,4}$/.test(word) && !/^\d+(?:cm|inch)$/.test(word));
    // A model code (letters and digits, like ac700 or ckf75) is specific; a name of everyday words ("elite forged") needs its brand.
    if (tokens.length >= 2) models.push({ brand: brandSquash, tokens, code: tokens.some((t) => /\d/.test(t) && /[a-z]/.test(t)) });
  }
  return { brands, ambiguous: new Set(config.ambiguousBrands.map((b) => brandKey(b))), models };
}

function brandsIn(words: readonly string[], matcher: Matcher): string[] {
  const found: string[] = [];
  for (const brand of matcher.brands) {
    // A brand of several words ("the indian maharadja") is written with or without spaces.
    for (let size = 1; size <= 4; size += 1) {
      let hit = false;
      for (let start = 0; start + size <= words.length; start += 1) {
        if (words.slice(start, start + size).join('') === brand) hit = true;
      }
      if (hit) {
        found.push(brand);
        break;
      }
    }
  }
  return found;
}

export type Relevance =
  | { soort: 'eigen' }
  | { soort: 'relevant'; clusters: Cluster[]; reden: 'model' | 'merk' | 'hockeywoord' }
  | { soort: 'onbekend' };

const KOPEN = new Set<string>(INTENT_WORDS.kopen);
const ADVIES = new Set<string>([...INTENT_WORDS.informatie, ...INTENT_WORDS.vergelijken]);

/** Is this term demonstrably about hockey or one of our products, and in which clusters does it fall (a term may have several)? */
export function judge(rawQuery: string, matcher: Matcher): Relevance {
  const query = normalizeQuery(rawQuery);
  if (classifyBrand(query) === 'eigen') return { soort: 'eigen' };
  const words = wordsOf(query);
  const context = hasHockeyContext(words);
  const found = brandsIn(words, matcher);
  const brandHit = found.length > 0;

  // A specific catalog model (brand plus model name, or a model code with its name alone) is recognised without a hockey word.
  const modelHit = matcher.models.some((model) => {
    if (!model.tokens.every((token) => words.includes(token))) return false;
    if (found.includes(model.brand)) return true;
    return model.code && !matcher.ambiguous.has(model.brand);
  });

  const plainBrand = found.some((brand) => !matcher.ambiguous.has(brand));
  const merkwoord = classifyBrand(query) === 'merkwoord' && (context || !words.includes('princess'));
  const merk = plainBrand || (brandHit && context) || merkwoord;

  const relevant = modelHit || merk || context;
  if (!relevant) {
    // Category words of the site count only together with something that says "hockey" (zaal and veld alone are everyday words).
    const strong = CATEGORY_WORDS.some(({ path, words: list }) => (path === '/hockeyschoenen' ? list.some((w) => words.includes(w) && /hockey|zaalschoen|zaalhockey/.test(w)) : list.some((w) => words.includes(w) && /stick/.test(w))));
    if (!strong) return { soort: 'onbekend' };
  }

  const clusters = new Set<Cluster>();
  const has = (list: readonly string[]) => list.some((word) => words.includes(word));
  const isZaal = has(['zaalsticks', 'zaalstick', 'zaalhockeystick', 'zaalhockeysticks', 'indoorsticks', 'indoorstick', 'indoorhockeystick', 'zaal', 'indoor']);
  const isShoe = words.some((word) => /schoen/.test(word));
  if (isShoe) clusters.add('schoenen');
  else if (isZaal) clusters.add('zaalsticks');
  if (!isShoe && words.some((word) => /stick/.test(word))) clusters.add('sticks');
  if (has(['junior', 'junioren', 'kind', 'kinderen', 'kids', 'jeugd']) || words.some((word) => /^jr$/.test(word))) clusters.add('junior');
  if (merk) clusters.add('merken');
  if (modelHit) clusters.add('modellen');
  if (words.some((word) => KOPEN.has(word))) clusters.add('commerciele-intentie');
  if (words.some((word) => ADVIES.has(word))) clusters.add('productadvies');

  return { soort: 'relevant', clusters: [...clusters], reden: modelHit ? 'model' : merk ? 'merk' : 'hockeywoord' };
}

// ---------------------------------------------------------------- Summary

export const Bands = z.object({ b1_3: z.number(), b4_10: z.number(), b11_20: z.number(), b21_40: z.number(), b41: z.number() });
export type Bands = z.infer<typeof Bands>;
const Counts = z.object({ aantal: z.number(), top3: z.number(), top10: z.number(), top20: z.number() });
export type Counts = z.infer<typeof Counts>;

export const QueryPositions = z.object({
  definitie: z.string(),
  drempel: z.number(),
  van: z.string(),
  tot: z.string(),
  gemeten: Counts.extend({ banden: Bands }),
  eigenMerk: Counts.extend({ vertoningen: z.number() }),
  clusters: z.array(Counts.extend({ naam: z.string(), label: z.string() })),
  nietBeoordeeld: z.array(z.object({ term: z.string(), vertoningen: z.number(), positie: z.number() })),
  dekking: z.object({
    termen: z.number(),
    metDrempel: z.number(),
    vertoningenTermen: z.number(),
    vertoningenTotaal: z.number().nullable(),
    /** Impressions of terms under the threshold (known, not counted). */
    vertoningenOnderDrempel: z.number().optional(),
    /** Total minus the impressions of all terms read: anonymised terms. Null when the list was cut off or the total is unknown. */
    vertoningenGeanonimiseerd: z.number().nullable().optional(),
    rijen: z.number(),
    afgekapt: z.boolean(),
  }),
  historie: z.array(z.object({ tot: z.string(), definitie: z.string(), drempel: z.number(), aantal: z.number(), top3: z.number(), top10: z.number(), top20: z.number() })),
});
export type QueryPositions = z.infer<typeof QueryPositions>;

/** Monday of the week of a day (yyyy-mm-dd), the key of the weekly history line. */
export function weekOf(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

const counts = (rows: readonly { position: number }[]): Counts => ({
  aantal: rows.length,
  top3: rows.filter((row) => row.position <= 3).length,
  top10: rows.filter((row) => row.position <= 10).length,
  top20: rows.filter((row) => row.position <= 20).length,
});

export type SummaryInput = {
  rows: readonly TermRow[];
  matcher: Matcher;
  van: string;
  tot: string;
  /** Total impressions in the period from a request without the query dimension, if it succeeded. */
  totalImpressions: number | null;
  /** True when the API stopped at `maxRows` (more rows exist than were read). */
  truncated: boolean;
  previous?: readonly QueryPositions['historie'][number][];
  config?: { definitie: string; minImpressions: number; maxReview: number; historyWeeks: number };
};

export function summarise(input: SummaryInput): QueryPositions {
  const config = input.config ?? QUERY_POSITIONS;
  // One entry per term (case and spacing folded), impression-weighted position, so every term counts at most once.
  const merged = new Map<string, { impressions: number; weighted: number }>();
  for (const row of input.rows) {
    const term = normalizeQuery(row.query);
    if (!term || row.impressions <= 0) continue;
    const acc = merged.get(term) ?? { impressions: 0, weighted: 0 };
    acc.impressions += row.impressions;
    acc.weighted += row.position * row.impressions;
    merged.set(term, acc);
  }
  const terms = [...merged].map(([term, acc]) => ({ term, impressions: acc.impressions, position: acc.weighted / acc.impressions }));
  const eligible = terms.filter((t) => t.impressions >= config.minImpressions);

  const measured: { term: string; position: number }[] = [];
  const own: { position: number; impressions: number }[] = [];
  const perCluster = new Map<Cluster, { position: number }[]>();
  const review: { term: string; vertoningen: number; positie: number }[] = [];
  for (const t of eligible) {
    const verdict = judge(t.term, input.matcher);
    if (verdict.soort === 'eigen') own.push({ position: t.position, impressions: t.impressions });
    else if (verdict.soort === 'relevant') {
      measured.push({ term: t.term, position: t.position });
      for (const cluster of verdict.clusters) perCluster.set(cluster, [...(perCluster.get(cluster) ?? []), { position: t.position }]);
    } else review.push({ term: t.term, vertoningen: t.impressions, positie: Math.round(t.position * 10) / 10 });
  }
  review.sort((a, b) => b.vertoningen - a.vertoningen || a.term.localeCompare(b.term));

  const gemeten = counts(measured);
  const banden: Bands = {
    b1_3: measured.filter((m) => m.position <= 3).length,
    b4_10: measured.filter((m) => m.position > 3 && m.position <= 10).length,
    b11_20: measured.filter((m) => m.position > 10 && m.position <= 20).length,
    b21_40: measured.filter((m) => m.position > 20 && m.position <= 40).length,
    b41: measured.filter((m) => m.position > 40).length,
  };

  const historyEntry = { tot: input.tot, definitie: config.definitie, drempel: config.minImpressions, aantal: gemeten.aantal, top3: gemeten.top3, top10: gemeten.top10, top20: gemeten.top20 };
  // One line per week: a second run in the same week (a manual rerun) replaces the first.
  const kept = [...(input.previous ?? []).filter((h) => weekOf(h.tot) !== weekOf(input.tot)), historyEntry].slice(-config.historyWeeks);

  return {
    definitie: config.definitie,
    drempel: config.minImpressions,
    van: input.van,
    tot: input.tot,
    gemeten: { ...gemeten, banden },
    eigenMerk: { ...counts(own), vertoningen: own.reduce((sum, o) => sum + o.impressions, 0) },
    clusters: CLUSTERS.map((naam) => ({ naam, label: CLUSTER_LABELS[naam], ...counts(perCluster.get(naam) ?? []) })),
    nietBeoordeeld: review.slice(0, config.maxReview),
    dekking: {
      termen: terms.length,
      metDrempel: eligible.length,
      vertoningenTermen: terms.reduce((sum, t) => sum + t.impressions, 0),
      vertoningenTotaal: input.totalImpressions,
      vertoningenOnderDrempel: terms.filter((t) => t.impressions < config.minImpressions).reduce((sum, t) => sum + t.impressions, 0),
      vertoningenGeanonimiseerd: input.truncated || input.totalImpressions === null ? null : Math.max(0, input.totalImpressions - terms.reduce((sum, t) => sum + t.impressions, 0)),
      rijen: input.rows.length,
      afgekapt: input.truncated,
    },
    historie: kept,
  };
}

/** A trend only compares weeks measured with the same definition and threshold. */
export const comparableHistory = (positions: QueryPositions): QueryPositions['historie'] =>
  positions.historie.filter((h) => h.definitie === positions.definitie && h.drempel === positions.drempel);
