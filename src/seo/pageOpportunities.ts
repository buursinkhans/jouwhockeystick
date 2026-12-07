/**
 * Growth chances per landing page (opdracht 05): a plain reading of figures that already exist, not a second SEO
 * system. Google figures per page (Search Console, `page` dimension) and the organic sessions per landing page
 * (PostHog, analysis Q01, first page view and original source) are joined ONLY on page path and period, never on
 * a person. Six simple categories, each with a stated criterion; no weighted total score. The thresholds are
 * starting values in `PAGE_THRESHOLDS`, to be reviewed after one month (decision log 2026-12-06).
 *
 * Google clicks are not PostHog sessions. A referral from an AI assistant proves no citation in an answer, and AI-agent
 * traffic is not a regular commercial session; both stay out of the organic columns.
 * Small numbers: a page below the minimum gets no category and says "onvoldoende data", never a guess.
 * Season: the field and the indoor season shift demand; a falling page outside its season is marked as such, because
 * a fall is then not proof of a problem. The season months are an [AANNAME] and configurable.
 */
export type PageThresholds = {
  minImpressions: number;
  minImpressionsPageOne: number;
  quickWin: { positionFrom: number; positionTo: number };
  firstPage: { positionFrom: number; positionTo: number };
  change: number;
  minPreviousImpressions: number;
  minPreviousClicks: number;
  minPreviousSessions: number;
  minSessionsConversion: number;
  belowAverageShare: number;
  minSiteSessions: number;
};

export const PAGE_THRESHOLDS: PageThresholds = {
  /** Impressions a page needs before a Google category applies. */
  minImpressions: 100,
  /** Impressions for "Eerste pagina bereiken" (positions 11 to 20 are a smaller group by nature). */
  minImpressionsPageOne: 50,
  quickWin: { positionFrom: 4, positionTo: 10 },
  firstPage: { positionFrom: 10.01, positionTo: 20 },
  /** Growth and decline, as a share of the previous period of equal length. */
  change: 0.25,
  /** Previous-period minimums so a growth from 2 to 3 is not a trend. */
  minPreviousImpressions: 50,
  minPreviousClicks: 20,
  minPreviousSessions: 20,
  /** Conversion chance: organic sessions needed, and the share of the site average the page stays under. */
  minSessionsConversion: 30,
  belowAverageShare: 0.5,
  /** The site average needs at least this many organic sessions in total before it means anything. */
  minSiteSessions: 100,
};

/** [AANNAME] Months in which demand for each kind of page is normally high. Annotates a fall; changes nothing else. */
export const SEASON_MONTHS = { zaal: [11, 12, 1, 2], veld: [8, 9, 10, 3, 4, 5] } as const;

export type PageCategory = 'Snel resultaat' | 'Eerste pagina bereiken' | 'Groeipotentieel' | 'Conversiekans' | 'Groeipagina' | 'Aandacht nodig';

/** The exact criteria, shown in the studio next to the table. */
export const CATEGORY_CRITERIA: Record<PageCategory, string> = {
  'Snel resultaat': 'Gemiddelde positie 4 tot en met 10, minstens 100 vertoningen en een CTR onder de mediaan van de pagina\'s met genoeg vertoningen. Een betere titel of omschrijving kan hier het meeste opleveren.',
  'Eerste pagina bereiken': 'Gemiddelde positie 10,01 tot en met 20 en minstens 50 vertoningen: net buiten de eerste pagina van Google.',
  Groeipotentieel: 'De vertoningen in Google zijn minstens 25% gestegen tegenover de vorige periode van gelijke lengte (die had minstens 50 vertoningen): de zoekvraag groeit.',
  Conversiekans: 'Minstens 30 organische sessies met een commerciële sessieconversie onder de helft van het gemiddelde van alle pagina\'s (dat gemiddelde telt pas vanaf 100 organische sessies): bezoekers komen, maar gaan niet naar een winkel.',
  Groeipagina: 'De organische sessies zijn minstens 25% gestegen tegenover de vorige periode (die had minstens 20 sessies).',
  'Aandacht nodig': 'De organische sessies of de Google-klikken zijn minstens 25% gedaald tegenover de vorige periode (die had minstens 20 sessies of klikken).',
};

export type GooglePage = { path: string; impressions: number; clicks: number; position: number };
export type OrganicPage = { path: string; sessies: number; productInteresse: number; winkelVertoning: number; sessiesMetVertoning: number; winkelklik: number };

export type PageRow = {
  pagina: string;
  seizoen: 'veld' | 'zaal' | 'overig';
  google: { vertoningen: number; klikken: number; ctr: number | null; positie: number | null; vorigeVertoningen: number | null; vorigeKlikken: number | null } | null;
  organisch: { sessies: number; productInteresse: number; winkelVertoning: number | null; winkelklik: number; conversie: number | null; vorigeSessies: number | null } | null;
  categorieen: PageCategory[];
  noten: string[];
  /** 'onvoldoende data' when no category could be judged for lack of observations. */
  oordeel: 'categorie' | 'geen categorie' | 'onvoldoende data';
};

