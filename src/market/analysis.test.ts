import { describe, expect, it } from 'vitest';
import { clusterComparison, comparisonConfidence, directionOf, median, proposals, referenceSizes, seasonOutlook, termMetrics, toMonthly, clusterMetrics, type Comparison } from './analysis';
import { KeywordConfig } from './config';
import { group, monthly, seasonal } from './testData';
import type { Dataset } from './state';

const config = KeywordConfig.parse({
  versie: 'test', instellingen: { regio: 'NL', zoektype: 'web', categorie: 0, taal: 'nl', periode: 'today 5-y' }, budget: { maandLimiet: 200, perRunMaximum: 40 }, referentieGroep: 'ref',
  gerelateerd: { termen: ['hockeystick'], maxPerRun: 1 }, matchVolgorde: ['a'],
  clusters: [{ id: 'a', naam: 'Cluster A', aanbod: null, paginas: ['/sticks'], groepen: [{ id: 'ref', termen: [{ term: 'hockeystick' }, { term: 'zaalstick', pagina: null }, { term: 'klein' }] }] }],
});
// Five complete years (2021-12 .. 2026-11), analysis month 2026-11.
const FROM = '2021-12';
const dataset = (terms: Record<string, ReturnType<typeof monthly>>, extra: Partial<Dataset> = {}): Dataset => ({ analyseMaand: '2026-11', configVersie: 'x', groepen: [group('ref', terms)], gerelateerd: [], ...extra });
const find = (ds: Dataset, term: string) => termMetrics(config, ds).find((m) => m.term === term)!;

describe('normalisation and comparisons stay inside one series', () => {
  it('reads a clear seasonal term as reliable and compares periods inside its own request', () => {
    const m = find(dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)) }), 'hockeystick');
    expect(m.betrouwbaarheid).toBe('goed');
    expect(m.maand.verwachtSeizoen).not.toBeNull();
    // A pure repeating season: the month-on-month change equals what the season alone predicts.
    expect(m.maand.zonderSeizoen).toBeCloseTo(1, 1);
    expect(m.jaar.verhouding).toBeCloseTo(1, 1);
    expect(m.jaar.richting).toBe('stabiel');
    expect(m.dagen90Jaar.betrouwbaarheid).toBe('hoog');
  });
  it('sees real growth year on year, with a confidence', () => {
    const grow = monthly(FROM, 60, (i, mo) => seasonal(mo, 40, 30) * (i >= 48 ? 1.5 : 1));
    const m = find(dataset({ hockeystick: grow }), 'hockeystick');
    expect(m.jaar.richting).toBe('stijgt');
    expect(m.jaar.verhouding).toBeGreaterThan(1.4);
  });
  it('compares the last 90 days with the 90 days before and a year earlier', () => {
    const m = find(dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)) }), 'hockeystick');
    expect(m.dagen90.nu).not.toBeNull();
    expect(m.dagen90Jaar.vorige).not.toBeNull();
  });
  it('reads weekly data by the middle day of the week and keeps it in one month', () => {
    const weekly = toMonthly([['2026-10-27', 10], ['2026-11-03', 20], ['2026-11-10', 30]], 'week');
    expect(weekly.map(([d]) => d)).toEqual(['2026-10-01', '2026-11-01']);
    expect(weekly[0]?.[1]).toBe(10);
    expect(weekly[1]?.[1]).toBe(25);
  });
});

describe('low volume, zeros and missing data', () => {
  it('never reads a term that is mostly zero: onvoldoende data, no direction', () => {
    const rare = monthly(FROM, 60, (i) => (i % 17 === 0 ? 1 : 0));
    const m = find(dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)), zaalstick: rare }), 'zaalstick');
    expect(m.betrouwbaarheid).toBe('te klein');
    expect(m.maand.betrouwbaarheid).toBe('onvoldoende data');
    expect(m.maand.richting).toBe('onbekend');
    expect(m.dagen90Jaar.richting).toBe('onbekend');
  });
  it('treats a zero as "below the threshold", not as proof of no demand', () => {
    expect(comparisonConfidence('richting', 0, 5, 0.5)).toBe('onvoldoende data');
    expect(directionOf(null, 0, 'onvoldoende data')).toBe('onbekend');
  });
  it('widens the stable band for small values: a step of one on a value of three is no trend', () => {
    expect(directionOf(1.33, 3, 'laag')).toBe('stabiel');
    expect(directionOf(1.33, 40, 'hoog')).toBe('stijgt');
    expect(directionOf(0.7, 40, 'hoog')).toBe('daalt');
  });
  it('gives onvoldoende data for a term without points', () => {
    const m = find(dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)), zaalstick: [] }), 'zaalstick');
    expect(m.maand.betrouwbaarheid).toBe('onvoldoende data');
    expect(m.niveau12m).toBeNull();
  });
  it('flags a small term that sits next to a much larger one in the same request', () => {
    const m = find(dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo, 60, 35)), klein: monthly(FROM, 60, (i) => (i % 2 ? 2 : 1)) }), 'klein');
    expect(m.verdronken).toBe(true);
  });
  it('skips terms that are not in the configuration', () => {
    const ds = dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)), vreemd: monthly(FROM, 60, () => 5) });
    expect(termMetrics(config, ds).map((m) => m.term)).not.toContain('vreemd');
  });
});

