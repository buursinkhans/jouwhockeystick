/**
 * Applying the released optimization instructions (docs/marketing/toepassing.md).
 *
 * Learning means optimizing the next marketing item. This module selects the
 * instructions of docs/marketing/optimalisatie.md that apply to an item (brand,
 * channel, format), and checks the Learning Gate on the item: what is planned,
 * what is actually applied, and what was checked in the rendered result.
 *
 * Three kinds of knowledge stay apart:
 * - operational feedback: recent feedback the machine may use on its own;
 * - experimental knowledge: a hypothesis, tested in plain words, never released;
 * - permanent knowledge: only the instructions in the export, released by the owner.
 *
 * What the checks prove: that an instruction is covered for every channel it
 * applies to, that its field reference exists and holds text, and a few
 * mechanical rules. They do not prove creative quality; that stays the owner's
 * judgement at approval. Items without a Learning Gate are not blocked.
 * Pure: no files, no network, no private knowledge.
 */
import { checkOptimalisatie } from './optimalisatie';

export const BRAND = 'jouwhockeystick';

export type Instructie = {
  /** The first 16 hex of the hash in the export: the public id of the instruction. */
  h: string;
  merken: string[] | 'alle';
  kanalen: string[] | 'alle';
  formaten: string[] | 'alle';
  tekst: string;
};

const LINE = /^- \[([^\]|]+) \| ([^\]|]+) \| ([^\]|]+)\] (\S.*) <!-- h:([0-9a-f]{16}) -->$/;

const list = (value: string, all: string): string[] | 'alle' => (value === all ? 'alle' : value.split(', '));

/** Reads the instructions of the export file. The shape itself is checked by `checkOptimalisatie`. */
export function parseExport(markdown: string): Instructie[] {
  const out: Instructie[] = [];
  for (const line of markdown.split('\n')) {
    const m = LINE.exec(line);
    if (!m) continue;
    out.push({ h: m[5]!, merken: list(m[1]!, 'alle merken'), kanalen: list(m[2]!, 'alle kanalen'), formaten: list(m[3]!, 'alle formaten'), tekst: m[4]! });
  }
  return out;
}

/** The hash of the whole export file (its footer), which an item stores with its selection. */
export function exportHash(markdown: string): string | null {
  return /^<!-- export-sha256:([0-9a-f]{64}) -->$/m.exec(markdown)?.[1] ?? null;
}

export type Geladen = { ok: true; instructies: Instructie[]; exportHash: string } | { ok: false; reden: string };

/**
 * The instructions for an actual selection. Runs the integrity check of the
 * export first and fails closed: a file that does not pass gives no instructions,
 * so a broken or edited file never reaches an item unnoticed.
 */
export function laadInstructies(markdown: string | null): Geladen {
  if (markdown === null) return { ok: false, reden: 'Het exportbestand ontbreekt.' };
  const findings = checkOptimalisatie(markdown);
  if (findings.length > 0) return { ok: false, reden: `Het exportbestand klopt niet (${[...new Set(findings.map((f) => f.rule))].join(', ')}).` };
  const hash = exportHash(markdown);
  if (!hash) return { ok: false, reden: 'Het exportbestand heeft geen hash.' };
  return { ok: true, instructies: parseExport(markdown), exportHash: hash };
}

const covers = (scope: string[] | 'alle', value: string) => scope === 'alle' || scope.includes(value);

export type Context = { merk: string; kanaal: string; formaat: string };

/** The instructions that apply to one channel and format of this brand. */
export function selecteer(instructies: readonly Instructie[], ctx: Context): Instructie[] {
  return instructies.filter((i) => covers(i.merken, ctx.merk) && covers(i.kanalen, ctx.kanaal) && covers(i.formaten, ctx.formaat));
}

/** Format of an item by its form in the Social-studio. */
export function formaatVan(vorm: string): string | null {
  if (['beeld', 'carrousel', 'post'].includes(vorm)) return 'beeld';
  if (['video', 'reel', 'short'].includes(vorm)) return 'video';
  if (vorm === 'artikel') return 'artikel';
  return null;
}

// ---------------------------------------------------------------- Learning Gate

export const STATUS_TOEPASSING = ['voorgenomen', 'toegepast', 'gecontroleerd'] as const;
export type StatusToepassing = (typeof STATUS_TOEPASSING)[number];

