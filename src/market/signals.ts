/**
 * Market against our own performance, and the rule-based management advice (no AI). Pure functions.
 *
 * A signal is a possible explanation or opportunity, never a proven cause: the market and our visibility can
 * move together without one causing the other. Without enough data there is no signal ("onvoldoende data").
 * The advice holds at most three actions over all signals, or the explicit advice to change nothing.
 */
import { flattenTerms, type KeywordConfig } from './config';
import { addMonths, confidenceRank, minConfidence, type ClusterMetric, type Confidence, type Direction, type Proposal, type TermMetric } from './analysis';

/** Search Console figures of one cluster in one month (queries of the Netherlands that match the cluster). */
export type GscFigures = { vertoningen: number; klikken: number; positie: number | null };
export type OwnCluster = {
  cluster: string;
  nu: GscFigures | null;
  vorige: GscFigures | null;
  vorigJaar: GscFigures | null;
  /** Organic visitors (from Google) on the cluster's landing pages in the analysis month, and how many clicked to a shop. */
  funnel: { bezoekers: number; klikkers: number } | null;
  /** Active products for the cluster in the catalogue; null when the cluster has no assortment. */
  aanbod: number | null;
};

/** Below this many impressions in a month our own direction is not read. */
export const MIN_IMPRESSIONS = 100;
/** Our change counts as different from the market at this ratio (ours over the market's). */
export const GAP = 0.85;
export const OWN_STEP = 0.1;
export const POSITION_WORSE = 2;
export const VISIBLE_POSITION = 10;
export const VISIBLE_IMPRESSIONS = 300;
export const LOW_CTR = 0.02;
export const MIN_FUNNEL_VISITORS = 20;
export const LOW_CLICK_SHARE = 0.05;
export const SMALL_ASSORTMENT = 5;

export type SignalCode =
  | 'mee-omhoog'
  | 'achterblijven'
  | 'samen-omlaag'
  | 'tegen-de-markt-in'
  | 'positie-daalt'
  | 'geen-landingspagina'
  | 'beperkt-aanbod'
  | 'zichtbaar-weinig-bezoek';

export const SIGNAL_TEXT: Record<SignalCode, string> = {
  'mee-omhoog': 'Marktvraag stijgt en onze zichtbaarheid stijgt mee',
  achterblijven: 'Marktvraag stijgt, maar onze zichtbaarheid blijft achter',
  'samen-omlaag': 'Marktvraag daalt en onze vertoningen dalen mee',
  'tegen-de-markt-in': 'Marktvraag daalt, maar onze zichtbaarheid stijgt',
  'positie-daalt': 'Marktvraag stabiel, maar onze positie verslechtert',
  'geen-landingspagina': 'Relevante zoekvraag zonder geschikte landingspagina',
  'beperkt-aanbod': 'Toenemende zoekvraag bij een beperkt productaanbod',
  'zichtbaar-weinig-bezoek': 'Goed zichtbaar, maar weinig bezoekers of winkelklikken',
};

export type Signal = {
  code: SignalCode;
  cluster: string;
  term: string | null;
  titel: string;
  /** Facts: figures straight from the sources. */
  feiten: string[];
  /** Interpretation: what it may mean. Never a proven cause. */
  interpretatie: string;
  betrouwbaarheid: Confidence;
};

const pct = (ratio: number) => `${ratio >= 1 ? '+' : ''}${Math.round((ratio - 1) * 100)}%`;
const ownRatio = (a: GscFigures | null, b: GscFigures | null) => (a && b && a.vertoningen >= MIN_IMPRESSIONS && b.vertoningen >= MIN_IMPRESSIONS ? a.vertoningen / b.vertoningen : null);
const ownDirection = (r: number | null): Direction => (r === null ? 'onbekend' : r >= 1 + OWN_STEP ? 'stijgt' : r <= 1 / (1 + OWN_STEP) ? 'daalt' : 'stabiel');
/** Our own figures are exact counts, but small counts move a lot: under 300 impressions the confidence is at most "middel". */
const ownConfidence = (a: GscFigures | null, b: GscFigures | null): Confidence => (!a || !b || Math.min(a.vertoningen, b.vertoningen) < MIN_IMPRESSIONS ? 'onvoldoende data' : Math.min(a.vertoningen, b.vertoningen) >= 1000 ? 'hoog' : Math.min(a.vertoningen, b.vertoningen) >= 300 ? 'middel' : 'laag');

/**
 * The eight situations of the assignment. The market side uses the same months as Search Console (the analysis
 * month against the month before, season included on both sides), so both see the same calendar.
 */
