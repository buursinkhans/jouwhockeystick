/**
 * Winkelscore (Marketingstudio, tab Verkoop; decision log 2026-12-12): per partner shop how many
 * sticks it has with a current price, how often it is the one "Laagste totaalprijs" (the same rule
 * as the badge in "Waar te koop", isStrictlyLowest), and the shop clicks the site counted
 * (PostHog retailer_click, all seven shops). Orders and conversion come from the networks in the
 * same sealed sales file. For the owner only: commission plays no part here, and none of these
 * figures ever reaches the site, the sorting or the advice score.
 */
import type { Product } from '@/catalog/types';
import { comparableOffers, isStrictlyLowest, sortOffers, type Offer } from '@/catalog/offers/sort';
import type { RetailerId } from '@/lib/retailers';
import { LIVE_VISITORS } from '@/analytics-report/hogql';
import type { Period } from '@/analytics-report/sales';

/** The partner id in the sales figures (scripts/daily-sales.ts) for each shop on the site. */
export const PARTNER_OF: Readonly<Record<RetailerId, string>> = {
  bolcom: 'bol',
  passasports: 'passahockey',
  plutosport: 'plutosport',
  hockeycity: 'hockeycity',
  daka: 'daka',
  decathlon: 'decathlon',
  jumbosports: 'jumbosports',
};

export type ShopStickScore = {
  /** Sticks this shop sells with a current price (at most 14 days old) and in stock. */
  sticks: number;
  /** Of those, sticks where at least one other shop has a current price too: the ones that can be compared. */
  vergelijkbaar: number;
  /** Sticks where this shop is the one "Laagste totaalprijs" (strictly lowest, shipping known). */
  laagste: number;
  /** Sticks only this shop has with a current price. */
  alleen: number;
};

export type ShopScore = {
  /** YYYY-MM-DD (UTC) the catalog was read. */
  peildatum: string;
  /** Sticks in the catalog (curated and from the feeds). */
  sticksTotaal: number;
  winkels: Record<string, ShopStickScore>;
};

const zero = (): ShopStickScore => ({ sticks: 0, vergelijkbaar: 0, laagste: 0, alleen: 0 });

/** The catalog half of the score: counted the way "Waar te koop" shows it, for any length. */
export function shopStickScore(products: readonly Product[], getOffers: (p: Product) => Offer[], now: Date): ShopScore {
  const winkels: Record<string, ShopStickScore> = Object.fromEntries(Object.values(PARTNER_OF).map((id) => [id, zero()]));
  for (const product of products) {
    const comparable = comparableOffers(sortOffers(getOffers(product), { size: null, now }), { size: null, now });
    const shops = [...new Set(comparable.map((o) => o.retailer))];
    for (const shop of shops) {
      const score = winkels[PARTNER_OF[shop]]!;
      score.sticks += 1;
      if (shops.length > 1) score.vergelijkbaar += 1;
      else score.alleen += 1;
    }
    const top = comparable[0];
    if (top && isStrictlyLowest(comparable)) winkels[PARTNER_OF[top.retailer]]!.laagste += 1;
  }
  return { peildatum: now.toISOString().slice(0, 10), sticksTotaal: products.length, winkels };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RETAILER_IDS = Object.keys(PARTNER_OF) as RetailerId[];

/** Shop clicks on the site per shop, all seven (siteClicks.ts has only the three whose network gives none). */
export function shopClicksQuery(period: Period): string {
  if (!DATE.test(period.from) || !DATE.test(period.to)) throw new Error('ongeldige periode');
  const at = (date: string) => `toDateTime('${date} 00:00:00', 'Europe/Amsterdam')`;
  return [
    'SELECT toString(properties.retailer) AS winkel, count() AS kliks FROM events',
    `WHERE event = 'retailer_click' AND properties.retailer IN (${RETAILER_IDS.map((id) => `'${id}'`).join(', ')})`,
    `AND timestamp >= ${at(period.from)} AND timestamp < ${at(period.to)} + INTERVAL 1 DAY`,
    `AND ${LIVE_VISITORS}`,
    'GROUP BY winkel',
  ].join(' ');
}

/** Clicks per partner id; a shop without a row had no clicks. */
export function parseShopClicks(rows: readonly unknown[][]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(Object.values(PARTNER_OF).map((id) => [id, 0]));
  for (const [shop, count] of rows) {
    const n = Number(count);
    if (typeof shop === 'string' && shop in PARTNER_OF && Number.isFinite(n)) out[PARTNER_OF[shop as RetailerId]] = n;
  }
  return out;
}
