// Weekly conversion report (read-only). Queries PostHog (EU) with HogQL for
// the last 7 full days and the 7 before, and prints a Markdown report.
// Needs a personal API key with only the "Query Read" permission
// (POSTHOG_PERSONAL_API_KEY, GitHub Secret) and the project id
// (POSTHOG_PROJECT_ID, repository variable).
// Run with: npm run analytics:report
import { QUESTION_META, type QuestionId } from '../src/advice-engine/answers';
import { QUESTIONS, SCREENS } from '../src/content/stickwijzer/questions';
import {
  hogql as runHogql,
  LIVE_HOSTS,
  LIVE_VISITORS,
  readPosthogConfig as readConfig,
  type PosthogConfig,
} from '../src/analytics-report/hogql';
import { placementComponentSql } from '../src/analytics-report/placements';
import { collectBrandPages, collectSiteSearch, collectVersus, countBreakdown, type QueryContext } from '../src/analytics-report/siteSections';
import {
  AI_REFERRER_DOMAINS,
  AI_UTM_SOURCES,
  formatReport,
  type ConversionData,
  type Count,
  type Period,
  type ScreenStep,
  fillWeeks,
  socialEntrySql,
  START_WEEKS,
  weeklyStartsQuery,
} from '../src/analytics-report/conversion';

const DAY = 86_400_000;

const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);
const literal = (time: number) =>
  `toDateTime('${new Date(time).toISOString().slice(0, 19).replace('T', ' ')}', 'UTC')`;

// Whole UTC days: [prevStart, curStart) is last week, [curStart, end) this week.
const end = Math.floor(Date.now() / DAY) * DAY;
const curStart = end - 7 * DAY;
const prevStart = end - 14 * DAY;
const current: Period = { start: isoDate(curStart), end: isoDate(end - DAY) };
const previous: Period = { start: isoDate(prevStart), end: isoDate(curStart - DAY) };

const BASE_FILTER = [
  `timestamp >= ${literal(prevStart)}`,
  `timestamp < ${literal(end)}`,
  LIVE_VISITORS,
].join(' AND ');
const IS_NOW = `timestamp >= ${literal(curStart)}`;

const hogql = (config: PosthogConfig, query: string) => runHogql(config, query, 'conversie-rapport');

const num = (value: unknown) => (typeof value === 'number' ? value : Number(value) || 0);

const queryContext = (config: PosthogConfig): QueryContext => ({
  run: (query) => hogql(config, query),
  baseFilter: BASE_FILTER,
  isNow: IS_NOW,
});

/** Counts per breakdown value; `visitors` counts visitor-days instead of events. */
async function breakdown(
  config: { key: string; projectId: string },
  event: string,
  keyExpression: string,
  unit: 'events' | 'visitors' = 'events',
): Promise<Count[]> {
  return countBreakdown(queryContext(config), event, keyExpression, unit);
}

/** Social visits, starts, comparison visits and shop clicks per entry campaign. */
async function socialCampaigns(config: { key: string; projectId: string }) {
  const campaign = socialEntrySql('toString(session.$entry_utm_campaign)');
  const compare = `if(toString(properties.$pathname) IN ('/sticks', '/zaalsticks'), ${campaign}, '')`;
  return {
    visits: await breakdown(config, '$pageview', campaign, 'visitors'),
    starts: await breakdown(config, 'quiz_start', campaign),
    compare: await breakdown(config, '$pageview', compare, 'visitors'),
    clicks: await breakdown(config, 'retailer_click', campaign),
  };
}

async function funnel(config: { key: string; projectId: string }): Promise<Count[]> {
  const steps = ['visitors', 'started', 'route', 'completed', 'clicked', 'clickers'];
  const conditions = [
    'pv > 0 OR s > 0 OR k > 0',
    's > 0',
    's > 0 AND r > 0',
    's > 0 AND c > 0',
    's > 0 AND c > 0 AND k > 0 AND lastClick >= firstAdvice',
    'k > 0',
  ];
  const columns = conditions.flatMap((condition) => [
    `countIf(isNow AND (${condition}))`,
    `countIf(NOT isNow AND (${condition}))`,
  ]);
  const rows = await hogql(
    config,
    `SELECT ${columns.join(', ')} FROM (
       SELECT distinct_id, toDate(timestamp) AS day, max(${IS_NOW}) AS isNow,
         countIf(event = '$pageview') AS pv,
         countIf(event = 'advice_started') AS s,
         countIf(event = 'route_selected') AS r,
         countIf(event = 'advice_completed') AS c,
         countIf(event = 'retailer_click') AS k,
         minIf(timestamp, event = 'advice_completed') AS firstAdvice,
         maxIf(timestamp, event = 'retailer_click') AS lastClick
       FROM events WHERE ${BASE_FILTER}
       GROUP BY distinct_id, day
     )`,
  );
  const row = rows[0] ?? [];
  return steps.map((key, index) => ({
    key,
    now: num(row[index * 2]),
    before: num(row[index * 2 + 1]),
  }));
}

