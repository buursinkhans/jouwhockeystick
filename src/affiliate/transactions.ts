/**
 * The affiliate transaction register (opdracht 05, fase 05): one row per transaction, from every network that
 * lists transactions, with one set of statuses. Pure functions; the calls live in scripts/daily-sales.ts and
 * src/analytics-report/partnerApi.ts, and the register travels sealed inside verkoop.json (the repository is
 * public: amounts never leave the runner in plain text).
 *
 * Statuses: in afwachting, goedgekeurd, afgekeurd, onbekend. "Uitbetaald" is a separate field, never a status:
 * approved is not paid. The status the network sent is always kept next to ours. A status we do not know becomes
 * `onbekend` and is counted, so the translation can be completed; it is never guessed.
 *
 * What a network sends (checked 2026-12-06 in the code and in the networks' own documentation):
 * - Awin (Plutosport): a status and an amount per transaction. `paidToPublisher` is [AANNAME], seen in Awin's
 *   documentation but not yet in our own data.
 * - TradeTracker (PassaHockey, HockeyCity): `getConversionTransactions` with a status and a reference per sale.
 * - Daisycon (Daka, Jumbo Sports): the export has transactions, with `parts` that carry a status.
 * - bol.com: the Affiliate Reporting API v2 has an order report (`order-report`) per order item with `status`
 *   (for example Open, Geaccepteerd, Geweigerd), `statusFinal`, `approvedForPayment` and `commission`. The older
 *   code only read the promotion report (totals). The order report is NOT yet run against the real API.
 * - Odyssey (Decathlon): only totals per utm_content, with accepted, pending and rejected commission whose unit
 *   (money or count) is not documented. No transactions: Decathlon stays `onbekend` until a real answer is seen.
 */

export const UNIFORM_STATUSES = ['in_afwachting', 'goedgekeurd', 'afgekeurd', 'onbekend'] as const;
export type UniformStatus = (typeof UNIFORM_STATUSES)[number];
/**
 * Whether the commission was paid out. 'ja': the network says it was paid. 'gestart': the network says the payment
 * process has started (bol.com: "approved for payment"): approved for payment is NOT paid. 'nee': the network says
 * not yet. 'onbekend': it does not say. Only 'ja' counts as paid.
 */
export type PaidState = 'ja' | 'gestart' | 'nee' | 'onbekend';
export type NetworkId = 'awin' | 'tradetracker' | 'daisycon' | 'bol';

/** `datum` is the day WE observed this state, not the day the network approved or changed it. */
export type StatusStep = { datum: string; status: UniformStatus; commissie: number | null };

export type Transaction = {
  /** `netwerk:programma:transactie-id`: one transaction is one row, however often it is read. */
  sleutel: string;
  netwerk: NetworkId;
  programma: string;
  winkel: string;
  /** The place on the site (the sub-ID), when the network sends it. */
  plek: string | null;
  /**
   * The order this transaction line belongs to: the unit of a "verkoop". One order can have several lines (bol.com: one
   * per order item; Daisycon: one per part), each its own transaction with its own status and commission. For a
   * network that sends one line per order it is the transaction id itself.
   */
  bestelling: string;
  /** The day the network registered the transaction (YYYY-MM-DD). Reports count a sale in this month. */
  geregistreerd: string;
  status: UniformStatus;
  netwerkStatus: string;
  uitbetaald: PaidState;
  commissie: number | null;
  orderwaarde: number | null;
  /**
   * The day the NETWORK says the status was set (Awin `validationDate`), when it says so; otherwise null. This is not
   * the day we saw the change: `eersteGezien`, `laatstGezien`, `laatstGewijzigd` and the dates in `historie` are OUR
   * observation days. A report counts by `geregistreerd`; neither of these dates is the registration date.
   */
  statusDatum: string | null;
  eersteGezien: string;
  laatstGezien: string;
  laatstGewijzigd: string;
  historie: StatusStep[];
};

/** A transaction as read from a network, before it is merged into the register. */
export type Incoming = Omit<Transaction, 'eersteGezien' | 'laatstGezien' | 'laatstGewijzigd' | 'historie'>;

