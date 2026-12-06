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
import { placementComponentSql } from '../analytics-report/placements';
import { TRAFFIC_SEGMENT } from '../analytics-report/visitorFilter';

const TZ = 'Europe/Amsterdam';

/** The first full day with `retailer_impression` is the day after the go-live of opdracht 03; fill in the real date. */
export const IMPRESSIONS_SINCE_DEFAULT = '2026-12-07';

/** The first full day with the extended `product_card_click` and `catalog_filter.changed` (opdracht 04); fill in the real date. */
export const OPDRACHT04_SINCE_DEFAULT = '2026-12-08';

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
const OTHER_SEARCH = '(^|[.])(duckduckgo|ecosia|yahoo)[.]';
const SOCIAL = '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$';
const SOCIAL_UTM = 'tiktok|instagram|youtube|facebook|^ig$|^fb$|^yt$';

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
  return `multiIf(${s} IN ('', '$direct'), 'direct_unknown', ${s} IN (${[...aiUtm, ...aiReferrers].join(', ')}), 'ai_referral', startsWith(${s}, 'utm:'), if(match(substring(${s}, 5), '${SOCIAL_UTM}'), 'social', 'campaign'), position(${s}, 'jouwhockeystick') > 0, 'own_site', match(${s}, '${GOOGLE}'), 'google', match(${s}, '${BING}'), 'bing', match(${s}, '${OTHER_SEARCH}'), 'other_search', match(${s}, '${SOCIAL}'), 'social', 'other_site')`;
}

/* ------------------------------------------------------------------ building blocks */

const at = (date: string) => `toDateTime('${date} 00:00:00', '${TZ}')`;
const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** Amsterdam days, both ends included. */
const between = (start: string, end: string) => `timestamp >= ${at(start)} AND timestamp < ${at(nextDay(end))}`;
const day = (expr: string) => `toDate(toTimeZone(${expr}, '${TZ}'))`;
const prop = (name: string) => `coalesce(toString(properties.${name}), '')`;
const num = (name: string) => `coalesce(toFloat(properties.${name}), 0)`;
const pv = (cond: string) => `event = '$pageview' AND ${cond}`;

const STICK_PAGE = `match(${PATH}, '^/sticks/[^/]+$')`;
const SHOE_PAGE = `match(${PATH}, '^/hockeyschoenen/[^/]+$') AND ${PATH} != '/hockeyschoenen/wijzer'`;
const CATALOG_PAGE = `(${PATH} IN ('/sticks', '/zaalsticks', '/hockeyschoenen') OR match(${PATH}, '^/hockeyschoenen/merk/[^/]+$') OR match(${PATH}, '^/merken/[^/]+$'))`;
const ARTICLE_PAGE = `match(${PATH}, '^/(kennis|blog)/[^/]+$')`;
const VIEWPORT_IMPRESSION = `event = 'retailer_impression' AND ${prop('trigger')} = 'visible'`;
const SHOP_CLICK = `event = 'retailer_click'`;
const COMPONENT = placementComponentSql();

/* ------------------------------------------------------------------ the seven funnels */

export type FunnelStep = { key: string; label: string; kind: 'required' | 'optional'; cond: string };
export type Funnel = {
  id: string;
  name: string;
  /** What puts a session in the funnel (its first such event is the reference moment). */
  entry: string;
  steps: FunnelStep[];
  /** A shop click that sits in the entry's own context: a click straight from a card, or inside the advice. */
  direct: string;
  /** Why a session is counted without a click and what is not a drop-out. */
  note: string;
};

