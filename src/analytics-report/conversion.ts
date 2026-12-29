/**
 * Conversion report (read-only): turns weekly PostHog counts into a Dutch
 * report of where visitors drop off and what leads to a click to a shop (bol.com or PassaHockey).
 * Pure functions — the PostHog queries live in scripts/conversion-report.ts.
 *
 * PostHog runs cookieless on this site with a server-side hash that changes
 * every day. A visitor can therefore be followed within one day, not across
 * days: the funnel counts "visitor-days" (one visitor on one day), and a
 * visitor who comes back on three days counts three times.
 */

import { change, countOf, countRows, percent, rate, sum, table, type Count } from './counts';
import {
  brandPagesSection,
  siteSearchSection,
  siteSearchSignals,
  versusSection,
  type BrandPagesData,
  type SiteSearchData,
  type VersusData,
} from './siteSections';

export { countOf, rate, sum, type Count };

export type Period = { start: string; end: string };

export type ConversionData = {
  current: Period;
  previous: Period;
  /** Events per name ($pageview, retailer_click). */
  events: Count[];
  /**
   * Visitor-days per funnel step: `visitors` (any visit), `started`,
   * `route`, `completed`, `clicked` (got advice and then clicked to a shop
   * that same day) and `clickers` (clicked to a shop at all).
   */
  funnel: Count[];
  /** Visitor-days that answered each question (`question_answered`). */
  questions: Count[];
  /** `question_answered` visitors per "ROUTE|questionId" (sent when a screen is left with Volgende). */
  questionsByRoute: Count[];
  /** `advice_completed` visitors per route. */
  adviceByRoute: Count[];
  /** `advice_completed` per answerKey: `match` or the no-match reason. */
  adviceOutcomes: Count[];
  /** `advice_feedback_submitted` per answerKey (`helpful` / `not_helpful`). */
  feedback: Count[];
  clicksByPlacement: Count[];
  clicksByLinkType: Count[];
  /** `retailer_click` per shop (bol.com, PassaHockey). */
  clicksByRetailer: Count[];
  /** `retailer_click` per "brand productName". */
  clicksByProduct: Count[];
  /** `retailer_click` per page path. */
  clicksByPage: Count[];
  /** `retailer_click` inside a stickwijzer advice, per "role · plek N" (since 2026-11-11); clicks without a role have an empty key and are left out. */
  clicksByAdviceRole?: Count[];
  pageviewsByPage: Count[];
  /** Visitors (per day) per "utm:<source>" or referring domain ("$direct" when none). */
  visitorsByReferrer: Count[];
  /**
   * Visits (visitor-days) from an AI assistant per "source → landing path",
   * source and path of the visit's first pageview; one key per visit.
   * Undefined when PostHog could not answer.
   */
  aiLandingPages?: Count[];
  /**
   * Stickwijzer starts (`quiz_start`) per social source, from the session's entry
   * UTM (utm_medium=social, of video bij YouTube): the north star of the marketing machine
   * (docs/marketing/weekrapport.md). Undefined when PostHog could not answer.
   */
  socialStarts?: Count[];
  /** Shop clicks in social visits, per entry utm_source. */
  socialClicks?: Count[];
  /** Visitor-days that entered from social, per entry utm_source. */
  socialVisits?: Count[];
  /** Stickwijzer starts per week, all and from social. */
  socialWeeks?: WeekStarts[];
  /**
   * Per social campaign (the session's entry utm_campaign, utm_medium=social):
   * visits (visitor-days), stickwijzer starts, visits to a comparison page and
   * shop clicks. Feeds the content-line section of the Weekrapport
   * (docs/marketing/weekrapport.md). Undefined when PostHog could not answer.
   */
  socialCampaigns?: { visits: Count[]; starts: Count[]; compare: Count[]; clicks: Count[] };
  /** The search in the header (2026-11-24). Undefined when PostHog could not answer. */
  siteSearch?: SiteSearchData;
  /** The brand pages under /merken/<merk> (2026-11-23). Undefined when PostHog could not answer. */
  brandPages?: BrandPagesData;
  /** The series comparison pages under /vergelijk/<reeks> (2026-11-22). Undefined when PostHog could not answer. */
  versus?: VersusData;
  /** `home_block_click` per "block → target", plus `homepage_hero_cta_click` per "hero-knop type → destination". */
  homeBlocks: Count[];
  deadClicksByPage: Count[];
  /** `$dead_click` per "page · element": which element looks clickable but is not. */
  deadClicksByElement: Count[];
  rageClicksByPage: Count[];
  /** Events this week from other hosts than the live site (e.g. Netlify previews). */
  otherHostEvents: number;
};

