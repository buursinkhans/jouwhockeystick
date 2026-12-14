/**
 * Market signals for the Social-planner (docs/markt-trends.md, "Gebruik in de socialposts").
 *
 * The Markt & Trends report is sealed: only the owner's browser can open it, and the Social-planner (a cloud
 * routine) has no key. This module distils the report into a small PUBLIC file of words and dates, without a single
 * figure: a direction per theme, upcoming seasonal waves with their preparation window, and search demand without a
 * landing page. Nothing from Search Console or PostHog goes in (those figures say how we do, not what the market does),
 * and brands stay out (posts never recommend a brand). The planner uses it only to choose which live page and which
 * moment; it never becomes text in a post.
 *
 * Pure: the script passes the report in and writes the result; the planner reads it with `plannerHints`.
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import { flattenTerms, type KeywordConfig } from './config';
import type { MarktRapport } from './report';

/** Themes of the planner. Brands (cluster "merken") are deliberately not one of them. */
export const SOCIAL_THEMES = ['zaal', 'veld', 'junior', 'advies', 'schoenen'] as const;
export type SocialTheme = (typeof SOCIAL_THEMES)[number];

/** A signal older than this is not used (the analysis runs monthly). */
export const VALID_DAYS = 45;
/** A seasonal wave counts from three years of history. */
export const MIN_SEASON_YEARS = 3;

export const NO_SIGNAL_REASONS = ['te weinig leesbare termen', 'termen spreken elkaar tegen'] as const;
const Direction = z.enum(['stijgend', 'stabiel', 'dalend']);
const Date10 = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Path = z.string().regex(/^\/[a-z0-9/-]*$/);

export const SocialSignals = z
  .object({
    versie: z.literal(1),
    /** Time of the report this comes from; the same report always gives the same file. */
    gemaakt: z.string(),
    analyseMaand: z.string().regex(/^\d{4}-\d{2}$/),
    geldigTot: Date10,
    bron: z.string(),
    /** Themes without a direction, with the reason in words (no figures), so an empty file can be explained. */
    geenSignaal: z.array(z.object({ thema: z.enum(SOCIAL_THEMES), reden: z.enum(NO_SIGNAL_REASONS) }).strict()),
    themas: z.array(z.object({ thema: z.enum(SOCIAL_THEMES), richting: Direction, betrouwbaarheid: z.enum(['middel', 'hoog']), paginas: z.array(Path) }).strict()),
    golven: z.array(z.object({ thema: z.enum(SOCIAL_THEMES), maand: z.string().regex(/^\d{4}-\d{2}$/), voorbereidenVanaf: Date10, voorbereidenTot: Date10, paginas: z.array(Path) }).strict()),
    ideeen: z.array(z.object({ onderwerp: z.string().max(60), betrouwbaarheid: z.enum(['middel', 'hoog']) }).strict()),
    opmerking: z.string(),
  })
  .strict();
export type SocialSignals = z.infer<typeof SocialSignals>;

type Reliable = 'middel' | 'hoog';
const reliable = (c: string): c is Reliable => c === 'middel' || c === 'hoog';
const DIRECTION = { stijgt: 'stijgend', stabiel: 'stabiel', daalt: 'dalend' } as const;

/** Which terms belong to a theme: by assortment key or by cluster. */
function themeTerms(): Record<SocialTheme, (t: ReturnType<typeof flattenTerms>[number]) => boolean> {
  return {
    // The broad seasonal terms (zaalhockey, veldhockey) are in the reference group, so they cost no extra request and,
    // unlike the specific stick terms, are usually large enough to read.
    zaal: (t) => t.aanbod === 'sticks-zaal' || t.term === 'zaalhockey',
    veld: (t) => t.aanbod === 'sticks-veld' || t.term === 'veldhockey',
    junior: (t) => t.aanbod === 'sticks-junior',
    advies: (t) => t.cluster === 'advies',
    schoenen: (t) => t.cluster === 'schoenen',
  };
}

/**
 * The direction of a theme: from the year-on-year change of the last 90 days of its readable terms (middel or hoog).
 * One readable term is enough (then at most "middel"); with more, at least two thirds must agree, otherwise the
 * terms contradict each other and there is no signal.
 */
function direction(terms: readonly { richting: string; betrouwbaarheid: string }[]): { richting: z.infer<typeof Direction>; betrouwbaarheid: Reliable } | { reden: (typeof NO_SIGNAL_REASONS)[number] } {
  const readable = terms.filter((t) => reliable(t.betrouwbaarheid) && t.richting in DIRECTION);
  if (readable.length < 1) return { reden: 'te weinig leesbare termen' };
  const count = (r: string) => readable.filter((t) => t.richting === r).length;
  const best = (['stijgt', 'stabiel', 'daalt'] as const).map((r) => ({ r, n: count(r) })).sort((a, b) => b.n - a.n)[0]!;
  if (best.n * 3 < readable.length * 2) return { reden: 'termen spreken elkaar tegen' };
  return { richting: DIRECTION[best.r], betrouwbaarheid: readable.length >= 2 && readable.every((t) => t.betrouwbaarheid === 'hoog') ? 'hoog' : 'middel' };
}

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const uniq = (xs: readonly string[]) => [...new Set(xs)].sort();