/* ---------------------------------------------------------------- status translation */

const norm = (value: unknown) => String(value ?? '').trim().toLowerCase();
const table = (map: Record<string, UniformStatus>) => (value: unknown): UniformStatus => map[norm(value)] ?? 'onbekend';

export const awinStatus = table({ pending: 'in_afwachting', approved: 'goedgekeurd', declined: 'afgekeurd', deleted: 'afgekeurd' });
export const tradeTrackerStatus = table({ pending: 'in_afwachting', accepted: 'goedgekeurd', approved: 'goedgekeurd', rejected: 'afgekeurd' });
export const daisyconStatus = table({ pending: 'in_afwachting', open: 'in_afwachting', approved: 'goedgekeurd', disapproved: 'afgekeurd' });
export const bolStatus = table({ open: 'in_afwachting', geaccepteerd: 'goedgekeurd', geweigerd: 'afgekeurd' });

/* ---------------------------------------------------------------- helpers */

const asNumber = (value: unknown): number | null => {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>).amount : value;
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw.replace(',', '.')) : NaN;
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
};
const asDay = (value: unknown): string | null => {
  const s = String(value ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};
const asPaid = (value: unknown): PaidState => (value === true || norm(value) === 'true' ? 'ja' : value === false || norm(value) === 'false' ? 'nee' : 'onbekend');
const objects = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((v): v is Record<string, unknown> => !!v && typeof v === 'object') : []);

/* ---------------------------------------------------------------- readers per network */

/** Awin publisher transactions (JSON list). A row without an id or a date cannot be tracked and is skipped. */
export function readAwin(body: unknown, ctx: { programma: string; winkel: string }): Incoming[] {
  const out: Incoming[] = [];
  for (const row of objects(body)) {
    const id = row.id ?? row.transactionId;
    const day = asDay(row.transactionDate);
    if (id === undefined || id === null || !day) continue;
    const refs = row.clickRefs && typeof row.clickRefs === 'object' ? Object.values(row.clickRefs as Record<string, unknown>)[0] : undefined;
    const raw = row.commissionStatus ?? row.status;
    out.push({
      sleutel: `awin:${ctx.programma}:${id}`,
      bestelling: String(id),
      netwerk: 'awin',
      programma: ctx.programma,
      winkel: ctx.winkel,
      plek: typeof row.clickRef === 'string' ? row.clickRef : typeof refs === 'string' ? refs : null,
      geregistreerd: day,
      statusDatum: awinStatus(raw) === 'in_afwachting' ? null : asDay(row.validationDate),
      status: awinStatus(raw),
      netwerkStatus: String(raw ?? ''),
      uitbetaald: asPaid(row.paidToPublisher),
      commissie: asNumber(row.commissionAmount),
      orderwaarde: asNumber(row.saleAmount),
    });
  }
  return out;
}