/** Thresholds are low on purpose: the site is young and data is sparse. */
export const THRESHOLDS = {
  /** Below this many stickwijzer starts the signals are only a direction. */
  minStarts: 20,
  /** Relative drop in completion rate that is worth a signal. */
  completionDrop: 0.25,
  /** Minimum count at a step before its drop-off is reported. */
  minStepCount: 10,
  /** Share of completed advice without a match that is worth a signal. */
  noMatchShare: 0.15,
  minCompleted: 10,
  minFeedback: 5,
  deadClicks: 5,
  rageClicks: 3,
  /** Stick pages with at least this many views and no click to a shop. */
  stickPageViews: 30,
};

/**
 * A visit is our own social traffic when its entry link says utm_medium=social, or utm_medium=video on a
 * YouTube link: the /youtube channel link and the links under the videos carry `video` (next.config.ts,
 * docs/marketing/social-planner.md). One rule for every social query in the report.
 */
const SOCIAL_ENTRY = `(toString(session.$entry_utm_medium) = 'social' OR (toString(session.$entry_utm_medium) = 'video' AND lower(toString(session.$entry_utm_source)) IN ('youtube', 'yt')))`;

/** Weeks in the weekly series of stickwijzer starts (the graph in the Marketingstudio). */
export const START_WEEKS = 12;

/**
 * All stickwijzer starts and those from social per week (Monday, Amsterdam time), by the same rule as the
 * rest of the report. The graph in the Marketingstudio copies this table, so one rule covers every week.
 */
export function weeklyStartsQuery(since: string, visitorFilter: string): string {
  return `SELECT toString(toMonday(toTimeZone(timestamp, 'Europe/Amsterdam'))) AS week, count() AS total, countIf(${SOCIAL_ENTRY}) AS social
     FROM events WHERE event = 'quiz_start' AND timestamp >= toDateTime('${since}', 'Europe/Amsterdam') AND ${visitorFilter}
     GROUP BY week ORDER BY week LIMIT 100`;
}

export type WeekStarts = { monday: string; total: number; social: number; partial: boolean };

const WEEK = 7 * 86_400_000;

/** Every week from the first one with a start up to the week of `today`; a week without starts is a measured zero. */
export function fillWeeks(rows: readonly (readonly unknown[])[], today: string): WeekStarts[] {
  const found = new Map(rows.map((r) => [String(r[0]).slice(0, 10), { total: Number(r[1]) || 0, social: Number(r[2]) || 0 }]));
  const first = [...found.keys()].sort()[0];
  if (!first) return [];
  const out: WeekStarts[] = [];
  for (let t = Date.parse(`${first}T00:00:00Z`); t <= Date.parse(`${today}T00:00:00Z`); t += WEEK) {
    const monday = new Date(t).toISOString().slice(0, 10);
    out.push({ monday, ...(found.get(monday) ?? { total: 0, social: 0 }), partial: t + WEEK > Date.parse(`${today}T00:00:00Z`) });
  }
  return out;
}

/** ISO week label ("W53") of a Monday: the week belongs to the year of its Thursday. */
export function isoWeek(monday: string): string {
  const thursday = Date.parse(`${monday}T00:00:00Z`) + 3 * 86_400_000;
  const jan1 = Date.UTC(new Date(thursday).getUTCFullYear(), 0, 1);
  return `W${String(Math.floor((thursday - jan1) / WEEK) + 1).padStart(2, '0')}`;
}

/** `value` for a social visit, else '' (the reports leave the empty key out). */
export const socialEntrySql = (value: string) => `if(${SOCIAL_ENTRY}, ${value}, '')`;

/**
 * Short utm_source values the apps add themselves (Instagram tags its bio
 * link with `utm_source=ig`), mapped to the full network name.
 */
