/**
 * Which PostHog events count as a visitor, for every report (decision log
 * 2026-11-27). The old filter matched on $raw_user_agent, a property the site
 * does not send, so it removed nothing. This one uses three properties that
 * are on every browser event: the time zone, the screen and the window width.
 *
 * Every event falls in exactly one group; the first that applies wins, so nothing is taken
 * off twice and the groups add up to the total (decision log 2026-12-06):
 *
 * 1. `development`: not the live site (a preview or localhost). Only seen when the host is not
 *    filtered; the reports filter on the live hosts first.
 * 2. `ai_agent`: the browser name is an AI assistant that fetches pages for a person (only "Claude" has
 *    been seen so far). Not a visitor in the figures, and counted apart because it says something
 *    about how the site is found by AI search.
 * 3. `technical`: marks of an automated browser. No or a UTC time zone, a 800 x 600 screen, a window
 *    more than 1.5 times as wide as the screen, or a browser name that says bot, crawler or headless.
 * 4. `outside`: the time zone of the browser is outside Europe. The project stores no GeoIP, so this says
 *    where the browser thinks it is, not where the visitor is (a VPN, a holiday, a phone set to another
 *    zone). Not necessarily a bot, but not the visitor this Dutch site is for; counted apart, not in the figures.
 * 5. `visitor`: everything else.
 *
 * Not a reason to leave someone out, on its own: no referrer, desktop Chrome, a single page view, a
 * visit from outside Europe being a bot. Those are checked, not assumed (docs/audits).
 *
 * The user agent itself is not available: the SDK sends `$raw_user_agent`, but PostHog removes it
 * after reading it, so the browser name (`$browser`) is what is left to go by.
 *
 * This is a strong indication, not proof: a real visitor outside Europe is left out, and a bot that
 * looks like a European phone stays in. It only changes how the reports read the data; tracking on
 * the site is unchanged and no event is deleted.
 */

/** Time zones of European places whose name does not start with "Europe/". */
export const EXTRA_EUROPEAN_ZONES = [
  'Arctic/Longyearbyen',
  'Asia/Famagusta',
  'Asia/Nicosia',
  'Atlantic/Azores',
  'Atlantic/Canary',
  'Atlantic/Faroe',
  'Atlantic/Madeira',
  'Atlantic/Reykjavik',
] as const;

/** Browser names that say the visit is automated. Matched on `$browser`, the only user-agent property that arrives. */
export const BOT_BROWSER_PATTERN = '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview';

/**
 * Browser names of AI assistants that fetch a page for a person. Only a name that has been seen in our own data
 * is listed ("Claude", 2 page views in 30 days, 2026-12-06): no rule without evidence. Add a name here when
 * it shows up in the reports, not before.
 */
export const AI_AGENT_BROWSER_PATTERN = '(?i)claude';

export const NO_LOCAL_ZONES = ['', 'UTC', 'Etc/UTC', 'Etc/Unknown'] as const;

const list = (values: readonly string[]) => values.map((v) => `'${v}'`).join(', ');
const number = (property: string) => `coalesce(toFloat(properties.${property}), 0)`;
const ZONE = `coalesce(toString(properties.$timezone), '')`;

const BROWSER = `coalesce(toString(properties.$browser), '')`;

/** HogQL condition on an event: the browser is an AI assistant fetching a page. */
export const AI_AGENT = `match(${BROWSER}, '${AI_AGENT_BROWSER_PATTERN}')`;

/** HogQL condition on an event: it carries a mark of an automated browser. */
export const TECHNICAL_BOT = [
  `${ZONE} IN (${list(NO_LOCAL_ZONES)})`,
  `(${number('$screen_width')} = 800 AND ${number('$screen_height')} = 600)`,
  `(${number('$screen_width')} > 0 AND ${number('$viewport_width')} > 1.5 * ${number('$screen_width')})`,
  `match(${BROWSER}, '${BOT_BROWSER_PATTERN}')`,
].join(' OR ');

/** HogQL condition on an event: its time zone is European. */
export const IN_EUROPE = `(${ZONE} LIKE 'Europe/%' OR ${ZONE} IN (${list(EXTRA_EUROPEAN_ZONES)}))`;

/** HogQL condition on an event: it counts in the figures. */
export const VISITOR = `NOT (${AI_AGENT}) AND NOT (${TECHNICAL_BOT}) AND ${IN_EUROPE}`;

/** HogQL expression naming the group of an event, to show what was left out. Order = precedence. */
export const VISITOR_SEGMENT = `multiIf(${AI_AGENT}, 'ai_agent', ${TECHNICAL_BOT}, 'technical', NOT ${IN_EUROPE}, 'outside', 'visitor')`;

/** The groups in the order they are checked; an event is counted in the first that applies. */
export const TRAFFIC_GROUPS = ['development', 'ai_agent', 'technical', 'outside', 'visitor'] as const;
export type TrafficGroup = (typeof TRAFFIC_GROUPS)[number];

/** Like VISITOR_SEGMENT, with the live-site check in front: every host, every event, one group each. */
export const TRAFFIC_SEGMENT = (liveHosts: readonly string[]) =>
  `multiIf(properties.$host NOT IN (${list(liveHosts)}), 'development', ${VISITOR_SEGMENT})`;

/**
 * Page views, sessions and visitor ids per group over a period, for the report that shows what was
 * left out and why. The groups are exclusive, so the rows add up to the total of page views.
 * `from` and `to` are YYYY-MM-DD (UTC).
 */
export function trafficGroupsQuery(from: string, to: string, liveHosts: readonly string[]): string {
  return `SELECT ${TRAFFIC_SEGMENT(liveHosts)} AS groep, count() AS paginaweergaven, uniq(toString(properties.$session_id)) AS sessies, uniq(distinct_id) AS bezoekers
FROM events
WHERE event = '$pageview' AND timestamp >= toDateTime('${from} 00:00:00') AND timestamp < toDateTime('${to} 00:00:00') + INTERVAL 1 DAY
GROUP BY groep ORDER BY paginaweergaven DESC`;
}
