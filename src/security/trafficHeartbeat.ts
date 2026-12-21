/**
 * Heartbeat of the Verkeersmonitor (docs/verkeersmonitor.md): one comment per
 * run on the issue with label `verkeer`, plus the watchdog that checks it from
 * GitHub Actions. Dependency-free, like trafficRules.ts.
 *
 * The heartbeat is public. It is built only from fixed codes and numbers; no
 * IP address, URL or user agent can end up in it. Comments are untrusted
 * input for the watchdog: only comments from allowed logins count, the JSON is
 * validated field by field, and no comment text is ever copied to an issue.
 */
import { INFO_CODES, REDEN_CODES, RULE_SET_VERSION, type Niveau, type Previous, type Verdict } from './trafficRules';

export const HEARTBEAT_MARKER = 'verkeer-hartslag';
export const WATCHDOG_MARKER = 'verkeersmonitor-waakhond';
export const MAX_AGE_HOURS = 30;
/** Without a heartbeat for this long after the heartbeat issue was made, the monitor "never started". */
export const NEVER_STARTED_DAYS = 7;
export const DEFAULT_ALLOWED_LOGINS = ['buursinkhans', 'claude[bot]', 'github-actions[bot]'] as const;

export type Heartbeat = {
  v: 1;
  ts: string;
  status: 'ok' | 'fout';
  niveau: Niveau;
  rs: string;
  codes: string[];
  req: number;
  e4: number;
  e5: number;
  seen: string[];
  zeroDays: Record<string, number>;
  fout: string | null;
};

const NIVEAUS: readonly string[] = ['groen', 'oranje', 'rood'];
const ALL_CODES: readonly string[] = [...REDEN_CODES, ...INFO_CODES];

function safeText(text: string): string {
  return text.replace(/[^\p{L}\p{N} :,.-]/gu, '').slice(0, 80);
}

export function buildHeartbeat(verdict: Verdict, nowIso: string): Heartbeat {
  return {
    v: 1,
    ts: nowIso,
    status: verdict.status,
    niveau: verdict.niveau,
    rs: verdict.ruleSetVersion,
    codes: verdict.redenen.map((r) => r.code),
    req: verdict.totals.requests,
    e4: verdict.totals.fouten4xx,
    e5: verdict.totals.fouten5xx,
    seen: verdict.volgende.seen,
    zeroDays: verdict.volgende.zeroDays,
    fout: verdict.fout === null ? null : safeText(verdict.fout),
  };
}

export function formatHeartbeat(hb: Heartbeat): string {
  const lijn =
    hb.status === 'fout'
      ? `Verkeersmonitor ${hb.ts.slice(0, 10)}: controle mislukt (${hb.fout ?? 'onbekend'}).`
      : `Verkeersmonitor ${hb.ts.slice(0, 10)}: ${hb.niveau}${hb.codes.length > 0 ? ` (${hb.codes.join(', ')})` : ''}. ` +
        `${hb.req} verzoeken, ${hb.e4} fouten 4xx, ${hb.e5} fouten 5xx. Regelset ${hb.rs}.`;
  return `<!-- ${HEARTBEAT_MARKER} ${JSON.stringify(hb)} -->\n${lijn}\n`;
}

const MARKER_RE = new RegExp(`<!-- ${HEARTBEAT_MARKER} (\\{[^\\n]*\\}) -->`);

export function parseHeartbeat(body: unknown): Heartbeat | null {
  if (typeof body !== 'string') return null;
  const match = MARKER_RE.exec(body);
  if (!match || !match[1]) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(match[1]);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e9 ? v : null;
  const req = num(o.req);
  const e4 = num(o.e4);
  const e5 = num(o.e5);
  if (
    o.v !== 1 ||
    typeof o.ts !== 'string' ||
    Number.isNaN(Date.parse(o.ts)) ||
    (o.status !== 'ok' && o.status !== 'fout') ||
    typeof o.niveau !== 'string' ||
    !NIVEAUS.includes(o.niveau) ||
    typeof o.rs !== 'string' ||
    !/^[a-z0-9.-]{1,20}$/.test(o.rs) ||
    req === null ||
    e4 === null ||
    e5 === null ||
    !Array.isArray(o.codes) ||
    !o.codes.every((c) => typeof c === 'string' && ALL_CODES.includes(c))
  ) {
    return null;
  }
  const previous = sanitizePreviousFields(o.seen, o.zeroDays);
  return {
    v: 1,
    ts: o.ts,
    status: o.status,
    niveau: o.niveau as Niveau,
    rs: o.rs,
    codes: o.codes as string[],
    req,
    e4,
    e5,
    seen: previous.seen,
    zeroDays: previous.zeroDays,
    fout: typeof o.fout === 'string' ? safeText(o.fout) : null,
  };
}

function sanitizePreviousFields(seen: unknown, zeroDays: unknown): Previous {
  const ids = Array.isArray(seen) ? seen.filter((s): s is string => typeof s === 'string' && /^[A-Za-z-]{3,20}$/.test(s)) : [];
  const zero: Record<string, number> = {};
  if (typeof zeroDays === 'object' && zeroDays !== null) {
    for (const [id, n] of Object.entries(zeroDays)) {
      if (/^[A-Za-z-]{3,20}$/.test(id) && typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 1000) zero[id] = n;
    }
  }
  return { seen: ids.slice(0, 20), zeroDays: zero };
}