const UTM_SOURCE_ALIASES: Record<string, string> = {
  ig: 'instagram',
  fb: 'facebook',
  yt: 'youtube',
};

/**
 * Referring domains of AI assistants, exactly as PostHog stores them in
 * `$referring_domain` (the host of document.referrer). Exact matches only:
 * no keywords, so "openai-tips.nl" or "mychatgpt.example" never count.
 */
export const AI_REFERRER_DOMAINS: Readonly<Record<string, string>> = {
  'chatgpt.com': 'ChatGPT',
  'chat.openai.com': 'ChatGPT',
  'perplexity.ai': 'Perplexity',
  'www.perplexity.ai': 'Perplexity',
  'copilot.microsoft.com': 'Copilot',
  'gemini.google.com': 'Gemini',
  'claude.ai': 'Claude',
};

/**
 * utm_source values AI assistants put on their links themselves. Only the
 * documented one: ChatGPT adds `utm_source=chatgpt.com` (OpenAI, "Publishers
 * and developers FAQ"). The others are recognised by their referrer.
 */
export const AI_UTM_SOURCES: Readonly<Record<string, string>> = {
  'chatgpt.com': 'ChatGPT',
};

/** The AI assistant behind a referring domain or "utm:<source>", by exact value; null otherwise. */
export function aiAssistant(source: string): string | null {
  const s = source.trim().toLowerCase();
  if (s.startsWith('utm:')) return AI_UTM_SOURCES[s.slice(4)] ?? null;
  return AI_REFERRER_DOMAINS[s] ?? null;
}

/** Groups a referring domain (or "utm:<source>") into a channel a person recognises. */
export function sourceLabel(key: string): string {
  const k = key.toLowerCase();
  const ai = aiAssistant(k);
  if (ai) return `AI-assistent: ${ai}`;
  if (k.startsWith('utm:')) {
    const raw = k.slice(4);
    const source = UTM_SOURCE_ALIASES[raw] ?? raw;
    if (/tiktok|instagram|youtube|facebook|pinterest/.test(source)) return `Social: ${source}`;
    return `Campagne: ${source}`;
  }
  if (k === '' || k === '$direct') return 'Direct';
  if (k.includes('jouwhockeystick')) return 'Eigen site';
  if (/(^|\.)google\./.test(k)) return 'Google';
  if (/(^|\.)(bing|duckduckgo|ecosia|yahoo|brave)\./.test(k)) return 'Andere zoekmachine';
  if (/(^|\.)(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)\.|(^|\.)(t\.co|x\.com)$/.test(k)) {
    return `Social: ${k.replace(/^(www|m|l|lm)\./, '').split('.')[0]}`;
  }
  return `Andere site: ${k.replace(/^www\./, '')}`;
}

const addTo = (totals: Map<string, Count>, key: string, count: Count) => {
  const total = totals.get(key) ?? { key, now: 0, before: 0 };
  total.now += count.now;
  total.before += count.before;
  totals.set(key, total);
};
const byCount = (a: Count, b: Count) => b.now - a.now || b.before - a.before || a.key.localeCompare(b.key);

/**
 * AI visits per assistant and landing page ("ChatGPT → /kennis/…"). Input:
 * one count per visit (visitor-day), keyed "source → landing path", where the
 * source is the utm_source ("utm:…") or the referring domain of the visit's
 * first pageview (scripts/conversion-report.ts). Sources that are not an AI
 * assistant by exact value are left out. Each visit has one key, so adding
 * up never counts a visit twice.
 */
export function aiLandingRows(visits: readonly Count[]): Count[] {
  const totals = new Map<string, Count>();
  for (const count of visits) {
    const [source = '', path = ''] = count.key.split(' → ');
    const ai = aiAssistant(source);
    if (ai) addTo(totals, `${ai} → ${path || '/'}`, count);
  }
  return [...totals.values()].sort(byCount);
}

/**
 * "Waar bezoekers vandaan komen" with the AI rows taken from the visits
 * (first pageview of the day) instead of from every pageview: a ChatGPT
 * visitor's later pages still carry chatgpt.com as referrer, and the first
 * one carries utm_source=chatgpt.com, so per pageview the same visitor would
 * count under two keys. Without visit data the old per-pageview grouping stays.
 */