/** A quoted HogQL string list of exact values, lower case: 'a', 'b'. */
const sqlList = (values: readonly string[]) => values.map((v) => `'${v.toLowerCase().replace(/'/g, '')}'`).join(', ');

/**
 * Visits from an AI assistant per "source → landing path" (decision log
 * 2026-10-28). A visit is one visitor on one day (cookieless: no session
 * ids). Its landing page, utm_source and referring domain all come from the
 * day's FIRST pageview: argMin over a tuple, because argMin over a nullable
 * column would skip empty values and take them from a later pageview. Only
 * exact AI values count (AI_UTM_SOURCES, AI_REFERRER_DOMAINS); each visit
 * yields one row, so nothing is counted twice.
 */
async function aiVisits(config: { key: string; projectId: string }): Promise<Count[]> {
  const utm = sqlList(Object.keys(AI_UTM_SOURCES));
  const domains = sqlList(Object.keys(AI_REFERRER_DOMAINS));
  const rows = await hogql(
    config,
    `SELECT k, countIf(isNow) AS now, countIf(NOT isNow) AS before FROM (
       SELECT
         if(utm IN (${utm}), concat('utm:', utm), ref) AS source,
         concat(source, ' → ', path) AS k,
         isNow, utm, ref
       FROM (
         SELECT distinct_id, toDate(timestamp) AS day, max(${IS_NOW}) AS isNow,
           argMin(tuple(
             lower(coalesce(toString(properties.utm_source), '')),
             lower(coalesce(toString(properties.$referring_domain), '')),
             coalesce(toString(properties.$pathname), '/')
           ), timestamp) AS first,
           tupleElement(first, 1) AS utm,
           tupleElement(first, 2) AS ref,
           tupleElement(first, 3) AS path
         FROM events WHERE event = '$pageview' AND ${BASE_FILTER}
         GROUP BY distinct_id, day
       )
       WHERE utm IN (${utm}) OR ref IN (${domains})
     )
     GROUP BY k ORDER BY now DESC LIMIT 200`,
  );
  return rows.map(([key, now, before]) => ({
    key: typeof key === 'string' ? key : '',
    now: num(now),
    before: num(before),
  }));
}

async function otherHostEvents(config: { key: string; projectId: string }): Promise<number> {
  const hosts = LIVE_HOSTS.map((host) => `'${host}'`).join(', ');
  const rows = await hogql(
    config,
    `SELECT count() FROM events
     WHERE ${IS_NOW} AND timestamp < ${literal(end)}
       AND coalesce(toString(properties.$host), '') NOT IN (${hosts})`,
  );
  return num(rows[0]?.[0]);
}

/**
 * Required questions asked in every route, in the order of the START flow.
 * Questions that only show after a certain answer (`showWhen`) are left out:
 * fewer answers there are not drop-off.
 */
function commonStepOrder(): QuestionId[] {
  const order: QuestionId[] = [];
  for (const screen of SCREENS.START) {
    for (const id of screen.order ?? [...screen.questions, ...(screen.optional ?? [])]) {
      const meta = QUESTION_META[id];
      const always = QUESTIONS[id].showWhen === undefined;
      if (meta.required && meta.routes.length === 3 && always && !order.includes(id)) order.push(id);
    }
  }
  return order;
}

/**
 * Per route, the screens after the route choice, each recognised by its first
 * required question that is always asked (not one that depends on an answer).
 */
function routeScreenSteps(): Record<string, ScreenStep[]> {
  const result: Record<string, ScreenStep[]> = {};
  for (const [route, screens] of Object.entries(SCREENS)) {
    result[route] = screens.slice(1).flatMap((screen) => {
      const questionId = screen.questions.find((id) => QUESTIONS[id].showWhen === undefined);
      return questionId ? [{ title: screen.title, questionId }] : [];
    });
  }
  return result;
}

