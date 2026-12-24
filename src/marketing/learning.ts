/**
 * Learning from results (docs/marketing/bouwplan-2.0.md, fase 3). Every post
 * carries labels; after 7 days its result is compared with the median of the
 * same channel over the 8 weeks before. A lesson only comes from at least 5
 * posts per variant. Pure: the Onderzoeker fetches the numbers from Metricool.
 *
 * Measurement honesty (decision 2026-12-14): a measured zero, a missing value,
 * an incomplete period and a not-applicable KPI are four different things. A
 * missing value is `waarde: null`, never 0. A zero only counts when the result
 * says `meting: 'gemeten'`; older results hold unconfirmed zeros, which
 * `controleer` reports and which stay out of baselines and lessons. Partial
 * measurements (`bewaard`, `gedeeld`, `blijven`) are kept when `waarde` is
 * missing. The 5 posts and 20% are a signalling threshold, never proof.
 */
export const LABEL_KEYS = ['serie', 'hook', 'soort', 'vorm', 'pagina', 'markt', 'dag', 'tijd'] as const;
export type LabelKey = (typeof LABEL_KEYS)[number];
export type Labels = Partial<Record<LabelKey, string>>;

export type Result = {
  id: string;
  kanaal: string;
  /** YYYY-MM-DD of publication. */
  datum: string;
  labels: Labels;
  /** The number we compare: per channel the one that counts (reach, saves per 1,000, viewers who stay). Null when it is missing. */
  waarde: number | null;
  /** The studio item this result belongs to, as `videos/<id>` or `posts/<id>`. Lets a result be tied to the hypothesis and the choices of that item. */
  item?: string;
  /** `proef`: a simulated or test result. It never enters baselines, lessons or hypothesis outcomes. Absent or `gemeten`: read from the source. */
  herkomst?: 'gemeten' | 'proef';
  /** How `waarde` was obtained. Absent on older results: a zero without `gemeten` is unconfirmed. */
  meting?: Meting;
  /** YYYY-MM-DD on which `waarde` was read from the source. The period measured is `gemetenOp` minus `datum`. Absent on older results. */
  gemetenOp?: string;
  /**
   * A later reading for hypotheses that ask for more than 7 days. It is kept
   * next to `waarde`, which stays the first reading: baselines and lessons must
   * not mix periods.
   */
  bevestiging?: { waarde: number; gemetenOp: string };
  /** Partial measurements, kept even when `waarde` is missing. */
  bewaard?: number | null;
  gedeeld?: number | null;
  blijven?: number | null;
};

/** `gemeten`: read from the source (a zero is then a real zero). `ontbreekt`: the source gave nothing. `onvolledig`: the period is not complete. */
export type Meting = 'gemeten' | 'ontbreekt' | 'onvolledig';

/** Why a result stays out of baselines and lessons, or null when it counts. */
export type Uitsluiting = 'proef' | 'waarde-ontbreekt' | 'ontbreekt-gemarkeerd' | 'onvolledig' | 'onbevestigde-nul' | 'datum-ongeldig';

export function uitsluiting(r: Result): Uitsluiting | null {
  if (r.herkomst === 'proef') return 'proef';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.datum) || Number.isNaN(day(r.datum))) return 'datum-ongeldig';
  if (r.meting === 'ontbreekt') return 'ontbreekt-gemarkeerd';
  if (r.meting === 'onvolledig') return 'onvolledig';
  if (typeof r.waarde !== 'number' || !Number.isFinite(r.waarde) || r.waarde < 0) return 'waarde-ontbreekt';
  if (r.waarde === 0 && r.meting !== 'gemeten') return 'onbevestigde-nul';
  return null;
}

export const counts = (r: Result): r is Result & { waarde: number } => uitsluiting(r) === null;

/** Report on stored results before they feed a lesson: how many count, and why the others do not. */
export function controleer(results: readonly Result[]): { totaal: number; telt: number; uitgesloten: Record<Uitsluiting, number>; dubbel: number } {
  const uitgesloten: Record<Uitsluiting, number> = { proef: 0, 'waarde-ontbreekt': 0, 'ontbreekt-gemarkeerd': 0, onvolledig: 0, 'onbevestigde-nul': 0, 'datum-ongeldig': 0 };
  const seen = new Set<string>();
  let dubbel = 0;
  for (const r of results) {
    const u = uitsluiting(r);
    if (u) uitgesloten[u] += 1;
    const key = `${r.kanaal}/${r.id}`;
    if (seen.has(key)) dubbel += 1;
    seen.add(key);
  }
  return { totaal: results.length, telt: results.filter(counts).length, uitgesloten, dubbel };
}

