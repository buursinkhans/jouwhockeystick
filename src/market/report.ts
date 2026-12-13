/**
 * The Markt & Trends report: what the Studio shows (tab SEO, part Markt & Trends; a short summary in KPI,
 * Overzicht) and what goes into the existing ChatGPT analysis package. It is sealed before it leaves the
 * monthly script, like the SEO report. Pure functions and the Zod schema the daily figures read it with.
 */
import '@/lib/zodSetup';
import { z } from 'zod';
import { clusterMetrics, proposals as findProposals, referenceSizes, termMetrics, type ClusterMetric, type Confidence } from './analysis';
import { configFingerprint, flattenTerms, requestGroups, type KeywordConfig } from './config';
import { buildAdvice, detectSignals, type OwnCluster } from './signals';
import { ANALYSIS_VERSION, RunRecord, type Dataset, type MarketState } from './state';

const Conf = z.enum(['hoog', 'middel', 'laag', 'onvoldoende data']);
const Dir = z.enum(['stijgt', 'daalt', 'stabiel', 'onbekend']);
const Comparison = z.object({ nu: z.number().nullable(), vorige: z.number().nullable(), verhouding: z.number().nullable(), richting: Dir, betrouwbaarheid: Conf });
const ClusterComparison = z.object({ verhouding: z.number().nullable(), richting: Dir, betrouwbaarheid: Conf, termen: z.number() });
const Gsc = z.object({ vertoningen: z.number(), klikken: z.number(), positie: z.number().nullable() }).nullable();

export const MarktRapport = z.object({
  versie: z.literal(1),
  analyseVersie: z.string(),
  configVersie: z.string(),
  gemaakt: z.string(),
  analyseMaand: z.string().regex(/^\d{4}-\d{2}$/),
  run: z.object({
    status: z.enum(['geslaagd', 'gedeeltelijk', 'overgeslagen', 'mislukt']),
    provider: z.string(),
    bronNaam: z.string(),
    aanvragenDezeRun: z.number(),
    verbruiktDezeMaand: z.number(),
    maandLimiet: z.number(),
    budgetOver: z.number(),
    providerOver: z.number().nullable(),
    verwachtPerMaand: z.number(),
    laatsteSucces: z.string().nullable(),
    volledigheid: z.object({ groepen: z.object({ binnen: z.number(), totaal: z.number() }), gerelateerd: z.object({ binnen: z.number(), totaal: z.number() }) }),
    overgenomen: z.array(z.string()),
    fouten: z.array(z.string()),
    waarschuwingen: z.array(z.string()),
    recenteRuns: z.array(RunRecord),
  }),
  kosten: z.object({ abonnement: z.string(), eurPerMaand: z.number(), opmerking: z.string() }),
  samenvatting: z.object({ feiten: z.array(z.string()), interpretaties: z.array(z.string()), aannames: z.array(z.string()), hypotheses: z.array(z.string()) }),
  clusters: z.array(
    z.object({
      id: z.string(),
      naam: z.string(),
      termen: z.number(),
      leesbareTermen: z.number(),
      maand: ClusterComparison,
      maandZonderSeizoen: ClusterComparison,
      dagen90: ClusterComparison,
      jaar: ClusterComparison,
      dagen90Jaar: ClusterComparison,
      reeks: z.array(z.tuple([z.string(), z.number()])),
      seizoen: z.object({
        profiel: z.array(z.number()).nullable(),
        piekmaanden: z.array(z.number()),
        verwachting: z.array(z.object({ maand: z.string(), verhouding: z.number(), laagste: z.number(), hoogste: z.number() })),
        volgendeGolf: z.object({ maand: z.string(), wekenTot: z.number(), voorbereidenVanaf: z.string(), voorbereidenTot: z.string(), fase: z.enum(['nu voorbereiden', 'binnenkort plannen', 'golf loopt of is dichtbij']) }).nullable(),
        jaren: z.number(),
      }),
    }),
  ),
  termen: z.array(
    z.object({
      term: z.string(),
      cluster: z.string(),
      groep: z.string(),
      bron: z.string(),
      overgenomen: z.boolean(),
      betrouwbaarheid: z.enum(['goed', 'richting', 'te klein']),
      gelijkenis: z.number().nullable(),
      niveau12m: z.number().nullable(),
      maand: Comparison.extend({ verwachtSeizoen: z.number().nullable(), zonderSeizoen: z.number().nullable() }),
      dagen90: Comparison,
      jaar: Comparison,
      dagen90Jaar: Comparison,
      piek: z.boolean(),
      verdronken: z.boolean(),
      piekmaanden: z.array(z.number()),
    }),
  ),
  referentie: z.array(z.object({ term: z.string(), cluster: z.string(), tovAnker: z.number().nullable(), betrouwbaarheid: Conf })),
  eigen: z
    .object({
      periode: z.object({ nu: z.string(), vorige: z.string(), vorigJaar: z.string() }),
      clusters: z.array(z.object({ cluster: z.string(), nu: Gsc, vorige: Gsc, vorigJaar: Gsc, funnel: z.object({ bezoekers: z.number(), klikkers: z.number() }).nullable(), aanbod: z.number().nullable() })),
      opmerking: z.string(),
    })
    .nullable(),
  signalen: z.array(z.object({ code: z.string(), cluster: z.string(), term: z.string().nullable(), titel: z.string(), feiten: z.array(z.string()), interpretatie: z.string(), betrouwbaarheid: Conf })),
  advies: z.object({
    acties: z.array(
      z.object({
        prioriteit: z.number(),
        titel: z.string(),
        aanleiding: z.string(),
        gegevens: z.array(z.string()),
        interpretatie: z.string(),
        actie: z.string(),
        verwachteImpact: z.string(),
        inspanning: z.enum(['klein', 'middel', 'groot']),
        betrouwbaarheid: Conf,
        succesindicator: z.string(),
        kpiId: z.string(),
        evaluatieDatum: z.string(),
        categorie: z.string(),
        doel: z.number(),
        cluster: z.string(),
      }),
    ).max(3),
    nietsWijzigen: z.string().nullable(),
  }),
  voorstellen: z.array(z.object({ query: z.string(), bron: z.string(), soort: z.enum(['stijgend', 'top']), waarde: z.number(), doorbraak: z.boolean(), cluster: z.string().nullable() })),
  kwaliteit: z.object({ termenTotaal: z.number(), leesbaar: z.number(), teKlein: z.array(z.string()), verdronken: z.array(z.string()), pieken: z.array(z.string()), opmerkingen: z.array(z.string()) }),
});
export type MarktRapport = z.infer<typeof MarktRapport>;