export const FUNNELS: readonly Funnel[] = [
  {
    id: 'F1',
    name: 'Productcatalogus naar winkelklik',
    entry: pv(CATALOG_PAGE),
    steps: [
      { key: 'kaartklik', label: 'Kaartklik naar een productpagina', kind: 'optional', cond: `event IN ('product_card_click', 'brand_stick_click') AND ${prop('page')} NOT IN ('stickwijzer', 'schoenwijzer')` },
      { key: 'productpagina', label: 'Productpagina bekeken', kind: 'optional', cond: pv(`(${STICK_PAGE} OR ${SHOE_PAGE})`) },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: VIEWPORT_IMPRESSION },
    ],
    direct: `${SHOP_CLICK} AND ${COMPONENT} = 'card_chips'`,
    note: 'Een winkelklik op de kaart zelf slaat de productpagina over; dat is geen uitval. Alleen het ontbreken van elke klik telt als "zonder winkelklik".',
  },
  {
    id: 'F2',
    name: 'Stickwijzer naar winkelklik',
    entry: pv(`${PATH} = '/stickwijzer'`),
    steps: [
      { key: 'start', label: 'Eerste vraag beantwoord (quiz_start)', kind: 'required', cond: `event = 'quiz_start' AND coalesce(toString(properties.quiz), 'stick') = 'stick'` },
      { key: 'afgerond', label: 'Advies afgerond (quiz_complete)', kind: 'required', cond: `event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') = 'stick'` },
      { key: 'aanbeveling', label: 'Met minstens een aanbeveling', kind: 'optional', cond: `event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') = 'stick' AND toString(properties.hasRecommendation) = 'true'` },
      { key: 'productklik', label: 'Productpagina geopend vanuit het advies', kind: 'optional', cond: `event = 'product_card_click' AND ${prop('page')} = 'stickwijzer'` },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view' AND ${prop('placement')} = 'stickwijzer'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: `${VIEWPORT_IMPRESSION} AND ${prop('placement')} = 'stickwijzer'` },
    ],
    direct: `${SHOP_CLICK} AND ${prop('placement')} = 'stickwijzer'`,
    note: 'Een advies zonder match eindigt hier zonder klik; dat is een uitkomst, geen meetfout. Een winkelklik zonder productpagina is normaal.',
  },
  {
    id: 'F3',
    name: 'Schoenwijzer naar winkelklik',
    entry: pv(`${PATH} = '/hockeyschoenen/wijzer'`),
    steps: [
      { key: 'start', label: 'Eerste vraag beantwoord (quiz_start)', kind: 'required', cond: `event = 'quiz_start' AND ${prop('quiz')} = 'schoen'` },
      { key: 'afgerond', label: 'Advies afgerond (quiz_complete)', kind: 'required', cond: `event = 'quiz_complete' AND ${prop('quiz')} = 'schoen'` },
      { key: 'aanbeveling', label: 'Met minstens een aanbeveling', kind: 'optional', cond: `event = 'quiz_complete' AND ${prop('quiz')} = 'schoen' AND toString(properties.hasRecommendation) = 'true'` },
      { key: 'productklik', label: 'Modelpagina geopend vanuit het advies', kind: 'optional', cond: `event = 'product_card_click' AND ${prop('page')} = 'schoenwijzer'` },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view' AND ${prop('placement')} = 'schoenwijzer'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: `${VIEWPORT_IMPRESSION} AND ${prop('placement')} = 'schoenwijzer'` },
    ],
    direct: `${SHOP_CLICK} AND ${prop('placement')} = 'schoenwijzer'`,
    note: 'Een keeper krijgt twee vragen en geen modelkeuze; de vragen over pasproblemen blijven in de browser en staan niet in de meting.',
  },
  {
    id: 'F4',
    name: 'Kennisartikel naar commerciele actie',
    entry: pv(ARTICLE_PAGE),
    steps: [
      { key: 'productklik', label: 'Link naar een product of lijst', kind: 'optional', cond: `event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click')` },
      { key: 'productpagina', label: 'Productpagina bekeken', kind: 'optional', cond: pv(`(${STICK_PAGE} OR ${SHOE_PAGE})`) },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: VIEWPORT_IMPRESSION },
    ],
    direct: `${SHOP_CLICK} AND ${prop('page')} IN ('kennis', 'blog')`,
    note: 'Ondersteunde bijdragen (artikel eerder in de sessie, klik later) overlappen met andere funnels en zijn niet optelbaar. Landingspaginaconversie: de sessie begon op het artikel.',
  },
  {
    id: 'F5',
    name: 'Lengtetabel naar passend aanbod en winkelklik',
    entry: `event IN ('length_table_click', 'length_calculator_used')`,
    steps: [
      { key: 'passend', label: 'Lijst met minstens een passende stick getoond', kind: 'required', cond: `event = 'filtered_product_view' AND ${num('resultCount')} > 0` },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: VIEWPORT_IMPRESSION },
    ],
    direct: `${SHOP_CLICK} AND ${COMPONENT} = 'card_chips'`,
    note: 'Een lijst zonder resultaat (resultCount 0) is geen passend aanbod; tel die apart (query Q09). De lichaamslengte wordt nooit gemeten, alleen de sticklengte.',
  },
  {
    id: 'F6',
    name: 'Interne zoekfunctie naar commerciele actie',
    entry: `event IN ('search', 'search_results')`,
    steps: [
      { key: 'resultaat', label: 'Zoekactie met resultaat', kind: 'required', cond: `(event = 'search' AND ${num('resultsCount')} > 0) OR (event = 'search_results' AND ${num('sticks')} + ${num('shoes')} > 0)` },
      { key: 'gekozen', label: 'Resultaat gekozen', kind: 'optional', cond: `event = 'select_search_result' OR (event = 'product_card_click' AND ${prop('page')} = 'zoeken')` },
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view'` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: VIEWPORT_IMPRESSION },
    ],
    direct: `${SHOP_CLICK} AND toString(properties.fromSearch) = 'true'`,
    note: 'De zoektekst wordt nooit vastgelegd, alleen de lengte en het aantal resultaten. Een zoekactie zonder resultaat (search_no_results) staat in query Q08.',
  },
  {
    id: 'F7',
    name: 'Productpagina naar winkelklik',
    entry: pv(`(${STICK_PAGE} OR ${SHOE_PAGE})`),
    steps: [
      { key: 'winkelblok', label: 'Aanbodblok in beeld', kind: 'optional', cond: `event = 'offer_block_view' AND ${prop('placement')} IN ('productpagina', 'compare_table', 'schoenpagina')` },
      { key: 'vertoning', label: 'Winkelknop gezien (viewport)', kind: 'optional', cond: `${VIEWPORT_IMPRESSION} AND ${COMPONENT} IN ('compare_table', 'schoenpagina')` },
    ],
    direct: `${SHOP_CLICK} AND ${COMPONENT} IN ('compare_table', 'schoenpagina')`,
    note: 'Een productpagina zonder prijs of met een enkele winkel kan geen vergelijking tonen; lees dat naast de conversie (`offerCount` op `retailer_click`).',
  },
];