export type Comment = { user?: { login?: unknown } | null; body?: unknown; created_at?: unknown };
export type Found = { heartbeat: Heartbeat; createdAt: string };

/** Newest heartbeats from allowed authors only (anyone can comment on a public repo). */
export function heartbeatsFrom(comments: unknown, allowed: readonly string[] = DEFAULT_ALLOWED_LOGINS): Found[] {
  if (!Array.isArray(comments)) return [];
  const found: Found[] = [];
  for (const c of comments as Comment[]) {
    const login = c?.user?.login;
    if (typeof login !== 'string' || !allowed.includes(login)) continue;
    if (typeof c.created_at !== 'string' || Number.isNaN(Date.parse(c.created_at))) continue;
    const heartbeat = parseHeartbeat(c.body);
    if (heartbeat) found.push({ heartbeat, createdAt: c.created_at });
  }
  return found.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** The previous run's crawler memory, from the newest successful heartbeat. */
export function previousFrom(comments: unknown, allowed?: readonly string[]): Previous {
  const ok = heartbeatsFrom(comments, allowed).find((f) => f.heartbeat.status === 'ok');
  return ok ? { seen: ok.heartbeat.seen, zeroDays: ok.heartbeat.zeroDays } : { seen: [], zeroDays: {} };
}

export type WatchdogState =
  | 'gezond'
  | 'verlopen'
  | 'mislukt'
  | 'rood'
  | 'nog_niet_gestart'
  | 'nooit_gestart';

export type WatchdogResult = {
  state: WatchdogState;
  alarm: boolean;
  /** Age in hours of the newest successful heartbeat, or null. */
  ageHours: number | null;
  title: string;
  body: string;
};

const HOUR = 3_600_000;

export function evaluateWatchdog(input: {
  now: Date;
  comments: unknown;
  heartbeatIssueCreatedAt: string;
  allowedLogins?: readonly string[];
}): WatchdogResult {
  const found = heartbeatsFrom(input.comments, input.allowedLogins);
  const latestOk = found.find((f) => f.heartbeat.status === 'ok') ?? null;
  const latestAny = found[0] ?? null;
  const ageHours = latestOk ? (input.now.getTime() - Date.parse(latestOk.createdAt)) / HOUR : null;
  const title = 'Verkeersmonitor: aandacht nodig';

  let state: WatchdogState;
  if (!latestAny) {
    const issueAgeDays = (input.now.getTime() - Date.parse(input.heartbeatIssueCreatedAt)) / (24 * HOUR);
    state = issueAgeDays >= NEVER_STARTED_DAYS ? 'nooit_gestart' : 'nog_niet_gestart';
  } else if (!latestOk || (ageHours !== null && ageHours > MAX_AGE_HOURS)) {
    state = latestAny.heartbeat.status === 'fout' ? 'mislukt' : 'verlopen';
  } else if (latestAny.heartbeat.status === 'fout' && Date.parse(latestAny.createdAt) > Date.parse(latestOk.createdAt)) {
    state = 'mislukt';
  } else if (latestOk.heartbeat.niveau === 'rood') {
    state = 'rood';
  } else {
    state = 'gezond';
  }

  const alarm = state !== 'gezond' && state !== 'nog_niet_gestart';
  const uitleg: Record<WatchdogState, string> = {
    gezond: 'De laatste controle is geslaagd en recent.',
    verlopen: `De laatste geslaagde controle is ouder dan ${MAX_AGE_HOURS} uur. De dagelijkse taak is niet (geslaagd) gedraaid.`,
    mislukt: 'De laatste controle is mislukt. De dagelijkse taak meldde een technische fout.',
    rood: 'De laatste geslaagde controle gaf niveau rood. Lees het antwoord van de taak in het project (daar staan de details; deze melding bevat bewust geen IP-adressen, URL\'s of user-agents).',
    nog_niet_gestart: 'De monitor is nog niet gestart.',
    nooit_gestart: `Er is ${NEVER_STARTED_DAYS} dagen na het aanmaken van het hartslag-issue nog geen enkele hartslag binnengekomen.`,
  };
  const regels = [
    `<!-- ${WATCHDOG_MARKER} -->`,
    `**Status:** ${state}`,
    '',
    uitleg[state],
    '',
    ageHours === null
      ? 'Laatste geslaagde hartslag: geen.'
      : `Laatste geslaagde hartslag: ${ageHours.toFixed(1)} uur geleden (niveau ${latestOk?.heartbeat.niveau ?? 'onbekend'}).`,
    `Gecontroleerd: ${input.now.toISOString()} (regelset ${RULE_SET_VERSION}).`,
    '',
    'Wat te doen: kijk bij Geplande taken of "Verkeersmonitor" gedraaid heeft, en lees de reactie in het project. Details staan in docs/verkeersmonitor.md.',
    '',
    '_Automatisch aangemaakt door de workflow Verkeersmonitor waakhond. De tekst komt uit vaste sjablonen, nooit uit reacties._',
  ];
  return { state, alarm, ageHours, title, body: regels.join('\n') };
}