export function detectSignals(config: KeywordConfig, clusters: readonly ClusterMetric[], terms: readonly TermMetric[], own: readonly OwnCluster[], proposalsList: readonly Proposal[]): Signal[] {
  const out: Signal[] = [];
  const flat = flattenTerms(config);
  for (const c of clusters) {
    const o = own.find((x) => x.cluster === c.id);
    const market = c.maand;
    const r = o ? ownRatio(o.nu, o.vorige) : null;
    const ownDir = ownDirection(r);
    const conf = minConfidence(market.betrouwbaarheid, o ? ownConfidence(o.nu, o.vorige) : 'onvoldoende data');
    const facts = [
      market.verhouding !== null ? `Zoekinteresse (Trends-index) ${pct(market.verhouding)} ten opzichte van de maand ervoor, mediaan van ${market.termen} termen.` : 'Zoekinteresse: onvoldoende data.',
      r !== null && o?.nu && o.vorige ? `Onze Google-vertoningen voor dit cluster: ${o.vorige.vertoningen} naar ${o.nu.vertoningen} (${pct(r)}).` : 'Onze Google-vertoningen: te weinig voor een vergelijking.',
    ];
    if (conf !== 'onvoldoende data' && market.richting !== 'onbekend' && ownDir !== 'onbekend' && market.verhouding !== null && r !== null) {
      const rel = r / market.verhouding;
      const add = (code: SignalCode, interpretatie: string) => out.push({ code, cluster: c.id, term: null, titel: SIGNAL_TEXT[code], feiten: facts, interpretatie, betrouwbaarheid: conf });
      if (market.richting === 'stijgt' && rel >= GAP && ownDir !== 'daalt') add('mee-omhoog', 'We lijken mee te groeien met de markt. Dat kan het seizoen zijn; het is geen bewijs dat onze pagina\'s beter worden.');
      else if (market.richting === 'stijgt') add('achterblijven', 'De vraag neemt toe, maar wij krijgen daar relatief minder van mee. Mogelijke oorzaken: positie, ontbrekende of zwakke pagina, of zoekvragen die we niet bedienen.');
      else if (market.richting === 'daalt' && ownDir === 'daalt') add('samen-omlaag', 'Waarschijnlijk vooral een markt- of seizoenseffect. Geen reden voor actie zolang onze positie gelijk blijft.');
      else if (market.richting === 'daalt' && ownDir === 'stijgt') add('tegen-de-markt-in', 'Onze zichtbaarheid groeit terwijl de vraag daalt: een aanwijzing dat eerdere verbeteringen werken. Houd vast wat werkt.');
    }
    // Position: market stable, our weighted position worse by at least two places.
    if (o?.nu?.positie != null && o.vorige?.positie != null && market.richting === 'stabiel' && o.nu.positie - o.vorige.positie >= POSITION_WORSE && Math.min(o.nu.vertoningen, o.vorige.vertoningen) >= MIN_IMPRESSIONS) {
      out.push({
        code: 'positie-daalt', cluster: c.id, term: null, titel: SIGNAL_TEXT['positie-daalt'],
        feiten: [`Gemiddelde positie van ${o.vorige.positie.toFixed(1)} naar ${o.nu.positie.toFixed(1)} bij een stabiele zoekinteresse.`],
        interpretatie: 'Concurrenten of een wijziging in Google kunnen ons verdrongen hebben. Controleer eerst de pagina en de zoekresultaten zelf.',
        betrouwbaarheid: minConfidence(market.betrouwbaarheid, ownConfidence(o.nu, o.vorige)),
      });
    }
    // Visible but few visitors or shop clicks.
    if (o?.nu && o.nu.positie != null && o.nu.positie <= VISIBLE_POSITION && o.nu.vertoningen >= VISIBLE_IMPRESSIONS) {
      const ctr = o.nu.klikken / o.nu.vertoningen;
      const share = o.funnel && o.funnel.bezoekers >= MIN_FUNNEL_VISITORS ? o.funnel.klikkers / o.funnel.bezoekers : null;
      if (ctr < LOW_CTR || (share !== null && share < LOW_CLICK_SHARE)) {
        out.push({
          code: 'zichtbaar-weinig-bezoek', cluster: c.id, term: null, titel: SIGNAL_TEXT['zichtbaar-weinig-bezoek'],
          feiten: [`Gemiddelde positie ${o.nu.positie.toFixed(1)}, ${o.nu.vertoningen} vertoningen, doorklik ${(ctr * 100).toFixed(1)}%.`, ...(share !== null && o.funnel ? [`${o.funnel.klikkers} van ${o.funnel.bezoekers} bezoekers uit Google klikten door naar een winkel.`] : [])],
          interpretatie: ctr < LOW_CTR ? 'Titel en omschrijving in Google trekken mogelijk te weinig. Een betere titel is een kleine ingreep.' : 'Bezoekers komen wel, maar klikken weinig door naar een winkel: de vergelijking of de winkelknoppen op deze pagina\'s verdienen aandacht.',
          betrouwbaarheid: o.nu.vertoningen >= 1000 ? 'middel' : 'laag',
        });
      }
    }
    // Rising demand (now or in the coming wave) with a small assortment.
    const rising = c.dagen90Jaar.richting === 'stijgt' || (c.seizoen.volgendeGolf !== null && c.seizoen.volgendeGolf.fase !== 'golf loopt of is dichtbij');
    if (o && o.aanbod !== null && o.aanbod < SMALL_ASSORTMENT && rising && c.dagen90Jaar.betrouwbaarheid !== 'onvoldoende data') {
      out.push({
        code: 'beperkt-aanbod', cluster: c.id, term: null, titel: SIGNAL_TEXT['beperkt-aanbod'],
        feiten: [`${o.aanbod} actieve producten in de catalogus voor dit cluster.`, c.seizoen.volgendeGolf ? `Seizoensgolf verwacht in ${c.seizoen.volgendeGolf.maand}.` : `Zoekinteresse laatste 90 dagen ${pct(c.dagen90Jaar.verhouding ?? 1)} op jaarbasis.`],
        interpretatie: 'Bij meer vraag kan een klein aanbod betekenen dat bezoekers niets passends vinden. Controleer de winkelbeschikbaarheid voor de piek.',
        betrouwbaarheid: minConfidence(c.dagen90Jaar.betrouwbaarheid, 'middel'),
      });
    }
  }
  // Terms with deliberately no landing page that do show real interest.
  for (const t of terms) {
    const conf = flat.find((f) => f.term === t.term);
    if (!conf?.geenPagina || t.betrouwbaarheid === 'te klein') continue;
    const best = [t.dagen90Jaar, t.jaar, t.dagen90].find((x) => x.betrouwbaarheid !== 'onvoldoende data');
    if (!best) continue;
    out.push({
      code: 'geen-landingspagina', cluster: t.cluster, term: t.term, titel: SIGNAL_TEXT['geen-landingspagina'],
      feiten: [`"${t.term}" heeft een herkenbaar zoekpatroon (betrouwbaarheid ${t.betrouwbaarheid}) en nog geen eigen pagina.`],
      interpretatie: 'Een korte kennispagina of een sectie op een bestaande pagina kan deze vraag beantwoorden. Eerst nagaan of de zoekintentie bij onze site past.',
      betrouwbaarheid: minConfidence(best.betrouwbaarheid, 'middel'),
    });
  }
  // Rising related queries without a matching cluster: possible gaps, always low confidence.
  for (const p of proposalsList.filter((x) => x.soort === 'stijgend' && x.cluster === null).slice(0, 3)) {
    out.push({
      code: 'geen-landingspagina', cluster: 'onbekend', term: p.query, titel: SIGNAL_TEXT['geen-landingspagina'],
      feiten: [`"${p.query}" stijgt bij "${p.bron}"${p.doorbraak ? ' (doorbraak volgens Google)' : ''}.`],
      interpretatie: 'Nieuwe zoekvraag die nog niet in onze lijst of op een pagina zit. Een stijging bij een klein volume zegt weinig: eerst beoordelen.',
      betrouwbaarheid: 'laag',
    });
  }
  return out;
}

