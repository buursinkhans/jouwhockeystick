import { describe, expect, it } from 'vitest';
import type { ClusterMetric, Comparison, Confidence, Direction, SeasonOutlook, TermMetric } from './analysis';
import { KeywordConfig } from './config';
import { buildAdvice, detectSignals, type OwnCluster } from './signals';

const config = KeywordConfig.parse({
  versie: 'test', instellingen: { regio: 'NL', zoektype: 'web', categorie: 0, taal: 'nl', periode: 'today 5-y' }, budget: { maandLimiet: 200, perRunMaximum: 40 }, referentieGroep: 'g',
  gerelateerd: { termen: [], maxPerRun: 0 }, matchVolgorde: ['zaal'],
  clusters: [
    { id: 'zaal', naam: 'Zaalsticks', aanbod: 'sticks-zaal', paginas: ['/zaalsticks'], groepen: [{ id: 'g', termen: [{ term: 'zaalstick' }, { term: 'zaalstick kind', pagina: null }] }] },
  ],
});
const cmp = (verhouding: number | null, richting: Direction, betrouwbaarheid: Confidence): Comparison => ({ nu: 30, vorige: 30, verhouding, richting, betrouwbaarheid });
const noSeason: SeasonOutlook = { profiel: null, piekmaanden: [], verwachting: [], volgendeGolf: null, jaren: 0 };
const cluster = (over: Partial<ClusterMetric> = {}): ClusterMetric => {
  const c = (v: number | null, d: Direction, k: Confidence) => ({ verhouding: v, richting: d, betrouwbaarheid: k, termen: 2 });
  return { id: 'zaal', naam: 'Zaalsticks', termen: 2, leesbareTermen: 2, maand: c(1, 'stabiel', 'middel'), maandZonderSeizoen: c(1, 'stabiel', 'middel'), dagen90: c(1, 'stabiel', 'middel'), jaar: c(1, 'stabiel', 'middel'), dagen90Jaar: c(1, 'stabiel', 'middel'), reeks: [], seizoen: noSeason, ...over };
};
const gsc = (vertoningen: number, positie = 8, klikken = 0) => ({ vertoningen, klikken, positie });
const own = (over: Partial<OwnCluster> = {}): OwnCluster => ({ cluster: 'zaal', nu: gsc(1200), vorige: gsc(1200), vorigJaar: null, funnel: null, aanbod: 20, ...over });
const marketMonth = (verhouding: number, richting: Direction, conf: Confidence = 'middel') => ({ maand: { verhouding, richting, betrouwbaarheid: conf, termen: 2 } });
const detect = (c: ClusterMetric, o: OwnCluster | null, terms: TermMetric[] = []) => detectSignals(config, [c], terms, o ? [o] : [], []);
const codes = (s: ReturnType<typeof detect>) => s.map((x) => x.code);

describe('the eight situations', () => {
  it('market up and our visibility up', () => {
    expect(codes(detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(1700), vorige: gsc(1200) })))).toContain('mee-omhoog');
  });
  it('market up, our visibility behind', () => {
    const s = detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(1200), vorige: gsc(1200) }));
    expect(codes(s)).toContain('achterblijven');
    expect(s.find((x) => x.code === 'achterblijven')?.interpretatie).toMatch(/Mogelijke oorzaken/);
  });
  it('market down and our impressions down', () => {
    expect(codes(detect(cluster(marketMonth(0.6, 'daalt')), own({ nu: gsc(700), vorige: gsc(1200) })))).toContain('samen-omlaag');
  });
  it('market down, our visibility up', () => {
    expect(codes(detect(cluster(marketMonth(0.6, 'daalt')), own({ nu: gsc(1600), vorige: gsc(1200) })))).toContain('tegen-de-markt-in');
  });
  it('market stable, our ranking worse', () => {
    const s = detect(cluster(marketMonth(1, 'stabiel')), own({ nu: gsc(1200, 11), vorige: gsc(1200, 7) }));
    expect(codes(s)).toContain('positie-daalt');
  });
  it('relevant demand without a suitable landing page', () => {
    const term = { term: 'zaalstick kind', cluster: 'zaal', betrouwbaarheid: 'richting', dagen90Jaar: cmp(1.2, 'stijgt', 'middel'), jaar: cmp(1, 'stabiel', 'laag'), dagen90: cmp(1, 'stabiel', 'laag') } as unknown as TermMetric;
    const s = detect(cluster(), own(), [term]);
    expect(s.find((x) => x.code === 'geen-landingspagina')).toMatchObject({ term: 'zaalstick kind' });
  });
  it('rising demand with a limited assortment', () => {
    const rising = cluster({ dagen90Jaar: { verhouding: 1.5, richting: 'stijgt', betrouwbaarheid: 'middel', termen: 2 } });
    expect(codes(detect(rising, own({ aanbod: 2 })))).toContain('beperkt-aanbod');
    expect(codes(detect(rising, own({ aanbod: 30 })))).not.toContain('beperkt-aanbod');
  });
  it('good visibility, few visitors or shop clicks', () => {
    const s = detect(cluster(), own({ nu: gsc(2000, 4, 20) }));
    expect(codes(s)).toContain('zichtbaar-weinig-bezoek');
    const shops = detect(cluster(), own({ nu: gsc(2000, 4, 80), funnel: { bezoekers: 100, klikkers: 2 } }));
    expect(shops.find((x) => x.code === 'zichtbaar-weinig-bezoek')?.feiten.join(' ')).toMatch(/2 van 100/);
  });
});