export type Toegepast = {
  /** Public id of the instruction (hash in the export). */
  h: string;
  status: StatusToepassing;
  /** Channels this entry covers; absent = every channel the item goes to. */
  kanalen?: string[];
  /** What was done, concretely. Required unless the instruction is not applicable. */
  hoe?: string;
  /** Where it shows in the item: paths such as `slides[2].kop`, `scenes[1]`, `onderschrift`. */
  waar: string[];
  /** Not applicable: the reason. Then `waar` stays empty. */
  nvt?: string;
  /** Checked in the rendered item, by whom and when. Only with status `gecontroleerd`. */
  gecontroleerd?: { door: 'mens' | 'render'; op: string };
};

export type Leerpoort = {
  klantdoel: string;
  zakelijkDoel: string;
  functie4P: 'plan' | 'pulse' | 'push' | 'peak';
  kernboodschap: string;
  vervolgstap: string;
  /** What is kept from earlier items, with where it came from; or why nothing can be kept. */
  behouden: { wat: string; bron: string }[];
  geenBehoudenReden?: string;
  /** Operational feedback processed in this item: allowed without a new permanent rule. */
  operationeel: { feedback: string; aanpassing: string; bron: string }[];
  /** Experimental knowledge: in plain words, never a released standard. */
  hypothese: { tekst: string; toets: string } | null;
  toegepast: Toegepast[];
  /** Checkable facts in the item: product data, counts, source facts, each with its source. */
  feiten: { tekst: string; bron: string }[];
  /** Missing or conflicting knowledge, reported instead of left out. */
  signalen: { soort: 'ontbreekt' | 'tegenstrijdig'; tekst: string }[];
  meting: { kpi: string; moment: string; labels: Record<string, string> };
  /** The selection the item was made with: `gelukt` with the hash of the export used, or `mislukt`. */
  kennisselectie?: { status: 'gelukt' | 'mislukt'; exportHash?: string; op: string };
};

const POINTER = /^[A-Za-z0-9][A-Za-z0-9._/:#-]{2,119}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Reads the `leerpoort` of an item. Strict on purpose: an unknown key (for
 * example a new "standaard") is refused, so the gate cannot grow permanent
 * rules. Hand-written instead of Zod so the check runs in a routine without
 * installed packages.
 */
