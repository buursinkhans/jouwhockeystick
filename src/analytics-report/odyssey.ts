/**
 * Odyssey Partnerships (Decathlon NL, contract 1318): sales per `utm_content` (the place on
 * our site) from the Data API (decision log 2026-12-01). Counts only: amounts and commission
 * are dropped here, also for the sealed daily figures (owner's choice). Clicks do not come
 * from Odyssey: they come from PostHog, like at Daka. Pure functions; the calls live in
 * partnerApi.ts.
 *
 * The answer format is only partly documented (partnerships-docs.odysseyattribution.co,
 * read 2026-12-01), so the reader accepts several shapes:
 * 1. the documented `per-content` answer: an object keyed by the utm_content label, each
 *    value with `conversions` and `returned_transactions` (also wrapped in `data`);
 * 2. a list of such rows, with the label in `utm_content` (or `content`), or without a label;
 * 3. a list of transactions with a status and a utm_content, one sale per row.
 * In shapes 1 and 2 a sale is a conversion minus a returned transaction (the aggregate has
 * no count per status). In shape 3 only open and approved transactions count.
 */
import type { PassaRow } from './sales';
import { zeroWithoutOrders, type Money } from './salesMoney';

/** Why the Decathlon clicks are not in the report. */
export const ODYSSEY_CLICKS_NOTE = 'zie PostHog';

/** Statuses that count: open (still to be approved) and approved. */
const COUNTED = new Set(['open', 'pending', 'new', 'approved', 'accepted', 'confirmed', 'valid']);

const num = (value: unknown): number | null => {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? n : null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** Unwraps `{ data: ... }` (or `results`, `items`, `transactions`) once. */
function unwrap(body: unknown): unknown {
  if (!isObject(body)) return body;
  for (const key of ['data', 'results', 'items', 'transactions']) {
    if (key in body && (Array.isArray(body[key]) || isObject(body[key]))) return body[key];
  }
  return body;
}

/** One aggregate row: conversions minus returned transactions, never below zero. */
function netConversions(row: Record<string, unknown>): number {
  const conversions = num(row.conversions) ?? 0;
  const returned = num(row.returned_transactions) ?? 0;
  return Math.max(0, conversions - returned);
}

function label(row: Record<string, unknown>): string {
  const raw = row.utm_content ?? row.content ?? row.utmContent;
  return typeof raw === 'string' ? raw : '';
}

function statusOf(row: Record<string, unknown>): string | null {
  const raw = row.status ?? row.state ?? row.commission_status ?? row.commissionStatus;
  return typeof raw === 'string' ? raw.trim().toLowerCase() : null;
}

/**
 * Sales per utm_content. Rejected, cancelled, deleted and returned transactions do not count,
 * nor does a status we do not know. A transaction without a status counts.
 */
export function odysseySales(body: unknown): PassaRow[] {
  const data = unwrap(body);
  const sales = new Map<string, number>();
  const addSale = (reference: string, count: number) => {
    if (count > 0) sales.set(reference, (sales.get(reference) ?? 0) + count);
    else if (!sales.has(reference)) sales.set(reference, 0);
  };

  if (isObject(data)) {
    // Shape 1: keyed by the utm_content label.
    for (const [key, value] of Object.entries(data)) {
      if (isObject(value) && 'conversions' in value) addSale(key, netConversions(value));
    }
  } else if (Array.isArray(data)) {
    for (const item of data) {
      if (!isObject(item)) continue;
      if ('conversions' in item) {
        // Shape 2: aggregate rows.
        addSale(label(item), netConversions(item));
        continue;
      }
      // Shape 3: one transaction per row.
      const status = statusOf(item);
      addSale(label(item), status === null || COUNTED.has(status) ? 1 : 0);
    }
  }
  return [...sales].map(([reference, count]) => ({ reference, clicks: 0, sales: count }));
}

/** The daily figures for Decathlon: the number of sales only (no clicks, no amounts; zero without sales). */
export function odysseyMoney(body: unknown): Money {
  const orders = odysseySales(body).reduce((sum, row) => sum + row.sales, 0);
  return zeroWithoutOrders({ kliks: null, orders, omzet: null, commissie: null });
}

const idOf = (value: unknown): string | null => {
  const n = num(value);
  return n === null || !Number.isInteger(n) || n <= 0 ? null : String(n);
};

/**
 * The advertiser account of our contract, from `GET /publishers/{publisher}/contracts`. That
 * answer is not documented for publishers (the example is `null`); the advertiser side shows
 * one object per partner with `id`, `name`, `website` and a nested `contract`. So: the row
 * whose contract id is ours, else the row whose website is decathlon.nl, else the row named
 * Decathlon NL. Its `advertiser_id` (or `advertiser.id`, else its own `id`) is the advertiser.
 */
export function odysseyAdvertiserId(body: unknown, contractId: string, host: string, name: string): string | null {
  const data = unwrap(body);
  const rows = (Array.isArray(data) ? data : isObject(data) ? Object.values(data) : []).filter(isObject);
  const contractOf = (row: Record<string, unknown>) =>
    idOf(row.contract_id) ?? idOf(row.contractId) ?? (isObject(row.contract) ? idOf(row.contract.id) : null);
  const hostOf = (row: Record<string, unknown>) => {
    try {
      return typeof row.website === 'string' ? new URL(row.website.includes('://') ? row.website : `https://${row.website}`).hostname.replace(/^www\./, '') : null;
    } catch {
      return null;
    }
  };
  const row =
    rows.find((r) => contractOf(r) === contractId) ??
    rows.find((r) => hostOf(r) === host.replace(/^www\./, '')) ??
    rows.find((r) => typeof r.name === 'string' && r.name.trim().toLowerCase() === name.toLowerCase());
  if (!row) return null;
  return idOf(row.advertiser_id) ?? idOf(row.advertiserId) ?? (isObject(row.advertiser) ? idOf(row.advertiser.id) : null) ?? idOf(row.id);
}

/** Odyssey wants dates as dd-mm-yyyy. */
export function odysseyDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}-${m}-${y}`;
}