describe('no conclusion without enough data', () => {
  it('gives nothing when our own impressions are too few', () => {
    expect(detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(40), vorige: gsc(30) }))).toEqual([]);
  });
  it('gives nothing when the market comparison is unreadable', () => {
    expect(detect(cluster(marketMonth(1.4, 'onbekend', 'onvoldoende data')), own({ nu: gsc(2000), vorige: gsc(1200) })).filter((s) => s.code === 'achterblijven')).toEqual([]);
  });
  it('gives nothing without Search Console figures', () => {
    expect(detect(cluster(marketMonth(1.4, 'stijgt')), null)).toEqual([]);
  });
  it('caps the confidence by the weaker side', () => {
    const s = detect(cluster(marketMonth(1.4, 'stijgt', 'hoog')), own({ nu: gsc(150), vorige: gsc(120) }));
    expect(s[0]?.betrouwbaarheid).toBe('laag');
  });
  it('says the facts and calls the interpretation a possibility', () => {
    const s = detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(1200), vorige: gsc(1200) }))[0];
    expect(s?.feiten.length).toBeGreaterThan(0);
    expect(s?.interpretatie).not.toMatch(/bewezen oorzaak is|zeker/i);
  });
});

describe('the advice: at most three actions, or nothing', () => {
  const name = () => 'Zaalsticks';
  it('advises to change nothing when there is no reason, and says why', () => {
    const r = buildAdvice([], [cluster()], '2026-12-05', name);
    expect(r.acties).toEqual([]);
    expect(r.nietsWijzigen).toMatch(/niets wijzigen/i);
  });
  it('advises to change nothing when the signals are too uncertain', () => {
    const weak = detect(cluster(marketMonth(1.4, 'stijgt', 'laag')), own({ nu: gsc(150), vorige: gsc(120) }));
    expect(weak.length).toBeGreaterThan(0);
    const r = buildAdvice(weak, [cluster()], '2026-12-05', name);
    expect(r.acties).toEqual([]);
    expect(r.nietsWijzigen).toMatch(/te onzeker/);
  });
  it('turns a reliable gap into one action with every element the owner asked for', () => {
    const signals = detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(1200), vorige: gsc(1200) }));
    const r = buildAdvice(signals, [cluster()], '2026-12-05', name);
    expect(r.acties).toHaveLength(1);
    const a = r.acties[0]!;
    for (const key of ['aanleiding', 'gegevens', 'interpretatie', 'actie', 'verwachteImpact', 'inspanning', 'betrouwbaarheid', 'succesindicator', 'evaluatieDatum', 'kpiId'] as const) expect(a[key], key).toBeTruthy();
    expect(a.evaluatieDatum > '2026-12-05').toBe(true);
    expect(a.prioriteit).toBe(1);
  });
  it('never returns more than three actions and ranks them', () => {
    const mk = (id: string): ClusterMetric => cluster({ id, naam: id, seizoen: { ...noSeason, profiel: [100], jaren: 4, piekmaanden: [8], volgendeGolf: { maand: '2027-02', wekenTot: 7, voorbereidenVanaf: '2026-12-07', voorbereidenTot: '2027-01-04', fase: 'nu voorbereiden' } } });
    const r = buildAdvice([], ['a', 'b', 'c', 'd', 'e'].map(mk), '2026-12-05', (id) => id);
    expect(r.acties).toHaveLength(3);
    expect(r.acties.map((a) => a.prioriteit)).toEqual([1, 2, 3]);
  });
  it('prepares a season wave only inside the preparation window, and only with history', () => {
    const wave = (fase: 'nu voorbereiden' | 'binnenkort plannen', jaren: number) => cluster({ seizoen: { ...noSeason, jaren, piekmaanden: [8], volgendeGolf: { maand: '2027-02', wekenTot: 7, voorbereidenVanaf: '2026-12-07', voorbereidenTot: '2027-01-04', fase } } });
    expect(buildAdvice([], [wave('nu voorbereiden', 4)], '2026-12-05', name).acties).toHaveLength(1);
    expect(buildAdvice([], [wave('binnenkort plannen', 4)], '2026-12-05', name).acties).toHaveLength(0);
    expect(buildAdvice([], [wave('nu voorbereiden', 1)], '2026-12-05', name).acties).toHaveLength(0);
    expect(buildAdvice([], [wave('binnenkort plannen', 4)], '2026-12-05', name).nietsWijzigen).toMatch(/2026-12-07/);
  });
  it('never claims "beste", "goedkoopst" or a guarantee', () => {
    const signals = detect(cluster(marketMonth(1.4, 'stijgt')), own({ nu: gsc(1200), vorige: gsc(1200) }));
    const text = JSON.stringify(buildAdvice(signals, [cluster()], '2026-12-05', name));
    expect(text).not.toMatch(/beste hockey|goedkoopst|gegarandeerd/i);
  });
});