export function leesLeerpoort(value: unknown): { ok: true; data: Leerpoort } | { ok: false; issues: string[] } {
  const issues: string[] = [];
  const bad = (path: string, why: string) => issues.push(`${path}: ${why}`);
  const text = (v: unknown, path: string, min: number, max = 400, optional = false): string | undefined => {
    if (v === undefined && optional) return undefined;
    if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) {
      bad(path, `tekst van ${min} tot ${max} tekens verwacht`);
      return undefined;
    }
    return v.trim();
  };
  const keys = (o: Record<string, unknown>, allowed: string[], path: string) => {
    for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(`${path}.${k}`, 'onbekend veld');
  };
  const arr = (v: unknown, path: string): unknown[] => {
    if (v === undefined) return [];
    if (!Array.isArray(v)) {
      bad(path, 'lijst verwacht');
      return [];
    }
    return v;
  };
  const pointer = (v: unknown, path: string) => {
    if (typeof v !== 'string' || !POINTER.test(v)) bad(path, 'een verwijzing zonder spaties, zoals issue:#123 of onderzoeker:2026-w50');
    return String(v);
  };

  if (!isObj(value)) return { ok: false, issues: ['leerpoort: object verwacht'] };
  keys(value, ['klantdoel', 'zakelijkDoel', 'functie4P', 'kernboodschap', 'vervolgstap', 'behouden', 'geenBehoudenReden', 'operationeel', 'hypothese', 'toegepast', 'feiten', 'signalen', 'meting', 'kennisselectie'], 'leerpoort');
  const klantdoel = text(value.klantdoel, 'klantdoel', 10);
  const zakelijkDoel = text(value.zakelijkDoel, 'zakelijkDoel', 10);
  const kernboodschap = text(value.kernboodschap, 'kernboodschap', 5);
  const vervolgstap = text(value.vervolgstap, 'vervolgstap', 3);
  const functie4P = value.functie4P;
  if (!['plan', 'pulse', 'push', 'peak'].includes(String(functie4P))) bad('functie4P', 'plan, pulse, push of peak verwacht');
  const geenBehoudenReden = text(value.geenBehoudenReden, 'geenBehoudenReden', 10, 400, true);

  const behouden = arr(value.behouden, 'behouden').map((b, i) => {
    const p = `behouden.${i}`;
    if (!isObj(b)) return (bad(p, 'object verwacht'), { wat: '', bron: '' });
    keys(b, ['wat', 'bron'], p);
    return { wat: text(b.wat, `${p}.wat`, 5) ?? '', bron: pointer(b.bron, `${p}.bron`) };
  });
  const operationeel = arr(value.operationeel, 'operationeel').map((o, i) => {
    const p = `operationeel.${i}`;
    if (!isObj(o)) return (bad(p, 'object verwacht'), { feedback: '', aanpassing: '', bron: '' });
    keys(o, ['feedback', 'aanpassing', 'bron'], p);
    return { feedback: text(o.feedback, `${p}.feedback`, 10) ?? '', aanpassing: text(o.aanpassing, `${p}.aanpassing`, 10) ?? '', bron: pointer(o.bron, `${p}.bron`) };
  });
  let hypothese: Leerpoort['hypothese'] = null;
  if (value.hypothese !== undefined && value.hypothese !== null) {
    const h = value.hypothese;
    if (!isObj(h)) bad('hypothese', 'object of null verwacht');
    else {
      keys(h, ['tekst', 'toets'], 'hypothese');
      hypothese = { tekst: text(h.tekst, 'hypothese.tekst', 15) ?? '', toets: text(h.toets, 'hypothese.toets', 15) ?? '' };
    }
  }
  const toegepast = arr(value.toegepast, 'toegepast').map((t, i): Toegepast => {
    const p = `toegepast.${i}`;
    const empty: Toegepast = { h: '', status: 'voorgenomen', waar: [] };
    if (!isObj(t)) return (bad(p, 'object verwacht'), empty);
    keys(t, ['h', 'status', 'kanalen', 'hoe', 'waar', 'nvt', 'gecontroleerd'], p);
    const h = typeof t.h === 'string' && /^[0-9a-f]{16}$/.test(t.h) ? t.h : (bad(`${p}.h`, '16 hexadecimale tekens verwacht'), '');
    const status = (STATUS_TOEPASSING as readonly string[]).includes(String(t.status)) ? (t.status as StatusToepassing) : (bad(`${p}.status`, 'voorgenomen, toegepast of gecontroleerd verwacht'), 'voorgenomen');
    const waar = arr(t.waar, `${p}.waar`).filter((w): w is string => (typeof w === 'string' && w.length > 0) || (bad(`${p}.waar`, 'paden als tekst verwacht'), false));
    const kanalen = t.kanalen === undefined ? undefined : arr(t.kanalen, `${p}.kanalen`).map(String);
    const hoe = text(t.hoe, `${p}.hoe`, 25, 400, true);
    const nvt = text(t.nvt, `${p}.nvt`, 15, 400, true);
    if (!nvt && !hoe) bad(`${p}.hoe`, 'beschrijf wat er veranderde (hoe) of geef een reden (nvt)');
    let gecontroleerd: Toegepast['gecontroleerd'];
    if (t.gecontroleerd !== undefined) {
      const g = t.gecontroleerd;
      if (!isObj(g) || !['mens', 'render'].includes(String(g.door)) || !DAY.test(String(g.op))) bad(`${p}.gecontroleerd`, '{door: mens|render, op: JJJJ-MM-DD} verwacht');
      else gecontroleerd = { door: g.door as 'mens' | 'render', op: String(g.op) };
    }
    return { h, status, ...(kanalen ? { kanalen } : {}), ...(hoe ? { hoe } : {}), waar, ...(nvt ? { nvt } : {}), ...(gecontroleerd ? { gecontroleerd } : {}) };
  });
  const feiten = arr(value.feiten, 'feiten').map((f, i) => {
    const p = `feiten.${i}`;
    if (!isObj(f)) return (bad(p, 'object verwacht'), { tekst: '', bron: '' });
    keys(f, ['tekst', 'bron'], p);
    return { tekst: text(f.tekst, `${p}.tekst`, 3) ?? '', bron: pointer(f.bron, `${p}.bron`) };
  });
  const signalen = arr(value.signalen, 'signalen').map((x, i): { soort: 'ontbreekt' | 'tegenstrijdig'; tekst: string } => {
    const p = `signalen.${i}`;
    if (!isObj(x)) return (bad(p, 'object verwacht'), { soort: 'ontbreekt', tekst: '' });
    keys(x, ['soort', 'tekst'], p);
    const soort = x.soort === 'ontbreekt' || x.soort === 'tegenstrijdig' ? x.soort : (bad(`${p}.soort`, 'ontbreekt of tegenstrijdig verwacht'), 'ontbreekt');
    return { soort, tekst: text(x.tekst, `${p}.tekst`, 10) ?? '' };
  });
  let meting: Leerpoort['meting'] = { kpi: '', moment: '', labels: {} };
  if (!isObj(value.meting)) bad('meting', 'object verwacht');
  else {
    keys(value.meting, ['kpi', 'moment', 'labels'], 'meting');
    const labels: Record<string, string> = {};
    if (value.meting.labels !== undefined) {
      if (!isObj(value.meting.labels)) bad('meting.labels', 'object verwacht');
      else for (const [k, v] of Object.entries(value.meting.labels)) {
        if (typeof v === 'string') labels[k] = v;
        else bad(`meting.labels.${k}`, 'tekst verwacht');
      }
    }
    meting = { kpi: text(value.meting.kpi, 'meting.kpi', 3) ?? '', moment: text(value.meting.moment, 'meting.moment', 3) ?? '', labels };
  }
  let kennisselectie: Leerpoort['kennisselectie'];
  if (value.kennisselectie !== undefined) {
    const k = value.kennisselectie;
    if (!isObj(k) || !['gelukt', 'mislukt'].includes(String(k.status)) || typeof k.op !== 'string' || !k.op || (k.exportHash !== undefined && !/^[0-9a-f]{64}$/.test(String(k.exportHash)))) bad('kennisselectie', '{status: gelukt|mislukt, exportHash?, op} verwacht');
    else kennisselectie = { status: k.status as 'gelukt' | 'mislukt', ...(typeof k.exportHash === 'string' ? { exportHash: k.exportHash } : {}), op: k.op };
  }
  if (issues.length > 0) return { ok: false, issues };
  return {
    ok: true,
    data: { klantdoel: klantdoel!, zakelijkDoel: zakelijkDoel!, functie4P: functie4P as Leerpoort['functie4P'], kernboodschap: kernboodschap!, vervolgstap: vervolgstap!, behouden, ...(geenBehoudenReden ? { geenBehoudenReden } : {}), operationeel, hypothese, toegepast, feiten, signalen, meting, ...(kennisselectie ? { kennisselectie } : {}) },
  };
}

