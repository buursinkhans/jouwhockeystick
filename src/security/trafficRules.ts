/**
 * Daily traffic check (Verkeersmonitor, docs/verkeersmonitor.md). Pure,
 * dependency-free rules: the scheduled Claude task fetches aggregates from
 * Netlify Observability and this module decides green, orange or red. AI only
 * explains deviations; it never sets or changes a threshold.
 *
 * Constraints that keep it safe to run from a fresh checkout without
 * `npm ci`: no imports, and only syntax that Node's type stripping accepts.
 *
 * Everything in a snapshot (URLs, user agents, IP addresses) comes from HTTP
 * requests and is attacker-controlled. It is only matched against patterns
 * and counted. Public output (`heartbeat`) is built from fixed codes and
 * numbers, never from request data.
 */

export const RULE_SET_VERSION = 'verkeer-v1.1';

export type Niveau = 'groen' | 'oranje' | 'rood';
export type Categorie = 'security' | 'beschikbaarheid' | 'seo-geo';

export type Item = { key: string; count: number };
export type SeriesGroup = { tag: string; values: number[] };

/** Compact snapshot the task builds from 12 read-only Netlify calls. */
export type Snapshot = {
  schema: 1;
  windowFromMs: number;
  windowToMs: number;
  callsExpected: number;
  callsOk: number;
  status: Item[];
  methods: Item[];
  uaCategories: Item[];
  blockReasons: Item[];
  /** Hourly edge_requests_count, one group per status code ("StatusCode:200"). */
  series: { times: number[]; groups: SeriesGroup[] };
  ipErrors: Item[];
  urls404: Item[];
  urls200: Item[];
  urlsQuery: Item[];
  urls5xx: Item[];
  userAgents: Item[];
  userAgentsErrors: Item[];
};

export type Previous = { seen: string[]; zeroDays: Record<string, number> };

export const REDEN_CODES = [
  'probe_2xx',
  'payload_2xx',
  'payload_5xx',
  'payload_poging',
  'probe_scan',
  'ip_concentratie',
  'methoden',
  'veel_405',
  'auth_fouten',
  'uitval_geen_verkeer',
  'uitval_5xx',
  'fouten_5xx',
  'time_outs',
  'crawler_fouten',
  'crawler_weg',
] as const;
export type RedenCode = (typeof REDEN_CODES)[number];

export const INFO_CODES = ['probe_laag', 'onbekende_bot', 'tijdreeks_incompleet'] as const;
export type InfoCode = (typeof INFO_CODES)[number];

export type Reden = { code: RedenCode; niveau: 'oranje' | 'rood'; categorie: Categorie; aantal: number };
export type Info = { code: InfoCode; aantal: number };

export type CrawlerStat = { id: string; doel: CrawlerDoel; requests: number; fouten: number };
export type CrawlerDoel = 'zoekindex' | 'ai-zoeken' | 'ai-training' | 'overig';

export type Detail = { code: RedenCode | InfoCode; voorbeelden: Item[] };

export type Verdict = {
  ruleSetVersion: string;
  status: 'ok' | 'fout';
  fout: string | null;
  niveau: Niveau;
  redenen: Reden[];
  info: Info[];
  totals: { requests: number; fouten4xx: number; fouten5xx: number };
  crawlers: CrawlerStat[];
  volgende: Previous;
  /** Request data, truncated. For the private task answer only, never public. */
  privateDetails: Detail[];
};

// --- Thresholds (starting values, reviewed after a week of observation) ---
export const THRESHOLDS = {
  probe404Totaal: 30,
  probe404Uniek: 10,
  ipFoutenAantal: 100,
  ipFoutenAandeel: 0.4,
  ipFoutenMinimum: 50,
  verbodenMethodenMin: 1,
  veel405: 20,
  authFouten: 100,
  uitvalZeroUren: 2,
  uitvalUurMinVerzoeken: 40,
  uitvalUur5xxAandeel: 0.25,
  fouten5xxAandeel: 0.01,
  fouten5xxMinimumTotaal: 500,
  fouten5xxPerUur: 20,
  timeOuts: 5,
  crawlerMinVerzoeken: 20,
  crawlerFoutAandeel: 0.1,
  crawlerWegDagen: 2,
  onbekendeBotMinimum: 100,
  minimaalVolleUren: 20,
  maxStringLengte: 120,
  // Crawler tokens sit near the end of a user agent (past 120 characters for Applebot, OAI-SearchBot, mobile Googlebot).
  maxUserAgentLengte: 512,
} as const;

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// --- Patterns (matched on lower-cased text, raw and URL-decoded) ---
const PROBE_PATTERNS: readonly RegExp[] = [
  /\.php(\?|\/|$)/,
  /\/wp-(admin|content|includes|login|json)/,
  /xmlrpc/,
  /\/\.env/,
  /\/\.git(\/|$)/,
  /\/\.(ssh|aws|htaccess|htpasswd|ds_store)/,
  /phpmyadmin|adminer/,
  /\/cgi-bin\//,
  /\.(sql|bak|old|orig|swp)(\?|$)/,
  /(backup|dump|database)\.(zip|tar|gz|tgz|rar|7z)/,
  /\/etc\/passwd/,
  /\/(actuator|server-status|server-info)(\/|$)/,
  /\/vendor\/phpunit/,
];

