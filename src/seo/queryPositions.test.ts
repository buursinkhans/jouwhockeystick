import { describe, expect, it } from 'vitest';
import { buildMatcher, comparableHistory, judge, summarise, type TermRow } from './queryPositions';

const matcher = buildMatcher({
  brands: ['Grays', 'adidas', 'Osaka', 'The Indian Maharadja', 'Brabo'],
  models: [
    { brand: 'Grays', name: 'Grays GX 3000 Ultrabow hockeystick' },
    { brand: 'adidas', name: 'adidas Fabela Kromaskin .1' },
    { brand: 'Osaka', name: 'Osaka Pro Tour Limited' },
    { brand: 'Brabo', name: 'Brabo Elite Tomahawk' },
    { brand: 'Grays', name: 'Grays AC700 Dynabow S' },
    { brand: 'Brabo', name: 'Brabo Elite Forged' },
  ],
});

const relevant = (q: string) => judge(q, matcher).soort === 'relevant';

describe('judge: wat telt als hockeyterm', () => {
  it('telt een hockeywoord', () => {
    expect(relevant('hockeystick kopen')).toBe(true);
    expect(relevant('zaalsticks junior')).toBe(true);
  });
  it('telt een merk dat alleen hockey is, ook los', () => {
    expect(relevant('grays')).toBe(true);
    expect(relevant('brabo')).toBe(true);
  });
  it('telt een algemeen merk of dubbelzinnige plaatsnaam niet zonder context', () => {
    expect(relevant('adidas')).toBe(false);
    expect(relevant('adidas schoenen')).toBe(false);
    expect(relevant('osaka')).toBe(false);
    expect(relevant('cyclone')).toBe(false);
    expect(relevant('malik')).toBe(false);
    expect(relevant('osaka weer')).toBe(false);
  });
  it('telt een dubbelzinnig merk met hockeycontext wel', () => {
    expect(relevant('adidas hockeystick')).toBe(true);
    expect(relevant('osaka hockeysticks')).toBe(true);
  });
  it('herkent een specifiek model los, met merk', () => {
    const r = judge('adidas fabela kromaskin', matcher);
    expect(r.soort).toBe('relevant');
    if (r.soort === 'relevant') expect(r.clusters).toContain('modellen');
    expect(relevant('osaka pro tour limited')).toBe(true);
  });
  it('meldt het eigen merk apart', () => {
    expect(judge('jouwhockeystick', matcher).soort).toBe('eigen');
    expect(judge('jouw hockeystick advies', matcher).soort).toBe('eigen');
  });
  it('laat een term in meer clusters vallen', () => {
    const r = judge('junior zaalstick kopen', matcher);
    expect(r.soort).toBe('relevant');
    if (r.soort === 'relevant') expect(r.clusters).toEqual(expect.arrayContaining(['zaalsticks', 'sticks', 'junior', 'commerciele-intentie']));
  });
  it('houdt onbekende termen als onbekend', () => {
    expect(judge('weer in amsterdam', matcher).soort).toBe('onbekend');
  });
});

const row = (query: string, impressions: number, position: number): TermRow => ({ query, clicks: 0, impressions, position });
const base = { matcher, van: '2026-11-08', tot: '2026-12-05', totalImpressions: 1000, truncated: false };

describe('summarise', () => {
  const rows = [
    row('hockeystick kopen', 100, 2),
    row('Hockeystick  kopen', 50, 8), // same term: counted once, weighted position (4)
    row('grays hockeystick', 20, 3),
    row('zaalstick junior', 10, 12),
    row('hockeystick maat', 8, 25),
    row('hockeyschoenen', 6, 45),
    row('hockeyspullen', 4, 1), // under the threshold
    row('jouwhockeystick', 30, 1),
    row('adidas', 40, 5),
    row('weer in osaka', 9, 6),
  ];
  const result = summarise({ ...base, rows });

  it('telt elke term één keer en past de drempel toe', () => {
    expect(result.gemeten.aantal).toBe(5);
    expect(result.dekking.termen).toBe(9);
    expect(result.dekking.metDrempel).toBe(8);
  });
  it('geeft cumulatieve toppen en losse banden', () => {
    // hockeystick kopen (weighted 4.0), grays (3), zaalstick junior (12), hockeystick maat (25), hockeyschoenen (45)
    expect(result.gemeten).toMatchObject({ top3: 1, top10: 2, top20: 3 });
    expect(result.gemeten.banden).toEqual({ b1_3: 1, b4_10: 1, b11_20: 1, b21_40: 1, b41: 1 });
  });
  it('houdt het eigen merk buiten het totaal', () => {
    expect(result.eigenMerk).toMatchObject({ aantal: 1, top3: 1, vertoningen: 30 });
  });
  it('bewaart onbekende termen voor beoordeling, hoogste vertoningen eerst', () => {
    expect(result.nietBeoordeeld.map((t) => t.term)).toEqual(['adidas', 'weer in osaka']);
  });
  it('maakt duidelijk dat clustertotalen niet optellen', () => {
    const total = result.clusters.reduce((sum, c) => sum + c.aantal, 0);
    expect(total).toBeGreaterThan(result.gemeten.aantal);
  });
  it('meldt afkapping en dekking', () => {
    const cut = summarise({ ...base, rows, truncated: true });
    expect(cut.dekking.afgekapt).toBe(true);
    expect(result.dekking.vertoningenTotaal).toBe(1000);
  });
  it('beperkt de reviewlijst tot 25', () => {
    const many = Array.from({ length: 40 }, (_, i) => row(`onbekende term ${i}`, 10 + i, 9));
    expect(summarise({ ...base, rows: many }).nietBeoordeeld).toHaveLength(25);
  });
});