export function sourcesWithAiVisits(byReferrer: readonly Count[], aiVisits: readonly Count[] | undefined): Count[] {
  if (!aiVisits) return groupSources(byReferrer);
  const other = groupSources(byReferrer.filter((c) => !aiAssistant(c.key)));
  const totals = new Map<string, Count>();
  for (const row of aiLandingRows(aiVisits)) addTo(totals, `AI-assistent: ${row.key.split(' → ')[0]}`, row);
  return [...other, ...totals.values()].sort(byCount);
}

/** Stickwijzer starts per social source; the empty key is "not from social" and stays out. */
export function socialSection(starts: readonly Count[] | undefined, clicks?: readonly Count[], visits?: readonly Count[], weeks?: readonly WeekStarts[]): string[] {
  return [...socialStartLines(starts), '', socialTotalLine('Bezoeken uit social', visits), '', socialTotalLine('Winkelkliks uit social', clicks), '', ...socialWeekLines(weeks)];
}

/** One total over all social visits; a question PostHog could not answer is never 0. */
function socialTotalLine(label: string, counts: readonly Count[] | undefined): string {
  if (!counts) return `${label}: niet beschikbaar (PostHog kon dit deze week niet beantwoorden).`;
  const total = counts.filter((c) => c.key).reduce((a, c) => ({ now: a.now + c.now, before: a.before + c.before }), { now: 0, before: 0 });
  return `${label}: ${total.now} deze week, ${total.before} vorige week.`;
}

function socialWeekLines(weeks: readonly WeekStarts[] | undefined): string[] {
  if (!weeks) return ['Stickwijzer-starts per week: niet beschikbaar.'];
  if (!weeks.length) return ['Stickwijzer-starts per week: geen starts in de laatste weken.'];
  return [
    '**Stickwijzer-starts per week**',
    '',
    table(['Week', 'Alle starts', 'Uit social'], weeks.map((w) => [`${isoWeek(w.monday)}${w.partial ? ' (nog niet compleet)' : ''}`, String(w.total), String(w.social)])),
  ];
}

function socialStartLines(starts: readonly Count[] | undefined): string[] {
  if (!starts) return ['_PostHog kon dit deze week niet beantwoorden._'];
  const rows = starts.filter((c) => c.key);
  if (!rows.length) return ['_Geen stickwijzer-starts uit social deze week of vorige week._'];
  const total = rows.reduce((a, c) => ({ key: 'Totaal', now: a.now + c.now, before: a.before + c.before }), { key: 'Totaal', now: 0, before: 0 });
  return [
    table(['Bron', 'Deze week', 'Vorige week', 'Verschil'], countRows([...rows, total])),
    '',
    '_Per start van de stickwijzer, toegekend aan de bron waarmee het bezoek binnenkwam (utm_medium=social, of video bij YouTube). Dit is de noordster van de marketingmachine._',
  ];
}

/** Items whose campaign is their own id (YYYYMMDD-…) are grouped as one row: they have no campaign. */
const OWN_ID = /^\d{8}-/;

/** One row per social campaign; per-item ids together as "Losse posts". The empty key is "not from social". */
export function campaignSection(data: { visits: Count[]; starts: Count[]; compare: Count[]; clicks: Count[] } | undefined): string[] {
  if (!data) return ['_PostHog kon dit deze week niet beantwoorden._'];
  const label = (key: string) => (OWN_ID.test(key) ? 'Losse posts' : key);
  const rows = new Map<string, { visits: Count; starts: Count; compare: Count; clicks: Count }>();
  const zero = (key: string): Count => ({ key, now: 0, before: 0 });
  for (const kind of ['visits', 'starts', 'compare', 'clicks'] as const) {
    for (const c of data[kind]) {
      if (!c.key) continue;
      const key = label(c.key);
      const row = rows.get(key) ?? { visits: zero(key), starts: zero(key), compare: zero(key), clicks: zero(key) };
      row[kind] = { key, now: row[kind].now + c.now, before: row[kind].before + c.before };
      rows.set(key, row);
    }
  }
  if (!rows.size) return ['_Geen bezoeken uit social met een campagne deze week of vorige week._'];
  const both = (c: Count) => `${c.now} (${c.before})`;
  return [
    table(
      ['Campagne', 'Bezoeken', 'Stickwijzer-starts', 'Vergelijker', 'Winkelkliks'],
      [...rows.entries()].sort((a, b) => b[1].visits.now - a[1].visits.now).map(([key, r]) => [key, both(r.visits), both(r.starts), both(r.compare), both(r.clicks)]),
    ),
    '',
    '_Deze week, met vorige week tussen haakjes. Toegekend aan de campagne waarmee het bezoek binnenkwam (utm_medium=social, of video bij YouTube). Vergelijker = bezoeken aan /sticks of /zaalsticks. Organische zoekcijfers staan in het Search Console-rapport en worden niet aan social toegeschreven._',
  ];
}

