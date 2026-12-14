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
import '@/lib/zodSetup';
import { z } from 'zod';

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

const pointer = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._/:#-]{2,119}$/, 'een verwijzing zonder spaties, zoals issue:#123 of onderzoeker:2026-w50');
const sentence = (min: number) => z.string().trim().min(min).max(400);

export const STATUS_TOEPASSING = ['voorgenomen', 'toegepast', 'gecontroleerd'] as const;

const toegepastSchema = z
  .object({
    /** Public id of the instruction (hash in the export). */
    h: z.string().regex(/^[0-9a-f]{16}$/),
    status: z.enum(STATUS_TOEPASSING),
    /** Channels this entry covers; absent = every channel the item goes to. */
    kanalen: z.array(z.string()).optional(),
    /** What was done, concretely. Required unless the instruction is not applicable. */
    hoe: sentence(25).optional(),
    /** Where it shows in the item: paths such as `slides[2].kop`, `scenes[1]`, `onderschrift`. */
    waar: z.array(z.string().min(1)).default([]),
    /** Not applicable: the reason. Then `waar` stays empty. */
    nvt: sentence(15).optional(),
    /** Checked in the rendered item, by whom and when. Only with status `gecontroleerd`. */
    gecontroleerd: z.object({ door: z.enum(['mens', 'render']), op: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).optional(),
  })
  .strict()
  .refine((t) => Boolean(t.nvt) || Boolean(t.hoe), { message: 'beschrijf wat er veranderde (hoe) of geef een reden (nvt)', path: ['hoe'] });

export const leerpoortSchema = z
  .object({
    klantdoel: sentence(10),
    zakelijkDoel: sentence(10),
    functie4P: z.enum(['plan', 'pulse', 'push', 'peak']),
    kernboodschap: sentence(5),
    vervolgstap: sentence(3),
    /** What is kept from earlier items, with where it came from; or why nothing can be kept. */
    behouden: z.array(z.object({ wat: sentence(5), bron: pointer }).strict()).default([]),
    geenBehoudenReden: sentence(10).optional(),
    /** Operational feedback processed in this item: allowed without a new permanent rule. */
    operationeel: z.array(z.object({ feedback: sentence(10), aanpassing: sentence(10), bron: pointer }).strict()).default([]),
    /** Experimental knowledge: in plain words, never a released standard. */
    hypothese: z.object({ tekst: sentence(15), toets: sentence(15) }).strict().nullable().default(null),
    toegepast: z.array(toegepastSchema).default([]),
    /** Checkable facts in the item: product data, counts, source facts, each with its source. */
    feiten: z.array(z.object({ tekst: sentence(3), bron: pointer }).strict()).default([]),
    /** Missing or conflicting knowledge, reported instead of left out. */
    signalen: z.array(z.object({ soort: z.enum(['ontbreekt', 'tegenstrijdig']), tekst: sentence(10) }).strict()).default([]),
    meting: z.object({ kpi: sentence(3), moment: sentence(3), labels: z.record(z.string(), z.string()).default({}) }).strict(),
  })
  .strict();
export type Leerpoort = z.infer<typeof leerpoortSchema>;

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
};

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
export function controleer(
  item: Record<string, unknown>,
  instructies: readonly Instructie[],
  opts: CheckOptions,
): { geenLeerpoort: boolean; geselecteerd: { kanaal: string; h: string[] }[]; findings: Finding[] } {
  const merk = opts.merk ?? BRAND;
  const fase = opts.fase ?? 'concept';
  const perKanaal = opts.kanalen.map((kanaal) => ({ kanaal, sel: selecteer(instructies, { merk, kanaal, formaat: opts.formaat }) }));
  const geselecteerd = perKanaal.map((p) => ({ kanaal: p.kanaal, h: p.sel.map((i) => i.h) }));
  if (item.leerpoort === undefined || item.leerpoort === null) return { geenLeerpoort: true, geselecteerd, findings: [] };

  const parsed = leerpoortSchema.safeParse(item.leerpoort);
  if (!parsed.success) {
    return { geenLeerpoort: false, geselecteerd, findings: parsed.error.issues.map((i) => ({ level: 'P0' as const, rule: 'leerpoort-ongeldig', detail: `${i.path.join('.') || 'leerpoort'}: ${i.message}` })) };
  }
  const gate = parsed.data;
  const findings: Finding[] = [];
  const add = (level: Finding['level'], rule: string, detail: string) => findings.push({ level, rule, detail });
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
      if (!entry.nvt && ORDER[entry.status] < need) {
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

  return { geenLeerpoort: false, geselecteerd, findings };
}

/** Findings that block the step the item is in. */
export const blocking = (findings: readonly Finding[]) => findings.filter((f) => f.level === 'P0');
