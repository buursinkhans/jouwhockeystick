/**
 * Weekly sales report (counts only): clicks and orders per place on the site
 * and per stick, from the bol.com Affiliate Reporting API, the TradeTracker
 * reference report, the Awin transactions (Plutosport), the Daisycon
 * transaction export (Daka) and the Odyssey Partnerships Data API (Decathlon,
 * src/analytics-report/odyssey.ts). The repository is public, so this report never contains
 * revenue or commission (owner's choice, 2026-10-18). Pure functions; the
 * network calls live in scripts/sales-report.ts.
 */
import { RETAILER_PLACEMENTS, type RetailerPlacement } from '@/lib/retailers';
import { SHOP_PAGES } from '@/lib/analytics/shopPage';
import { ODYSSEY_CLICKS_NOTE } from './odyssey';

export type Period = { from: string; to: string };

/** One bol.com promotion-report row, reduced to counts. */
export type BolRow = {
  subId: string | null;
  name: string | null;
  clicks: number;
  orders: number;
};

/** One TradeTracker reference-report row: the reference is our placement. */
export type PassaRow = { reference: string; clicks: number; sales: number };

export type Source<T> = { rows: T[] } | { error: string };

/** A single number that may have failed to load, with the reason (never a key). */
export type Counted = { value: number } | { error: string };

export type SalesData = {
  current: Period;
  previous: Period;
  bol: { current: Source<BolRow>; previous: Source<BolRow> };
  passa: { current: Source<PassaRow>; previous: Source<PassaRow> };
  /** HockeyCity: the same TradeTracker reference report, campaign 27931 (decision log 2026-11-03). */
  hockeyCity?: { current: Source<PassaRow>; previous: Source<PassaRow> };
  /**
   * Plutosport via Awin (decision log 2026-11-11): sales per `clickref` (the placement)
   * from the transactions; Awin gives clicks only per advertiser, so `clicks` is the total
   * of all places. Rows carry `clicks: 0`: the per-place click cells stay "-".
   */
  plutosport?: {
    current: Source<PassaRow>;
    previous: Source<PassaRow>;
    clicks: { current: Counted; previous: Counted };
  };
  /** Daka via Daisycon (decision log 2026-11-12): sales per sub id (`ws`, the placement) from the export; no clicks. */
  daka?: { current: Source<PassaRow>; previous: Source<PassaRow> };
  /** Jumbo Sports via Daisycon (decision log 2026-12-01): like Daka, from the same export (programme 3672). */
  jumbosports?: { current: Source<PassaRow>; previous: Source<PassaRow> };
  /**
   * Decathlon via Odyssey Partnerships (decision log 2026-12-01): sales per `utm_content` (the
   * placement), provisional; no clicks from Odyssey, those come from PostHog.
   */
  decathlon?: { current: Source<PassaRow>; previous: Source<PassaRow> };
};

const PLACEMENT_LABELS: Record<RetailerPlacement, string> = {
  stickwijzer: 'Stickwijzer',
  productpagina: 'Stickpagina (oude plek, tot 1 dec)',
  compare_table: 'Stickpagina: vergelijkingsblok',
  card_chips: 'Productkaart: winkelknop (pagina niet bekend)',
  catalogus: 'Catalogus',
  vergelijk: 'Vergelijken',
  zaalkeuze: 'Zaalkeuze',
  schoenpagina: 'Schoenpagina',
  schoenencatalogus: 'Schoenenoverzicht',
  schoenwijzer: 'Schoenwijzer',
  blackfriday: 'Black Friday-pagina',
  versus: 'Reeksvergelijking',
  artikel: 'Kennisartikel',
};
const OTHER = 'Overig (andere of oude link)';

/** The pages that can stand in front of `card_chips` since 2026-12-06 (affiliateSubId). */
const PAGE_LABELS: Record<string, string> = {
  home: 'Startpagina',
  sticks: 'Veldsticks',
  zaalsticks: 'Zaalsticks',
  stickpagina: 'Stickpagina',
  stickwijzer: 'Stickwijzer',
  vergelijk: 'Vergelijken',
  versus: 'Reeksvergelijking',
  merk: 'Merkpagina',
  kennis: 'Kennisartikel',
  blog: 'Blog',
  hockeyschoenen: 'Schoenenoverzicht',
  schoenpagina: 'Schoenpagina',
  schoenmerk: 'Schoenenmerkpagina',
  schoenwijzer: 'Schoenwijzer',
  zoeken: 'Zoekresultaten',
  blackfriday: 'Black Friday-pagina',
};

/**
 * The label of a sub-ID. TradeTracker returns "_" as "-" (`card-chips`), which used to land in "Overig";
 * both spellings are read now. A sub-ID with a page, `zaalsticks_card_chips`, says page and place. An old
 * sub-ID (`card_chips`, `catalogus`, `productpagina`) keeps the label it had: the report does not say
 * which page it was, and none is made up (decision log 2026-12-06).
 */