export type Finding = { level: 'P0' | 'P1'; rule: string; detail: string };

/** The stage of the process: a concept may still plan; approval needs applied; publishing needs the rendered check. */
export type Fase = 'concept' | 'goedkeuring' | 'publicatie';

export type CheckOptions = {
  /** Channels the item goes to (the Metricool state of an item does not say it). */
  kanalen: readonly string[];
  /** Format of the item (see `formaatVan`). */
  formaat: string;
  fase?: Fase;
  merk?: string;
  /** A new item must have a Learning Gate (see `isNieuw`); an older item keeps it optional. */
  nieuw?: boolean;
  /** Approved before the gate was switched on (see `isBeschermd`): findings are shown but never block. */
  beschermd?: boolean;
  /** Hash of the export file the instructions were read from, to see whether the selection is current. */
  exportHash?: string;
};

/** Minutes the owner's check may precede the last change of the item (the approval itself updates the item). */
const CONTROLE_MARGE_MINUTEN = 5;

/**
 * Is the item new, so that the Learning Gate is required? `vanaf` is
 * `leerpoortVerplichtVanaf` of the site configuration (null = not yet
 * switched on by the owner). Compared on the creation date of the item.
 */
export function isNieuw(item: Record<string, unknown>, vanaf: string | null | undefined): boolean {
  if (!vanaf || !DAY.test(vanaf)) return false;
  const created = typeof item.aangemaakt === 'string' ? item.aangemaakt.slice(0, 10) : '';
  return DAY.test(created) && created >= vanaf;
}