/**
 * One row of counts for a funnel: sessions that entered, per step the sessions that reached it AFTER the
 * entry in the same Amsterdam day, sessions with a shop click after the entry (all required steps reached
 * first), with a direct click, with and without any optional step. "Zonder winkelklik" is not "uitval": a
 * visitor who found what they needed has left the funnel without failing.
 * Order inside a session is read from the first entry moment: a step counts when its LAST occurrence is later.
 */
export function funnelQuery(funnel: Funnel, start: string, end: string): string {
  const events = new Set<string>(['$pageview', 'retailer_click']);
  for (const cond of [funnel.entry, funnel.direct, ...funnel.steps.map((s) => s.cond)]) {
    for (const m of cond.matchAll(/event(?: IN \(([^)]*)\)| = '([^']+)')/g)) {
      if (m[2]) events.add(m[2]);
      if (m[1]) for (const e of m[1].matchAll(/'([^']+)'/g)) events.add(e[1]!);
    }
  }
  const inner = [
    `${SID} AS sid`,
    `minIf(timestamp, ${funnel.entry}) AS t_entry`,
    `minIf(timestamp, event = '$pageview') AS t_first_pv`,
    ...funnel.steps.map((s) => `maxIf(timestamp, ${s.cond}) AS t_${s.key}`),
    ...funnel.steps.filter((s) => s.kind === 'required').map((s) => `minIf(timestamp, ${s.cond}) AS f_${s.key}`),
    `maxIf(timestamp, ${SHOP_CLICK}) AS t_click`,
    `maxIf(timestamp, ${funnel.direct}) AS t_direct`,
  ].join(',\n    ');
  const after = (t: string) => `(${t} > t_entry AND ${day(t)} = ${day('t_entry')})`;
  const required = funnel.steps.filter((s) => s.kind === 'required');
  const optional = funnel.steps.filter((s) => s.kind === 'optional');
  const requiredOk = required.map((s) => after(`t_${s.key}`)).join(' AND ') || '1';
  // The click must come after the first moment of the last required step.
  const lastRequired = required[required.length - 1];
  const clickOk = `${after('t_click')} AND ${requiredOk}${lastRequired ? ` AND t_click > f_${lastRequired.key}` : ''}`;
  const anyOptional = optional.map((s) => after(`t_${s.key}`)).join(' OR ') || '0';
  const columns = [
    `count() AS sessies_instap`,
    ...funnel.steps.map((s) => `countIf(${after(`t_${s.key}`)}) AS bereikt_${s.key}`),
    `countIf(${clickOk}) AS met_winkelklik`,
    `countIf(${clickOk} AND ${after('t_direct')}) AS met_directe_klik`,
    `countIf(${clickOk} AND NOT (${anyOptional})) AS klik_zonder_tussenstap`,
    `countIf(${clickOk} AND (${anyOptional})) AS klik_met_tussenstap`,
    `countIf(NOT (${clickOk})) AS zonder_winkelklik`,
    `countIf(t_entry = t_first_pv) AS landing_sessies`,
    `countIf(t_entry = t_first_pv AND ${clickOk}) AS landing_met_winkelklik`,
  ].join(',\n  ');
  return `-- ${funnel.id} ${funnel.name}
SELECT ${columns}
FROM (
  SELECT ${inner}
  FROM events
  WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN (${list([...events])}) AND ${SID} != ''
  GROUP BY sid HAVING countIf(${funnel.entry}) > 0
)`;
}