function aiSection(visits: readonly Count[] | undefined): string[] {
  if (!visits) return ['PostHog kon deze vraag niet beantwoorden; zie de log van de workflow.'];
  const rows = aiLandingRows(visits);
  return [
    '_Een bezoek is één bezoeker op één dag (PostHog draait cookieloos en kent geen sessies). De landingspagina is de eerste pagina van dat bezoek, de bron de `utm_source` of verwijzende site van die eerste pagina, op exacte waarde (chatgpt.com, perplexity.ai, copilot.microsoft.com, gemini.google.com, claude.ai). Elk bezoek telt één keer. Kwam iemand die dag eerst via Google en later via ChatGPT, dan telt het als Google._',
    '',
    rows.length
      ? table(['Assistent → landingspagina', 'Deze week', 'Vorige week', 'Verschil'], countRows(rows))
      : 'Geen bezoeken via een AI-assistent in deze twee weken.',
  ];
}

/** Adds up the counts per channel, largest first. */
export function groupSources(counts: readonly Count[]): Count[] {
  const totals = new Map<string, Count>();
  for (const count of counts) {
    const key = sourceLabel(count.key);
    const total = totals.get(key) ?? { key, now: 0, before: 0 };
    total.now += count.now;
    total.before += count.before;
    totals.set(key, total);
  }
  return [...totals.values()].sort((a, b) => b.now - a.now || b.before - a.before);
}

const FUNNEL_STEPS = [
  { key: 'started', label: 'Stickwijzer gestart' },
  { key: 'route', label: 'Route gekozen' },
  { key: 'completed', label: 'Advies gekregen' },
  { key: 'clicked', label: 'Daarna doorgeklikt naar een winkel' },
] as const;

const NO_MATCH_LABELS: Record<string, string> = {
  match: 'Met passende stick',
  verification: 'Geen match: geen geverifieerde sticks',
  length: 'Geen match: lengte',
  availability: 'Geen match: beschikbaarheid',
  budget: 'Geen match: budget',
};

/** Clicks per advised stick role and place; nothing while no click carries a role yet. */
function adviceRoleSection(counts: Count[] | undefined): string[] {
  const rows = (counts ?? []).filter((c) => c.key !== '');
  if (rows.length === 0) return [];
  return [
    '### Per plek in het stickadvies',
    '',
    table(['Rol · plek', 'Deze week', 'Vorige week', 'Verschil'], countRows(rows)),
    '',
  ];
}

/**
 * Drop-off per question, in the order the stickwijzer asks them. Each step
 * is compared with the step before it; the first step with the stickwijzer
 * start. Steps with too few answers are left out of the "largest drop" pick.
 */
export function questionDropOff(
  data: Pick<ConversionData, 'funnel' | 'questions'>,
  stepOrder: string[],
): { questionId: string; now: number; fromPrevious: number | null }[] {
  let previous = countOf(data.funnel, 'started').now;
  return stepOrder.map((questionId) => {
    const now = countOf(data.questions, questionId).now;
    const fromPrevious = rate(now, previous);
    previous = now;
    return { questionId, now, fromPrevious };
  });
}