// ---------------------------------------------------------------- Advice

export type Advice = {
  prioriteit: number;
  titel: string;
  aanleiding: string;
  gegevens: string[];
  interpretatie: string;
  actie: string;
  verwachteImpact: string;
  inspanning: 'klein' | 'middel' | 'groot';
  betrouwbaarheid: Confidence;
  succesindicator: string;
  kpiId: string;
  evaluatieDatum: string;
  categorie: 'SEO/GEO' | 'Content' | 'Product' | 'Conversie' | 'Affiliate';
  /** The strategic goal it serves (1 organic traffic ... 5 affiliate income). */
  doel: 1 | 2 | 3 | 4 | 5;
  cluster: string;
};

export type AdviceResult = { acties: Advice[]; nietsWijzigen: string | null };

type Candidate = Omit<Advice, 'prioriteit'> & { score: number };
const withoutScore = (c: Candidate): Omit<Advice, 'prioriteit'> => {
  const copy: Partial<Candidate> = { ...c };
  delete copy.score;
  return copy as Omit<Advice, 'prioriteit'>;
};

const MONTH_NAMES = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const EFFORT_WEIGHT = { klein: 1, middel: 1.6, groot: 2.5 } as const;
const IMPACT = { hoog: 3, middel: 2, laag: 1 } as const;

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const endOfMonth = (ym: string) => addDays(`${addMonths(ym, 1)}-01`, -1);