/* ------------------------------------------------------------------ the other analyses */

export type IntelligenceQuery = { id: string; title: string; question: string; caveat: string; build: (start: string, end: string, since?: string) => string };

const sessionFilter = (start: string, end: string, events: readonly string[]) =>
  `WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN (${list(events)}) AND ${SID} != ''`;

/** Q01: per landing page and channel, the whole commercial path of the session, first page view and original source. */
export function landingQuery(start: string, end: string, since = IMPRESSIONS_SINCE_DEFAULT): string {
  const events = ['$pageview', 'product_card_click', 'brand_stick_click', 'catalog_filter', 'shoe_filter', 'filtered_product_view', 'quiz_start', 'quiz_complete', 'offer_block_view', 'retailer_impression', 'retailer_click'];
  return `-- Q01 Landingspagina, kanaal en commerciele sessieconversie
SELECT landing, ${channelSql('src')} AS kanaal, count() AS sessies,
  countIf(product > 0) AS met_productinteresse, countIf(filter > 0) AS met_filtergebruik, countIf(wijzer > 0) AS met_adviesstart,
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
  ${sessionFilter(start, end, events)}
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY landing, kanaal ORDER BY sessies DESC LIMIT 300`;
}

/** Q02: the channels in one table, with the AI agents (an assistant that fetches a page) kept apart from AI referrals. */
export function channelsQuery(start: string, end: string): string {
  return `-- Q02 Kanalen: bezoekers, AI-referrals, AI-agents en onbekend verkeer
SELECT groep, ${channelSql('src')} AS kanaal, count() AS sessies, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT ${SID} AS sid, any(${TRAFFIC_SEGMENT(LIVE_HOSTS)}) AS groep,
    argMinIf(${SOURCE}, timestamp, event = '$pageview') AS src,
    countIf(${SHOP_CLICK}) AS klik
  FROM events
  WHERE ${between(start, end)} AND properties.$host IN (${list(LIVE_HOSTS)}) AND event IN ('$pageview', 'retailer_click') AND ${SID} != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY groep, kanaal ORDER BY sessies DESC LIMIT 200`;
}