/** The cluster of a search text: the first cluster (in matchVolgorde) with a term whose words all start a word of the text. */
export function clusterMatcher(config: KeywordConfig): (query: string) => string | null {
  const flat = flattenTerms(config);
  const order = [...config.matchVolgorde, ...config.clusters.map((c) => c.id).filter((id) => !config.matchVolgorde.includes(id))];
  const terms = order.flatMap((id) => flat.filter((t) => t.cluster === id).map((t) => ({ cluster: id, words: t.term.split(/\s+/) })));
  return (query) => {
    const words = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const hit = terms.find((t) => t.words.every((w) => words.some((q) => q.startsWith(w))));
    return hit ? hit.cluster : null;
  };
}

const pct = (r: number) => `${r >= 1 ? '+' : ''}${Math.round((r - 1) * 100)}%`;
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

const ASSUMPTIONS = [
  'Google Trends is een relatieve index (0 tot 100) per aanvraag, geen zoekvolume, omzetpotentieel of marktaandeel.',
  'Perioden worden alleen binnen dezelfde reeks vergeleken; clusters alleen op hun verandering, niet op grootte.',
  'Een 0 betekent "onder de drempel van Google", niet "geen zoekvraag".',
  'Een signaal is een mogelijke verklaring of kans, geen bewezen oorzaak.',
];

function summaryOf(clusters: readonly ClusterMetric[], signals: MarktRapport['signalen'], ownAvailable: boolean): MarktRapport['samenvatting'] {
  const feiten: string[] = [];
  const hypotheses: string[] = [];
  for (const c of clusters) {
    const y = c.dagen90Jaar;
    if (y.verhouding !== null && y.betrouwbaarheid !== 'onvoldoende data') feiten.push(`${c.naam}: zoekinteresse laatste 90 dagen ${pct(y.verhouding)} ten opzichte van dezelfde periode vorig jaar (${y.termen} termen, betrouwbaarheid ${y.betrouwbaarheid}).`);
    else feiten.push(`${c.naam}: onvoldoende data voor een jaarvergelijking.`);
    const w = c.seizoen.volgendeGolf;
    if (w) hypotheses.push(`${c.naam}: in eerdere jaren steeg de interesse in ${MONTHS[Number(w.maand.slice(5, 7)) - 1]}; voorbereiden tussen ${w.voorbereidenVanaf} en ${w.voorbereidenTot} (historische verwachting, ${c.seizoen.jaren} jaar).`);
  }
  const interpretaties = signals.filter((s) => s.betrouwbaarheid !== 'onvoldoende data').slice(0, 6).map((s) => `${s.titel}${s.term ? ` ("${s.term}")` : ''}: ${s.interpretatie} (betrouwbaarheid ${s.betrouwbaarheid})`);
  if (!ownAvailable) interpretaties.push('Zonder Search Console-gegevens is er geen vergelijking met onze eigen prestaties gemaakt.');
  return { feiten, interpretaties, aannames: ASSUMPTIONS, hypotheses };
}

export type ReportArgs = {
  config: KeywordConfig;
  dataset: Dataset;
  state: MarketState;
  run: RunRecord;
  today: string;
  now: string;
  providerName: string;
  providerOver: number | null;
  own: { periode: { nu: string; vorige: string; vorigJaar: string }; clusters: OwnCluster[] } | null;
  warnings: string[];
};