async function main() {
  const config = readConfig();

  // Sequential on purpose: PostHog allows only a few concurrent queries.
  const data: ConversionData = {
    current,
    previous,
    events: [
      ...(await breakdown(config, '$pageview', `'$pageview'`)),
      ...(await breakdown(config, 'retailer_click', `'retailer_click'`)),
    ],
    funnel: await funnel(config),
    questions: await breakdown(config, 'question_answered', 'properties.questionId', 'visitors'),
    questionsByRoute: await breakdown(
      config,
      'question_answered',
      `concat(toString(properties.route), '|', toString(properties.questionId))`,
      'visitors',
    ),
    adviceByRoute: await breakdown(config, 'advice_completed', 'properties.route', 'visitors'),
    adviceOutcomes: await breakdown(config, 'advice_completed', 'properties.answerKey'),
    feedback: await breakdown(config, 'advice_feedback_submitted', 'properties.answerKey'),
    // The place as the component it stands for: the places changed on 2026-12-01 (placements.ts).
    clicksByPlacement: await breakdown(config, 'retailer_click', placementComponentSql()),
    clicksByLinkType: await breakdown(config, 'retailer_click', 'properties.linkType'),
    clicksByRetailer: await breakdown(config, 'retailer_click', 'properties.retailer'),
    clicksByAdviceRole: await breakdown(
      config,
      'retailer_click',
      `if(coalesce(toString(properties.adviceRole), '') = '', '', concat(toString(properties.adviceRole), ' · plek ', toString(properties.adviceRank)))`,
    ),
    clicksByProduct: await breakdown(
      config,
      'retailer_click',
      // Most product names already start with the brand ("Grays Grays JB 10").
      `if(startsWith(toString(properties.productName), toString(properties.brand)), toString(properties.productName), concat(toString(properties.brand), ' ', toString(properties.productName)))`,
    ),
    clicksByPage: await breakdown(config, 'retailer_click', 'properties.$pathname'),
    pageviewsByPage: await breakdown(config, '$pageview', 'properties.$pathname'),
    // Grouped into channels in the report (sourceLabel). Optional, like the dead-click elements.
    visitorsByReferrer: await breakdown(
      config,
      '$pageview',
      `if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct'))`,
      'visitors',
    ).catch(() => []),
    // Landing pages of visitors from an AI assistant ("source → path"); the report keeps only AI sources.
    aiLandingPages: await aiVisits(config).catch((error: unknown) => {
      console.error(`AI-bezoeken overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    // The north star of the marketing machine (docs/marketing/weekrapport.md): starts from social, by entry UTM.
    socialStarts: await breakdown(
      config,
      'quiz_start',
      socialEntrySql('toString(session.$entry_utm_source)'),
    ).catch((error: unknown) => {
      console.error(`Starts uit social overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    socialVisits: await breakdown(config, '$pageview', socialEntrySql('toString(session.$entry_utm_source)'), 'visitors').catch((error: unknown) => {
      console.error(`Bezoeken uit social overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    // Twelve weeks, Monday to Sunday: the series behind the graph in the Marketingstudio.
    socialWeeks: await hogql(config, weeklyStartsQuery(isoDate(end - (START_WEEKS * 7 + ((new Date(end).getUTCDay() + 6) % 7)) * DAY), LIVE_VISITORS))
      .then((rows) => fillWeeks(rows, isoDate(end)))
      .catch((error: unknown) => {
        console.error(`Starts per week overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
        return undefined;
      }),
    socialClicks: await breakdown(config, 'retailer_click', socialEntrySql('toString(session.$entry_utm_source)')).catch((error: unknown) => {
      console.error(`Winkelkliks uit social overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    // Per social campaign, for the content lines in the Weekrapport (docs/marketing/weekrapport.md).
    socialCampaigns: await socialCampaigns(config).catch((error: unknown) => {
      console.error(`Campagnes uit social overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    // The search in the header, the brand pages and the series pages (decision log 2026-11-24): optional, like the social sections.
    siteSearch: await collectSiteSearch(queryContext(config)).catch((error: unknown) => {
      console.error(`Zoeken in de header overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    brandPages: await collectBrandPages(queryContext(config)).catch((error: unknown) => {
      console.error(`Merkpagina's overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    versus: await collectVersus(queryContext(config)).catch((error: unknown) => {
      console.error(`Reekspagina's overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }),
    // The hero routes have their own event since 2026-12-03; both show in the same table.
    homeBlocks: [
      ...(await breakdown(config, 'home_block_click', `concat(toString(properties.block), ' → ', toString(properties.target))`)),
      ...(await breakdown(config, 'homepage_hero_cta_click', `concat('hero-knop ', toString(properties.cta_type), ' → ', toString(properties.destination))`)),
    ],
    deadClicksByPage: await breakdown(config, '$dead_click', 'properties.$pathname'),
    // Tag and text of the clicked element. Optional: an empty table when PostHog cannot answer.
    deadClicksByElement: await breakdown(
      config,
      '$dead_click',
      // elements_chain starts with the clicked element: its tag, then its attributes (text="…").
      `concat(toString(properties.$pathname), ' · ', extract(elements_chain, '^([a-zA-Z0-9-]+)'), ' · "', substring(extract(elements_chain, '^[^;]*?text="([^"]*)"'), 1, 40), '"')`,
    ).catch((error: unknown) => {
      console.error(`Dead clicks per element overgeslagen: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }),
    rageClicksByPage: await breakdown(config, '$rageclick', 'properties.$pathname'),
    otherHostEvents: await otherHostEvents(config),
  };
  console.log(formatReport(data, commonStepOrder(), routeScreenSteps()));
}

main().catch((error: unknown) => {
  console.log(`# Conversie-rapport mislukt\n\n${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