export function placementLabel(value: string | null): string {
  const raw = value === null ? null : value.replaceAll('-', '_');
  if (raw !== null && (RETAILER_PLACEMENTS as readonly string[]).includes(raw)) {
    return PLACEMENT_LABELS[raw as RetailerPlacement];
  }
  const withPage = raw === null ? null : /^([a-z]+)_card_chips$/.exec(raw);
  const page = withPage?.[1];
  if (page && (SHOP_PAGES as readonly string[]).includes(page) && page in PAGE_LABELS) {
    return `${PAGE_LABELS[page]}: productkaart, winkelknop`;
  }
  return OTHER;
}

function toNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Reduces the bol.com promotion report to counts; amounts are dropped here. */
export function bolRows(body: unknown): BolRow[] {
  const items =
    body && typeof body === 'object' && 'items' in body
      ? (body as { items: unknown }).items
      : [];
  if (!Array.isArray(items)) return [];
  return items.map((item: Record<string, unknown>) => ({
    subId: typeof item.subId === 'string' && item.subId ? item.subId : null,
    name: typeof item.name === 'string' && item.name ? item.name : null,
    clicks: toNumber(item.clicks),
    orders: toNumber(item.orders),
  }));
}

function tag(block: string, name: string): string | null {
  const match = block.match(
    new RegExp(`<${name}(?:\\s[^>]*)?>([^<]*)</${name}>`),
  );
  return match ? match[1]!.trim() : null;
}

/** Parses the SOAP response of TradeTracker's getReportReference. */
export function passaRows(xml: string): PassaRow[] {
  return xml
    .split(/<item\b[^>]*ReportReferenceElement[^>]*>/)
    .slice(1)
    .map((block) => ({
      reference: tag(block, 'reference') ?? '',
      clicks: toNumber(tag(block, 'overallClickCount')),
      sales: toNumber(tag(block, 'saleCount')),
    }));
}

/**
 * Reduces the Awin transactions (GET /publishers/{id}/transactions/) to sales per
 * click reference: one sale per transaction that is not declined or deleted. Amounts
 * and commission are dropped here. The click reference is read from `clickRefs.clickRef`
 * or a top-level `clickRef` (the docs list both as conditional fields).
 */
export function awinSales(body: unknown): PassaRow[] {
  if (!Array.isArray(body)) return [];
  const sales = new Map<string, number>();
  for (const item of body) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const status = String(row.commissionStatus ?? row.status ?? '').toLowerCase();
    if (status === 'declined' || status === 'deleted') continue;
    const refs = row.clickRefs;
    const nested =
      refs && typeof refs === 'object' ? (refs as Record<string, unknown>).clickRef : undefined;
    const raw = nested ?? row.clickRef;
    const reference = typeof raw === 'string' ? raw : '';
    sales.set(reference, (sales.get(reference) ?? 0) + 1);
  }
  return [...sales].map(([reference, count]) => ({ reference, clicks: 0, sales: count }));
}

/** The clicks of one advertiser in the Awin advertiser performance report, or null when it has no row. */
export function awinClicks(body: unknown, advertiserId: string): number | null {
  if (!Array.isArray(body)) return null;
  const row = body.find(
    (item) => item && typeof item === 'object' && String((item as Record<string, unknown>).advertiserId) === advertiserId,
  ) as Record<string, unknown> | undefined;
  return row ? toNumber(row.clicks) : null;
}

/** The list of transactions in an export: the body itself, or the first array in an object (`data`, `transactions`, ...). */
function transactionList(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return [];
  const object = body as Record<string, unknown>;
  for (const key of ['data', 'transactions', 'items', 'results']) {
    if (Array.isArray(object[key])) return object[key] as unknown[];
  }
  return Object.values(object).find((value): value is unknown[] => Array.isArray(value)) ?? [];
}

/**
 * Reduces the Daisycon transaction export (export.daisycon.com/publishers/{id}/transactions/json)
 * to sales per sub id (`ws`, the placement): one sale per transaction that is not disapproved,
 * only for the Daka programme when the transaction says which programme it is. The export is not
 * documented, so both shapes of Daisycon's transactions are read: flat (`sub_id`, `status`) and
 * with `parts` (`parts[].subid`, `parts[].status`). Clicks are not in the export: they come
 * from PostHog. Amounts and commission are dropped here.
 */