export function buildReport(a: ReportArgs): MarktRapport {
  const terms = termMetrics(a.config, a.dataset);
  const clusters = clusterMetrics(a.config, a.dataset, terms, a.today);
  const match = clusterMatcher(a.config);
  const props = findProposals(a.config, a.dataset, match);
  const signals = detectSignals(a.config, clusters, terms, a.own?.clusters ?? [], props);
  const nameOf = (id: string) => a.config.clusters.find((c) => c.id === id)?.naam ?? id;
  const advice = buildAdvice(signals, clusters, a.today, nameOf);
  const usageMonth = a.today.slice(0, 7);
  const used = a.state.verbruik[usageMonth] ?? 0;
  const groupsWanted = requestGroups(a.config).length;
  const relatedWanted = Math.min(a.config.gerelateerd.termen.length, a.config.gerelateerd.maxPerRun);
  const fresh = a.dataset.groepen.filter((g) => !g.overgenomen && g.bron !== 'csv' && a.dataset.analyseMaand === a.run.analyseMaand);
  const flat = flattenTerms(a.config);
  const missing = flat.filter((t) => !terms.some((m) => m.term === t.term)).map((t) => t.term);
  const opmerkingen = [
    ...(missing.length ? [`${missing.length} termen zonder gegevens (nog niet opgehaald of niet in de export).`] : []),
    ...(a.dataset.groepen.some((g) => g.bron === 'csv') ? ['Een deel van de gegevens komt uit de handmatige CSV-exports (terugvaloptie).'] : []),
    ...(a.dataset.groepen.some((g) => g.overgenomen) ? ['Een deel van de reeksen is van een eerdere run overgenomen, omdat de aanvraag deze maand mislukte.'] : []),
  ];
  const confOk = (c: Confidence) => c !== 'onvoldoende data';
  return MarktRapport.parse({
    versie: 1,
    analyseVersie: ANALYSIS_VERSION,
    configVersie: configFingerprint(a.config),
    gemaakt: a.now,
    analyseMaand: a.dataset.analyseMaand,
    run: {
      status: a.run.status,
      provider: a.run.provider,
      bronNaam: a.providerName,
      aanvragenDezeRun: a.run.aanvragen,
      verbruiktDezeMaand: used,
      maandLimiet: a.config.budget.maandLimiet,
      budgetOver: Math.max(0, a.config.budget.maandLimiet - used),
      providerOver: a.providerOver,
      verwachtPerMaand: groupsWanted + relatedWanted,
      laatsteSucces: a.state.laatsteSucces,
      volledigheid: { groepen: { binnen: a.run.provider === 'csv' ? a.dataset.groepen.length : fresh.length, totaal: groupsWanted }, gerelateerd: { binnen: a.dataset.gerelateerd.length, totaal: relatedWanted } },
      overgenomen: a.dataset.groepen.filter((g) => g.overgenomen).map((g) => g.groep),
      fouten: a.run.fouten,
      waarschuwingen: a.warnings,
      recenteRuns: a.state.runs.slice(-6),
    },
    kosten: { abonnement: a.run.provider === 'serpapi' ? 'SerpApi Free (250 zoekopdrachten per maand)' : 'Geen (handmatige export)', eurPerMaand: 0, opmerking: 'Geen automatische upgrade: bij een volle limiet stopt de run en blijft de laatste dataset staan.' },
    samenvatting: summaryOf(clusters, signals, !!a.own),
    clusters,
    termen: terms,
    referentie: referenceSizes(a.config, terms),
    eigen: a.own ? { ...a.own, opmerking: 'Search Console voor Nederland, zoekvragen die bij het cluster passen; organische bezoekers en winkelklikken uit PostHog op de landingspagina\'s van het cluster. Exacte aantallen, maar kleine aantallen schommelen sterk.' } : null,
    signalen: signals,
    advies: advice,
    voorstellen: props,
    kwaliteit: {
      termenTotaal: flat.length,
      leesbaar: terms.filter((t) => t.betrouwbaarheid !== 'te klein').length,
      teKlein: terms.filter((t) => t.betrouwbaarheid === 'te klein').map((t) => t.term),
      verdronken: terms.filter((t) => t.verdronken).map((t) => t.term),
      pieken: terms.filter((t) => t.piek && confOk(t.maand.betrouwbaarheid)).map((t) => t.term),
      opmerkingen,
    },
  });
}

/** The one line the public log may show: status and request counts, no figure from Trends or Search Console. */
export function statusLine(r: Pick<RunRecord, 'status' | 'aanvragen' | 'analyseMaand' | 'provider'>, usedThisMonth: number, limit: number): string {
  return `Markt & Trends ${r.analyseMaand}: ${r.status} via ${r.provider}, ${r.aanvragen} aanvragen deze run, ${usedThisMonth} van ${limit} deze maand.`;
}