const PAYLOAD_PATTERNS: readonly RegExp[] = [
  /\.\.[\\/]/,
  /%00|\\x00/,
  /\$\{jndi:|jndi:(ldap|rmi|dns)/,
  /union(\s|\+|%20)+select/,
  /<script|%3cscript/,
  /javascript:/,
  /(^|[?&])(cmd|exec|command)=/,
  /base64_decode|eval\(|system\(|\/bin\/(ba)?sh/,
];

function variants(text: string): string[] {
  const lower = text.toLowerCase();
  let decoded = lower;
  try {
    decoded = decodeURIComponent(lower.replace(/\+/g, '%20'));
  } catch {
    // keep the raw text when the encoding is broken
  }
  return decoded === lower ? [lower] : [lower, decoded];
}

export function matchesAny(text: string, patterns: readonly RegExp[]): boolean {
  return variants(text).some((v) => patterns.some((p) => p.test(v)));
}
export const isProbePath = (text: string): boolean => matchesAny(text, PROBE_PATTERNS);
export const isPayload = (text: string): boolean => matchesAny(text, PAYLOAD_PATTERNS);

// --- Crawlers (see src/seo/aiCrawlers.ts for the tokens in robots.txt) ---
export type CrawlerDef = { id: string; match: RegExp; doel: CrawlerDoel; belangrijk: boolean };

export const CRAWLERS: readonly CrawlerDef[] = [
  { id: 'Googlebot', match: /googlebot/i, doel: 'zoekindex', belangrijk: true },
  { id: 'Bingbot', match: /bingbot/i, doel: 'zoekindex', belangrijk: true },
  { id: 'OAI-SearchBot', match: /oai-searchbot/i, doel: 'ai-zoeken', belangrijk: true },
  { id: 'ChatGPT-User', match: /chatgpt-user/i, doel: 'ai-zoeken', belangrijk: false },
  { id: 'PerplexityBot', match: /perplexitybot/i, doel: 'ai-zoeken', belangrijk: false },
  { id: 'GPTBot', match: /gptbot/i, doel: 'ai-training', belangrijk: false },
  { id: 'ClaudeBot', match: /claudebot/i, doel: 'ai-training', belangrijk: false },
  { id: 'Reflectionbot', match: /reflectionbot/i, doel: 'ai-training', belangrijk: false },
  { id: 'Amazonbot', match: /amazonbot/i, doel: 'ai-training', belangrijk: false },
  { id: 'Applebot', match: /applebot/i, doel: 'zoekindex', belangrijk: false },
];

const GENERIC_BOT = /bot|crawler|spider|scraper/i;

// --- Parsing and validation of untrusted input ---
export type ParseResult = { ok: true; snapshot: Snapshot } | { ok: false; fout: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function items(raw: unknown, name: string, maxLengte: number): Item[] | string {
  if (!Array.isArray(raw)) return `${name}: lijst ontbreekt`;
  const out: Item[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry.key !== 'string' || !isCount(entry.count)) {
      return `${name}: ongeldig item`;
    }
    out.push({ key: entry.key.slice(0, maxLengte), count: entry.count });
  }
  return out;
}

export function parseSnapshot(raw: unknown): ParseResult {
  if (!isRecord(raw)) return { ok: false, fout: 'snapshot is geen object' };
  if (raw.schema !== 1) return { ok: false, fout: 'onbekend schema' };
  const { windowFromMs, windowToMs, callsExpected, callsOk } = raw;
  if (!isCount(windowFromMs) || !isCount(windowToMs) || windowToMs <= windowFromMs) {
    return { ok: false, fout: 'ongeldig tijdvenster' };
  }
  if (windowToMs - windowFromMs > DAY_MS) return { ok: false, fout: 'venster langer dan 24 uur' };
  if (!isCount(callsExpected) || !isCount(callsOk)) return { ok: false, fout: 'aantal aanroepen ontbreekt' };
  if (callsOk !== callsExpected) return { ok: false, fout: 'niet alle Netlify-aanroepen zijn gelukt' };

  const lists: Record<string, Item[]> = {};
  for (const name of [
    'status',
    'methods',
    'uaCategories',
    'blockReasons',
    'ipErrors',
    'urls404',
    'urls200',
    'urlsQuery',
    'urls5xx',
    'userAgents',
    'userAgentsErrors',
  ]) {
    const isUserAgents = name === 'userAgents' || name === 'userAgentsErrors';
    const parsed = items(raw[name], name, isUserAgents ? THRESHOLDS.maxUserAgentLengte : THRESHOLDS.maxStringLengte);
    if (typeof parsed === 'string') return { ok: false, fout: parsed };
    lists[name] = parsed;
  }

  const series = raw.series;
  if (!isRecord(series) || !Array.isArray(series.times) || !Array.isArray(series.groups)) {
    return { ok: false, fout: 'tijdreeks ontbreekt' };
  }
  const times = series.times;
  if (times.length === 0 || !times.every(isCount)) return { ok: false, fout: 'ongeldige tijdreeks' };
  const groups: SeriesGroup[] = [];
  for (const g of series.groups) {
    if (
      !isRecord(g) ||
      typeof g.tag !== 'string' ||
      !Array.isArray(g.values) ||
      g.values.length !== times.length ||
      !g.values.every(isCount)
    ) {
      return { ok: false, fout: 'ongeldige tijdreeksgroep' };
    }
    groups.push({ tag: g.tag.slice(0, 40), values: g.values });
  }

  return {
    ok: true,
    snapshot: {
      schema: 1,
      windowFromMs,
      windowToMs,
      callsExpected,
      callsOk,
      status: lists.status ?? [],
      methods: lists.methods ?? [],
      uaCategories: lists.uaCategories ?? [],
      blockReasons: lists.blockReasons ?? [],
      series: { times, groups },
      ipErrors: lists.ipErrors ?? [],
      urls404: lists.urls404 ?? [],
      urls200: lists.urls200 ?? [],
      urlsQuery: lists.urlsQuery ?? [],
      urls5xx: lists.urls5xx ?? [],
      userAgents: lists.userAgents ?? [],
      userAgentsErrors: lists.userAgentsErrors ?? [],
    },
  };
}

/** Only numbers and known crawler ids survive: the previous heartbeat is untrusted too. */
export function sanitizePrevious(raw: unknown): Previous {
  const known = new Set(CRAWLERS.map((c) => c.id));
  const empty: Previous = { seen: [], zeroDays: {} };
  if (!isRecord(raw)) return empty;
  const seen = Array.isArray(raw.seen) ? raw.seen.filter((s): s is string => typeof s === 'string' && known.has(s)) : [];
  const zeroDays: Record<string, number> = {};
  if (isRecord(raw.zeroDays)) {
    for (const [id, n] of Object.entries(raw.zeroDays)) {
      if (known.has(id) && typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 1000) zeroDays[id] = n;
    }
  }
  return { seen: [...new Set(seen)], zeroDays };
}

// --- Evaluation ---
const sum = (list: readonly Item[]): number => list.reduce((a, b) => a + b.count, 0);

function statusSum(list: readonly Item[], predicate: (code: number) => boolean): number {
  return list.reduce((a, b) => {
    const code = Number(b.key);
    return Number.isInteger(code) && predicate(code) ? a + b.count : a;
  }, 0);
}

function pick(list: readonly Item[], test: (key: string) => boolean): Item[] {
  return list.filter((i) => test(i.key));
}

function hourly(snapshot: Snapshot): { total: number[]; s5xx: number[]; complete: boolean[] } {
  const { times, groups } = snapshot.series;
  const total = times.map(() => 0);
  const s5xx = times.map(() => 0);
  for (const g of groups) {
    const code = Number(g.tag.replace(/^StatusCode:/, ''));
    g.values.forEach((v, i) => {
      total[i] = (total[i] ?? 0) + v;
      if (Number.isInteger(code) && code >= 500 && code < 600) s5xx[i] = (s5xx[i] ?? 0) + v;
    });
  }
  // A bucket is complete when the whole hour lies inside the window.
  const complete = times.map((t) => t >= snapshot.windowFromMs && t + HOUR_MS <= snapshot.windowToMs);
  return { total, s5xx, complete };
}

export function evaluate(snapshot: Snapshot, previous: Previous = { seen: [], zeroDays: {} }): Verdict {
  const T = THRESHOLDS;
  const redenen: Reden[] = [];
  const info: Info[] = [];
  const details: Detail[] = [];
  const add = (r: Reden, voorbeelden: readonly Item[] = []) => {
    redenen.push(r);
    if (voorbeelden.length > 0) details.push({ code: r.code, voorbeelden: voorbeelden.slice(0, 10) });
  };

  const requests = sum(snapshot.status);
  const fouten4xx = statusSum(snapshot.status, (c) => c >= 400 && c < 500);
  const fouten5xx = statusSum(snapshot.status, (c) => c >= 500 && c < 600);

  // 1. Security
  const probe200 = pick(snapshot.urls200, isProbePath);
  if (probe200.length > 0) add({ code: 'probe_2xx', niveau: 'rood', categorie: 'security', aantal: sum(probe200) }, probe200);

  const payload200 = pick(snapshot.urls200, isPayload);
  if (payload200.length > 0) add({ code: 'payload_2xx', niveau: 'rood', categorie: 'security', aantal: sum(payload200) }, payload200);

  const payload5xx = pick(snapshot.urls5xx, isPayload);
  if (payload5xx.length > 0) add({ code: 'payload_5xx', niveau: 'rood', categorie: 'security', aantal: sum(payload5xx) }, payload5xx);

  const payloadHits = [...pick(snapshot.urlsQuery, isPayload), ...pick(snapshot.urls404, isPayload)];
  if (payloadHits.length > 0) add({ code: 'payload_poging', niveau: 'oranje', categorie: 'security', aantal: sum(payloadHits) }, payloadHits);

  const probe404 = pick(snapshot.urls404, isProbePath);
  if (probe404.length >= T.probe404Uniek || sum(probe404) >= T.probe404Totaal) {
    add({ code: 'probe_scan', niveau: 'oranje', categorie: 'security', aantal: sum(probe404) }, probe404);
  } else if (probe404.length > 0) {
    info.push({ code: 'probe_laag', aantal: sum(probe404) });
  }

  const top = snapshot.ipErrors[0];
  const foutTotaal = fouten4xx + fouten5xx;
  if (
    top &&
    top.count >= T.ipFoutenMinimum &&
    (top.count >= T.ipFoutenAantal || (foutTotaal > 0 && top.count / foutTotaal >= T.ipFoutenAandeel))
  ) {
    add({ code: 'ip_concentratie', niveau: 'oranje', categorie: 'security', aantal: top.count }, snapshot.ipErrors.slice(0, 3));
  }

  const vreemdeMethoden = snapshot.methods.filter((m) => !['GET', 'HEAD', 'POST', 'OPTIONS'].includes(m.key.toUpperCase()));
  if (sum(vreemdeMethoden) >= T.verbodenMethodenMin) {
    add({ code: 'methoden', niveau: 'oranje', categorie: 'security', aantal: sum(vreemdeMethoden) }, vreemdeMethoden);
  }
  const s405 = statusSum(snapshot.status, (c) => c === 405);
  if (s405 >= T.veel405) add({ code: 'veel_405', niveau: 'oranje', categorie: 'security', aantal: s405 });
  const auth = statusSum(snapshot.status, (c) => c === 401 || c === 403);
  if (auth >= T.authFouten) add({ code: 'auth_fouten', niveau: 'oranje', categorie: 'security', aantal: auth });

  // 2. Availability
  const h = hourly(snapshot);
  const volle = h.complete.filter(Boolean).length;
  if (volle < T.minimaalVolleUren) info.push({ code: 'tijdreeks_incompleet', aantal: volle });
  let zeroRun = 0;
  let maxZeroRun = 0;
  let uitval5xx = 0;
  h.total.forEach((n, i) => {
    if (!h.complete[i]) return;
    zeroRun = n === 0 ? zeroRun + 1 : 0;
    maxZeroRun = Math.max(maxZeroRun, zeroRun);
    if (n >= T.uitvalUurMinVerzoeken && (h.s5xx[i] ?? 0) / n >= T.uitvalUur5xxAandeel) uitval5xx += 1;
  });
  if (volle >= T.minimaalVolleUren && maxZeroRun >= T.uitvalZeroUren) {
    add({ code: 'uitval_geen_verkeer', niveau: 'rood', categorie: 'beschikbaarheid', aantal: maxZeroRun });
  }
  if (uitval5xx > 0) add({ code: 'uitval_5xx', niveau: 'rood', categorie: 'beschikbaarheid', aantal: uitval5xx });

  const piekUur = Math.max(0, ...h.s5xx.filter((_, i) => h.complete[i]));
  if (
    (requests >= T.fouten5xxMinimumTotaal && fouten5xx / requests >= T.fouten5xxAandeel) ||
    piekUur >= T.fouten5xxPerUur
  ) {
    add({ code: 'fouten_5xx', niveau: 'oranje', categorie: 'beschikbaarheid', aantal: fouten5xx }, snapshot.urls5xx);
  }
  const timeOuts = statusSum(snapshot.status, (c) => c === 502 || c === 503 || c === 504);
  if (timeOuts >= T.timeOuts) add({ code: 'time_outs', niveau: 'oranje', categorie: 'beschikbaarheid', aantal: timeOuts });

  // 3. SEO/GEO crawlers
  const crawlers: CrawlerStat[] = CRAWLERS.map((c) => ({
    id: c.id,
    doel: c.doel,
    requests: sum(pick(snapshot.userAgents, (k) => c.match.test(k))),
    fouten: sum(pick(snapshot.userAgentsErrors, (k) => c.match.test(k))),
  }));
  const seen = new Set(previous.seen);
  const zeroDays: Record<string, number> = {};
  for (const def of CRAWLERS) {
    const stat = crawlers.find((c) => c.id === def.id);
    if (!stat) continue;
    if (stat.requests > 0) {
      seen.add(def.id);
      zeroDays[def.id] = 0;
    } else if (seen.has(def.id)) {
      zeroDays[def.id] = (previous.zeroDays[def.id] ?? 0) + 1;
    }
    if (!def.belangrijk) continue;
    if (stat.requests >= T.crawlerMinVerzoeken && stat.fouten / stat.requests >= T.crawlerFoutAandeel) {
      add({ code: 'crawler_fouten', niveau: 'oranje', categorie: 'seo-geo', aantal: stat.fouten });
    }
    if ((zeroDays[def.id] ?? 0) >= T.crawlerWegDagen) {
      add({ code: 'crawler_weg', niveau: 'oranje', categorie: 'seo-geo', aantal: zeroDays[def.id] ?? 0 });
    }
  }
  const onbekend = pick(
    snapshot.userAgents,
    (k) => GENERIC_BOT.test(k) && !CRAWLERS.some((c) => c.match.test(k)) && !/go-http-client|python-requests/i.test(k),
  ).filter((i) => i.count >= T.onbekendeBotMinimum);
  if (onbekend.length > 0) {
    info.push({ code: 'onbekende_bot', aantal: onbekend.length });
    details.push({ code: 'onbekende_bot', voorbeelden: onbekend.slice(0, 10) });
  }

  const niveau: Niveau = redenen.some((r) => r.niveau === 'rood') ? 'rood' : redenen.length > 0 ? 'oranje' : 'groen';
  return {
    ruleSetVersion: RULE_SET_VERSION,
    status: 'ok',
    fout: null,
    niveau,
    redenen,
    info,
    totals: { requests, fouten4xx, fouten5xx },
    crawlers,
    volgende: { seen: [...seen].sort(), zeroDays },
    privateDetails: details,
  };
}

/** A failed run: no verdict about the traffic, only the reason. */
export function failedVerdict(fout: string, previous: Previous = { seen: [], zeroDays: {} }): Verdict {
  return {
    ruleSetVersion: RULE_SET_VERSION,
    status: 'fout',
    fout: fout.slice(0, 80),
    niveau: 'groen',
    redenen: [],
    info: [],
    totals: { requests: 0, fouten4xx: 0, fouten5xx: 0 },
    crawlers: [],
    volgende: previous,
    privateDetails: [],
  };
}