export function daisyconSales(body: unknown, programId: string): PassaRow[] {
  const list = transactionList(body);
  const sales = new Map<string, number>();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    if (row.program_id !== undefined && String(row.program_id) !== programId) continue;
    const parts = Array.isArray(row.parts)
      ? row.parts.filter((part): part is Record<string, unknown> => !!part && typeof part === 'object')
      : [];
    const statuses = (parts.length ? parts.map((part) => part.status) : [row.status]).map((status) =>
      String(status ?? '').toLowerCase(),
    );
    // A transaction is a sale unless every part (or the transaction itself) is disapproved.
    if (statuses.length > 0 && statuses.every((status) => status === 'disapproved')) continue;
    const raw = parts.length ? (parts[0]!.subid ?? parts[0]!.sub_id) : (row.sub_id ?? row.subid);
    const reference = typeof raw === 'string' ? raw : '';
    sales.set(reference, (sales.get(reference) ?? 0) + 1);
  }
  return [...sales].map(([reference, count]) => ({ reference, clicks: 0, sales: count }));
}

/** Why the Daka clicks are not in the report. */
export const DAKA_CLICKS_NOTE = 'de export geeft geen kliks, zie PostHog';

type Totals = { clicks: number; orders: number };

function byPlacement<T>(
  rows: T[],
  key: (row: T) => string | null,
  count: (row: T) => Totals,
): Map<string, Totals> {
  const map = new Map<string, Totals>();
  for (const row of rows) {
    const label = placementLabel(key(row));
    const sum = map.get(label) ?? { clicks: 0, orders: 0 };
    const { clicks, orders } = count(row);
    map.set(label, {
      clicks: sum.clicks + clicks,
      orders: sum.orders + orders,
    });
  }
  return map;
}

function total(map: Map<string, Totals>): Totals {
  let clicks = 0;
  let orders = 0;
  for (const value of map.values()) {
    clicks += value.clicks;
    orders += value.orders;
  }
  return { clicks, orders };
}

function change(now: number, before: number): string {
  if (before === 0) return now === 0 ? '' : ' (nieuw)';
  const pct = Math.round(((now - before) / before) * 100);
  return ` (${pct >= 0 ? '+' : ''}${pct}%)`;
}

const bolCount = (r: BolRow): Totals => ({
  clicks: r.clicks,
  orders: r.orders,
});
const passaCount = (r: PassaRow): Totals => ({
  clicks: r.clicks,
  orders: r.sales,
});