/**
 * Was the item approved before the owner switched the gate on? Such an item is
 * protected: it keeps its planning, whatever its Learning Gate looks like. The
 * date of approval (`metricoolAkkoord.op`) decides, not the creation date, so
 * an item that is approved again after the switch-on is judged like a new one
 * only when it is new (`isNieuw`).
 */
export function isBeschermd(item: Record<string, unknown>, vanaf: string | null | undefined): boolean {
  if (!vanaf || !DAY.test(vanaf) || isNieuw(item, vanaf)) return false;
  const akkoord = item.metricoolAkkoord;
  const op = akkoord && typeof akkoord === 'object' && !Array.isArray(akkoord) ? (akkoord as Record<string, unknown>).op : undefined;
  return typeof op === 'string' && DAY.test(op.slice(0, 10)) && op.slice(0, 10) < vanaf;
}

/** Fields that reach the audience or the channels; the owner's check covers exactly these. Keep equal to INHOUD in social/studio/leerpoort.js. */
export const INHOUD_FIELDS = ['titel', 'pagina', 'slides', 'scenes', 'onderschrift', 'hashtags', 'altTeksten', 'hook', 'link', 'youtube', 'short', 'reel', 'tiktok', 'thumbnail', 'onderdelen', 'cta', 'tekst', 'datum'] as const;

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v === undefined ? null : v);
}

/** cyrb53, as in the Studio (social/studio/leerpoort.js). Detects change; it is not security. */
function cyrb53(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

/** The fingerprint of what the audience sees. Stored in `leerpoortControle.inhoud` at approval. */
export function inhoudsHash(item: Record<string, unknown>): string {
  const pick: Record<string, unknown> = {};
  for (const k of INHOUD_FIELDS) if (item[k] !== undefined && item[k] !== null) pick[k] = item[k];
  return cyrb53(stable(pick));
}

const ORDER: Record<(typeof STATUS_TOEPASSING)[number], number> = { voorgenomen: 0, toegepast: 1, gecontroleerd: 2 };

/** Text fields of an item that reach the audience. */
const TEXT_FIELDS = ['titel', 'onderschrift', 'slides', 'scenes', 'hook', 'tekst', 'youtube', 'short', 'reel', 'tiktok', 'thumbnail', 'onderdelen', 'cta'] as const;
/** Keys inside those fields that hold no copy. */
const NO_COPY = new Set(['nummer', 'link', 'hashtags', 'tags', 'soort']);

function strings(value: unknown, key = ''): string[] {
  if (NO_COPY.has(key)) return [];
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((v) => strings(v));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => strings(v, k));
  return [];
}

/** The copy of an item as one list of strings. */
export function copyOf(item: Record<string, unknown>): string[] {
  return TEXT_FIELDS.flatMap((f) => strings(item[f], f));
}

/** Reads `slides[2].kop`, `scenes[1]` or `onderschrift` from an item; undefined when it is not there. */
export function resolve(item: unknown, path: string): unknown {
  const tokens = path.match(/[^.[\]]+/g);
  if (!tokens) return undefined;
  let cur: unknown = item;
  for (const t of tokens) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[t];
  }
  return cur;
}

const filled = (v: unknown): boolean => (typeof v === 'string' ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v !== null && typeof v === 'object' ? Object.keys(v).length > 0 : typeof v === 'number');

/** Claims about results that nobody has measured for this item. */
const PERFORMANCE_CLAIM = /\b(bewezen (meer|beter)|garandeert|gegarandeerd (meer|beter)|presteert (beter|sterker)|scoort (beter|hoger)|\d+\s?(%|x|keer)\s+(meer|hoger|beter)\s+(bereik|views?|weergaven|conversie|verkoop|klikken|volgers))\b/i;

/**
 * Mechanical rules of single instructions, by the hash of the approved line.
 * A changed line has a new hash and so loses its rule until the rule is
 * reviewed; the reference check still applies. Only what a machine can
 * actually see is checked here.
 */