/** Q03: product interest per list, product type and brand: the layers shown, clicked and commercially seen. */
export function productInterestQuery(start: string, end: string): string {
  return `-- Q03 Productinteresse per lijst (actief aangeklikt)
SELECT ${prop('page')} AS lijst, if(${prop('productType')} = '', 'onbekend (voor opdracht 04)', ${prop('productType')}) AS soort, ${prop('brand')} AS merk,
  count() AS kaartkliks, uniq(${SID}) AS sessies, round(avg(${num('position')}), 1) AS gemiddelde_plek
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('product_card_click', 'brand_stick_click')
GROUP BY lijst, soort, merk ORDER BY kaartkliks DESC LIMIT 300`;
}

/** Q04: product layers per session: shown (block, advice), actively clicked, commercially seen, clicked to a shop. */
export function productLayersQuery(start: string, end: string, since = IMPRESSIONS_SINCE_DEFAULT): string {
  return `-- Q04 Productlagen per sessie: getoond, aangeklikt, commercieel gezien, winkelklik
SELECT count() AS sessies, countIf(getoond > 0) AS adviesproduct_getoond, countIf(actief > 0) AS actief_aangeklikt,
  countIf(d >= toDate('${since}')) AS sessies_sinds_vertoningen, countIf(d >= toDate('${since}') AND gezien > 0) AS winkelknop_gezien, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT ${SID} AS sid, ${day('min(timestamp)')} AS d,
    countIf(event = 'advice_product_viewed' OR event = 'offer_block_view') AS getoond,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS actief,
    countIf(${VIEWPORT_IMPRESSION}) AS gezien,
    countIf(${SHOP_CLICK}) AS klik
  FROM events
  ${sessionFilter(start, end, ['$pageview', 'advice_product_viewed', 'offer_block_view', 'product_card_click', 'brand_stick_click', 'retailer_impression', 'retailer_click'])}
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)`;
}

/** Q05: homepage as landing, visit, hero click and first next route. */
export function homepageQuery(start: string, end: string): string {
  return `-- Q05 Homepage: landing, bezoek, CTA-klik en vervolgroute
SELECT count() AS sessies_met_homepage, countIf(landing = '/') AS homepage_als_landing,
  countIf(hero > 0) AS met_hero_cta, countIf(blok > 0) AS met_blokklik, countIf(hero > 0 OR blok > 0) AS met_enige_klik
FROM (
  SELECT ${SID} AS sid,
    argMinIf(${PATH}, timestamp, event = '$pageview') AS landing,
    countIf(event = '$pageview' AND ${PATH} = '/') AS home,
    countIf(event = 'homepage_hero_cta_click') AS hero,
    countIf(event = 'home_block_click') AS blok
  FROM events
  ${sessionFilter(start, end, ['$pageview', 'homepage_hero_cta_click', 'home_block_click'])}
  GROUP BY sid HAVING countIf(event = '$pageview' AND ${PATH} = '/') > 0
)`;
}

/** Q06: per advice tool (stick or schoen): visit, start, complete, with recommendation, and the double counting check. */
export function wijzerQuery(start: string, end: string): string {
  return `-- Q06 Wijzers: canoniek quiz_start en quiz_complete (advice_* alleen ter controle)
SELECT coalesce(nullIf(${prop('quiz')}, ''), 'stick') AS wijzer, ${prop('route')} AS route,
  countIf(event = 'quiz_start') AS gestart, countIf(event = 'quiz_complete') AS afgerond,
  countIf(event = 'quiz_complete' AND toString(properties.hasRecommendation) = 'true') AS met_aanbeveling,
  countIf(event = 'advice_started') AS legacy_advice_started, countIf(event = 'advice_completed') AS legacy_advice_completed
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('quiz_start', 'quiz_complete', 'advice_started', 'advice_completed')
GROUP BY wijzer, route ORDER BY gestart DESC LIMIT 100`;
}

