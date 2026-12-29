/**
 * Customer, SEO and management intelligence (opdracht 04): the reusable definitions and HogQL queries behind
 * the Intelligence Center. Nothing here runs by itself and nothing here sends data: the queries are built as
 * text and run by a report script or pasted into PostHog. One place, so a number has one definition.
 *
 * Rules every query follows (docs/audits/posthog-2027-phase04-handover.md):
 * - one WHERE for numerator and denominator: the same period, the same live-site and visitor filter;
 * - a session is the unit; steps are read in order inside one session and one Amsterdam day (cookieless
 *   measuring links nothing across days);
 * - no free text, no body height, no full URL: only `$pathname` and public product facts;
 * - a missing value stays missing: a column is a count of events that happened, never a guess.
 */
import { AI_REFERRER_DOMAINS, AI_UTM_SOURCES } from '../analytics-report/conversion';
import { LIVE_HOSTS, LIVE_VISITORS } from '../analytics-report/hogql';
import { placementComponent, placementComponentSql } from '../analytics-report/placements';
import { TRAFFIC_SEGMENT } from '../analytics-report/visitorFilter';

const TZ = 'Europe/Amsterdam';

/**
 * The first full Amsterdam day with `retailer_impression`. Opdracht 03 (#391) was merged on 2026-12-06 at
 * 20:58 UTC; the first daily build after that (04:03 UTC on 2026-12-07) brings it live, so 2026-12-07 is a
 * partial day and 2026-12-08 the first full one. [AANNAME: confirm with query Q10 and the go-live in the handover of opdracht 03.]
 */
export const IMPRESSIONS_SINCE_DEFAULT = '2026-12-08';

/* ------------------------------------------------------------------ interpretation (owner, 2026-12-06) */

export type Level = 'indicatief' | 'voorlopig inzicht' | 'beter onderbouwd inzicht';

/**
 * How far a shop measure can be read. Under 100 impressions or under 10 clicks: indicative; from 100 and 10:
 * preliminary; from 500 and 30: better founded. A reading rule, not a significance test. Small numbers are
 * never hidden.
 */
export function interpretationLevel(impressions: number, clicks: number): Level {
  if (impressions >= 500 && clicks >= 30) return 'beter onderbouwd inzicht';
  if (impressions >= 100 && clicks >= 10) return 'voorlopig inzicht';
  return 'indicatief';
}

/** The same rule as a HogQL expression over two aggregate expressions. */
export const interpretationSql = (impressions: string, clicks: string) =>
  `multiIf(${impressions} >= 500 AND ${clicks} >= 30, '3 beter onderbouwd', ${impressions} >= 100 AND ${clicks} >= 10, '2 voorlopig inzicht', '1 indicatief')`;

/* ------------------------------------------------------------------ traffic channels */

export const CHANNELS = ['google', 'bing', 'other_search', 'social', 'ai_referral', 'ai_agent', 'campaign', 'own_site', 'other_site', 'direct_unknown'] as const;
export type Channel = (typeof CHANNELS)[number];

// RE2 patterns without backslashes, valid as a JavaScript RegExp and in HogQL `match()`.
const GOOGLE = '(^|[.])google[.]';
const BING = '(^|[.])bing[.]';
const OTHER_SEARCH = '(^|[.])(duckduckgo|ecosia|yahoo|brave)[.]';
const SOCIAL = '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$';
const SOCIAL_UTM = 'tiktok|instagram|youtube|facebook|pinterest|^ig$|^fb$|^yt$';

/**
 * The channel of a visit from the source of its first page view: `utm:<source>` when the link carried a
 * utm_source, else the referring domain, else `$direct`. `trafficGroup` 'ai_agent' wins: an AI assistant that
 * fetches a page itself is not a visitor who clicked a link from an assistant (`ai_referral`). Direct and unknown
 * are one channel because "no referrer" cannot tell the two apart (privacy settings, apps, bots).
 */
export function trafficChannel(source: string, trafficGroup?: string): Channel {
  if (trafficGroup === 'ai_agent') return 'ai_agent';
  const s = source.trim().toLowerCase();
  if (s === '' || s === '$direct') return 'direct_unknown';
  if (s.startsWith('utm:') ? s.slice(4) in AI_UTM_SOURCES : s in AI_REFERRER_DOMAINS) return 'ai_referral';
  if (s.startsWith('utm:')) return new RegExp(SOCIAL_UTM).test(s.slice(4)) ? 'social' : 'campaign';
  if (s.includes('jouwhockeystick')) return 'own_site';
  if (new RegExp(GOOGLE).test(s)) return 'google';
  if (new RegExp(BING).test(s)) return 'bing';
  if (new RegExp(OTHER_SEARCH).test(s)) return 'other_search';
  if (new RegExp(SOCIAL).test(s)) return 'social';
  return 'other_site';
}

const list = (values: readonly string[]) => values.map((v) => `'${v}'`).join(', ');
const SID = `toString(properties.$session_id)`;
const PATH = `coalesce(toString(properties.$pathname), '')`;
/** The source of an event, as in src/kpi/data.ts `landingQuery`. */
export const SOURCE = `if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct'))`;

/** The channel as a HogQL expression over a source expression; the same rules as `trafficChannel`. */
export function channelSql(source = 'src'): string {
  const s = `lower(${source})`;
  const aiUtm = Object.keys(AI_UTM_SOURCES).map((k) => `'utm:${k}'`);
  const aiReferrers = Object.keys(AI_REFERRER_DOMAINS).map((k) => `'${k}'`);
  return `multiIf(${s} IN ('', '$direct'), 'direct_unknown', ${s} IN (${[...aiUtm, ...aiReferrers].join(', ')}), 'ai_referral', startsWith(${s}, 'utm:'), if(match(substring(${s}, 5, 200), '${SOCIAL_UTM}'), 'social', 'campaign'), position(${s}, 'jouwhockeystick') > 0, 'own_site', match(${s}, '${GOOGLE}'), 'google', match(${s}, '${BING}'), 'bing', match(${s}, '${OTHER_SEARCH}'), 'other_search', match(${s}, '${SOCIAL}'), 'social', 'other_site')`;
}