/** Days after publication before a result counts (it is still growing before that). */
export const RESULT_AFTER_DAYS = 7;
/**
 * Second reading of a hypothesis (docs/marketing/toepassing.md, "Meetrijpheid"): the first reading at 7 days only
 * enters the baseline; a hypothesis is judged at the moment its own `toets` names, normally 7 or 30 days.
 */
export const CONFIRM_AFTER_DAYS = 30;
export const BASELINE_WEEKS = 8;
export const MIN_POSTS = 5;

const day = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/**
 * Days between publication and the moment `waarde` was read, or null when the reading date is unknown.
 * A value read on day 8 says nothing about day 30, however old the post is by now.
 */
export const gemetenNaDagen = (r: Result): number | null => (r.gemetenOp && /^\d{4}-\d{2}-\d{2}$/.test(r.gemetenOp) ? day(r.gemetenOp) - day(r.datum) : null);

/** Results old enough to count on `today`: old enough, and (when the reading date is known) read after the minimum period. */
export const ripe = (results: readonly Result[], today: string) =>
  results.filter((r) => day(today) - day(r.datum) >= RESULT_AFTER_DAYS && (gemetenNaDagen(r) ?? RESULT_AFTER_DAYS) >= RESULT_AFTER_DAYS);

/**
 * The index of a result: its value divided by the median of the same channel
 * over the 8 weeks before it (the post itself not included). Null without a
 * baseline (fewer than 3 earlier posts, or a median of 0).
 */
export function indexOf(result: Result, all: readonly Result[]): number | null {
  if (!counts(result)) return null;
  const from = day(result.datum) - BASELINE_WEEKS * 7;
  const base = all.filter((r) => r.kanaal === result.kanaal && r.id !== result.id && counts(r) && day(r.datum) < day(result.datum) && day(r.datum) >= from).map((r) => r.waarde as number);
  const m = base.length >= 3 ? median(base) : null;
  return m ? result.waarde / m : null;
}

export type Lesson = {
  /** E.g. "hook=vraag". */
  id: string;
  label: LabelKey;
  variant: string;
  posts: number;
  /** Median index of the variant (1 = as usual). */
  index: number;
  /** Always a signal: 5 posts and a 20% difference do not validate an insight. */
  niveau: 'signaal';
  /** One sentence for the owner, in plain Dutch. */
  tekst: string;
};

const LABEL_NAME: Record<LabelKey, string> = { serie: 'Serie', hook: 'Hooktype', soort: 'Soort', vorm: 'Vorm', pagina: 'Pagina', markt: 'Markt', dag: 'Dag', tijd: 'Tijd' };
const pct = (x: number) => `${Math.round(Math.abs(x - 1) * 100)}%`;

/**
 * Lessons: per label variant with at least 5 ripe posts, its median index.
 * Only variants that differ at least 20% from the usual become a lesson; the
 * rest is noise at these numbers.
 */
export function lessons(results: readonly Result[], today: string, { threshold = 0.2 } = {}): Lesson[] {
  const counted = ripe(results, today);
  const out: Lesson[] = [];
  for (const label of LABEL_KEYS) {
    const groups = new Map<string, number[]>();
    for (const r of counted) {
      const v = r.labels[label];
      const ix = v ? indexOf(r, results) : null;
      if (!v || ix === null) continue;
      groups.set(v, [...(groups.get(v) ?? []), ix]);
    }
    for (const [variant, indices] of groups) {
      if (indices.length < MIN_POSTS) continue;
      const m = median(indices)!;
      if (Math.abs(m - 1) < threshold) continue;
      out.push({
        id: `${label}=${variant}`,
        label,
        variant,
        posts: indices.length,
        index: Math.round(m * 100) / 100,
        niveau: 'signaal',
        tekst: `${LABEL_NAME[label]} "${variant}" doet het ${pct(m)} ${m > 1 ? 'beter' : 'minder goed'} dan gewoonlijk, over ${indices.length} posts.`,
      });
    }
  }
  return out.sort((a, b) => Math.abs(b.index - 1) - Math.abs(a.index - 1));
}

/**
 * Fills in what was missing, later. An earlier result that is missing, partial
 * or an unconfirmed zero is replaced by a later measured one; a measured result
 * is never replaced by something weaker, and partial measurements only fill
 * gaps. Keys are `<network>/<uuid>` as in `state.resultaten`. Returns only the
 * entries that changed, ready to patch into the state.
 */
