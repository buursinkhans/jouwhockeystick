/**
 * Shop clicks from PostHog (`retailer_click`) for the shops whose network gives
 * no clicks: Daka, Jumbo Sports and Decathlon. Same visitor filter as every
 * report; days are Amsterdam days. Kept apart from the network clicks
 * (`Money.kliksSite`): PostHog filters bots and misses adblock users, so the
 * two are not comparable.
 */
import { LIVE_VISITORS } from './hogql';
import type { Period } from './sales';
import type { RetailerId } from '../lib/retailers';

/** Partner id in the sales figures, which for these shops is the retailer id on the event. */
export const SITE_CLICK_PARTNERS = ['daka', 'jumbosports', 'decathlon'] as const satisfies readonly RetailerId[];

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function siteClicksQuery(period: Period): string {
  if (!DATE.test(period.from) || !DATE.test(period.to)) throw new Error('ongeldige periode');
  const at = (date: string) => `toDateTime('${date} 00:00:00', 'Europe/Amsterdam')`;
  return [
    'SELECT toString(properties.retailer) AS winkel, count() AS kliks FROM events',
    `WHERE event = 'retailer_click' AND properties.retailer IN (${SITE_CLICK_PARTNERS.map((id) => `'${id}'`).join(', ')})`,
    `AND timestamp >= ${at(period.from)} AND timestamp < ${at(period.to)} + INTERVAL 1 DAY`,
    `AND ${LIVE_VISITORS}`,
    'GROUP BY winkel',
  ].join(' ');
}

/** Clicks per partner; a shop without a row had no clicks. */
export function parseSiteClicks(rows: readonly unknown[][]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(SITE_CLICK_PARTNERS.map((id) => [id, 0]));
  for (const [shop, count] of rows) {
    const n = Number(count);
    if (typeof shop === 'string' && shop in out && Number.isFinite(n)) out[shop] = n;
  }
  return out;
}