export const seasonOf = (path: string): PageRow['seizoen'] => (/zaal|indoor/.test(path) ? 'zaal' : /sticks|veld|hockeyschoen/.test(path) ? 'veld' : 'overig');
const inSeason = (season: PageRow['seizoen'], month: number) => season === 'overig' || (SEASON_MONTHS[season] as readonly number[]).includes(month);

const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

/**
 * Joins the two sources on page path and classifies. `organisch` is null/empty when the PostHog analysis is not
 * validated yet: then the organic columns are absent and no category that needs them is given.
 * `month` (1 to 12) is the month of the current period's end, for the season note.
 */
export function classifyPages(input: {
  google: readonly GooglePage[];
  previousGoogle: readonly GooglePage[];
  organic: readonly OrganicPage[] | null;
  previousOrganic: readonly OrganicPage[] | null;
  month: number;
  thresholds?: PageThresholds;
}): PageRow[] {
  const t = input.thresholds ?? PAGE_THRESHOLDS;
  const googleOf = new Map(input.google.map((g) => [g.path, g]));
  const prevGoogleOf = new Map(input.previousGoogle.map((g) => [g.path, g]));
  const organicOf = input.organic ? new Map(input.organic.map((o) => [o.path, o])) : null;
  const prevOrganicOf = input.previousOrganic ? new Map(input.previousOrganic.map((o) => [o.path, o])) : null;
  const paths = [...new Set([...googleOf.keys(), ...(organicOf ? organicOf.keys() : [])])];

  const ctrs = input.google.filter((g) => g.impressions >= t.minImpressions).map((g) => g.clicks / g.impressions);
  const medianCtr = median(ctrs);
  const siteSessions = input.organic ? input.organic.reduce((s, o) => s + o.sessies, 0) : 0;
  const siteClicks = input.organic ? input.organic.reduce((s, o) => s + o.winkelklik, 0) : 0;
  const siteConversion = siteSessions >= t.minSiteSessions ? siteClicks / siteSessions : null;

  const rows = paths.map((path): PageRow => {
    const g = googleOf.get(path);
    const pg = prevGoogleOf.get(path);
    const o = organicOf?.get(path);
    const po = prevOrganicOf?.get(path);
    const seizoen = seasonOf(path);
    const categorieen: PageCategory[] = [];
    const noten: string[] = [];
    let judged = false;
    const ctr = g ? ratio(g.clicks, g.impressions) : null;

    if (g && g.impressions >= t.minImpressions) {
      judged = true;
      if (g.position >= t.quickWin.positionFrom && g.position <= t.quickWin.positionTo && medianCtr !== null && ctr !== null && ctr < medianCtr) categorieen.push('Snel resultaat');
    }
    if (g && g.impressions >= t.minImpressionsPageOne) {
      judged = true;
      if (g.position >= t.firstPage.positionFrom && g.position <= t.firstPage.positionTo) categorieen.push('Eerste pagina bereiken');
    }
    if (g && pg && pg.impressions >= t.minPreviousImpressions && g.impressions >= pg.impressions * (1 + t.change)) {
      judged = true;
      categorieen.push('Groeipotentieel');
    }
    if (o) {
      if (o.sessies >= t.minSessionsConversion && siteConversion !== null) {
        judged = true;
        if (o.winkelklik / o.sessies < siteConversion * t.belowAverageShare) categorieen.push('Conversiekans');
      }
      if (po && po.sessies >= t.minPreviousSessions) {
        judged = true;
        if (o.sessies >= po.sessies * (1 + t.change)) categorieen.push('Groeipagina');
        if (o.sessies <= po.sessies * (1 - t.change)) categorieen.push('Aandacht nodig');
      }
    }
    if (g && pg && pg.clicks >= t.minPreviousClicks) {
      judged = true;
      if (g.clicks <= pg.clicks * (1 - t.change) && !categorieen.includes('Aandacht nodig')) categorieen.push('Aandacht nodig');
    }
    if (categorieen.includes('Aandacht nodig') && !inSeason(seizoen, input.month)) noten.push(`Buiten het ${seizoen}seizoen: een daling kan seizoen zijn en is dan geen bewijs van een probleem.`);
    if (!organicOf) noten.push('Organische sessies en conversie volgen zodra analyse Q01 is gevalideerd.');

    return {
      pagina: path,
      seizoen,
      google: g ? { vertoningen: g.impressions, klikken: g.clicks, ctr, positie: g.position, vorigeVertoningen: pg ? pg.impressions : null, vorigeKlikken: pg ? pg.clicks : null } : null,
      organisch: o ? { sessies: o.sessies, productInteresse: o.productInteresse, winkelVertoning: o.sessiesMetVertoning > 0 ? o.winkelVertoning : null, winkelklik: o.winkelklik, conversie: ratio(o.winkelklik, o.sessies), vorigeSessies: po ? po.sessies : null } : null,
      categorieen,
      noten,
      oordeel: categorieen.length ? 'categorie' : judged ? 'geen categorie' : 'onvoldoende data',
    };
  });
  return rows.sort((a, b) => (b.google?.vertoningen ?? 0) - (a.google?.vertoningen ?? 0) || (b.organisch?.sessies ?? 0) - (a.organisch?.sessies ?? 0));
}