const MECHANISCH: Record<string, (item: Record<string, unknown>) => Finding[]> = {
  // "Gebruik één hoofdactie."
  df0e009d228a8f42: (item) => {
    const buttons = new Set<string>();
    const walk = (v: unknown, key = ''): void => {
      if (Array.isArray(v)) v.forEach((x) => walk(x));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
      else if (typeof v === 'string' && (key === 'knop' || key === 'cta') && v.trim()) buttons.add(v.trim().toLowerCase());
    };
    for (const f of TEXT_FIELDS) walk(item[f], f);
    return buttons.size > 1 ? [{ level: 'P1', rule: 'meerdere-hoofdacties', detail: `${buttons.size} verschillende knoppen of oproepen; kies er één.` }] : [];
  },
};

const numbersIn = (text: string): string[] =>
  (text.replace(/\b\d+\s*\/\s*\d+\b/g, ' ').replace(/\b4P\b/g, ' ').replace(/\b(19|20)\d{2}\b/g, ' ').match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.'));

/**
 * Checks the Learning Gate of one item against the instructions that apply.
 * Returns no findings for an item without a Learning Gate (older items stay as
 * they are) and says so in `geenLeerpoort`.
 */
function controleerOngewijzigd(
  item: Record<string, unknown>,
  instructies: readonly Instructie[],
  opts: CheckOptions,
): { geenLeerpoort: boolean; verplicht: boolean; geselecteerd: { kanaal: string; h: string[] }[]; findings: Finding[]; blokkeert: boolean } {
  const merk = opts.merk ?? BRAND;
  const fase = opts.fase ?? 'concept';
  const nieuw = opts.nieuw === true;
  const perKanaal = opts.kanalen.map((kanaal) => ({ kanaal, sel: selecteer(instructies, { merk, kanaal, formaat: opts.formaat }) }));
  const geselecteerd = perKanaal.map((p) => ({ kanaal: p.kanaal, h: p.sel.map((i) => i.h) }));
  const result = (findings: Finding[], geenLeerpoort: boolean) => ({ geenLeerpoort, verplicht: nieuw, geselecteerd, findings, blokkeert: blocking(findings).length > 0 });
  // A new item that is already past the concept stage needs the gate as a hard condition; at concept it is a reminder.
  const strict: Finding['level'] = fase === 'concept' ? 'P1' : 'P0';

  if (item.leerpoort === undefined || item.leerpoort === null) {
    return result(nieuw ? [{ level: strict, rule: 'leerpoort-verplicht', detail: 'Een nieuwe uiting heeft een Learning Gate nodig; zonder gaat ze niet door.' }] : [], true);
  }

  const parsed = leesLeerpoort(item.leerpoort);
  if (!parsed.ok) {
    return result(parsed.issues.map((i) => ({ level: 'P0' as const, rule: 'leerpoort-ongeldig', detail: i })), false);
  }
  const gate = parsed.data;
  const findings: Finding[] = [];
  const add = (level: Finding['level'], rule: string, detail: string) => findings.push({ level, rule, detail });

  // The knowledge selection must be on record, succeeded, and made with the current export.
  const sel0 = gate.kennisselectie;
  if (!sel0) {
    if (nieuw) add(strict, 'kennisselectie-ontbreekt', 'Er is niet vastgelegd dat de kennis is geselecteerd; draai `selecteer` en zet het resultaat in `kennisselectie`.');
  } else if (sel0.status === 'mislukt') {
    add(nieuw ? 'P0' : 'P1', 'kennisselectie-mislukt', 'De kennisselectie is mislukt; los dat op voor deze uiting door kan.');
  } else if (opts.exportHash && sel0.exportHash !== opts.exportHash) {
    add(nieuw ? strict : 'P1', 'export-gewijzigd', 'Het exportbestand is veranderd sinds de selectie; selecteer opnieuw.');
  }
  const known = new Set(instructies.map((i) => i.h));

  if (gate.behouden.length === 0 && !gate.geenBehoudenReden) add('P1', 'behouden-ontbreekt', 'Geef op wat uit eerdere uitingen behouden blijft, of waarom dat nog niet kan.');

  for (const t of gate.toegepast) {
    if (!known.has(t.h)) add('P0', 'instructie-onbekend', `Instructie ${t.h} staat niet in het exportbestand; alleen vrijgegeven instructies tellen.`);
    if (t.nvt && (t.waar.length > 0 || t.status === 'gecontroleerd')) add('P1', 'nvt-met-toepassing', `Instructie ${t.h}: niet van toepassing, maar met verwijzing of controle.`);
    for (const w of t.waar) {
      if (!filled(resolve(item, w))) add('P0', 'verwijzing-ongeldig', `Instructie ${t.h}: ${w} bestaat niet of is leeg in de uiting.`);
    }
    if (!t.nvt && t.status !== 'voorgenomen' && t.waar.length === 0) add('P0', 'verwijzing-ontbreekt', `Instructie ${t.h}: toegepast zonder plek in de uiting.`);
    if (t.status === 'gecontroleerd' && !t.gecontroleerd) add('P0', 'controle-ontbreekt', `Instructie ${t.h}: gecontroleerd, maar niet door wie en wanneer.`);
    if (t.status !== 'gecontroleerd' && t.gecontroleerd) add('P1', 'controle-zonder-status', `Instructie ${t.h}: controlegegevens bij status ${t.status}.`);
    const spec = instructies.find((i) => i.h === t.h);
    if (spec && t.hoe?.includes(spec.tekst)) add('P1', 'hoe-herhaalt-instructie', `Instructie ${t.h}: beschrijf wat je deed in deze uiting, niet de instructie zelf.`);
  }
  // Ticking behaviour: the same text for several instructions says nothing about the item.
  const hoes = gate.toegepast.filter((t) => !t.nvt).map((t) => (t.hoe ?? '').trim().toLowerCase());
  if (new Set(hoes).size < hoes.length) add('P1', 'dezelfde-toelichting', 'Meerdere instructies hebben dezelfde toelichting; beschrijf per instructie wat er veranderde.');
  const selectedCount = new Set(perKanaal.flatMap((p) => p.sel.map((i) => i.h))).size;
  const nvtCount = gate.toegepast.filter((t) => t.nvt).length;
  if (selectedCount >= 3 && nvtCount * 2 > selectedCount) add('P1', 'veel-nvt', `${nvtCount} van ${selectedCount} instructies als niet van toepassing gemarkeerd; controleer dat.`);

  // The owner's check of the rendered item, written on the item at approval (`leerpoortControle`).
  let controleOk = false;
  const ctl = item.leerpoortControle;
  if (isObj(ctl) && ['mens', 'render'].includes(String(ctl.door)) && typeof ctl.op === 'string' && !Number.isNaN(Date.parse(ctl.op))) {
    // With a stored fingerprint the content decides: a change without a new modification date is seen too,
    // and a write to channel fields (kanalen, metricool) does not void the check. Older checks fall back on the date.
    const stored = typeof ctl.inhoud === 'string' ? ctl.inhoud : null;
    const changed = typeof item.bijgewerkt === 'string' ? Date.parse(item.bijgewerkt) : NaN;
    const stale = stored !== null ? stored !== inhoudsHash(item) : !Number.isNaN(changed) && changed > Date.parse(ctl.op) + CONTROLE_MARGE_MINUTEN * 60_000;
    if (stale) {
      add(fase === 'publicatie' ? 'P0' : 'P1', 'controle-verouderd', 'De uiting is na de controle nog gewijzigd; controleer de gerenderde uiting opnieuw.');
    } else controleOk = true;
  }
  if (nieuw && fase === 'publicatie' && !controleOk) add('P0', 'uiting-niet-gecontroleerd', 'De gerenderde uiting is nog niet gecontroleerd; dat legt de eigenaar vast bij het goedkeuren.');

  // Coverage per channel: every instruction that applies is applied, or not applicable with a reason.
  const need = fase === 'concept' ? 0 : fase === 'goedkeuring' ? 1 : 2;
  for (const { kanaal, sel } of perKanaal) {
    if (sel.length === 0) {
      if (!gate.signalen.some((s) => s.soort === 'ontbreekt')) add('P1', 'signaal-ontbreekt', `Voor ${kanaal} (${opts.formaat}) is geen vrijgegeven kennis; leg dat vast als signaal.`);
      continue;
    }
    for (const i of sel) {
      const entry = gate.toegepast.find((t) => t.h === i.h && (!t.kanalen || t.kanalen.includes(kanaal)));
      if (!entry) {
        add(fase === 'concept' ? 'P1' : 'P0', 'instructie-niet-verwerkt', `Instructie ${i.h} geldt voor ${kanaal} en staat niet in de Learning Gate.`);
        continue;
      }
      const status: StatusToepassing = entry.gecontroleerd || controleOk ? 'gecontroleerd' : entry.status;
      if (!entry.nvt && ORDER[status] < need) {
        add('P0', fase === 'goedkeuring' ? 'nog-niet-toegepast' : 'nog-niet-gecontroleerd', `Instructie ${i.h} voor ${kanaal}: status ${entry.status}, nodig is ${need === 1 ? 'toegepast' : 'gecontroleerd'}.`);
      }
    }
  }

  // Mechanical rules, once per instruction that is applied.
  const done = new Set<string>();
  for (const t of gate.toegepast) {
    if (t.nvt || done.has(t.h)) continue;
    done.add(t.h);
    findings.push(...(MECHANISCH[t.h]?.(item) ?? []));
  }

  // Figures: product data, counts and source facts are welcome with a source; invented figures and performance claims are not.
  const copy = copyOf(item);
  const factNumbers = new Set(gate.feiten.flatMap((f) => numbersIn(f.tekst)));
  for (const n of new Set(copy.flatMap(numbersIn))) {
    if (!factNumbers.has(n)) add('P1', 'getal-zonder-bron', `Het getal ${n} staat in de uiting maar niet bij de feiten met bron.`);
  }
  if (copy.some((s) => PERFORMANCE_CLAIM.test(s))) add('P0', 'prestatieclaim', 'De uiting claimt een resultaat dat niet is gemeten voor deze uiting.');

  // Knowledge that conflicts waits for the owner.
  if (gate.signalen.some((s) => s.soort === 'tegenstrijdig') && fase !== 'concept') add('P0', 'tegenstrijdige-kennis', 'Er is tegenstrijdige kennis gemeld; de eigenaar beslist voor goedkeuring.');

  return result(findings, false);
}

/** Findings that block the step the item is in. */
/** The check of one item. A protected item (approved before the switch-on) gets gate-completeness findings as advice; hard quality checks still block. */
/**
 * Findings about the completeness of the Learning Gate. Only these are softened for a protected item.
 * Hard quality checks (performance claims, conflicting knowledge, mechanical rules, a changed item after the
 * check, invalid references) keep blocking, also for items approved before the switch-on.
 */
export const GATE_COMPLEETHEID: ReadonlySet<string> = new Set([
  'leerpoort-verplicht',
  'leerpoort-ongeldig',
  'kennisselectie-ontbreekt',
  'kennisselectie-mislukt',
  'export-gewijzigd',
  'instructie-niet-verwerkt',
  'nog-niet-toegepast',
  'nog-niet-gecontroleerd',
  'uiting-niet-gecontroleerd',
]);

export function controleer(item: Record<string, unknown>, instructies: readonly Instructie[], opts: CheckOptions): ReturnType<typeof controleerOngewijzigd> {
  const r = controleerOngewijzigd(item, instructies, opts);
  if (!opts.beschermd || opts.nieuw) return r;
  const findings = r.findings.map((f): Finding => (f.level === 'P0' && GATE_COMPLEETHEID.has(f.rule) ? { ...f, level: 'P1', detail: `${f.detail} (beschermd: goedgekeurd vóór de activatie, blokkeert niet)` } : f));
  return { ...r, findings, blokkeert: blocking(findings).length > 0 };
}

export const blocking = (findings: readonly Finding[]) => findings.filter((f) => f.level === 'P0');

/**
 * Exit code of `kennis toepassing`: 0 nothing blocks; 3 the Publiceerder must stop; 4 report and carry on.
 * A new item stops on any blocking finding. An older item stops only on a hard quality check; an incomplete
 * gate (for instance after the export grew) is reported but never stops existing, approved planning.
 */
export function exitCodeVoor(findings: readonly Finding[], nieuw: boolean): 0 | 3 | 4 {
  const stoppers = blocking(findings);
  if (stoppers.length === 0) return 0;
  if (nieuw || stoppers.some((f) => !GATE_COMPLEETHEID.has(f.rule))) return 3;
  return 4;
}
