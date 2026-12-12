// What social brings to the site (owner decision 2026-12-12): visitors whose
// first pageview of the day came from a social network, and how many of them
// started the stickwijzer or clicked to a shop that day. Per day, per network
// and per campaign (utm_campaign / utm_content), so the Marketingstudio can
// show it per post. Counts only: no persons, no amounts. The query runs in
// scripts/daily-metrics.ts; this file holds the pure part.
import '@/lib/zodSetup';
import { z } from 'zod';
import { sourceLabel } from '../analytics-report/conversion';

const TZ = 'Europe/Amsterdam';

/** Days in the social part: four weeks, so a post from three weeks ago still shows. */
export const SOCIAL_DAYS = 28;

/** The networks we report on; anything else from social is "overig". */
export const SOCIAL_CHANNELS = ['instagram', 'facebook', 'youtube', 'tiktok', 'pinterest'] as const;
export type SocialChannel = (typeof SOCIAL_CHANNELS)[number] | 'overig';

const Counts = z.object({ bezoekers: z.number(), wijzerStart: z.number(), winkelklikken: z.number() });
export type Counts = z.infer<typeof Counts>;

export const Social = z.object({
  periode: z.object({ start: z.string(), end: z.string() }),
  /** Every day of the period, all networks together. */
  dagen: z.array(Counts.extend({ date: z.string() })),
  kanalen: z.array(Counts.extend({ kanaal: z.string() })),
  /** Per utm_campaign and utm_content (cleaned), most visitors first; at most MAX_CAMPAIGNS. */
  campagnes: z.array(Counts.extend({ kanaal: z.string(), campagne: z.string(), inhoud: z.string() })),
});
export type Social = z.infer<typeof Social>;

export const MAX_CAMPAIGNS = 40;

/**
 * The network of a source key ("utm:<utm_source>" or the referring domain), or
 * null when the visit did not come from social. Uses the same labels as the
 * weekly report (sourceLabel), so `utm_source=ig` counts as Instagram.
 */
export function socialChannel(key: string): SocialChannel | null {
  const k = key.toLowerCase();
  // Pinterest uses country hosts (nl.pinterest.com), which sourceLabel would name after the country.
  if (k === 'utm:pinterest' || k === 'utm:pin' || /(^|\.)pinterest\.|(^|\.)pin\.it$/.test(k)) return 'pinterest';
  const label = sourceLabel(k);
  if (!label.startsWith('Social: ')) return null;
  const name = label.slice('Social: '.length);
  if (name.includes('instagram')) return 'instagram';
  if (name.includes('facebook')) return 'facebook';
  if (name.includes('youtube') || name === 'youtu') return 'youtube';
  if (name.includes('tiktok')) return 'tiktok';
  if (name.includes('pinterest')) return 'pinterest';
  return 'overig';
}

/** A utm value as a safe, short key: lower case, a-z 0-9 - _ only. Free text from a URL never reaches the studio as is. */
export function cleanUtm(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * One row per (day, source, campaign, content): visitor-days, how many of them
 * started the stickwijzer, and their shop clicks. The source, campaign and
 * content are those of the visitor's first pageview that day.
 */
export function socialQuery(first: string, last: string, visitorFilter: string): string {
  const at = (date: string) => `toDateTime('${date} 00:00:00', '${TZ}')`;
  const source = `if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct'))`;
  return `SELECT d, src, camp, cont, count() AS visitors, countIf(started > 0) AS starters, sum(clicks) AS clicks FROM (
    SELECT distinct_id, toString(toDate(toTimeZone(timestamp, '${TZ}'))) AS d,
      argMinIf(${source}, timestamp, event = '$pageview') AS src,
      argMinIf(coalesce(toString(properties.utm_campaign), ''), timestamp, event = '$pageview') AS camp,
      argMinIf(coalesce(toString(properties.utm_content), ''), timestamp, event = '$pageview') AS cont,
      countIf(event = 'advice_started') AS started,
      countIf(event = 'retailer_click') AS clicks
    FROM events
    WHERE timestamp >= ${at(first)} AND timestamp < ${at(nextDay(last))} AND ${visitorFilter}
      AND event IN ('$pageview', 'advice_started', 'retailer_click')
    GROUP BY distinct_id, d
    HAVING countIf(event = '$pageview') > 0
  ) GROUP BY d, src, camp, cont ORDER BY d LIMIT 10000`;
}

const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0);
const zero = (): Counts => ({ bezoekers: 0, wijzerStart: 0, winkelklikken: 0 });
const add = (a: Counts, b: Counts) => {
  a.bezoekers += b.bezoekers;
  a.wijzerStart += b.wijzerStart;
  a.winkelklikken += b.winkelklikken;
};

/** Rows of socialQuery to the social part; `days` is every date of the period, oldest first. */
export function parseSocial(rows: readonly unknown[][], days: readonly string[]): Social {
  const byDay = new Map(days.map((d) => [d, zero()]));
  const byChannel = new Map<string, Counts>();
  const byCampaign = new Map<string, Counts & { kanaal: string; campagne: string; inhoud: string }>();
  for (const r of rows) {
    const channel = socialChannel(String(r[1] ?? ''));
    const day = byDay.get(String(r[0] ?? ''));
    if (!channel || !day) continue;
    const c: Counts = { bezoekers: num(r[4]), wijzerStart: num(r[5]), winkelklikken: num(r[6]) };
    add(day, c);
    if (!byChannel.has(channel)) byChannel.set(channel, zero());
    add(byChannel.get(channel)!, c);
    const campagne = cleanUtm(r[2]);
    const inhoud = cleanUtm(r[3]);
    if (!campagne && !inhoud) continue;
    const key = `${channel}|${campagne}|${inhoud}`;
    if (!byCampaign.has(key)) byCampaign.set(key, { kanaal: channel, campagne, inhoud, ...zero() });
    add(byCampaign.get(key)!, c);
  }
  const most = (a: Counts, b: Counts) => b.bezoekers - a.bezoekers || b.winkelklikken - a.winkelklikken;
  return Social.parse({
    periode: { start: days[0] ?? '', end: days.at(-1) ?? '' },
    dagen: days.map((date) => ({ date, ...byDay.get(date)! })),
    kanalen: [...byChannel].map(([kanaal, c]) => ({ kanaal, ...c })).sort((a, b) => most(a, b) || a.kanaal.localeCompare(b.kanaal)),
    campagnes: [...byCampaign.values()]
      .sort((a, b) => most(a, b) || `${a.campagne}|${a.inhoud}`.localeCompare(`${b.campagne}|${b.inhoud}`))
      .slice(0, MAX_CAMPAIGNS),
  });
}
