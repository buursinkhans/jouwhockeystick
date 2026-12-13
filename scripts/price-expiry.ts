// Daily publishing, reasons c (decision log 2026-11-09) and d (2026-12-12). Read-only.
// Prints four lines: "build=true" or "build=false" and the reason for c, then
// "refresh=true" or "refresh=false" and the reason for d.
// Usage: npm run --silent price:expiry -- <live build date, ISO; empty = unknown> [<live price date, line 3 of version.txt>] [<date of the fresh prices, empty = none>]
import { getAllProducts } from '../src/catalog/index';
import { getOffers } from '../src/catalog/offers/index';
import { priceExpiryDecision } from '../src/catalog/offers/expiry';
import { refreshDecision } from '../src/catalog/offers/refresh';
import { getShoes } from '../src/catalog/shoes/index';
import { getShoeOffers } from '../src/catalog/shoes/offers';

const [builtIso = '', livePrices = '', fresh = ''] = process.argv.slice(2);
const now = new Date();
const isoDay = (v: string) => (/^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

// Every read date the site shows a price with: sticks (also from the feeds) and shoes.
const offers = [
  ...getAllProducts(now, { includeImported: true }).flatMap(getOffers),
  ...getShoes({ includeImported: true }).flatMap(getShoeOffers),
];
const readDates = offers.flatMap((offer) => (offer.priceEur !== null && offer.readAt ? [offer.readAt] : []));

const decision = priceExpiryDecision(readDates, builtIso || null, now);
console.log(`build=${decision.build}`);
console.log(decision.reason);

// Reason d: the live prices are the night of line 3, else (an older build, or main's prices) the build date.
const live = isoDay(livePrices) ?? (builtIso ? new Date(builtIso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' }) : null);
const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const refresh = refreshDecision(isoDay(live ?? ''), isoDay(fresh), today);
console.log(`refresh=${refresh.build}`);
console.log(refresh.reason);