const tag = (block: string, name: string): string | null => block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([^<]*)</${name}>`))?.[1]?.trim() ?? null;

/** TradeTracker `getConversionTransactions` (SOAP XML): one item per sale or lead. */
export function readTradeTracker(xml: string, ctx: { programma: string; winkel: string }): Incoming[] {
  const out: Incoming[] = [];
  for (const block of xml.split(/<item\b[^>]*ConversionTransaction[^>]*>/).slice(1)) {
    const id = tag(block, 'ID');
    const day = asDay(tag(block, 'registrationDate'));
    if (!id || !day) continue;
    const raw = tag(block, 'transactionStatus') ?? '';
    out.push({
      sleutel: `tradetracker:${ctx.programma}:${id}`,
      bestelling: id,
      statusDatum: null,
      netwerk: 'tradetracker',
      programma: ctx.programma,
      winkel: ctx.winkel,
      plek: tag(block, 'reference'),
      geregistreerd: day,
      status: tradeTrackerStatus(raw),
      netwerkStatus: raw,
      uitbetaald: 'onbekend',
      commissie: asNumber(tag(block, 'commission')),
      orderwaarde: asNumber(tag(block, 'orderAmount')),
    });
  }
  return out;
}

/** Daisycon export: flat transactions, or transactions with `parts` (each part has its own status). */
export function readDaisycon(body: unknown, ctx: { programma: string; winkel: string }): Incoming[] {
  let list: unknown = body;
  if (!Array.isArray(body) && body && typeof body === 'object') {
    const object = body as Record<string, unknown>;
    list = ['data', 'transactions', 'items', 'results'].map((k) => object[k]).find(Array.isArray) ?? [];
  }
  const out: Incoming[] = [];
  for (const row of objects(list)) {
    if (row.program_id !== undefined && String(row.program_id) !== ctx.programma) continue;
    const id = row.id ?? row.transaction_id;
    const day = asDay(row.date ?? row.transaction_date ?? row.created_at);
    if (id === undefined || id === null || !day) continue;
    const parts = objects(row.parts);
    (parts.length ? parts : [row]).forEach((part, index) => {
      const raw = part.status ?? row.status;
      const partId = parts.length ? (part.id ?? part.part_id ?? index) : null;
      out.push({
        sleutel: `daisycon:${ctx.programma}:${id}${partId === null ? '' : `:${partId}`}`,
        bestelling: String(id),
        statusDatum: null,
        netwerk: 'daisycon',
        programma: ctx.programma,
        winkel: ctx.winkel,
        plek: typeof (part.subid ?? part.sub_id ?? row.sub_id) === 'string' ? String(part.subid ?? part.sub_id ?? row.sub_id) : null,
        geregistreerd: day,
        status: daisyconStatus(raw),
        netwerkStatus: String(raw ?? ''),
        uitbetaald: 'onbekend',
        commissie: asNumber(part.commission),
        orderwaarde: asNumber(part.revenue ?? part.amount ?? part.order_amount),
      });
    });
  }
  return out;
}

/** bol.com Affiliate Reporting API v2 order report (`items`): one row per order item. */
export function readBol(body: unknown, ctx: { programma: string; winkel: string } = { programma: 'bol', winkel: 'bol' }): Incoming[] {
  const items = body && typeof body === 'object' ? objects((body as { items?: unknown }).items) : [];
  const out: Incoming[] = [];
  for (const row of items) {
    const order = row.orderId;
    const item = row.orderItemId;
    const day = asDay(row.orderDate ?? row.orderDateTime);
    if (order === undefined || order === null || item === undefined || item === null || !day) continue;
    const raw = row.status;
    out.push({
      sleutel: `bol:${ctx.programma}:${order}-${item}`,
      bestelling: String(order),
      statusDatum: null,
      netwerk: 'bol',
      programma: ctx.programma,
      winkel: ctx.winkel,
      plek: typeof row.subId === 'string' ? row.subId : null,
      geregistreerd: day,
      status: bolStatus(raw),
      netwerkStatus: String(raw ?? ''),
      // bol says "approved for payment": the payment process has started, and it can take days before the bank transfer.
      // That is 'gestart', never 'ja': approved for payment is not paid out.
      uitbetaald: row.approvedForPayment === true ? 'gestart' : row.approvedForPayment === false ? 'nee' : 'onbekend',
      commissie: asNumber(row.commission),
      orderwaarde: asNumber(row.priceInclVat) === null ? null : (asNumber(row.priceInclVat) ?? 0) * (asNumber(row.quantity) ?? 1),
    });
  }
  return out;
}

/* ---------------------------------------------------------------- the register */

export const DEFAULT_LOOKBACK_DAYS = 120;

/** The days to read again each run, from the day after `today - lookback`. Configurable, never a full history. */
export function lookbackWindow(today: string, lookbackDays = DEFAULT_LOOKBACK_DAYS): { from: string; to: string } {
  const t = Date.parse(`${today}T00:00:00Z`);
  return { from: new Date(t - lookbackDays * 86_400_000).toISOString().slice(0, 10), to: today };
}

/** Consecutive windows of at most `size` days, for a network that limits the range of one request. */
export function chunk(from: string, to: string, size = 30): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  let start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  while (start <= end) {
    const stop = Math.min(start + (size - 1) * 86_400_000, end);
    out.push({ from: new Date(start).toISOString().slice(0, 10), to: new Date(stop).toISOString().slice(0, 10) });
    start = stop + 86_400_000;
  }
  return out;
}

const same = (a: Transaction, b: Incoming) =>
  a.status === b.status && a.netwerkStatus === b.netwerkStatus && a.uitbetaald === b.uitbetaald && a.commissie === b.commissie && a.orderwaarde === b.orderwaarde;

/**
 * Merges what the networks sent into the register, on the key alone, so reading the same transaction again
 * never counts it twice. A new key is added. A known key whose status, amounts or payment changed gets a step in
 * `historie` (a late approval, a rejection, a cancellation, a correction). A transaction the network no longer
 * lists stays as it was last seen (`laatstGezien` stays old); it is never deleted or turned into zero.
 * A transaction the network lists with the same data only gets `laatstGezien` updated.
 */
export function mergeRegister(previous: readonly Transaction[], incoming: readonly Incoming[], today: string): Transaction[] {
  const byKey = new Map(previous.map((t) => [t.sleutel, t]));
  for (const row of incoming) {
    const known = byKey.get(row.sleutel);
    if (!known) {
      byKey.set(row.sleutel, { ...row, eersteGezien: today, laatstGezien: today, laatstGewijzigd: today, historie: [{ datum: today, status: row.status, commissie: row.commissie }] });
    } else if (same(known, row)) {
      byKey.set(row.sleutel, { ...known, laatstGezien: today });
    } else {
      byKey.set(row.sleutel, { ...known, ...row, eersteGezien: known.eersteGezien, laatstGezien: today, laatstGewijzigd: today, historie: [...known.historie, { datum: today, status: row.status, commissie: row.commissie }] });
    }
  }
  return [...byKey.values()].sort((a, b) => a.geregistreerd.localeCompare(b.geregistreerd) || a.sleutel.localeCompare(b.sleutel));
}

/* ---------------------------------------------------------------- reporting */

/**
 * `aantal` counts transaction LINES (a bol.com order item, a Daisycon part, an Awin or TradeTracker transaction);
 * `bestellingen` counts the distinct ORDERS behind them. A "verkoop" in a management figure is an order. An order with
 * lines in two statuses (one item approved, one rejected) is counted once in each status, never twice in the same one.
 */
export type StatusTotals = { aantal: number; bestellingen: number; commissie: number | null; commissieOnbekend: number; orderwaarde: number | null };
export type Summary = Record<UniformStatus, StatusTotals> & {
  /** Every line (no corrections), whatever its status; the four statuses add up to it. */
  geregistreerd: StatusTotals;
  /** Lines the network says were paid out (`uitbetaald: 'ja'`). Approved for payment is not in here. */
  uitbetaald: StatusTotals;
  /** Lines for which the payment process has started (bol.com "approved for payment"); not paid out yet. */
  betaalprocesGestart: StatusTotals;
  /**
   * Negative corrections: a line with a negative commission or order value (a reversal). Its amounts are in the
   * commission of its status (the net figure) but it is not a sale: it adds no line and no order to any count above.
   */
  correcties: StatusTotals;
  onbekendeNetwerkStatussen: string[];
};

const empty = (): StatusTotals => ({ aantal: 0, bestellingen: 0, commissie: null, commissieOnbekend: 0, orderwaarde: null });
const plus = (sum: number | null, value: number | null) => (value === null ? sum : Math.round(((sum ?? 0) + value) * 100) / 100);
export const isCorrection = (row: Transaction) => (row.commissie !== null && row.commissie < 0) || (row.orderwaarde !== null && row.orderwaarde < 0);

/**
 * Transactions, orders and commission per status for transactions registered in `from..to` (both included), with the
 * status as it stands now. Registration date, not the day we saw a change: a late approval changes the status of an
 * older month, never moves the transaction to the month of the approval. Commission stays null when no row of a status
 * has one; an unknown amount is never zero.
 */
export function summarize(register: readonly Transaction[], from: string, to: string, filter?: (t: Transaction) => boolean): Summary {
  const out = { in_afwachting: empty(), goedgekeurd: empty(), afgekeurd: empty(), onbekend: empty(), geregistreerd: empty(), uitbetaald: empty(), betaalprocesGestart: empty(), correcties: empty(), onbekendeNetwerkStatussen: [] as string[] };
  const orders = new Map<StatusTotals, Set<string>>();
  const orderOf = (row: Transaction) => `${row.netwerk}:${row.programma}:${row.bestelling}`;
  const count = (t: StatusTotals, row: Transaction) => {
    t.aantal += 1;
    if (!orders.has(t)) orders.set(t, new Set());
    orders.get(t)!.add(orderOf(row));
  };
  const amounts = (t: StatusTotals, row: Transaction) => {
    t.commissie = plus(t.commissie, row.commissie);
    t.orderwaarde = plus(t.orderwaarde, row.orderwaarde);
    if (row.commissie === null) t.commissieOnbekend += 1;
  };
  const unknown = new Set<string>();
  for (const row of register) {
    if (row.geregistreerd < from || row.geregistreerd > to || (filter && !filter(row))) continue;
    if (isCorrection(row)) {
      // A reversal: its amount nets off the status it sits in, but it is not a sale.
      amounts(out[row.status], row);
      amounts(out.geregistreerd, row);
      count(out.correcties, row);
      amounts(out.correcties, row);
      continue;
    }
    count(out[row.status], row);
    amounts(out[row.status], row);
    count(out.geregistreerd, row);
    amounts(out.geregistreerd, row);
    if (row.uitbetaald === 'ja') { count(out.uitbetaald, row); amounts(out.uitbetaald, row); }
    if (row.uitbetaald === 'gestart') { count(out.betaalprocesGestart, row); amounts(out.betaalprocesGestart, row); }
    if (row.status === 'onbekend' && row.netwerkStatus) unknown.add(`${row.netwerk}: ${row.netwerkStatus}`);
  }
  for (const [totals, set] of orders) totals.bestellingen = set.size;
  out.onbekendeNetwerkStatussen = [...unknown].sort();
  return out;
}

/** The shops of each network, so coverage can be said in shops. */
export const NETWORK_SHOPS: Record<string, readonly string[]> = {
  awin: ['plutosport'],
  tradetracker: ['passahockey', 'hockeycity'],
  daisycon: ['daka', 'jumbosports'],
  bol: ['bol'],
  odyssey: ['decathlon'],
};
export const ALL_SHOPS = Object.values(NETWORK_SHOPS).flat();

/** 'status': the network lists transactions with a status. 'totalen': only totals. 'fout': the last read failed. 'geen': nothing. */
export type NetworkState = 'status' | 'totalen' | 'fout' | 'geen';

export type Coverage = {
  /** Shops whose network gave a status in the last run, out of all shops. */
  winkels: { met: string[]; zonder: string[]; totaal: number };
  /** Share of the registered transactions in the period whose status is known (not `onbekend`); null without transactions. */
  transacties: { bekend: number; totaal: number; aandeel: number | null };
  /** Share of the commission (known amounts only) that sits on a known status; null without commission. */
  commissie: { bekend: number | null; totaal: number | null; aandeel: number | null };
  /** True only when every shop has a status AND no transaction is unknown: otherwise never present it as complete. */
  volledig: boolean;
};

export function coverage(networks: Record<string, NetworkState>, summary: Summary): Coverage {
  const met: string[] = [];
  const zonder: string[] = [];
  for (const [network, shops] of Object.entries(NETWORK_SHOPS)) (networks[network] === 'status' ? met : zonder).push(...shops);
  const total = summary.geregistreerd.aantal;
  const known = total - summary.onbekend.aantal;
  const commissionTotal = summary.geregistreerd.commissie;
  const commissionKnown = commissionTotal === null ? null : Math.round((commissionTotal - (summary.onbekend.commissie ?? 0)) * 100) / 100;
  return {
    winkels: { met, zonder, totaal: ALL_SHOPS.length },
    transacties: { bekend: known, totaal: total, aandeel: total ? known / total : null },
    commissie: { bekend: commissionKnown, totaal: commissionTotal, aandeel: commissionTotal ? (commissionKnown ?? 0) / commissionTotal : null },
    volledig: zonder.length === 0 && summary.onbekend.aantal === 0,
  };
}