describe('incidental spikes and incomplete periods', () => {
  it('lowers the confidence of a month that jumps outside the usual peak months', () => {
    const calm = monthly(FROM, 60, (_, mo) => seasonal(mo, 30, 5));
    const spiked = calm.map(([d, v], i) => (i === 59 ? ([d, v * 4] as [string, number]) : ([d, v] as [string, number])));
    const a = find(dataset({ hockeystick: calm }), 'hockeystick');
    const b = find(dataset({ hockeystick: spiked }), 'hockeystick');
    expect(b.piek).toBe(true);
    expect(a.piek).toBe(false);
    expect(['hoog', 'middel', 'laag', 'onvoldoende data'].indexOf(b.maand.betrouwbaarheid)).toBeGreaterThanOrEqual(['hoog', 'middel', 'laag', 'onvoldoende data'].indexOf(a.maand.betrouwbaarheid));
  });
  it('never reads a month after the analysis month (the running month)', () => {
    const withRunning = monthly(FROM, 61, (i, mo) => (i === 60 ? 100 : seasonal(mo)));
    const m = find(dataset({ hockeystick: withRunning }), 'hockeystick');
    expect(m.maand.nu).not.toBe(100);
  });
});

describe('clusters and size', () => {
  const c = (ratio: number | null, dir: Comparison['richting'], conf: Comparison['betrouwbaarheid']): Comparison => ({ nu: 10, vorige: 10, verhouding: ratio, richting: dir, betrouwbaarheid: conf });
  it('combines term ratios by the median and ignores unreadable terms', () => {
    const r = clusterComparison([c(1.4, 'stijgt', 'hoog'), c(1.5, 'stijgt', 'middel'), c(null, 'onbekend', 'onvoldoende data'), c(3, 'stijgt', 'onvoldoende data')]);
    expect(r.verhouding).toBe(1.45);
    expect(r.termen).toBe(2);
    expect(r.richting).toBe('stijgt');
  });
  it('gives low confidence when terms disagree, and none with no readable term', () => {
    expect(clusterComparison([c(1.5, 'stijgt', 'hoog'), c(0.6, 'daalt', 'hoog')]).betrouwbaarheid).toBe('laag');
    expect(clusterComparison([c(null, 'onbekend', 'onvoldoende data')]).betrouwbaarheid).toBe('onvoldoende data');
    expect(clusterComparison([c(1.5, 'stijgt', 'hoog')]).betrouwbaarheid).toBe('middel');
  });
  it('compares sizes only through the reference group and only for readable levels', () => {
    const ds = dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo, 60, 35)), zaalstick: monthly(FROM, 60, () => 1) });
    const rows = referenceSizes(config, termMetrics(config, ds));
    expect(rows.find((x) => x.term === 'zaalstick')?.tovAnker).toBeNull();
    const big = referenceSizes(config, termMetrics(config, dataset({ hockeystick: monthly(FROM, 60, () => 60), zaalstick: monthly(FROM, 60, () => 30) })));
    expect(big.find((x) => x.term === 'zaalstick')?.tovAnker).toBe(0.5);
  });
  it('median of nothing is null', () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
  });
});

describe('seasonal analysis and the next 90 days', () => {
  const series = monthly(FROM, 60, (_, mo) => seasonal(mo)).map(([d, v]) => [d, v] as [string, number]);
  it('finds the peak months of a repeating pattern', () => {
    const o = seasonOutlook(series, '2026-11', '2026-12-05');
    expect(o.jaren).toBeGreaterThanOrEqual(4);
    expect(o.piekmaanden).toContain(8);
    expect(o.piekmaanden).toContain(9);
  });
  it('predicts the next three months from the average year, with a range from earlier years', () => {
    const o = seasonOutlook(series, '2026-11', '2026-12-05');
    expect(o.verwachting.map((v) => v.maand)).toEqual(['2026-12', '2027-01', '2027-02']);
    for (const v of o.verwachting) { expect(v.laagste).toBeLessThanOrEqual(v.verhouding + 0.01); expect(v.hoogste).toBeGreaterThanOrEqual(v.verhouding - 0.01); }
  });
  it('signals the wave with a preparation window of eight to four weeks ahead', () => {
    const o = seasonOutlook(series, '2026-05', '2026-06-05');
    expect(o.volgendeGolf?.maand).toBe('2026-07');
    expect(o.volgendeGolf?.voorbereidenVanaf).toBe('2026-05-06');
    expect(o.volgendeGolf?.voorbereidenTot).toBe('2026-06-03');
  });
  it('gives no pattern with fewer than two complete years', () => {
    const short = series.slice(-20);
    expect(seasonOutlook(short, '2026-11', '2026-12-05')).toMatchObject({ profiel: null, volgendeGolf: null });
  });
  it('builds a scale-free cluster series and an outlook from it', () => {
    const ds = dataset({ hockeystick: monthly(FROM, 60, (_, mo) => seasonal(mo)), zaalstick: monthly(FROM, 60, () => 0) });
    const [c] = clusterMetrics(config, ds, termMetrics(config, ds), '2026-12-05');
    expect(c?.leesbareTermen).toBe(1);
    expect(c?.reeks.length).toBe(60);
    expect(c?.seizoen.profiel).not.toBeNull();
  });
});

describe('new keyword proposals', () => {
  it('proposes new, on-topic related queries and never adds them itself', () => {
    const ds = dataset({ hockeystick: monthly(FROM, 60, () => 50) }, {
      gerelateerd: [{ term: 'hockeystick', opgehaald: 'x', bron: 'serpapi', top: [{ query: 'hockeystick', waarde: 100, doorbraak: false }, { query: 'ijshockey nhl', waarde: 90, doorbraak: false }], stijgend: [{ query: 'hockeystick carbon 95', waarde: 4000, doorbraak: true }, { query: 'zaalstick', waarde: 50, doorbraak: false }] }],
    });
    const p = proposals(config, ds, () => null);
    expect(p.map((x) => x.query)).toEqual(['hockeystick carbon 95']);
    expect(p[0]).toMatchObject({ soort: 'stijgend', doorbraak: true });
  });
});