/**
 * At most three actions, ranked on impact, effort, confidence, timing and the strategic goals. Only signals with
 * at least "middel" confidence can become an action, except a coming season wave (timing). Without any, the advice
 * is to change nothing, with the reason. `clusterName` gives the owner's words for a cluster id.
 */
export function buildAdvice(signals: readonly Signal[], clusters: readonly ClusterMetric[], today: string, clusterName: (id: string) => string): AdviceResult {
  const cands: Candidate[] = [];
  const push = (c: Omit<Candidate, 'score'>, impact: keyof typeof IMPACT, timing = 1) => {
    const conf = confidenceRank(c.betrouwbaarheid);
    const goalWeight = 1 + (5 - c.doel) * 0.1;
    cands.push({ ...c, score: (IMPACT[impact] * conf * timing * goalWeight) / EFFORT_WEIGHT[c.inspanning] });
  };
  for (const s of signals) {
    if (confidenceRank(s.betrouwbaarheid) < 2) continue;
    const name = clusterName(s.cluster);
    const evalDay = addDays(today, 56);
    if (s.code === 'achterblijven') push({ titel: `Landingspagina's ${name} versterken`, aanleiding: s.titel, gegevens: s.feiten, interpretatie: s.interpretatie, actie: `Controleer voor ${name} de belangrijkste zoekvragen en pagina's: titel, hoofdvraag in de eerste 80 woorden, interne links vanaf de kennisartikelen.`, verwachteImpact: 'Meer vertoningen en klikken uit een groeiende vraag.', inspanning: 'middel', betrouwbaarheid: s.betrouwbaarheid, succesindicator: 'Onze vertoningen voor dit cluster groeien minstens zo hard als de zoekinteresse (SEO-02).', kpiId: 'SEO-02', evaluatieDatum: evalDay, categorie: 'SEO/GEO', doel: 1, cluster: s.cluster }, 'hoog');
    if (s.code === 'positie-daalt') push({ titel: `Positieverlies ${name} onderzoeken`, aanleiding: s.titel, gegevens: s.feiten, interpretatie: s.interpretatie, actie: 'Bekijk de zoekresultaten voor de grootste zoekvragen van dit cluster en vergelijk onze pagina met de nieuwe nummers boven ons. Pas daarna de pagina aan.', verwachteImpact: 'Herstel van de positie en de klikken.', inspanning: 'middel', betrouwbaarheid: s.betrouwbaarheid, succesindicator: 'Gemiddelde positie terug op het oude niveau (SEO-08) en Google-klikken (SEO-06).', kpiId: 'SEO-06', evaluatieDatum: evalDay, categorie: 'SEO/GEO', doel: 2, cluster: s.cluster }, 'middel');
    if (s.code === 'zichtbaar-weinig-bezoek') push({ titel: `Doorklik ${name} verbeteren`, aanleiding: s.titel, gegevens: s.feiten, interpretatie: s.interpretatie, actie: 'Herschrijf de titel en meta-omschrijving van de best zichtbare pagina, of maak de vergelijking en winkelknoppen op die pagina duidelijker.', verwachteImpact: 'Meer bezoekers of winkelklikken uit bestaande zichtbaarheid.', inspanning: 'klein', betrouwbaarheid: s.betrouwbaarheid, succesindicator: 'Hogere Google-CTR (SEO-07) of meer winkelklikken (WIN-02) op deze pagina\'s.', kpiId: 'SEO-06', evaluatieDatum: addDays(today, 42), categorie: 'Conversie', doel: 4, cluster: s.cluster }, 'middel');
    if (s.code === 'beperkt-aanbod') push({ titel: `Aanbod ${name} controleren voor de piek`, aanleiding: s.titel, gegevens: s.feiten, interpretatie: s.interpretatie, actie: 'Laat de catalogus-aanvuller nagaan welke modellen de winkels voor dit cluster hebben, en controleer de winkelbeschikbaarheid.', verwachteImpact: 'Meer passende producten bij een stijgende vraag.', inspanning: 'middel', betrouwbaarheid: s.betrouwbaarheid, succesindicator: 'Meer actieve producten in dit cluster en meer winkelklikken (WIN-02).', kpiId: 'WIN-02', evaluatieDatum: evalDay, categorie: 'Product', doel: 3, cluster: s.cluster }, 'middel');
    if (s.code === 'geen-landingspagina' && s.term) push({ titel: `Zoekvraag "${s.term}" beantwoorden`, aanleiding: s.titel, gegevens: s.feiten, interpretatie: s.interpretatie, actie: `Beoordeel of "${s.term}" bij onze site past; zo ja, maak er een korte kennispagina of een sectie op een bestaande pagina van.`, verwachteImpact: 'Vertoningen op een zoekvraag die we nu niet bedienen.', inspanning: 'middel', betrouwbaarheid: s.betrouwbaarheid, succesindicator: 'Vertoningen voor deze zoekvraag in Search Console (SEO-02).', kpiId: 'SEO-02', evaluatieDatum: addDays(today, 84), categorie: 'Content', doel: 1, cluster: s.cluster }, 'laag');
  }
  // Timing: a season wave whose preparation window is open now.
  for (const c of clusters) {
    const w = c.seizoen.volgendeGolf;
    if (!w || w.fase !== 'nu voorbereiden' || c.seizoen.jaren < 2) continue;
    push({
      titel: `Seizoenspiek voorbereiden: ${c.naam} (${MONTH_NAMES[Number(w.maand.slice(5, 7)) - 1]})`,
      aanleiding: `Historische seizoensgolf: in eerdere jaren steeg de zoekinteresse voor ${c.naam.toLowerCase()} in ${MONTH_NAMES[Number(w.maand.slice(5, 7)) - 1]} duidelijk.`,
      gegevens: [`Patroon uit ${c.seizoen.jaren} volledige jaren; piekmaanden ${c.seizoen.piekmaanden.map((m) => MONTH_NAMES[m - 1]).join(', ') || 'geen duidelijke'}.`, `Voorbereidingsvenster ${w.voorbereidenVanaf} tot ${w.voorbereidenTot}.`],
      interpretatie: 'Een historische verwachting, geen zekere voorspelling. Content die vóór de piek staat, heeft tijd om gevonden te worden.',
      actie: `Werk de belangrijkste pagina's voor ${c.naam.toLowerCase()} bij, versterk de interne links, controleer aanbod en winkelbeschikbaarheid en bereid social voor.`,
      verwachteImpact: 'Meer vertoningen en klikken tijdens de piek.',
      inspanning: 'middel',
      betrouwbaarheid: c.seizoen.jaren >= 4 ? 'middel' : 'laag',
      succesindicator: 'Vertoningen en klikken in de piekmaand tegen dezelfde maand vorig jaar (SEO-02, SEO-06).',
      kpiId: 'SEO-02',
      evaluatieDatum: endOfMonth(w.maand) > today ? addDays(endOfMonth(w.maand), 7) : addDays(today, 56),
      categorie: 'Content',
      doel: 1,
      cluster: c.id,
    }, 'hoog', 1.3);
  }
  // One action per cluster and per kind; best score first.
  const picked: Candidate[] = [];
  for (const c of cands.sort((a, b) => b.score - a.score)) {
    if (picked.some((p) => p.cluster === c.cluster || p.titel === c.titel)) continue;
    picked.push(c);
    if (picked.length === 3) break;
  }
  if (!picked.length) {
    const soon = clusters.map((c) => c.seizoen.volgendeGolf).filter((w): w is NonNullable<typeof w> => !!w && w.fase === 'binnenkort plannen').sort((a, b) => a.voorbereidenVanaf.localeCompare(b.voorbereidenVanaf))[0];
    const next = soon ? ` Het eerstvolgende voorbereidingsvenster opent op ${soon.voorbereidenVanaf}.` : '';
    return { acties: [], nietsWijzigen: (signals.length ? 'De signalen van deze maand zijn te onzeker (lage betrouwbaarheid of te kleine aantallen). Advies: niets wijzigen en volgende maand opnieuw kijken.' : 'Geen afwijking tussen de markt en onze prestaties en geen seizoensgolf in het voorbereidingsvenster. Advies: niets wijzigen.') + next };
  }
  return { acties: picked.map((c, i) => ({ ...withoutScore(c), prioriteit: i + 1 })), nietsWijzigen: null };
}