export function buildSocialSignals(report: MarktRapport, config: KeywordConfig): SocialSignals {
  const flat = flattenTerms(config);
  const matchers = themeTerms();
  const metrics = new Map(report.termen.map((t) => [t.term, t]));
  const themas: SocialSignals['themas'] = [];
  const geenSignaal: SocialSignals['geenSignaal'] = [];
  for (const thema of SOCIAL_THEMES) {
    const own = flat.filter(matchers[thema]);
    const dir = direction(own.flatMap((t) => { const m = metrics.get(t.term); return m ? [{ richting: m.dagen90Jaar.richting, betrouwbaarheid: m.dagen90Jaar.betrouwbaarheid }] : []; }));
    if ('reden' in dir) geenSignaal.push({ thema, reden: dir.reden });
    else themas.push({ thema, ...dir, paginas: uniq(own.flatMap((t) => t.paginas)) });
  }

  // Seasonal waves: only for clusters that are a theme themselves (advies, schoenen) and have at least three years of
  // history. Brands and the general clusters are left out.
  const golven: SocialSignals['golven'] = [];
  for (const c of report.clusters) {
    const wave = c.seizoen.volgendeGolf;
    if (!wave || c.seizoen.jaren < MIN_SEASON_YEARS) continue;
    const thema: SocialTheme | null = c.id === 'advies' ? 'advies' : c.id === 'schoenen' ? 'schoenen' : null;
    if (!thema) continue;
    const pages = uniq(flat.filter(matchers[thema]).flatMap((t) => t.paginas));
    golven.push({ thema, maand: wave.maand, voorbereidenVanaf: wave.voorbereidenVanaf, voorbereidenTot: wave.voorbereidenTot, paginas: pages });
  }

  // Demand without a landing page: only terms from our own public keyword list, never a raw related query.
  const own = new Map(flat.map((t) => [t.term, t]));
  const ideeen: SocialSignals['ideeen'] = [];
  for (const s of report.signalen) {
    if (s.code !== 'geen-landingspagina' || !s.term || !reliable(s.betrouwbaarheid)) continue;
    const t = own.get(s.term.toLowerCase());
    if (!t || t.merk) continue;
    if (!ideeen.some((i) => i.onderwerp === t.term)) ideeen.push({ onderwerp: t.term, betrouwbaarheid: s.betrouwbaarheid });
  }

  return SocialSignals.parse({
    versie: 1,
    gemaakt: report.gemaakt,
    analyseMaand: report.analyseMaand,
    geldigTot: addDays(report.gemaakt.slice(0, 10), VALID_DAYS),
    bron: 'Google Trends (Nederland, relatieve index), maandelijkse analyse Markt & Trends. Alleen woorden en data, geen cijfers.',
    geenSignaal,
    themas,
    golven,
    ideeen,
    opmerking: 'Een richting is een mogelijke verklaring, geen bewezen oorzaak, en geen zoekvolume. Gebruik het alleen om te kiezen welke live pagina en welk moment; zet er nooit een trendclaim in een post.',
  });
}

export type PlannerHints =
  | { geldig: false; reden: string }
  | {
      geldig: true;
      analyseMaand: string;
      /** Themes whose search interest rises: a tie-break between equally suitable live pages. */
      voorkeurThemas: SocialTheme[];
      /** Live pages to prefer when filling free days, with the reason (for the quarter plan `focus` and the result line). */
      voorkeurPaginas: { pagina: string; thema: SocialTheme; reden: string }[];
      /** Waves whose preparation window includes a date in the next 14 days or has not started yet (within 6 weeks). */
      voorbereiding: { thema: SocialTheme; maand: string; voorbereidenVanaf: string; voorbereidenTot: string; nu: boolean; paginas: string[] }[];
      ideeen: string[];
      regels: string[];
    };

export const PLANNER_RULES = [
  'Het signaal kiest alleen welke live pagina en welk moment; het is nooit tekst in een post (geen trend, geen "populair", geen cijfer).',
  'Voorrang geldt alleen bij het vullen van lege dagen en in het kwartaalplan: de contentlijn, nieuwe pagina\'s en aangevinkte voorstellen gaan eerst.',
  'Ritme, zes-wekenregel, merkregels en het handboek blijven gelden; een dalende richting verandert niets.',
];

/** What the planner may do with the signals today, given the live pages. Pure; `today` is YYYY-MM-DD. */
export function plannerHints(input: unknown, today: string, livePages: readonly string[]): PlannerHints {
  const parsed = SocialSignals.safeParse(input);
  if (!parsed.success) return { geldig: false, reden: 'Het signaalbestand klopt niet met het schema; negeer het.' };
  const s = parsed.data;
  if (today > s.geldigTot) return { geldig: false, reden: `Het signaal (${s.analyseMaand}) is verlopen op ${s.geldigTot}; plan zonder marktsignaal.` };
  const live = new Set(livePages);
  const rising = s.themas.filter((t) => t.richting === 'stijgend');
  const voorkeurPaginas = rising.flatMap((t) => t.paginas.filter((p) => live.has(p)).map((pagina) => ({ pagina, thema: t.thema, reden: `zoekinteresse ${t.thema} stijgt (betrouwbaarheid ${t.betrouwbaarheid})` })));
  const horizon = addDays(today, 42);
  const voorbereiding = s.golven
    .filter((g) => g.voorbereidenTot >= today && g.voorbereidenVanaf <= horizon)
    .map((g) => ({ thema: g.thema, maand: g.maand, voorbereidenVanaf: g.voorbereidenVanaf, voorbereidenTot: g.voorbereidenTot, nu: g.voorbereidenVanaf <= today, paginas: g.paginas.filter((p) => live.has(p)) }))
    .filter((g) => g.paginas.length > 0);
  return { geldig: true, analyseMaand: s.analyseMaand, voorkeurThemas: rising.map((t) => t.thema), voorkeurPaginas, voorbereiding, ideeen: s.ideeen.map((i) => i.onderwerp), regels: PLANNER_RULES };
}