export function largestDropOff(
  steps: ReturnType<typeof questionDropOff>,
): { questionId: string; lost: number } | null {
  let worst: { questionId: string; lost: number } | null = null;
  for (const step of steps) {
    if (step.fromPrevious === null || step.now < THRESHOLDS.minStepCount) continue;
    const lost = 1 - step.fromPrevious;
    if (lost > 0 && (!worst || lost > worst.lost)) worst = { questionId: step.questionId, lost };
  }
  return worst;
}

/** Signals worth the owner's attention, most important first. */
export function signals(data: ConversionData, stepOrder: string[]): string[] {
  const found: string[] = [];
  const started = countOf(data.funnel, 'started');
  const completed = countOf(data.funnel, 'completed');

  const rateNow = rate(completed.now, started.now);
  const rateBefore = rate(completed.before, started.before);
  if (
    rateNow !== null &&
    rateBefore !== null &&
    started.now >= THRESHOLDS.minStarts &&
    rateBefore > 0 &&
    (rateBefore - rateNow) / rateBefore >= THRESHOLDS.completionDrop
  ) {
    found.push(
      `**Minder bezoekers maken de stickwijzer af:** ${percent(rateNow)} van wie start krijgt een advies, was ${percent(rateBefore)}.`,
    );
  }

  const worst = largestDropOff(questionDropOff(data, stepOrder));
  if (worst && worst.lost >= 0.2) {
    found.push(
      `**Grootste afhaakmoment:** bij \`${worst.questionId}\` haakt ${percent(worst.lost)} af ten opzichte van de stap ervoor.`,
    );
  }

  const outcomes = sum(data.adviceOutcomes);
  const noMatch = outcomes.now - countOf(data.adviceOutcomes, 'match').now;
  if (outcomes.now >= THRESHOLDS.minCompleted && noMatch / outcomes.now >= THRESHOLDS.noMatchShare) {
    const reasons = data.adviceOutcomes
      .filter((count) => count.key !== 'match' && count.now > 0)
      .sort((a, b) => b.now - a.now)
      .map((count) => `${NO_MATCH_LABELS[count.key] ?? count.key} (${count.now})`)
      .join(', ');
    found.push(
      `**Adviezen zonder passende stick:** ${percent(noMatch / outcomes.now)} (${noMatch} van ${outcomes.now}). ${reasons}. Mogelijk een gat in de catalogus.`,
    );
  }

  const helpful = countOf(data.feedback, 'helpful').now;
  const notHelpful = countOf(data.feedback, 'not_helpful').now;
  if (helpful + notHelpful >= THRESHOLDS.minFeedback && notHelpful > helpful) {
    found.push(`**Meer "niet nuttig" dan "nuttig"** bij het advies: ${notHelpful} tegen ${helpful}.`);
  }

  found.push(...siteSearchSignals(data.siteSearch));

  const search = countOf(data.clicksByLinkType, 'search').now;
  if (search > 0) {
    found.push(
      `**${search} klik(ken) naar een bol.com-zoekopdracht** in plaats van een productpagina. Alle sticks horen een directe link of "niet verkrijgbaar" te hebben.`,
    );
  }

  for (const page of data.deadClicksByPage.filter((count) => count.now >= THRESHOLDS.deadClicks)) {
    found.push(`**${page.now} dead clicks op \`${page.key}\`:** bezoekers klikken op iets wat niets doet.`);
  }
  for (const page of data.rageClicksByPage.filter((count) => count.now >= THRESHOLDS.rageClicks)) {
    found.push(`**${page.now} rage clicks op \`${page.key}\`:** herhaald snel klikken wijst op frustratie.`);
  }

  const clickedPages = new Set(data.clicksByPage.filter((count) => count.now > 0).map((count) => count.key));
  const quietStickPages = data.pageviewsByPage
    .filter(
      (count) =>
        // Product pages: kept by hand (/sticks) and imported (/aanbod, since 2026-10-23).
        (count.key.startsWith('/sticks/') || count.key.startsWith('/aanbod/')) &&
        count.now >= THRESHOLDS.stickPageViews &&
        !clickedPages.has(count.key),
    )
    .sort((a, b) => b.now - a.now)
    .slice(0, 5);
  for (const page of quietStickPages) {
    found.push(`**\`${page.key}\` is ${page.now} keer bekeken, zonder klik naar de winkel.**`);
  }

  return found;
}