/** Q07: filters: actively chosen (changed), filled in on opening, and lists shown, with where the visit came from. */
export function filtersQuery(start: string, end: string): string {
  return `-- Q07 Filters: gekozen, klaargezet en getoond
SELECT event, ${prop('page')} AS pagina, ${prop('source')} AS bron, if(${prop('changed')} = '' AND event = 'catalog_filter' AND JSONHas(toString(properties), 'changed'), 'niets gewijzigd (alleen klaargezet)', if(JSONHas(toString(properties), 'changed') OR event != 'catalog_filter', 'gewijzigd of keuze', 'onbekend (voor opdracht 04)')) AS soort,
  ${prop('filterTypes')} AS filtertypes, ${prop('changed')} AS gewijzigde_velden, count() AS events, uniq(${SID}) AS sessies, countIf(event = 'filtered_product_view' AND ${num('resultCount')} = 0) AS zonder_resultaat
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('catalog_filter', 'shoe_filter', 'filtered_product_view')
GROUP BY event, pagina, bron, soort, filtertypes, gewijzigde_velden ORDER BY events DESC LIMIT 300`;
}

/** Q08: search: use, no results, chosen result types and commercial follow-up. Counts only; the text is never stored. */
export function searchQuery(start: string, end: string): string {
  return `-- Q08 Zoeken: gebruik, zonder resultaat en commerciele vervolgactie
SELECT count() AS zoeksessies, countIf(zonder > 0) AS met_zoekactie_zonder_resultaat, countIf(gekozen > 0) AS met_gekozen_resultaat, countIf(klik > 0) AS met_winkelklik_na_zoeken
FROM (
  SELECT ${SID} AS sid,
    countIf(event = 'search_no_results') AS zonder,
    countIf(event = 'select_search_result') AS gekozen,
    countIf(${SHOP_CLICK} AND toString(properties.fromSearch) = 'true') AS klik
  FROM events
  ${sessionFilter(start, end, ['search', 'search_results', 'search_no_results', 'select_search_result', 'retailer_click'])}
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
)`;
}

/** Q09: content and length advice: article links by destination, table, calculator, and lists that fitted nothing. */
export function contentQuery(start: string, end: string): string {
  return `-- Q09 Kennisartikelen en lengteadvies: productklikken en lijsten zonder passende stick
SELECT event, ${prop('sourcePage')} AS bronpagina, ${prop('destinationType')} AS bestemming, ${prop('componentType')} AS onderdeel, ${prop('productCategory')} AS categorie,
  count() AS events, uniq(${SID}) AS sessies, countIf(event = 'filtered_product_view' AND ${num('resultCount')} = 0) AS lijst_zonder_resultaat
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS} AND event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'length_calculator_product_click', 'filtered_product_view')
GROUP BY event, bronpagina, bestemming, onderdeel, categorie ORDER BY events DESC LIMIT 300`;
}

/** Q10: the real first day of every event and property, so no report mixes the days before a change with the days after. */
export function dataStartQuery(): string {
  return `-- Q10 Werkelijke ingangsdata per event (live site)
SELECT event, toString(toDate(toTimeZone(min(timestamp), '${TZ}'))) AS eerste_dag, toString(toDate(toTimeZone(max(timestamp), '${TZ}'))) AS laatste_dag, count() AS events,
  countIf(JSONHas(toString(properties), 'productSlug')) AS met_productslug, countIf(JSONHas(toString(properties), 'changed')) AS met_changed, countIf(JSONHas(toString(properties), 'trigger')) AS met_trigger
FROM events
WHERE properties.$host IN (${list(LIVE_HOSTS)}) AND event IN ('product_card_click', 'brand_stick_click', 'catalog_filter', 'retailer_impression', 'retailer_click', 'offer_block_view', 'quiz_start', 'quiz_complete', 'advice_started', 'advice_product_viewed', 'knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'search', 'search_results', 'filtered_product_view')
GROUP BY event ORDER BY event`;
}