export function formatSalesReport(data: SalesData): string {
  const lines: string[] = [
    '# Verkooprapport',
    '',
    `Week **${data.current.from} t/m ${data.current.to}**, vergeleken met ${data.previous.from} t/m ${data.previous.to}.`,
    '',
    '_Alleen aantallen: de repository is openbaar. Omzet en commissie zie je in het bol.com Partnerprogramma, TradeTracker, Awin, Daisycon en Odyssey Partnerships._',
    '',
  ];

  const tradeTracker = (
    name: string,
    source: { current: Source<PassaRow>; previous: Source<PassaRow> },
  ) => ({
    name,
    now:
      'error' in source.current
        ? source.current.error
        : byPlacement(source.current.rows, (r) => r.reference, passaCount),
    before:
      'error' in source.previous
        ? null
        : byPlacement(source.previous.rows, (r) => r.reference, passaCount),
    unit: 'verkopen',
  });

  const shops: {
    name: string;
    now: Map<string, Totals> | string;
    before: Map<string, Totals> | null;
    unit: string;
    /** Shops that count clicks only in total (Awin): the per-place click cells stay "-". */
    totalClicks?: { now: Counted; before: Counted };
    /** The count still changes (open transactions count): "(voorlopig)" in the summary. */
    provisional?: boolean;
  }[] = [
    {
      name: 'bol.com',
      now:
        'error' in data.bol.current
          ? data.bol.current.error
          : byPlacement(data.bol.current.rows, (r) => r.subId, bolCount),
      before:
        'error' in data.bol.previous
          ? null
          : byPlacement(data.bol.previous.rows, (r) => r.subId, bolCount),
      unit: 'bestellingen',
    },
    tradeTracker('PassaHockey', data.passa),
    ...(data.hockeyCity ? [tradeTracker('HockeyCity', data.hockeyCity)] : []),
    ...(data.plutosport
      ? [
          {
            ...tradeTracker('Plutosport', data.plutosport),
            totalClicks: { now: data.plutosport.clicks.current, before: data.plutosport.clicks.previous },
          },
        ]
      : []),
    ...(data.daka
      ? [
          {
            ...tradeTracker('Daka', data.daka),
            totalClicks: { now: { error: DAKA_CLICKS_NOTE }, before: { error: DAKA_CLICKS_NOTE } },
          },
        ]
      : []),
    ...(data.jumbosports
      ? [
          {
            ...tradeTracker('Jumbo Sports', data.jumbosports),
            totalClicks: { now: { error: DAKA_CLICKS_NOTE }, before: { error: DAKA_CLICKS_NOTE } },
          },
        ]
      : []),
    ...(data.decathlon
      ? [
          {
            ...tradeTracker('Decathlon', data.decathlon),
            totalClicks: { now: { error: ODYSSEY_CLICKS_NOTE }, before: { error: ODYSSEY_CLICKS_NOTE } },
            provisional: true,
          },
        ]
      : []),
  ];

  lines.push('## Samenvatting', '');
  for (const shop of shops) {
    if (typeof shop.now === 'string') {
      lines.push(
        `- **${shop.name}:** kon niet worden opgehaald (${shop.now}).`,
      );
      continue;
    }
    const now = total(shop.now);
    const before = shop.before ? total(shop.before) : null;
    if (shop.totalClicks) {
      // Awin: the clicks are one total for all places; the sales are per place.
      const { now: clicksNow, before: clicksBefore } = shop.totalClicks;
      const clicksText =
        'error' in clicksNow
          ? `kliks onbekend (${clicksNow.error})`
          : `${clicksNow.value} kliks (alle plekken)${'value' in clicksBefore ? change(clicksNow.value, clicksBefore.value) : ''}`;
      lines.push(
        `- **${shop.name}:** ${clicksText}, ${now.orders} ${shop.unit}${shop.provisional ? ' (voorlopig)' : ''}${before ? change(now.orders, before.orders) : ''}.`,
      );
      continue;
    }
    lines.push(
      `- **${shop.name}:** ${now.clicks} kliks${before ? change(now.clicks, before.clicks) : ''}, ${now.orders} ${shop.unit}${before ? change(now.orders, before.orders) : ''}.`,
    );
  }

  lines.push('', '## Per plek op de site', '');
  lines.push(
    `| Plek | ${shops.map((s) => `${s.name} kliks | ${s.name} ${s.unit}`).join(' | ')} |`,
    `|---|${shops.map(() => '---|---').join('|')}|`,
  );
  const maps = shops.map((s) => (typeof s.now === 'string' ? null : s.now));
  const labels = [...Object.values(PLACEMENT_LABELS), OTHER];
  for (const label of labels) {
    const found = maps.map((map) => map?.get(label));
    if (found.every((t) => !t) && label === OTHER) continue;
    const cell = (v: number | undefined, available: boolean) =>
      available ? String(v ?? 0) : '–';
    const cells = maps.map(
      (map, i) =>
        `${cell(found[i]?.clicks, map !== null && !shops[i]?.totalClicks)} | ${cell(found[i]?.orders, map !== null)}`,
    );
    lines.push(`| ${label} | ${cells.join(' | ')} |`);
  }

  if (!('error' in data.bol.current)) {
    const perStick = new Map<string, Totals>();
    for (const row of data.bol.current.rows) {
      const name = row.name ?? '(zonder naam)';
      const sum = perStick.get(name) ?? { clicks: 0, orders: 0 };
      perStick.set(name, {
        clicks: sum.clicks + row.clicks,
        orders: sum.orders + row.orders,
      });
    }
    const top = [...perStick.entries()]
      .filter(([, t]) => t.clicks > 0 || t.orders > 0)
      .sort((a, b) => b[1].orders - a[1].orders || b[1].clicks - a[1].clicks)
      .slice(0, 10);
    lines.push('', '## Meest aangeklikte sticks bij bol.com', '');
    if (top.length === 0) {
      lines.push('Deze week geen kliks.');
    } else {
      lines.push('| Stick | Kliks | Bestellingen |', '|---|---|---|');
      for (const [name, t] of top) {
        lines.push(
          `| ${name.replace(/\|/g, '/')} | ${t.clicks} | ${t.orders} |`,
        );
      }
    }
    lines.push(
      '',
      '_PassaHockey- en HockeyCity-links dragen alleen de plek mee, niet de stick; per stick zie je dat in TradeTracker._',
    );
  }

  if (data.plutosport || data.daka || data.jumbosports) {
    lines.push(
      '',
      '_Plutosport (Awin) geeft kliks alleen in totaal; de verkopen staan per plek, via de `clickref` van de link. Daka en Jumbo Sports (Daisycon) geven de verkopen per sub-ID, dat is de plek op de site, maar geen kliks: die staan in PostHog. Verkopen zijn zonder afgewezen transacties._',
    );
  }
  if (data.decathlon) {
    lines.push(
      '',
      '_Decathlon (Odyssey Partnerships) geeft de verkopen per `utm_content`, dat is de plek op de site; kliks staan in PostHog. Het aantal is voorlopig: open en goedgekeurde verkopen tellen mee, afgewezen, geannuleerde en geretourneerde niet._',
    );
  }

  return lines.join('\n') + '\n';
}