describe('modelherkenning zonder merk', () => {
  it('erkent een modelcode los, maar een naam van gewone woorden alleen met merk of hockeywoord', () => {
    expect(relevant('ac700 dynabow')).toBe(true);
    expect(relevant('elite forged')).toBe(false);
    expect(relevant('brabo elite forged')).toBe(true);
  });
});

describe('dekking: afkapping, anonimisering en drempel zijn gescheiden', () => {
  const rows = [row('hockeystick', 100, 2), row('zaalstick', 3, 4), row('hockeyschoenen', 7, 9)];
  it('rekent het onderdrempelige en geanonimiseerde deel uit', () => {
    const r = summarise({ ...base, rows, totalImpressions: 150 });
    expect(r.dekking.vertoningenTermen).toBe(110);
    expect(r.dekking.vertoningenOnderDrempel).toBe(3);
    expect(r.dekking.vertoningenGeanonimiseerd).toBe(40);
    expect(r.dekking.afgekapt).toBe(false);
  });
  it('noemt het geanonimiseerde deel niet als de lijst is afgekapt of het totaal ontbreekt', () => {
    expect(summarise({ ...base, rows, totalImpressions: 150, truncated: true }).dekking.vertoningenGeanonimiseerd).toBeNull();
    expect(summarise({ ...base, rows, totalImpressions: null }).dekking.vertoningenGeanonimiseerd).toBeNull();
  });
});

describe('historie', () => {
  it('vergelijkt alleen weken met dezelfde definitie en drempel', () => {
    const first = summarise({ ...base, rows: [row('hockeystick', 10, 2)] });
    const second = summarise({ ...base, rows: [row('hockeystick', 10, 2)], tot: '2026-12-12', previous: [...first.historie, { tot: '2026-11-21', definitie: 'zoekterm-v0', drempel: 5, aantal: 1, top3: 1, top10: 1, top20: 1 }] });
    expect(second.historie).toHaveLength(3);
    expect(comparableHistory(second)).toHaveLength(2);
  });
  it('houdt één regel per week, ook bij een handmatige run op een andere dag', () => {
    const first = summarise({ ...base, rows: [row('hockeystick', 10, 2)], tot: '2026-12-02' });
    const rerun = summarise({ ...base, rows: [row('hockeystick', 10, 2)], tot: '2026-12-04', previous: first.historie });
    expect(rerun.historie).toHaveLength(1);
    expect(rerun.historie[0]?.tot).toBe('2026-12-04');
    const next = summarise({ ...base, rows: [row('hockeystick', 10, 2)], tot: '2026-12-09', previous: rerun.historie });
    expect(next.historie).toHaveLength(2);
  });
  it('vervangt een herhaalde week in plaats van te verdubbelen', () => {
    const first = summarise({ ...base, rows: [row('hockeystick', 10, 2)] });
    const again = summarise({ ...base, rows: [row('hockeystick', 10, 2)], previous: first.historie });
    expect(again.historie).toHaveLength(1);
  });
});

describe('met de echte catalogus', () => {
  const real = (async () => {
    const { getAllProducts } = await import('../catalog/index');
    const products = getAllProducts(new Date(), { includeImported: true });
    return buildMatcher({ brands: [...new Set(products.map((p) => String(p.brand)))], models: products.map((p) => ({ brand: String(p.brand), name: p.name })) });
  })();
  it('telt algemene merken en plaatsnamen niet, hockeymerken en hockeywoorden wel', async () => {
    const m = await real;
    expect(judge('adidas', m).soort).toBe('onbekend');
    expect(judge('osaka', m).soort).toBe('onbekend');
    expect(judge('nike', m).soort).toBe('onbekend');
    expect(judge('grays hockeystick', m).soort).toBe('relevant');
    expect(judge('brabo', m).soort).toBe('relevant');
    expect(judge('indian maharadja', m).soort).toBe('relevant');
  });
});

describe('opslagvorm', () => {
  it('past in het schema van het wekelijkse bestand', async () => {
    const { Inzicht } = await import('../kpi/insight');
    const waarde = summarise({ ...base, rows: [row('hockeystick', 10, 2)] });
    const parsed = Inzicht.parse({ versie: 1, gemaakt: 'x', periode: { start: 'a', end: 'b' }, vorige: { start: 'a', end: 'b' }, queries: {}, paginas: { ok: true, rijen: [] }, zoektermen: { ok: true, waarde } });
    expect(parsed.zoektermen?.ok).toBe(true);
  });
});