/** One screen of a route, recognised by a required question that is always asked. */
export type ScreenStep = { title: string; questionId: string };

const ROUTE_NAMES: Record<string, string> = { START: 'Start', ONTWIKKEL: 'Ontwikkel', PRESTATIE: 'Prestatie' };

/**
 * Per route: how many visitors finished each screen, and the share of the
 * screen before. Shows where in a route people stop, not only which question.
 */
export function routeFunnel(
  data: Pick<ConversionData, 'questionsByRoute' | 'adviceByRoute'>,
  route: string,
  steps: readonly ScreenStep[],
): { title: string; now: number; fromPrevious: number | null }[] {
  const rows = [
    ...steps.map((step) => ({ title: step.title, now: countOf(data.questionsByRoute, `${route}|${step.questionId}`).now })),
    { title: 'Advies gekregen', now: countOf(data.adviceByRoute, route).now },
  ];
  return rows.map((row, index) => {
    const previous = index === 0 ? null : (rows[index - 1]?.now ?? 0);
    return { ...row, fromPrevious: previous ? row.now / previous : null };
  });
}

export function formatReport(
  data: ConversionData,
  stepOrder: string[],
  routeSteps: Record<string, readonly ScreenStep[]> = {},
): string {
  const visitors = countOf(data.funnel, 'visitors');
  const started = countOf(data.funnel, 'started');
  const clickers = countOf(data.funnel, 'clickers');
  const pageviews = countOf(data.events, '$pageview');
  const clicks = countOf(data.events, 'retailer_click');
  const lowData = started.now < THRESHOLDS.minStarts;
  const found = signals(data, stepOrder);

  const funnel = FUNNEL_STEPS.map((step, index) => {
    const count = countOf(data.funnel, step.key);
    return [
      step.label,
      String(count.now),
      percent(rate(count.now, index === 0 ? visitors.now : started.now)),
      String(count.before),
      change(count.now, count.before),
    ];
  });

  const steps = questionDropOff(data, stepOrder).map((step) => [
    `\`${step.questionId}\``,
    String(step.now),
    percent(step.fromPrevious),
  ]);

  const lines = [
    '# Conversie-rapport',
    '',
    `Periode: ${data.current.start} t/m ${data.current.end}, vergeleken met ${data.previous.start} t/m ${data.previous.end}. Bron: PostHog (EU), alleen jouwhockeystick.nl.`,
    '',
    '## Stand',
    '',
    table(
      ['', 'Deze week', 'Vorige week', 'Verschil'],
      [
        ['Bezoekers (per dag geteld)', String(visitors.now), String(visitors.before), change(visitors.now, visitors.before)],
        ['Paginaweergaven', String(pageviews.now), String(pageviews.before), change(pageviews.now, pageviews.before)],
        ['Stickwijzer gestart', String(started.now), String(started.before), change(started.now, started.before)],
        ['Bezoekers met een klik naar een winkel', String(clickers.now), String(clickers.before), change(clickers.now, clickers.before)],
        ['Kliks naar een winkel', String(clicks.now), String(clicks.before), change(clicks.now, clicks.before)],
        ['Doorklikratio (bezoekers)', percent(rate(clickers.now, visitors.now)), percent(rate(clickers.before, visitors.before)), ''],
      ],
    ),
    '',
    '## Signalen',
    '',
    ...(lowData
      ? [`_Weinig data (minder dan ${THRESHOLDS.minStarts} starts deze week): zie de signalen als richting, niet als conclusie._`, '']
      : []),
    found.length > 0 ? found.map((line) => `- ${line}`).join('\n') : 'Geen opvallende signalen.',
    '',
    '## Stickwijzer-trechter',
    '',
    'Per bezoeker per dag. Eerste regel: % van alle bezoekers; daarna: % van wie startte.',
    '',
    table(['Stap', 'Deze week', '%', 'Vorige week', 'Verschil'], funnel),
    '',
    '### Per vraag (verplichte vragen in alle routes)',
    '',
    table(['Vraag', 'Bezoekers', 't.o.v. vorige stap'], steps),
    '',
    ...Object.entries(routeSteps).flatMap(([route, routeStepList]) => {
      const funnel = routeFunnel(data, route, routeStepList);
      if ((funnel[0]?.now ?? 0) === 0) return [];
      return [
        `### Route ${ROUTE_NAMES[route] ?? route}: per scherm`,
        '',
        table(
          ['Scherm afgerond', 'Bezoekers', 't.o.v. vorig scherm'],
          funnel.map((row) => [row.title, String(row.now), percent(row.fromPrevious)]),
        ),
        '',
      ];
    }),
    '### Uitkomst van het advies',
    '',
    table(['Uitkomst', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.adviceOutcomes, (key) => NO_MATCH_LABELS[key] ?? key)),
    '',
    `Feedback: ${countOf(data.feedback, 'helpful').now} nuttig, ${countOf(data.feedback, 'not_helpful').now} niet nuttig.`,
    '',
    '## Kliks naar de winkels',
    '',
    '### Per winkel',
    '',
    table(['Winkel', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.clicksByRetailer)),
    '',
    '### Per plek',
    '',
    table(['Plek', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.clicksByPlacement)),
    '',
    '### Per stick (top 10)',
    '',
    table(['Stick', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.clicksByProduct)),
    '',
    '### Per pagina (top 10)',
    '',
    table(['Pagina', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.clicksByPage)),
    '',
    ...adviceRoleSection(data.clicksByAdviceRole),
    `Linktype: ${countOf(data.clicksByLinkType, 'product').now} naar een productpagina, ${countOf(data.clicksByLinkType, 'search').now} naar een zoekopdracht.`,
    '',
    '## Zoeken in de header',
    '',
    ...siteSearchSection(data.siteSearch, clicks),
    '',
    "## Merkpagina's",
    '',
    ...brandPagesSection(data.brandPages),
    '',
    "## Reekspagina's (vergelijken)",
    '',
    ...versusSection(data.versus),
    '',
    '## Meest bekeken pagina\'s (top 10)',
    '',
    table(['Pagina', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.pageviewsByPage)),
    '',
    '## Waar bezoekers vandaan komen',
    '',
    table(['Bron', 'Deze week', 'Vorige week', 'Verschil'], countRows(sourcesWithAiVisits(data.visitorsByReferrer, data.aiLandingPages))),
    '',
    '_Per bezoeker per dag. "Direct" is ook een link uit WhatsApp, e-mail of een app, en je eigen bezoeken: die geven geen bron mee._',
    '',
    '### Stickwijzer-starts uit social',
    '',
    ...socialSection(data.socialStarts, data.socialClicks, data.socialVisits, data.socialWeeks),
    '',
    '### Bezoeken uit social per campagne',
    '',
    ...campaignSection(data.socialCampaigns),
    '',
    '### Bezoeken uit AI-assistenten, per landingspagina',
    '',
    ...aiSection(data.aiLandingPages),
    '',
    '## Homepage-blokken',
    '',
    table(['Blok → doel', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.homeBlocks)),
    '',
    '## Frustratie',
    '',
    '### Dead clicks (klik op iets wat niets doet)',
    '',
    table(['Pagina', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.deadClicksByPage)),
    '',
    'Per element (pagina · element · tekst):',
    '',
    table(['Element', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.deadClicksByElement)),
    '',
    '### Rage clicks (herhaald snel klikken)',
    '',
    table(['Pagina', 'Deze week', 'Vorige week', 'Verschil'], countRows(data.rageClicksByPage)),
    '',
    '---',
    '',
    '_PostHog draait cookieloos: een bezoeker is binnen één dag te volgen, niet over meerdere dagen. Wie op drie dagen komt, telt drie keer. Netlify-previews tellen niet mee. Automatische browsers (geen of UTC-tijdzone, scherm van 800 bij 600, of een venster veel breder dan het scherm) en bezoek van buiten Europa ook niet; slimmere bots wel. Waar precies geklikt wordt, zie je in de heatmaps in PostHog._',
  ];

  if (data.otherHostEvents > 0) {
    lines.push(
      '',
      `_Niet meegeteld: ${data.otherHostEvents} events van andere adressen dan jouwhockeystick.nl (bijv. Netlify-previews)._`,
    );
  }

  return lines.join('\n');
}