export function vervolledig(bestaand: Readonly<Record<string, Result>>, nieuw: Readonly<Record<string, Result>>): Record<string, Result> {
  const changed: Record<string, Result> = {};
  for (const [key, fresh] of Object.entries(nieuw)) {
    const old = bestaand[key];
    if (!old) {
      changed[key] = fresh;
      continue;
    }
    const oldCounts = counts(old);
    const freshCounts = counts(fresh) || (fresh.meting === 'gemeten' && typeof fresh.waarde === 'number');
    const merged: Result = { ...old };
    if (!oldCounts && freshCounts) {
      merged.waarde = fresh.waarde;
      merged.meting = fresh.meting ?? 'gemeten';
      // The reading date belongs to the value it was read with.
      if (fresh.gemetenOp) merged.gemetenOp = fresh.gemetenOp;
      else delete merged.gemetenOp;
    }
    // A confirmation reading is only replaced by a later one.
    if (fresh.bevestiging && (!merged.bevestiging || fresh.bevestiging.gemetenOp > merged.bevestiging.gemetenOp)) merged.bevestiging = fresh.bevestiging;
    for (const part of ['bewaard', 'gedeeld', 'blijven'] as const) {
      if ((merged[part] === undefined || merged[part] === null) && typeof fresh[part] === 'number') merged[part] = fresh[part];
    }
    if (JSON.stringify(merged) !== JSON.stringify(old)) changed[key] = merged;
  }
  return changed;
}

export type PaarUitkomst = { klaar: true; indexA: number; indexB: number; beter: 'A' | 'B' | 'gelijk' } | { klaar: false; reden: string };

/**
 * The comparison of a paired test (docs/marketing/onderzoeker.md, STAP 4):
 * only when both posts have a counting result with a baseline. Otherwise the
 * test stays open and says why; a missing or partial result never decides it.
 */
export function vergelijkPaar(a: Result, b: Result, all: readonly Result[], today: string): PaarUitkomst {
  for (const [naam, r] of [['A', a], ['B', b]] as const) {
    const reason = uitsluiting(r);
    if (reason) return { klaar: false, reden: `Post ${naam}: ${reason}.` };
    if (!ripe([r], today).length) return { klaar: false, reden: `Post ${naam} staat nog geen ${RESULT_AFTER_DAYS} dagen online.` };
  }
  const ia = indexOf(a, all);
  const ib = indexOf(b, all);
  if (ia === null || ib === null) return { klaar: false, reden: `Post ${ia === null ? 'A' : 'B'} heeft geen basislijn (minstens 3 eerdere posts in dit kanaal).` };
  const verschil = Math.abs(ia - ib) / Math.max(ia, ib);
  return { klaar: true, indexA: Math.round(ia * 100) / 100, indexB: Math.round(ib * 100) / 100, beter: verschil < 0.05 ? 'gelijk' : ia > ib ? 'A' : 'B' };
}

/** What an item states about its own choices, as far as the loop needs it (a subset of the Studio item). */
export type ItemMetHypothese = {
  /** `videos/<id>` or `posts/<id>`. */
  id: string;
  leerpoort?: {
    hypothese?: { tekst?: string; toets?: string } | null;
    meting?: { labels?: Record<string, string> };
  };
};

export type HypotheseUitkomst = {
  item: string;
  /** The item this one was made to improve (`leerpoort.meting.labels.origineel`), when it names one. */
  origineel: string | null;
  hypothese: string;
  toets: string | null;
  /** Days after publication at which the `toets` of the item asks to judge it (7 when it names none). */
  termijnDagen: number;
  /** True when the term is not one of the two standard readings (7 and 30 days); it still counts, but is flagged. */
  afwijkendeTermijn: boolean;
  /** Per channel where both items have a result. */
  kanalen: { kanaal: string; uitkomst: PaarUitkomst }[];
  /** `aanwijzing`: at least one channel could be compared. Never `bewezen`: one pair is a pointer, not proof, and nothing here becomes permanent knowledge. */
  status: 'open' | 'aanwijzing';
  reden: string | null;
  /** Only measured results count; `proef` results are left out and named in `reden`. */
  herkomst: 'gemeten';
};

/**
 * The moment (in days after publication) a hypothesis asks to be judged: the largest number in front of "dagen" in
 * its `toets` ("beide 26 dagen na plaatsing", "7 en 30 dagen"). Never earlier than the 7 days a result needs to be ripe.
 */
export function toetsDagen(toets: string | null | undefined): number {
  const found = [...(toets ?? '').matchAll(/(\d{1,3})\s*(?:en\s*(\d{1,3})\s*)?dagen/gi)].flatMap((m) => [m[1], m[2]]).filter((x): x is string => Boolean(x)).map(Number);
  return Math.max(RESULT_AFTER_DAYS, ...found);
}

/**
 * The reading of a result that covers a term of `termijn` days: the first
 * reading when it was taken late enough, otherwise the confirmation reading.
 * Null when neither covers it.
 */
