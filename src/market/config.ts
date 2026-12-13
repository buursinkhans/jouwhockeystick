/**
 * The keyword configuration of the monthly Markt & Trends analysis (docs/markt-trends.md).
 * The list itself lives in data/markt-trends/zoekwoorden.json, so the owner can change it
 * without touching the analysis code. This module only checks its shape and flattens it.
 *
 * A group is one Trends request of at most five terms: only terms inside one group share a
 * scale (Google Trends normalises every request to its own maximum of 100).
 */
import '@/lib/zodSetup';
import { z } from 'zod';

/** Google Trends accepts at most five terms per time-series request. */
export const MAX_TERMS_PER_GROUP = 5;

/** What the catalogue offers for a cluster or term (counted by the monthly script). */
export const AssortmentKey = z.enum(['sticks', 'sticks-veld', 'sticks-zaal', 'sticks-junior', 'schoenen', 'schoenen-junior', 'schoenen-zaal']);
export type AssortmentKey = z.infer<typeof AssortmentKey>;

const PagePath = z.string().regex(/^\/[a-z0-9\-/]*$/, 'Een pagina begint met / en bevat alleen kleine letters, cijfers en streepjes.');

export const KeywordTerm = z
  .object({
    term: z.string().trim().min(2).max(100),
    /** The landing page for this term; null: deliberately none yet. Omitted: the pages of the cluster. */
    pagina: PagePath.nullable().optional(),
    /** The term belongs to another cluster than the group it is requested in (the reference group). */
    cluster: z.string().optional(),
    aanbod: AssortmentKey.optional(),
    merk: z.string().optional(),
  })
  .strict();
export type KeywordTerm = z.infer<typeof KeywordTerm>;

export const KeywordGroup = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    termen: z.array(KeywordTerm).min(1).max(MAX_TERMS_PER_GROUP),
  })
  .strict();

export const KeywordCluster = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    naam: z.string().min(2),
    aanbod: AssortmentKey.nullable(),
    paginas: z.array(PagePath),
    groepen: z.array(KeywordGroup).min(1),
  })
  .strict();

export const KeywordConfig = z
  .object({
    versie: z.string().min(3),
    toelichting: z.string().optional(),
    instellingen: z
      .object({
        regio: z.string().regex(/^[A-Z]{2}$/),
        zoektype: z.literal('web'),
        categorie: z.number().int().min(0),
        taal: z.string().min(2),
        periode: z.literal('today 5-y'),
      })
      .strict(),
    budget: z
      .object({
        maandLimiet: z.number().int().min(1).max(250),
        perRunMaximum: z.number().int().min(1).max(100),
      })
      .strict(),
    referentieGroep: z.string(),
    clusters: z.array(KeywordCluster).min(1),
    gerelateerd: z.object({ termen: z.array(z.string().min(2)).max(20), maxPerRun: z.number().int().min(0).max(20) }).strict(),
    matchVolgorde: z.array(z.string()),
  })
  .strict()
  .superRefine((c, ctx) => {
    const clusters = new Set(c.clusters.map((x) => x.id));
    const groups = new Set<string>();
    const terms = new Set<string>();
    for (const cluster of c.clusters) {
      for (const group of cluster.groepen) {
        if (groups.has(group.id)) ctx.addIssue({ code: 'custom', message: `Groep "${group.id}" komt twee keer voor.` });
        groups.add(group.id);
        for (const t of group.termen) {
          const key = t.term.toLowerCase();
          if (terms.has(key)) ctx.addIssue({ code: 'custom', message: `Term "${t.term}" komt twee keer voor: een term hoort in één groep.` });
          terms.add(key);
          if (t.cluster && !clusters.has(t.cluster)) ctx.addIssue({ code: 'custom', message: `Term "${t.term}" verwijst naar onbekend cluster "${t.cluster}".` });
        }
      }
    }
    if (!groups.has(c.referentieGroep)) ctx.addIssue({ code: 'custom', message: `De referentiegroep "${c.referentieGroep}" bestaat niet.` });
    for (const id of c.matchVolgorde) if (!clusters.has(id)) ctx.addIssue({ code: 'custom', message: `matchVolgorde noemt onbekend cluster "${id}".` });
    if (c.budget.perRunMaximum > c.budget.maandLimiet) ctx.addIssue({ code: 'custom', message: 'perRunMaximum mag niet groter zijn dan maandLimiet.' });
  });
export type KeywordConfig = z.infer<typeof KeywordConfig>;

/** One monitored term with everything the analysis needs, after flattening the clusters. */
export type FlatTerm = {
  term: string;
  groep: string;
  cluster: string;
  /** Landing pages: the term's own page, or the pages of its cluster; empty means none. */
  paginas: string[];
  /** True when the configuration says explicitly that there is no suitable page yet. */
  geenPagina: boolean;
  aanbod: AssortmentKey | null;
  merk: string | null;
};

export function flattenTerms(config: KeywordConfig): FlatTerm[] {
  const byId = new Map(config.clusters.map((c) => [c.id, c]));
  const out: FlatTerm[] = [];
  for (const cluster of config.clusters) {
    for (const group of cluster.groepen) {
      for (const t of group.termen) {
        const home = byId.get(t.cluster ?? cluster.id) ?? cluster;
        const own = t.pagina;
        out.push({
          term: t.term.toLowerCase(),
          groep: group.id,
          cluster: home.id,
          paginas: own === null ? [] : own ? [own] : home.paginas,
          geenPagina: own === null,
          aanbod: t.aanbod ?? home.aanbod,
          merk: t.merk ?? null,
        });
      }
    }
  }
  return out;
}

export type RequestGroup = { id: string; termen: string[] };

/** The time-series requests of one run: one per group, the reference group first. */
export function requestGroups(config: KeywordConfig): RequestGroup[] {
  const groups = config.clusters.flatMap((c) => c.groepen.map((g) => ({ id: g.id, termen: g.termen.map((t) => t.term.toLowerCase()) })));
  return groups.sort((a, b) => Number(b.id === config.referentieGroep) - Number(a.id === config.referentieGroep));
}

/** The number of requests a complete run needs (time series plus related queries). */
export const requestsPerRun = (config: KeywordConfig) => requestGroups(config).length + Math.min(config.gerelateerd.termen.length, config.gerelateerd.maxPerRun);

/** A short fingerprint of the configuration, stored with every run (no crypto needed: it only detects a change). */
export function configFingerprint(config: KeywordConfig): string {
  const text = JSON.stringify({ i: config.instellingen, g: requestGroups(config), r: config.gerelateerd });
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return `${config.versie}#${h.toString(36)}`;
}