/**
 * The AI platform behind a source, as a HogQL expression over a source expression ('' when the source is no AI
 * assistant): the same exact domains and utm values as `trafficChannel`. A referral shows that a visitor clicked a link
 * from that assistant; it proves no citation in an answer.
 */
export function aiPlatformSql(source = 'src'): string {
  const s = `lower(${source})`;
  const platforms = new Map<string, string[]>();
  for (const [domain, name] of Object.entries(AI_REFERRER_DOMAINS)) platforms.set(name, [...(platforms.get(name) ?? []), `'${domain}'`]);
  for (const [value, name] of Object.entries(AI_UTM_SOURCES)) platforms.set(name, [...(platforms.get(name) ?? []), `'utm:${value}'`]);
  return `multiIf(${[...platforms].map(([name, values]) => `${s} IN (${values.join(', ')}), '${name}'`).join(', ')}, '')`;
}

/* ------------------------------------------------------------------ building blocks */

const at = (date: string) => `toDateTime('${date} 00:00:00', '${TZ}')`;
const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** Amsterdam days, both ends included. */
const between = (start: string, end: string) => `timestamp >= ${at(start)} AND timestamp < ${at(nextDay(end))}`;
const day = (expr: string) => `toDate(toTimeZone(${expr}, '${TZ}'))`;
const prop = (name: string) => `coalesce(toString(properties.${name}), '')`;
const has = (name: string) => `JSONHas(toString(properties), '${name}')`;
const quote = (v: string) => v.replace(/'/g, "''");

/**
 * A condition on one event, written once and compiled twice: to HogQL (`sql`) and to a function on an
 * event in memory (`matches`). The second exists so the order rules of the funnels can be tested with
 * concrete event series, without a PostHog; the two readings are written side by side and must be changed together.
 * A property that is absent is never read as 0 or false: it makes a numeric condition false.
 */
export type Cond =
  | { event: string | readonly string[] }
  | { all: readonly Cond[] }
  | { any: readonly Cond[] }
  | { prop: string; in: readonly string[]; missing?: string }
  | { prop: string; notIn: readonly string[] }
  | { num: string; gt?: number; eq?: number }
  | { sum: readonly string[]; gt: number }
  | { path: { in?: readonly string[]; match?: string } }
  | { component: readonly string[] }
  | { contains: string; of: string };

export type SessionEvent = { t: number; name: string; props?: Record<string, unknown> };

const COMPONENT = placementComponentSql();
const str = (e: SessionEvent, name: string) => (e.props?.[name] === undefined || e.props[name] === null ? '' : String(e.props[name]));
const numOf = (e: SessionEvent, name: string): number | null => {
  const v = e.props?.[name];
  return typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null;
};
const asList = (v: string | readonly string[]) => (typeof v === 'string' ? [v] : v);

export function sql(c: Cond): string {
  if ('event' in c) {
    const names = asList(c.event);
    return names.length === 1 ? `event = '${names[0]}'` : `event IN (${list(names)})`;
  }
  if ('all' in c) return `(${c.all.map(sql).join(' AND ')})`;
  if ('any' in c) return `(${c.any.map(sql).join(' OR ')})`;
  if ('in' in c) return `coalesce(toString(properties.${c.prop}), '${quote(c.missing ?? '')}') IN (${list(c.in)})`;
  if ('notIn' in c) return `${prop(c.prop)} NOT IN (${list(c.notIn)})`;
  if ('num' in c) return `(${has(c.num)} AND toFloat(properties.${c.num}) ${c.eq !== undefined ? `= ${c.eq}` : `> ${c.gt ?? 0}`})`;
  if ('sum' in c) return `(${c.sum.map((n) => `coalesce(toFloat(properties.${n}), 0)`).join(' + ')}) > ${c.gt}`;
  if ('path' in c) {
    const parts: string[] = [];
    if (c.path.in) parts.push(`${PATH} IN (${list(c.path.in)})`);
    if (c.path.match) parts.push(`match(${PATH}, '${c.path.match}')`);
    return `(${parts.join(' OR ')})`;
  }
  if ('component' in c) return `${COMPONENT} IN (${list(c.component)})`;
  return `position(${prop(c.of)}, '${quote(c.contains)}') > 0`;
}

export function matches(c: Cond, e: SessionEvent): boolean {
  if ('event' in c) return asList(c.event).includes(e.name);
  if ('all' in c) return c.all.every((x) => matches(x, e));
  if ('any' in c) return c.any.some((x) => matches(x, e));
  if ('in' in c) return c.in.includes(str(e, c.prop) === '' ? (c.missing ?? '') : str(e, c.prop));
  if ('notIn' in c) return !c.notIn.includes(str(e, c.prop));
  if ('num' in c) {
    const v = numOf(e, c.num);
    return v !== null && (c.eq !== undefined ? v === c.eq : v > (c.gt ?? 0));
  }
  if ('sum' in c) return c.sum.reduce((total, n) => total + (numOf(e, n) ?? 0), 0) > c.gt;
  if ('path' in c) {
    const path = str(e, '$pathname');
    return Boolean(c.path.in?.includes(path)) || (c.path.match !== undefined && new RegExp(c.path.match).test(path));
  }
  if ('component' in c) return c.component.includes(placementComponent(str(e, 'placement') || null, str(e, 'linkType') || null));
  return str(e, c.of).includes(c.contains);
}

const eventsOf = (c: Cond): string[] => {
  if ('event' in c) return [...asList(c.event)];
  if ('all' in c) return c.all.flatMap(eventsOf);
  if ('any' in c) return c.any.flatMap(eventsOf);
  return [];
};

const pageview = (...rest: Cond[]): Cond => ({ all: [{ event: '$pageview' }, ...rest] });
const STICK_PAGE: Cond = { path: { match: '^/sticks/[^/]+$' } };
const SHOE_PAGE: Cond = { all: [{ path: { match: '^/hockeyschoenen/[^/]+$' } }, { prop: '$pathname', notIn: ['/hockeyschoenen/wijzer'] }] };
const PRODUCT_PAGE: Cond = { any: [STICK_PAGE, SHOE_PAGE] };
const CATALOG_PAGE: Cond = { path: { in: ['/sticks', '/zaalsticks', '/hockeyschoenen'], match: '^/hockeyschoenen/merk/[^/]+$|^/merken/[^/]+$' } };
const ARTICLE_PAGE: Cond = { path: { match: '^/(kennis|blog)/[^/]+$' } };
const VIEWPORT: Cond = { all: [{ event: 'retailer_impression' }, { prop: 'trigger', in: ['visible'] }] };
const CLICK: Cond = { event: 'retailer_click' };
const QUIZ = (kind: 'stick' | 'schoen'): Cond => ({ prop: 'quiz', in: [kind], missing: kind === 'stick' ? 'stick' : '' });

/**
 * `trigger: visible` is the definition of opdracht 03: at least half of the button on screen for at least
 * 500 ms with the page in the foreground (`VISIBLE_RATIO` and `VISIBLE_MS` in src/lib/analytics/impressions.ts).
 */
const VIEWPORT_IMPRESSION = sql(VIEWPORT);
const SHOP_CLICK = sql(CLICK);

/* ------------------------------------------------------------------ the seven funnels */

export type FunnelStep = {
  key: string;
  label: string;
  kind: 'required' | 'optional';
  cond: Cond;
  /** 'event': the step is an event of the visitor. 'association': it follows in time but is not proof of cause. */
  evidence: 'event' | 'association';
  /** False for a property of an earlier step (a completion with a recommendation): it describes the outcome and is never an intermediate step before a click. */
  intermediate: boolean;
};
export type Funnel = {
  id: string;
  name: string;
  /** What puts a session in the funnel; its first such event is the reference moment. */
  entry: Cond;
  entryIsPageview: boolean;
  steps: FunnelStep[];
  /** A shop click in the entry's own context: straight from a card, inside the advice, from the article. */
  direct: Cond;
  note: string;
};

const step = (key: string, label: string, kind: FunnelStep['kind'], cond: Cond, evidence: FunnelStep['evidence'] = 'event', intermediate = true): FunnelStep => ({ key, label, kind, cond, evidence, intermediate });
const SEEN_BLOCK = step('winkelblok', 'Aanbodblok in beeld', 'optional', { event: 'offer_block_view' });
const SEEN_BUTTON = step('vertoning', 'Winkelknop gezien (viewport)', 'optional', VIEWPORT);
const wijzerSteps = (kind: 'stick' | 'schoen', placement: string, product: string): FunnelStep[] => [
  step('start', 'Eerste vraag beantwoord (quiz_start)', 'required', { all: [{ event: 'quiz_start' }, QUIZ(kind)] }),
  step('afgerond', 'Advies afgerond (quiz_complete)', 'required', { all: [{ event: 'quiz_complete' }, QUIZ(kind)] }),
  step('aanbeveling', 'Afronding met minstens een aanbeveling', 'optional', { all: [{ event: 'quiz_complete' }, QUIZ(kind), { prop: 'hasRecommendation', in: ['true'] }] }, 'event', false),
  step('productklik', product, 'optional', { all: [{ event: 'product_card_click' }, { prop: 'page', in: [`${kind === 'stick' ? 'stick' : 'schoen'}wijzer`] }] }),
  step('winkelblok', 'Aanbodblok in beeld', 'optional', { all: [{ event: 'offer_block_view' }, { prop: 'placement', in: [placement] }] }),
  step('vertoning', 'Winkelknop gezien (viewport)', 'optional', { all: [VIEWPORT, { prop: 'placement', in: [placement] }] }),
];

export const FUNNELS: readonly Funnel[] = [
  {
    id: 'F1', name: 'Productcatalogus naar winkelklik', entry: pageview(CATALOG_PAGE), entryIsPageview: true,
    steps: [
      step('kaartklik', 'Kaartklik naar een productpagina', 'optional', { all: [{ event: ['product_card_click', 'brand_stick_click'] }, { prop: 'page', notIn: ['stickwijzer', 'schoenwijzer'] }] }),
      step('productpagina', 'Productpagina bekeken', 'optional', pageview(PRODUCT_PAGE)),
      SEEN_BLOCK, SEEN_BUTTON,
    ],
    direct: { all: [CLICK, { component: ['card_chips'] }] },
    note: 'Een winkelklik op de kaart zelf slaat de productpagina over; dat is geen uitval.',
  },
  {
    id: 'F2', name: 'Stickwijzer naar winkelklik', entry: pageview({ path: { in: ['/stickwijzer'] } }), entryIsPageview: true,
    steps: wijzerSteps('stick', 'stickwijzer', 'Productpagina geopend vanuit het advies'),
    direct: { all: [CLICK, { prop: 'placement', in: ['stickwijzer'] }] },
    note: 'De strikte keten is: bezoek, start, afgerond, klik. Een advies zonder match eindigt zonder klik; dat is een uitkomst, geen meetfout.',
  },
  {
    id: 'F3', name: 'Schoenwijzer naar winkelklik', entry: pageview({ path: { in: ['/hockeyschoenen/wijzer'] } }), entryIsPageview: true,
    steps: wijzerSteps('schoen', 'schoenwijzer', 'Modelpagina geopend vanuit het advies'),
    direct: { all: [CLICK, { prop: 'placement', in: ['schoenwijzer'] }] },
    note: 'Een keeper krijgt twee vragen en geen modelkeuze. Vraag 7 (pasproblemen) blijft in de browser en staat niet in de meting.',
  },
  {
    id: 'F4', name: 'Kennisartikel naar commerciele actie', entry: pageview(ARTICLE_PAGE), entryIsPageview: true,
    steps: [
      step('productklik', 'Link naar een product of lijst', 'optional', { event: ['knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click'] }),
      step('productpagina', 'Productpagina bekeken', 'optional', pageview(PRODUCT_PAGE)),
      SEEN_BLOCK, SEEN_BUTTON,
    ],
    direct: { all: [CLICK, { prop: 'page', in: ['kennis', 'blog'] }] },
    note: 'Ondersteunde bijdragen (artikel eerder in de sessie, klik later) overlappen met andere funnels en zijn niet optelbaar. Landingspaginaconversie: de sessie begon op het artikel.',
  },
  {
    id: 'F5', name: 'Lengtehulp naar productaanbod en winkelklik', entry: { event: ['length_table_click', 'length_calculator_used'] }, entryIsPageview: false,
    steps: [
      step('doorklik', 'Klik naar de sticks in die lengte (tabel of rekenhulp)', 'optional', { event: ['length_table_click', 'length_calculator_product_click'] }),
      step('lijst_lengte', 'Daarna een lijst met lengtefilter en minstens een stick (verband in tijd, geen bewijs van oorzaak)', 'optional',
        { all: [{ event: 'filtered_product_view' }, { contains: 'lengte', of: 'filterTypes' }, { num: 'resultCount', gt: 0 }] }, 'association'),
      step('lijst_leeg', 'Daarna een lijst met lengtefilter zonder resultaat (verband in tijd)', 'optional',
        { all: [{ event: 'filtered_product_view' }, { contains: 'lengte', of: 'filterTypes' }, { num: 'resultCount', eq: 0 }] }, 'association'),
      SEEN_BLOCK, SEEN_BUTTON,
    ],
    direct: { all: [CLICK, { component: ['card_chips'] }] },
    note: 'Een gefilterde lijst na de lengtehulp is een verband in tijd: de bezoeker kan die lijst elders hebben gevonden. Er is geen verplichte stap en geen lichaamslengte in de meting.',
  },
  {
    id: 'F6', name: 'Interne zoekfunctie naar commerciele actie', entry: { event: ['search', 'search_results'] }, entryIsPageview: false,
    steps: [
      step('resultaat', 'Zoekactie met resultaat', 'required', { any: [{ all: [{ event: 'search' }, { num: 'resultsCount', gt: 0 }] }, { all: [{ event: 'search_results' }, { sum: ['sticks', 'shoes'], gt: 0 }] }] }),
      step('gekozen', 'Resultaat gekozen', 'optional', { any: [{ event: 'select_search_result' }, { all: [{ event: 'product_card_click' }, { prop: 'page', in: ['zoeken'] }] }] }),
      SEEN_BLOCK, SEEN_BUTTON,
    ],
    direct: { all: [CLICK, { prop: 'fromSearch', in: ['true'] }] },
    note: 'De zoekactie zelf kan het resultaat dragen: de stap "resultaat" mag dezelfde gebeurtenis (of dezelfde tijdstempel) zijn als de instap. Een zoekactie zonder resultaat (search_no_results) staat in Q08.',
  },
  {
    id: 'F7', name: 'Productpagina naar winkelklik', entry: pageview(PRODUCT_PAGE), entryIsPageview: true,
    steps: [
      step('winkelblok', 'Aanbodblok in beeld', 'optional', { all: [{ event: 'offer_block_view' }, { prop: 'placement', in: ['productpagina', 'compare_table', 'schoenpagina'] }] }),
      step('vertoning', 'Winkelknop gezien (viewport)', 'optional', { all: [VIEWPORT, { component: ['compare_table', 'schoenpagina'] }] }),
    ],
    direct: { all: [CLICK, { component: ['compare_table', 'schoenpagina'] }] },
    note: 'Een productpagina zonder prijs of met een enkele winkel kan geen vergelijking tonen; lees dat naast de conversie (`offerCount` op `retailer_click`).',
  },
];

/**
 * Two readings of one funnel, never mixed (opdracht 04, review):
 *
 * 1. REACHED after entry (`reached`): the step happened at the entry moment or later in the same session.
 *    An activity count. It says nothing about the order of the steps among themselves.
 * 2. STRICT CHRONOLOGICAL conversion: the entry, then every REQUIRED step in the order of the list, then a
 *    shop click. Each step is the earliest occurrence at or after the previous one (greedy, which finds a chain
 *    whenever one exists). Several starts or completions in one session therefore never break a chain that
 *    exists; a completion before the start does not count as one. The click must come at or after the last required step.
 *    An OPTIONAL step is an intermediate step (`beforeClick`) only when it lies between the entry and that first
 *    qualifying click; an optional step after the click does not explain the click. A click without any optional
 *    step still converts (`clickWithoutIntermediate`): that is a direct click, not a drop-out.
 *
 * Ties: events with the same timestamp count as in order (>=). The order of equal timestamps is not known, and
 * a search that carries its own result, or an impression sent in the same millisecond as its click, must not break the funnel.
 * A PostHog session lasts at most 24 hours, so "same session" is also "same day" in practice.
 */
export type FunnelResult = {
  entered: boolean;
  reached: Record<string, boolean>;
  chainComplete: boolean;
  converted: boolean;
  direct: boolean;
  clickWithoutChain: boolean;
  beforeClick: Record<string, boolean>;
  clickWithoutIntermediate: boolean;
  landing: boolean;
};

export function evaluateFunnel(funnel: Funnel, session: readonly SessionEvent[]): FunnelResult {
  const ordered = [...session].sort((a, b) => a.t - b.t);
  const first = (cond: Cond, from: number) => ordered.find((e) => e.t >= from && matches(cond, e))?.t;
  const entryTime = ordered.find((e) => matches(funnel.entry, e))?.t;
  const none: FunnelResult = { entered: false, reached: {}, chainComplete: false, converted: false, direct: false, clickWithoutChain: false, beforeClick: {}, clickWithoutIntermediate: false, landing: false };
  if (entryTime === undefined) return none;
  const reached = Object.fromEntries(funnel.steps.map((s) => [s.key, first(s.cond, entryTime) !== undefined]));
  let chainTime: number | undefined = entryTime;
  for (const s of funnel.steps.filter((x) => x.kind === 'required')) {
    chainTime = first(s.cond, chainTime);
    if (chainTime === undefined) break;
  }
  const chainComplete = chainTime !== undefined;
  const clickTime = chainComplete ? first(CLICK, chainTime!) : undefined;
  const converted = clickTime !== undefined;
  const optional = funnel.steps.filter((s) => s.kind === 'optional');
  const beforeClick = Object.fromEntries(
    optional.map((s) => [s.key, converted && ordered.some((e) => e.t >= entryTime && e.t <= clickTime! && matches(s.cond, e))]),
  );
  const firstPageview = ordered.find((e) => e.name === '$pageview')?.t;
  return {
    entered: true,
    reached,
    chainComplete,
    converted,
    direct: chainComplete && first(funnel.direct, chainTime!) !== undefined,
    clickWithoutChain: !chainComplete && first(CLICK, entryTime) !== undefined,
    beforeClick,
    clickWithoutIntermediate: converted && !optional.some((s) => s.intermediate && beforeClick[s.key]),
    landing: funnel.entryIsPageview && firstPageview === entryTime,
  };
}

/**
 * The funnel as one HogQL query, in levels so that no step needs the result of an aggregate inside another
 * aggregate: (1) per session the entry moment and the list of moments per step (`groupArrayIf`), (2) one level
 * per required step that takes the earliest moment at or after the previous one, (3) the first qualifying click, (4) the counts.
 * Reads exactly like `evaluateFunnel`. NOT yet run against PostHog: the array functions and `groupArrayIf` are
 * standard ClickHouse and are expected to work in HogQL, but that is unverified.
 */
export function funnelQuery(funnel: Funnel, start: string, end: string): string {
  const names = new Set<string>(['$pageview', 'retailer_click', ...eventsOf(funnel.entry), ...eventsOf(funnel.direct), ...funnel.steps.flatMap((s) => eventsOf(s.cond))]);
  const stepKeys = funnel.steps.map((s) => s.key);
  const base = [
    `${SID} AS sid`,
    `minIf(timestamp, ${sql(funnel.entry)}) AS e`,
    `minIf(timestamp, event = '$pageview') AS first_pv`,
    ...funnel.steps.map((s) => `groupArrayIf(timestamp, ${sql(s.cond)}) AS a_${s.key}`),
    `groupArrayIf(timestamp, ${SHOP_CLICK}) AS a_click`,
    `groupArrayIf(timestamp, ${sql(funnel.direct)}) AS a_direct`,
  ];
  let cols = ['sid', 'e', 'first_pv', ...stepKeys.map((k) => `a_${k}`), 'a_click', 'a_direct'];
  let query = `SELECT ${base.join(',\n    ')}
  FROM events
  WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN (${list([...names])}) AND ${SID} != ''
  GROUP BY sid HAVING countIf(${sql(funnel.entry)}) > 0`;
  const stage = (adds: [string, string][]) => {
    query = `SELECT ${cols.join(', ')}, ${adds.map(([x, a]) => `${x} AS ${a}`).join(', ')}\n  FROM (\n${query}\n  )`;
    cols = [...cols, ...adds.map(([, a]) => a)];
  };
  let prevT = 'e';
  let prevOk = '1';
  for (const s of funnel.steps.filter((x) => x.kind === 'required')) {
    const found = `arrayFilter(x -> x >= ${prevT}, a_${s.key})`;
    stage([[`arrayMin(${found})`, `t_${s.key}`], [`(${prevOk} AND length(${found}) > 0)`, `ok_${s.key}`]]);
    prevT = `t_${s.key}`;
    prevOk = `ok_${s.key}`;
  }
  stage([[prevOk, 'chain_ok'], [prevT, 'chain_t']]);
  const clicks = 'arrayFilter(x -> x >= chain_t, a_click)';
  stage([[`(chain_ok AND length(${clicks}) > 0)`, 'converted'], [`arrayMin(${clicks})`, 'click_t']]);
  const optional = funnel.steps.filter((s) => s.kind === 'optional');
  const before = (k: string) => `arrayExists(x -> x >= e AND x <= click_t, a_${k})`;
  const anyBefore = optional.filter((s) => s.intermediate).map((s) => before(s.key)).join(' OR ') || '0';
  const counts = [
    'count() AS sessies_instap',
    ...funnel.steps.map((s) => `countIf(arrayExists(x -> x >= e, a_${s.key})) AS bereikt_${s.key}`),
    'countIf(chain_ok) AS keten_compleet',
    'countIf(converted) AS conversie_klik',
    'countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct',
    ...optional.map((s) => `countIf(converted AND ${before(s.key)}) AS voor_klik_${s.key}`),
    `countIf(converted AND NOT (${anyBefore})) AS klik_zonder_tussenstap`,
    `countIf(converted AND (${anyBefore})) AS klik_met_tussenstap`,
    'countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten',
    'countIf(NOT converted) AS zonder_conversie',
    ...(funnel.entryIsPageview ? ['countIf(e = first_pv) AS landing_sessies', 'countIf(e = first_pv AND converted) AS landing_conversie'] : []),
  ].join(',\n  ');
  return `-- ${funnel.id} ${funnel.name}\nSELECT ${counts}\nFROM (\n${query}\n)`;
}

/* ------------------------------------------------------------------ the other analyses */

export type IntelligenceQuery = { id: string; title: string; question: string; caveat: string; build: (start: string, end: string, since?: string) => string };

const sessionFilter = (start: string, end: string, names: readonly string[]) =>
  `WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN (${list(names)}) AND ${SID} != ''`;

/** Q01: per landing page and channel, the whole commercial path of the session, first page view and original source. */
export function landingQuery(start: string, end: string, since = IMPRESSIONS_SINCE_DEFAULT): string {
  const names = ['$pageview', 'product_card_click', 'brand_stick_click', 'catalog_filter', 'shoe_filter', 'quiz_start', 'quiz_complete', 'offer_block_view', 'retailer_impression', 'retailer_click'];
  return `-- Q01 Landingspagina, kanaal en commerciele sessieconversie
SELECT landing, ${channelSql('src')} AS kanaal, count() AS sessies,
  countIf(product > 0) AS met_productinteresse, countIf(filter > 0) AS met_filterkeuze, countIf(wijzer > 0) AS met_adviesstart,
  countIf(blok > 0) AS met_winkelblok,
  countIf(d >= toDate('${since}')) AS sessies_sinds_vertoningen, countIf(d >= toDate('${since}') AND vertoning > 0) AS met_winkelvertoning,
  countIf(klik > 0) AS met_winkelklik, round(100 * countIf(klik > 0) / count(), 1) AS sessieconversie_pct
FROM (
  SELECT ${SID} AS sid, ${day('min(timestamp)')} AS d,
    argMinIf(${SOURCE}, timestamp, event = '$pageview') AS src,
    argMinIf(${PATH}, timestamp, event = '$pageview') AS landing,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS product,
    countIf(event IN ('catalog_filter', 'shoe_filter')) AS filter,
    countIf(event = 'quiz_start') AS wijzer,
    countIf(event = 'offer_block_view') AS blok,
    countIf(${VIEWPORT_IMPRESSION}) AS vertoning,
    countIf(${SHOP_CLICK}) AS klik
  FROM events
  ${sessionFilter(start, end, names)}
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY landing, kanaal ORDER BY sessies DESC LIMIT 300`;
}

/** Q02: the channels in one table, with the AI agents (an assistant that fetches a page) kept apart from AI referrals. */
export function channelsQuery(start: string, end: string): string {
  return `-- Q02 Kanalen: bezoekers, AI-referrals, AI-agents en onbekend verkeer
SELECT groep, ${channelSql('src')} AS kanaal, ${aiPlatformSql('src')} AS ai_platform, count() AS sessies, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT ${SID} AS sid, any(${TRAFFIC_SEGMENT(LIVE_HOSTS)}) AS groep,
    argMinIf(${SOURCE}, timestamp, event = '$pageview') AS src,
    countIf(${SHOP_CLICK}) AS klik
  FROM events
  WHERE ${between(start, end)} AND properties.$host IN (${list(LIVE_HOSTS)}) AND event IN ('$pageview', 'retailer_click') AND ${SID} != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY groep, kanaal, ai_platform ORDER BY sessies DESC LIMIT 200`;
}

/**
 * Q03: product interest per list, product type, brand and product. An unknown position is left out of the
 * average (`avg` skips NULL), never read as 0; `positie_bekend` says on how many clicks the average rests.
 */
export function productInterestQuery(start: string, end: string): string {
  return `-- Q03 Productinteresse per lijst en product (actief aangeklikt)
SELECT ${prop('page')} AS lijst, if(${prop('productType')} = '', 'onbekend (voor opdracht 04)', ${prop('productType')}) AS soort, ${prop('brand')} AS merk,
  ${prop('productSlug')} AS productslug, count() AS kaartkliks, uniq(${SID}) AS sessies,
  countIf(${has('position')}) AS positie_bekend, round(avg(toFloat(properties.position)), 1) AS gemiddelde_plek
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('product_card_click', 'brand_stick_click')
GROUP BY lijst, soort, merk, productslug ORDER BY kaartkliks DESC LIMIT 500`;
}

/** Q04: product layers per session: advice product shown, offer block shown, actively clicked, shop button seen, shop click. */
export function productLayersQuery(start: string, end: string, since = IMPRESSIONS_SINCE_DEFAULT): string {
  return `-- Q04 Productlagen per sessie: adviesproduct getoond, aanbodblok getoond, aangeklikt, knop gezien, winkelklik
SELECT count() AS sessies, countIf(advies > 0) AS adviesproduct_getoond, countIf(blok > 0) AS aanbodblok_getoond, countIf(actief > 0) AS actief_aangeklikt,
  countIf(d >= toDate('${since}')) AS sessies_sinds_vertoningen, countIf(d >= toDate('${since}') AND gezien > 0) AS winkelknop_gezien, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT ${SID} AS sid, ${day('min(timestamp)')} AS d,
    countIf(event = 'advice_product_viewed') AS advies,
    countIf(event = 'offer_block_view') AS blok,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS actief,
    countIf(${VIEWPORT_IMPRESSION}) AS gezien,
    countIf(${SHOP_CLICK}) AS klik
  FROM events
  ${sessionFilter(start, end, ['$pageview', 'advice_product_viewed', 'offer_block_view', 'product_card_click', 'brand_stick_click', 'retailer_impression', 'retailer_click'])}
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)`;
}

/** Q05: homepage as landing, visit, hero click and block click. */
export function homepageQuery(start: string, end: string): string {
  return `-- Q05 Homepage: landing, bezoek, CTA-klik en vervolgroute
SELECT count() AS sessies_met_homepage, countIf(landing = '/') AS homepage_als_landing,
  countIf(hero > 0) AS met_hero_cta, countIf(blok > 0) AS met_blokklik, countIf(hero > 0 OR blok > 0) AS met_enige_klik
FROM (
  SELECT ${SID} AS sid,
    argMinIf(${PATH}, timestamp, event = '$pageview') AS landing,
    countIf(event = 'homepage_hero_cta_click') AS hero,
    countIf(event = 'home_block_click') AS blok
  FROM events
  ${sessionFilter(start, end, ['$pageview', 'homepage_hero_cta_click', 'home_block_click'])}
  GROUP BY sid HAVING countIf(event = '$pageview' AND ${PATH} = '/') > 0
)`;
}

/**
 * Q06: per advice tool: events AND unique sessions, so a restart is visible. The route is only on
 * `quiz_complete`, never on `quiz_start`: starts have no route, so a start cannot be classified by route.
 */
export function wijzerQuery(start: string, end: string): string {
  const quiz = `coalesce(nullIf(${prop('quiz')}, ''), 'stick')`;
  return `-- Q06 Wijzers: canoniek quiz_start en quiz_complete (advice_* alleen ter controle)
SELECT ${quiz} AS wijzer, if(${prop('route')} = '', 'onbekend (de route staat alleen op de afronding)', ${prop('route')}) AS route,
  countIf(event = 'quiz_start') AS events_start, uniqIf(${SID}, event = 'quiz_start') AS sessies_gestart,
  countIf(event = 'quiz_complete') AS events_afgerond, uniqIf(${SID}, event = 'quiz_complete') AS sessies_afgerond,
  uniqIf(${SID}, event = 'quiz_complete' AND ${prop('hasRecommendation')} = 'true') AS sessies_met_aanbeveling,
  countIf(event = 'advice_started') AS legacy_events_advice_started, uniqIf(${SID}, event = 'advice_started') AS legacy_sessies_advice_started,
  countIf(event = 'advice_completed') AS legacy_events_advice_completed
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('quiz_start', 'quiz_complete', 'advice_started', 'advice_completed')
GROUP BY wijzer, route ORDER BY events_start DESC LIMIT 100`;
}

/**
 * Q07: filters. A shown filtered list (`filtered_product_view`) is not proof of a chosen filter: it also appears
 * after a link from an article, an advice or a shared address. A missing `resultCount` is unknown, never zero.
 */
export function filtersQuery(start: string, end: string): string {
  return `-- Q07 Filters: gekozen, klaargezet en getoonde lijsten
SELECT event, ${prop('page')} AS pagina, ${prop('source')} AS bron,
  multiIf(event = 'catalog_filter' AND NOT ${has('changed')}, 'onbekend (voor opdracht 04)', event = 'catalog_filter' AND ${prop('changed')} = '', 'alleen klaargezette waarden', event = 'catalog_filter', 'minstens een veld gewijzigd', event = 'shoe_filter', 'keuze (klik op een filter)', 'getoonde lijst, geen bewijs van een keuze') AS betekenis,
  ${prop('filterTypes')} AS filtertypes, ${prop('changed')} AS gewijzigde_velden, count() AS events, uniq(${SID}) AS sessies,
  countIf(event = 'filtered_product_view' AND ${has('resultCount')} AND toFloat(properties.resultCount) = 0) AS lijst_zonder_resultaat,
  countIf(event = 'filtered_product_view' AND NOT ${has('resultCount')}) AS resultaat_onbekend
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('catalog_filter', 'shoe_filter', 'filtered_product_view')
GROUP BY event, pagina, bron, betekenis, filtertypes, gewijzigde_velden ORDER BY events DESC LIMIT 300`;
}

/** Q08: search: direct conversion (a click that carries `fromSearch`) apart from supported conversion (any click at or after the first search action in the session). */
export function searchQuery(start: string, end: string): string {
  return `-- Q08 Zoeken: gebruik, zonder resultaat, directe en ondersteunde conversie
SELECT count() AS zoeksessies, countIf(zonder > 0) AS met_zoekactie_zonder_resultaat, countIf(gekozen > 0) AS met_gekozen_resultaat,
  countIf(direct > 0) AS directe_conversie, countIf(laatste_klik >= eerste_zoek) AS ondersteunde_conversie
FROM (
  SELECT ${SID} AS sid,
    minIf(timestamp, event IN ('search', 'search_results')) AS eerste_zoek,
    maxIf(timestamp, ${SHOP_CLICK}) AS laatste_klik,
    countIf(event = 'search_no_results') AS zonder,
    countIf(event = 'select_search_result') AS gekozen,
    countIf(${SHOP_CLICK} AND ${prop('fromSearch')} = 'true') AS direct
  FROM events
  ${sessionFilter(start, end, ['search', 'search_results', 'search_no_results', 'select_search_result', 'retailer_click'])}
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
)`;
}

/** Q09: content and length advice: article links by destination, table, calculator, and lists without a result. Missing resultCount is unknown. */
export function contentQuery(start: string, end: string): string {
  return `-- Q09 Kennisartikelen en lengtehulp: productklikken en lijsten zonder resultaat
SELECT event, ${prop('sourcePage')} AS bronpagina, ${prop('destinationType')} AS bestemming, ${prop('componentType')} AS onderdeel, ${prop('productCategory')} AS categorie,
  count() AS events, uniq(${SID}) AS sessies,
  countIf(event = 'filtered_product_view' AND ${has('resultCount')} AND toFloat(properties.resultCount) = 0) AS lijst_zonder_resultaat,
  countIf(event = 'filtered_product_view' AND NOT ${has('resultCount')}) AS resultaat_onbekend
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'length_calculator_product_click', 'filtered_product_view')
GROUP BY event, bronpagina, bestemming, onderdeel, categorie ORDER BY events DESC LIMIT 300`;
}

/**
 * What is first observed per new property or value, not only per event: an event that existed for months can
 * gain a property today. One row per observation.
 */
export const OBSERVATIONS: readonly { event: string; property: string; value?: string }[] = [
  { event: 'product_card_click', property: 'productSlug' },
  { event: 'product_card_click', property: 'productType' },
  { event: 'product_card_click', property: 'brand' },
  { event: 'product_card_click', property: 'adviceRole' },
  { event: 'product_card_click', property: 'page', value: 'sticks' },
  { event: 'product_card_click', property: 'page', value: 'hockeyschoenen' },
  { event: 'product_card_click', property: 'page', value: 'zoeken' },
  { event: 'product_card_click', property: 'page', value: 'stickwijzer' },
  { event: 'product_card_click', property: 'page', value: 'schoenwijzer' },
  { event: 'catalog_filter', property: 'changed' },
  { event: 'retailer_impression', property: 'trigger', value: 'visible' },
  { event: 'retailer_impression', property: 'trigger', value: 'click' },
  { event: 'retailer_click', property: 'presentedCount' },
  { event: 'retailer_click', property: 'pricedCount' },
  { event: 'retailer_click', property: 'clickType' },
  { event: 'offer_block_view', property: 'placement', value: 'schoenwijzer' },
  { event: 'quiz_start', property: 'quiz', value: 'schoen' },
];

/** The events whose own first and last day Q10 reports, next to the properties and values above. */
const OBSERVED_EVENTS = [...new Set(OBSERVATIONS.map((o) => o.event))];

/** Every observation of Q10 in the order of its columns: the event itself first, then the properties and values. */
export const OBSERVATION_LIST: readonly { event: string; waarneming: string; test: string }[] = [
  ...OBSERVED_EVENTS.map((event) => ({ event, waarneming: '(event zelf)', test: `event = '${event}'` })),
  ...OBSERVATIONS.map((o) => ({
    event: o.event,
    waarneming: `${o.property}${o.value === undefined ? '' : `=${o.value}`}`,
    test: `event = '${o.event}' AND ${has(o.property)}${o.value === undefined ? '' : ` AND ${prop(o.property)} = '${quote(o.value)}'`}`,
  })),
];

/**
 * Q10: the real first and last day of every event, property and value above, on the live site, in ONE pass over the events
 * (one column pair per observation): seventeen separate scans timed out (HTTP 504) in the first real check. An observation that
 * never happened has an empty day. Only days leave PostHog in this analysis, never a count.
 */
export function dataStartQuery(): string {
  const day = (fn: string, test: string) => `if(countIf(${test}) = 0, '', toString(toDate(toTimeZone(${fn}If(timestamp, ${test}), '${TZ}'))))`;
  const columns = OBSERVATION_LIST.flatMap((o, i) => [`${day('min', o.test)} AS eerste_${i}`, `${day('max', o.test)} AS laatste_${i}`]);
  return `-- Q10 Eerste en laatste dag per event, eigenschap en waarde (live site, een scan)
SELECT ${columns.join(',\n  ')}
FROM events
WHERE properties.$host IN (${list(LIVE_HOSTS)}) AND event IN (${list(OBSERVED_EVENTS)})`;
}

/**
 * Q11: per day, page views and offer blocks as context for the shop impressions. No impressions on a day that
 * had offer blocks is a POSSIBLE measurement deviation (a build without the measurement, a blocker, a fault in the
 * script); it is not proof of a break. No offer blocks means no impressions were expected.
 */
export function qualityQuery(start: string, end: string, since = IMPRESSIONS_SINCE_DEFAULT): string {
  return `-- Q11 Datakwaliteit per dag: mogelijke meetafwijkingen, met paginaweergaven en aanbodblokken als context
SELECT toString(${day('timestamp')}) AS dag, countIf(event = '$pageview') AS paginaweergaven, uniqIf(${SID}, event = 'offer_block_view') AS sessies_met_aanbodblok,
  countIf(event = 'offer_block_view') AS aanbodblokken, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  countIf(event = 'product_card_click') AS kaartkliks, uniq(${SID}) AS sessies,
  if(toDate(dag) < toDate('${since}'), 'voor de ingangsdatum', if(countIf(event = 'offer_block_view') > 0 AND countIf(event = 'retailer_impression') = 0, 'mogelijke meetafwijking: aanbodblokken maar geen vertoningen', 'geen afwijking gezien')) AS beoordeling
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS}
GROUP BY dag ORDER BY dag`;
}

export const INTELLIGENCE_QUERIES: readonly IntelligenceQuery[] = [
  { id: 'Q01', title: 'Landingspagina en kanaal', question: "Welke landingspagina's brengen sessies met productinteresse, advies, winkelvertoning en winkelklik?", caveat: 'Eerste paginaweergave en bron van de sessie. Vertoningen tellen vanaf de ingangsdatum. Een UTM-bron van Google of Bing is een gemarkeerde campagnelink en geen organisch verkeer.', build: (s, e, since) => landingQuery(s, e, since) },
  { id: 'Q02', title: 'Kanalen en AI-verkeer', question: 'Hoeveel sessies komen uit Google, Bing, social, AI-referrals, AI-agents en onbekend?', caveat: 'AI-agents staan buiten het bezoekersfilter en alleen hier apart. Een AI-referral per platform bewijst geen vermelding in een AI-antwoord. Direct en onbekend zijn een kanaal.', build: (s, e) => channelsQuery(s, e) },
  { id: 'Q03', title: 'Productinteresse', question: 'Welke producten, merken en lijsten krijgen actieve klikken?', caveat: 'Voor opdracht 04 bestond de kaartklik alleen op /zaalsticks. Een onbekende plek telt niet mee in het gemiddelde.', build: (s, e) => productInterestQuery(s, e) },
  { id: 'Q04', title: 'Productlagen', question: 'Hoeveel sessies zagen een adviesproduct of aanbodblok, klikten op een product en zagen een winkelknop?', caveat: 'Getoond is niet aangeklikt. Beschikbaar (aanbod in de catalogus) is geen event.', build: (s, e, since) => productLayersQuery(s, e, since) },
  { id: 'Q05', title: 'Homepage', question: 'Hoe vaak is de homepage landing, en welke route volgt?', caveat: 'Vervolgroute alleen via CTA- en blokklikken; paginaweergaven erna staan in F1 tot F7.', build: (s, e) => homepageQuery(s, e) },
  { id: 'Q06', title: 'Wijzers', question: 'Hoeveel advies gestart en afgerond, per wijzer, in events en in unieke sessies?', caveat: 'quiz_* is canoniek; advice_* is dezelfde bezoeken. De route staat alleen op de afronding, niet op de start.', build: (s, e) => wijzerQuery(s, e) },
  { id: 'Q07', title: 'Filters', question: 'Welke filters kiest een bezoeker echt, en welke staan klaar?', caveat: 'Een getoonde gefilterde lijst is geen bewijs van een keuze. Het veld changed bestaat vanaf opdracht 04. Een ontbrekend resultCount is onbekend.', build: (s, e) => filtersQuery(s, e) },
  { id: 'Q08', title: 'Zoeken', question: 'Hoeveel sessies zoeken, vinden niets en gaan naar een winkel (direct en ondersteund)?', caveat: 'Alleen aantallen; nooit de tekst. Ondersteund telt elke klik op of na de eerste zoekactie in de sessie en overlapt met directe conversie.', build: (s, e) => searchQuery(s, e) },
  { id: 'Q09', title: 'Content en lengtehulp', question: 'Welke artikelen en welke lengtehulp leiden naar producten?', caveat: 'Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes. Een ontbrekend resultCount is onbekend.', build: (s, e) => contentQuery(s, e) },
  { id: 'Q10', title: 'Eerste waarneming', question: 'Sinds wanneer bestaat elk event, elke nieuwe eigenschap en elke nieuwe waarde echt?', caveat: 'Gebruik dit voor elke periode over een wijziging heen.', build: () => dataStartQuery() },
  { id: 'Q11', title: 'Mogelijke meetafwijkingen', question: 'Op welke dagen zijn er aanbodblokken maar geen vertoningen?', caveat: 'Een mogelijke afwijking, geen bewezen meetbreuk. Geen aanbodblokken betekent dat er geen vertoningen te verwachten waren.', build: (s, e, since) => qualityQuery(s, e, since) },
];