export function lezingVoorTermijn(r: Result, termijn: number): Result | null {
  const eerste = gemetenNaDagen(r);
  if (eerste !== null && eerste >= termijn) return r;
  if (!r.bevestiging) return null;
  const later: Result = { ...r, waarde: r.bevestiging.waarde, gemetenOp: r.bevestiging.gemetenOp, meting: 'gemeten' };
  return (gemetenNaDagen(later) ?? 0) >= termijn ? later : null;
}

const QUALIFIED = (collection: string, id: string) => (id.includes('/') ? id : `${collection}/${id}`);

/**
 * Ties measured results to the hypothesis of the item that earned them, by comparing the item with the item it
 * improved (docs/marketing/onderzoeker.md, STAP 4b). The comparison is the paired test of `vergelijkPaar`: both
 * results must count, be ripe and have a baseline, otherwise the hypothesis stays open and says why. A result from
 * a test (`herkomst: 'proef'`) never decides anything. The outcome is a pointer for the next item, not a validated
 * insight, and it is never promoted to permanent knowledge by code.
 */
export function hypotheseUitkomsten(items: readonly ItemMetHypothese[], results: readonly Result[], today: string): HypotheseUitkomst[] {
  const out: HypotheseUitkomst[] = [];
  for (const item of items) {
    const h = item.leerpoort?.hypothese;
    if (!h || typeof h.tekst !== 'string' || !h.tekst.trim()) continue;
    const collection = item.id.split('/')[0] ?? 'videos';
    // The planner has written both names for the item it compares with.
    const orig = item.leerpoort?.meting?.labels?.origineel ?? item.leerpoort?.meting?.labels?.vergelijk;
    const origineel = orig ? QUALIFIED(collection, orig) : null;
    const termijnDagen = toetsDagen(h.toets);
    const base: Omit<HypotheseUitkomst, 'kanalen' | 'status' | 'reden'> = { item: item.id, origineel, hypothese: h.tekst, toets: typeof h.toets === 'string' ? h.toets : null, herkomst: 'gemeten', termijnDagen, afwijkendeTermijn: termijnDagen !== RESULT_AFTER_DAYS && termijnDagen !== CONFIRM_AFTER_DAYS };
    if (!origineel) {
      out.push({ ...base, kanalen: [], status: 'open', reden: 'De hypothese noemt geen origineel om mee te vergelijken (leerpoort.meting.labels.origineel).' });
      continue;
    }
    const mine = results.filter((r) => r.item === item.id);
    const theirs = results.filter((r) => r.item === origineel);
    if (mine.length === 0) {
      out.push({ ...base, kanalen: [], status: 'open', reden: 'Er is nog geen resultaat van deze uiting bewaard.' });
      continue;
    }
    const kanalen: HypotheseUitkomst['kanalen'] = [];
    for (const a of mine) {
      const b = theirs.find((r) => r.kanaal === a.kanaal);
      if (!b) continue;
      // The hypothesis is judged at the moment its own toets names, for both items.
      const online = Math.min(day(today) - day(a.datum), day(today) - day(b.datum));
      // The reading itself must cover the term: a value read after 8 days is not a 30-day result. Unknown reading date is accepted only at 7 days.
      const lang = termijnDagen > RESULT_AFTER_DAYS;
      const la = lang ? lezingVoorTermijn(a, termijnDagen) : a;
      const lb = lang ? lezingVoorTermijn(b, termijnDagen) : b;
      // At 7 days an unknown reading date is accepted; a known date that is too early is not.
      const teVroeg = !lang && [a, b].some((r) => (gemetenNaDagen(r) ?? termijnDagen) < termijnDagen);
      if (!la || !lb || teVroeg) {
        const onbekend = [a, b].some((r) => gemetenNaDagen(r) === null);
        kanalen.push({ kanaal: a.kanaal, uitkomst: { klaar: false, reden: `De toets vraagt ${termijnDagen} dagen; het resultaat is ${onbekend ? 'zonder bekende leesdatum (gemetenOp)' : 'eerder gelezen'} bewaard en dekt die periode niet. Lees het opnieuw.` } });
        continue;
      }
      kanalen.push({ kanaal: a.kanaal, uitkomst: online < termijnDagen ? { klaar: false, reden: `De toets vraagt ${termijnDagen} dagen; de jongste uiting staat ${online} dagen online.` } : vergelijkPaar(lb, la, results, today) });
    }
    const klaar = kanalen.some((k) => k.uitkomst.klaar);
    out.push({ ...base, kanalen, status: klaar ? 'aanwijzing' : 'open', reden: kanalen.length === 0 ? 'Het origineel heeft in geen enkel kanaal van deze uiting een resultaat.' : klaar ? null : 'Geen enkel kanaal is vergelijkbaar: zie de reden per kanaal.' });
  }
  return out;
}