/** Q11: data quality: per day, page views against the commercial events that must come with them. */
export function qualityQuery(start: string, end: string): string {
  return `-- Q11 Datakwaliteit per dag: ontbrekende metingen
SELECT toString(${day('timestamp')}) AS dag, countIf(event = '$pageview') AS paginaweergaven, countIf(event = 'offer_block_view') AS aanbodblokken,
  countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken, countIf(event = 'product_card_click') AS kaartkliks,
  uniq(${SID}) AS sessies
FROM events
WHERE ${between(start, end)} AND ${LIVE_VISITORS}
GROUP BY dag ORDER BY dag`;
}

export const INTELLIGENCE_QUERIES: readonly IntelligenceQuery[] = [
  { id: 'Q01', title: 'Landingspagina en kanaal', question: "Welke landingspagina's brengen sessies met productinteresse, advies, winkelvertoning en winkelklik?", caveat: 'Eerste paginaweergave en bron van de sessie. Vertoningen tellen vanaf de ingangsdatum.', build: (s, e, since) => landingQuery(s, e, since) },
  { id: 'Q02', title: 'Kanalen en AI-verkeer', question: 'Hoeveel sessies komen uit Google, Bing, social, AI-referrals, AI-agents en onbekend?', caveat: 'AI-agents staan buiten het bezoekersfilter en alleen hier apart. Direct en onbekend zijn een kanaal.', build: (s, e) => channelsQuery(s, e) },
  { id: 'Q03', title: 'Productinteresse', question: 'Welke producten, merken en lijsten krijgen actieve klikken?', caveat: 'Voor opdracht 04 bestond de kaartklik alleen op /zaalsticks; eerdere dagen zijn niet vergelijkbaar per lijst.', build: (s, e) => productInterestQuery(s, e) },
  { id: 'Q04', title: 'Productlagen', question: 'Hoeveel sessies zagen een product, klikten erop en zagen een winkelknop?', caveat: 'Getoond is niet aangeklikt. Beschikbaar (aanbod in de catalogus) is geen event.', build: (s, e, since) => productLayersQuery(s, e, since) },
  { id: 'Q05', title: 'Homepage', question: 'Hoe vaak is de homepage landing, en welke route volgt?', caveat: 'Vervolgroute alleen via CTA- en blokklikken; paginaweergaven erna staan in F1 tot F7.', build: (s, e) => homepageQuery(s, e) },
  { id: 'Q06', title: 'Wijzers', question: 'Hoeveel advies gestart en afgerond, per wijzer en route?', caveat: 'quiz_* is canoniek; advice_* is dezelfde bezoeken en wordt nooit opgeteld.', build: (s, e) => wijzerQuery(s, e) },
  { id: 'Q07', title: 'Filters', question: 'Welke filters kiest een bezoeker echt, en welke staan klaar?', caveat: 'Het veld changed bestaat vanaf opdracht 04; daarvoor is een klaargezette waarde niet te scheiden van een keuze.', build: (s, e) => filtersQuery(s, e) },
  { id: 'Q08', title: 'Zoeken', question: 'Hoeveel sessies zoeken, vinden niets en gaan naar een winkel?', caveat: 'Alleen aantallen en lengte; nooit de tekst.', build: (s, e) => searchQuery(s, e) },
  { id: 'Q09', title: 'Content en lengteadvies', question: 'Welke artikelen en welke lengtehulp leiden naar producten?', caveat: 'Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes.', build: (s, e) => contentQuery(s, e) },
  { id: 'Q10', title: 'Ingangsdata', question: 'Sinds wanneer bestaat elk event en elke eigenschap echt?', caveat: 'Gebruik dit voor elke periode over een wijziging heen.', build: () => dataStartQuery() },
  { id: 'Q11', title: 'Datakwaliteit', question: 'Welke dagen missen commerciele metingen?', caveat: 'Een dag zonder vertoningen na de ingangsdatum is een meetbreuk, geen nul.', build: (s, e) => qualityQuery(s, e) },
];
