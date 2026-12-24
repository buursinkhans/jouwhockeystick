import { describe, expect, it } from 'vitest';
import { canStart, currentQuestion, pairProblem, testLabel, type TestPost } from './abtest';
import { loadSiteConfig } from './siteConfig';
import { controleer, gemetenNaDagen, hypotheseUitkomsten, indexOf, lessons, median, ripe, uitsluiting, vergelijkPaar, vervolledig, toetsDagen, type Result } from './learning';
import { rankIdeas, scoreIdea, type IdeaFacts } from './research';

const config = loadSiteConfig('jouwhockeystick');

describe('scoreIdea', () => {
  const idea = (o: Partial<IdeaFacts> = {}): IdeaFacts => ({
    onderwerp: 'Welke lengte zaalstick',
    pagina: '/zaalsticks',
    vraag: { bron: 'Search Console', signaal: '"zaalhockeystick lengte" 120 vertoningen' },
    pijler: 'zaal',
    datum: '2026-11-20',
    markt: 'NL',
    vorm: { naam: 'carrousel', index: 1.3, posts: 6 },
    laatstePost: '2026-09-01',
    ...o,
  });

  it('gives five points with a reason each when everything is there', () => {
    const s = scoreIdea(idea(), config);
    expect(s.punten).toBe(5);
    expect(s.redenen).toEqual([
      'Er is vraag: "zaalhockeystick lengte" 120 vertoningen (Search Console).',
      'Het past nu: Zaalseizoen.',
      'Er is een pagina: /zaalsticks.',
      'De vorm werkte eerder: carrousel haalde 1,3× de mediaan over 6 posts.',
      'De pagina had 11 weken geen post.',
    ]);
  });

  it('names what is missing, in plain language', () => {
    const s = scoreIdea(idea({ vraag: null, pagina: null, vorm: { naam: 'beeld', index: 1.4, posts: 3 }, laatstePost: '2026-12-20', pijler: 'spel', datum: '2027-01-10' }), config);
    expect(s.punten).toBe(0);
    expect(s.ontbreekt).toEqual([
      'Geen teken van vraag gevonden.',
      'Het past niet bij een moment in de seizoenskalender.',
      'Er is nog geen live pagina; dat is een idee voor een content-brief.',
      'Van beeld zijn nog te weinig posts (3 van 5).',
      'De pagina had in de laatste zes weken al een post.',
    ]);
  });

  it('ranks by points, then page and demand, and keeps ten', () => {
    const list = Array.from({ length: 12 }, (_, i) => idea({ onderwerp: `Idee ${String(i).padStart(2, '0')}`, vraag: i % 2 ? null : idea().vraag }));
    const ranked = rankIdeas(list, config);
    expect(ranked).toHaveLength(10);
    expect(ranked[0]!.score.punten).toBe(5);
    expect(ranked.at(-1)!.score.punten).toBe(4);
  });
});

describe('learning', () => {
  const r = (id: string, datum: string, waarde: number | null, labels = {}, kanaal = 'instagram'): Result => ({ id, kanaal, datum, waarde, labels });
  const base = [r('b1', '2026-09-01', 100), r('b2', '2026-09-08', 100), r('b3', '2026-09-15', 100), r('b4', '2026-09-22', 100)];

  it('takes the median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('counts a result only after 7 days', () => {
    expect(ripe([r('x', '2026-10-01', 1)], '2026-10-07')).toHaveLength(0);
    expect(ripe([r('x', '2026-10-01', 1)], '2026-10-08')).toHaveLength(1);
  });

  it('compares with the median of the same channel over the 8 weeks before', () => {
    expect(indexOf(r('n', '2026-10-01', 150), base)).toBe(1.5);
    // Another channel is no baseline, and fewer than 3 earlier posts gives none.
    expect(indexOf(r('n', '2026-10-01', 150, {}, 'youtube'), base)).toBeNull();
  });

  it('makes a lesson only from 5 posts of a variant, and only for a clear difference', () => {
    const posts = [
      ...base,
      ...['10-01', '10-03', '10-05', '10-07', '10-09'].map((d, i) => r(`v${i}`, `2026-${d}`, 140, { hook: 'vraag' })),
      ...['10-02', '10-04', '10-06', '10-08'].map((d, i) => r(`g${i}`, `2026-${d}`, 60, { hook: 'getal' })),
    ];
    const ls = lessons(posts, '2026-10-30');
    expect(ls.map((l) => l.id)).toEqual(['hook=vraag']);
    expect(ls[0]!.tekst).toMatch(/^Hooktype "vraag" doet het \d+% beter dan gewoonlijk, over 5 posts\.$/);
  });
});

describe('learning from incomplete measurements', () => {
  const r = (id: string, datum: string, waarde: number | null, o: Partial<Result> = {}): Result => ({ id, kanaal: 'instagram', datum, waarde, labels: {}, ...o });

  it('keeps missing, partial and unconfirmed-zero results out, and a measured zero in', () => {
    expect(uitsluiting(r('a', '2026-10-01', 120))).toBeNull();
    expect(uitsluiting(r('a', '2026-10-01', null))).toBe('waarde-ontbreekt');
    expect(uitsluiting(r('a', '2026-10-01', 0))).toBe('onbevestigde-nul');
    expect(uitsluiting(r('a', '2026-10-01', 0, { meting: 'gemeten' }))).toBeNull();
    expect(uitsluiting(r('a', '2026-10-01', 50, { meting: 'onvolledig' }))).toBe('onvolledig');
    expect(uitsluiting(r('a', '2026-10-01', 50, { meting: 'ontbreekt' }))).toBe('ontbreekt-gemarkeerd');
    expect(uitsluiting(r('a', '2026-13-01', 50))).toBe('datum-ongeldig');
  });

  it('does not let an unconfirmed zero or a missing value pull the baseline down', () => {
    const base = [r('b1', '2026-09-01', 100), r('b2', '2026-09-08', 100), r('b3', '2026-09-15', 100), r('b4', '2026-09-22', 0), r('b5', '2026-09-23', null)];
    expect(indexOf(r('n', '2026-10-01', 150), base)).toBe(1.5);
    expect(indexOf(r('n', '2026-10-01', null), base)).toBeNull();
  });

  it('keeps partial measurements next to a missing main value', () => {
    const post = r('p', '2026-10-01', null, { bewaard: 12, gedeeld: 3 });
    expect(post.bewaard).toBe(12);
    expect(uitsluiting(post)).toBe('waarde-ontbreekt');
  });

  it('reports the stored results before they feed a lesson', () => {
    const list = [r('a', '2026-10-01', 100), r('b', '2026-10-02', 0), r('c', '2026-10-03', null), r('d', '2026-10-04', 80, { meting: 'onvolledig' }), r('a', '2026-10-01', 100)];
    expect(controleer(list)).toEqual({ totaal: 5, telt: 2, uitgesloten: { proef: 0, 'waarde-ontbreekt': 1, 'ontbreekt-gemarkeerd': 0, onvolledig: 1, 'onbevestigde-nul': 1, 'datum-ongeldig': 0 }, dubbel: 1 });
  });

  it('fills in later: a measured result replaces a weaker one and never the other way round', () => {
    const missing = r('p1', '2026-10-01', null, { meting: 'ontbreekt', bewaard: 4 });
    const partial = r('p2', '2026-10-02', 30, { meting: 'onvolledig' });
    const measured = r('p3', '2026-10-03', 200, { meting: 'gemeten' });
    const old = { 'instagram/p1': missing, 'instagram/p2': partial, 'instagram/p3': measured };
    const fresh = {
      'instagram/p1': r('p1', '2026-10-01', 150, { meting: 'gemeten', bewaard: 9, gedeeld: 2 }),
      'instagram/p2': r('p2', '2026-10-02', 90, { meting: 'gemeten' }),
      'instagram/p3': r('p3', '2026-10-03', null, { meting: 'ontbreekt', gedeeld: 5 }),
      'instagram/p4': r('p4', '2026-10-04', 70, { meting: 'gemeten' }),
    };
    const changed = vervolledig(old, fresh);
    expect(changed['instagram/p1']).toMatchObject({ waarde: 150, meting: 'gemeten', bewaard: 4, gedeeld: 2 });
    expect(changed['instagram/p2']).toMatchObject({ waarde: 90, meting: 'gemeten' });
    // The measured result stays; only the missing partial measurement is added.
    expect(changed['instagram/p3']).toMatchObject({ waarde: 200, meting: 'gemeten', gedeeld: 5 });
    expect(changed['instagram/p4']).toBeDefined();
    expect(vervolledig(old, {})).toEqual({});
  });

  it('decides a paired test only when both posts have a counting result', () => {
    const base = [r('b1', '2026-09-01', 100), r('b2', '2026-09-08', 100), r('b3', '2026-09-15', 100)];
    const a = r('a', '2026-10-01', 150, { meting: 'gemeten' });
    const b = r('b', '2026-10-08', 100, { meting: 'gemeten' });
    const all = [...base, a, b];
    expect(vergelijkPaar(a, b, all, '2026-10-30')).toEqual({ klaar: true, indexA: 1.5, indexB: 1, beter: 'A' });
    expect(vergelijkPaar(a, r('b', '2026-10-08', null, { meting: 'ontbreekt' }), all, '2026-10-30')).toMatchObject({ klaar: false });
    expect(vergelijkPaar(a, r('b', '2026-10-08', 0), all, '2026-10-30')).toMatchObject({ klaar: false, reden: expect.stringContaining('onbevestigde-nul') });
    expect(vergelijkPaar(a, r('b', '2026-10-08', 100, { meting: 'onvolledig' }), all, '2026-10-30')).toMatchObject({ klaar: false });
    expect(vergelijkPaar(a, b, all, '2026-10-12')).toMatchObject({ klaar: false, reden: expect.stringContaining('nog geen 7 dagen') });
  });

  describe('hypothesis outcomes (docs/marketing/onderzoeker.md, STAP 4b)', () => {
    const base = [r('b1', '2026-09-01', 100), r('b2', '2026-09-08', 100), r('b3', '2026-09-15', 100)];
    const nieuw = { id: 'videos/nieuw', leerpoort: { hypothese: { tekst: 'Een spelersvraag houdt meer kijkers vast.', toets: '26 dagen na plaatsing' }, meting: { labels: { origineel: 'oud' } } } };
    it('ties a measured result to the hypothesis of the item and compares it with the original', () => {
      const oud = r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud', gemetenOp: '2026-11-30' });
      const nw = r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw', gemetenOp: '2026-11-30' });
      const [u] = hypotheseUitkomsten([nieuw], [...base, oud, nw], '2026-11-30');
      expect(u).toMatchObject({ item: 'videos/nieuw', origineel: 'videos/oud', status: 'aanwijzing', herkomst: 'gemeten' });
      expect(u?.kanalen[0]?.uitkomst).toEqual({ klaar: true, indexA: 1, indexB: 1.5, beter: 'B' });
      // The outcome is a pointer: it has no field that promotes it to knowledge.
      expect(Object.keys(u ?? {})).not.toContain('permanent');
    });
    it('judges a hypothesis at the term its own toets names, not earlier (7 and 30 days are the standard readings)', () => {
      expect(toetsDagen(null)).toBe(7);
      expect(toetsDagen('Gepaarde test, 7 dagen')).toBe(7);
      expect(toetsDagen('7 en 30 dagen na publicatie')).toBe(30);
      expect(toetsDagen('beide 26 dagen na plaatsing')).toBe(26);
      expect(toetsDagen('binnen 3 dagen')).toBe(7);
      // The reading date is the day the value was read: it moves along with `today` in this test.
      const op = (today: string) => [
        r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud', gemetenOp: today }),
        r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw', gemetenOp: today }),
      ];
      // 22 days after the newest item: the toets asks for 26, so no outcome yet, with the reason.
      const early = hypotheseUitkomsten([nieuw], [...base, ...op('2026-10-30')], '2026-10-30')[0];
      expect(early).toMatchObject({ status: 'open', termijnDagen: 26, afwijkendeTermijn: true });
      expect(early?.kanalen[0]?.uitkomst).toMatchObject({ klaar: false, reden: expect.stringContaining('26 dagen') });
      // On day 26 it is judged.
      expect(hypotheseUitkomsten([nieuw], [...base, ...op('2026-11-03')], '2026-11-03')[0]).toMatchObject({ status: 'aanwijzing', termijnDagen: 26 });
      // A standard term is not flagged.
      const dertig = { ...nieuw, leerpoort: { ...nieuw.leerpoort, hypothese: { ...nieuw.leerpoort.hypothese, toets: '7 en 30 dagen na publicatie' } } };
      expect(hypotheseUitkomsten([dertig], [...base, ...op('2026-11-30')], '2026-11-30')[0]).toMatchObject({ termijnDagen: 30, afwijkendeTermijn: false, status: 'aanwijzing' });
      expect(hypotheseUitkomsten([dertig], [...base, ...op('2026-11-06')], '2026-11-06')[0]).toMatchObject({ status: 'open' });
      expect(hypotheseUitkomsten([dertig], [...base, ...op('2026-11-07')], '2026-11-07')[0]).toMatchObject({ status: 'aanwijzing', termijnDagen: 30 });
    });
    it('does not judge a 30-day hypothesis on a value that was read earlier', () => {
      const dertig = { ...nieuw, leerpoort: { ...nieuw.leerpoort, hypothese: { ...nieuw.leerpoort.hypothese, toets: '7 en 30 dagen na publicatie' } } };
      const oudNa7 = r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud', gemetenOp: '2026-10-08' });
      const nwNa8 = r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw', gemetenOp: '2026-10-16' });
      // Both posts are far older than 30 days today, but the values were read after 7 and 8 days.
      const early = hypotheseUitkomsten([dertig], [...base, oudNa7, nwNa8], '2026-12-20')[0];
      expect(early).toMatchObject({ status: 'open', termijnDagen: 30 });
      expect(early?.kanalen[0]?.uitkomst).toMatchObject({ klaar: false, reden: expect.stringContaining('dekt die periode niet') });
      // Without a reading date a 30-day outcome is not possible either.
      const zonder = [r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud' }), r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw' })];
      expect(hypotheseUitkomsten([dertig], [...base, ...zonder], '2026-12-20')[0]).toMatchObject({ status: 'open' });
      // A 7-day reading counts only when it was read after 7 days.
      const kort = { ...nieuw, leerpoort: { ...nieuw.leerpoort, hypothese: { ...nieuw.leerpoort.hypothese, toets: 'Gepaarde test, 7 dagen' } } };
      const vroeg = [r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud', gemetenOp: '2026-10-05' }), r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw', gemetenOp: '2026-10-09' })];
      expect(hypotheseUitkomsten([kort], [...base, ...vroeg], '2026-12-20')[0]).toMatchObject({ status: 'open' });
      expect(ripe(vroeg, '2026-12-20')).toEqual([]);
      expect(gemetenNaDagen(vroeg[0]!)).toBe(4);
    });
    it('stays open, with the reason, when a result is missing, too young or has no baseline', () => {
      const nw = r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw' });
      expect(hypotheseUitkomsten([nieuw], [...base, nw], '2026-11-30')[0]).toMatchObject({ status: 'open', reden: expect.stringContaining('geen enkel kanaal') });
      expect(hypotheseUitkomsten([nieuw], base, '2026-11-30')[0]).toMatchObject({ status: 'open', reden: expect.stringContaining('nog geen resultaat') });
      const oud = r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud' });
      expect(hypotheseUitkomsten([nieuw], [...base, oud, nw], '2026-10-10')[0]).toMatchObject({ status: 'open' });
      expect(hypotheseUitkomsten([nieuw], [oud, nw], '2026-11-30')[0]).toMatchObject({ status: 'open' });
    });
    it('never lets a simulated result decide a hypothesis, and keeps it out of baselines and lessons', () => {
      const oud = r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud' });
      const proef = r('n', '2026-10-08', 999, { meting: 'gemeten', item: 'videos/nieuw', herkomst: 'proef' });
      expect(uitsluiting(proef)).toBe('proef');
      expect(hypotheseUitkomsten([nieuw], [...base, oud, proef], '2026-11-30')[0]?.status).toBe('open');
      expect(indexOf(r('x', '2026-10-20', 150, { meting: 'gemeten' }), [...base, proef])).toBe(1.5);
      expect(controleer([proef]).uitgesloten.proef).toBe(1);
    });
    it('skips items without a hypothesis and says when no original is named', () => {
      expect(hypotheseUitkomsten([{ id: 'posts/x', leerpoort: { hypothese: null } }, { id: 'posts/y' }], [], '2026-11-30')).toEqual([]);
      const zonder = { id: 'videos/z', leerpoort: { hypothese: { tekst: 'Iets.' } } };
      expect(hypotheseUitkomsten([zonder], [], '2026-11-30')[0]).toMatchObject({ status: 'open', origineel: null });
    });
  });

  it('calls a lesson a signal, never a validated insight', () => {
    const base = [r('b1', '2026-09-01', 100), r('b2', '2026-09-08', 100), r('b3', '2026-09-15', 100)];
    const posts = [...base, ...['10-01', '10-03', '10-05', '10-07', '10-09'].map((d, i) => r(`v${i}`, `2026-${d}`, 140, { labels: { hook: 'vraag' } }))];
    expect(lessons(posts, '2026-10-30').every((l) => l.niveau === 'signaal')).toBe(true);

  });

    it('judges a 30-day term on the confirmation reading and leaves the first reading alone', () => {
      const basis = ['2026-09-01', '2026-09-08', '2026-09-15'].map((d, i) => r(`b${i}`, d, 100, { meting: 'gemeten' }));
      const oud = r('o', '2026-10-01', 100, { meting: 'gemeten', item: 'videos/oud', gemetenOp: '2026-10-08', bevestiging: { waarde: 200, gemetenOp: '2026-10-31' } });
      const nw = r('n', '2026-10-08', 150, { meting: 'gemeten', item: 'videos/nieuw', gemetenOp: '2026-10-15', bevestiging: { waarde: 100, gemetenOp: '2026-11-07' } });
      const item = { id: 'videos/nieuw', leerpoort: { hypothese: { tekst: 'x', toets: '30 dagen na publicatie' }, meting: { labels: { vergelijk: 'oud' } } } };
      const [uit] = hypotheseUitkomsten([item], [...basis, oud, nw], '2026-11-30');
      expect(uit!.status).toBe('aanwijzing');
      expect(uit!.origineel).toBe('videos/oud');
      expect(uit!.kanalen[0]!.uitkomst).toMatchObject({ klaar: true, beter: 'A' });
      expect(nw.waarde).toBe(150);
    });

    it('keeps the reading date with a supplemented value and only takes a later confirmation', () => {
      const oud = { 'instagram/a': r('a', '2026-10-01', null, { meting: 'ontbreekt', bevestiging: { waarde: 9, gemetenOp: '2026-11-05' } }) };
      const nieuw = { 'instagram/a': r('a', '2026-10-01', 40, { meting: 'gemeten', gemetenOp: '2026-10-22', bevestiging: { waarde: 5, gemetenOp: '2026-11-01' } }) };
      expect(vervolledig(oud, nieuw)['instagram/a']).toMatchObject({ waarde: 40, gemetenOp: '2026-10-22', bevestiging: { waarde: 9, gemetenOp: '2026-11-05' } });
    });
});

describe('paired tests', () => {
  const p = (id: string, datum: string, hook: string, o: Partial<TestPost> = {}): TestPost => ({ id, onderwerp: 'Lengte zaalstick', datum, tijd: '19:30', labels: { hook, vorm: 'carrousel' }, ...o });

  it('accepts the same subject, weekday and time, 1 to 2 weeks apart, one variable different', () => {
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-11-24', 'getal'))).toBeNull();
  });

  it('refuses a pair that is not a fair test', () => {
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-11-25', 'getal'))).toMatch(/weekdag/);
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-12-08', 'getal'))).toMatch(/1 tot 2 weken/);
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-11-24', 'vraag'))).toMatch(/ontbreekt/);
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-11-24', 'getal', { labels: { hook: 'getal', vorm: 'beeld' } }))).toMatch(/meer dan één ding/);
    expect(pairProblem('hook', p('a', '2026-11-17', 'vraag'), p('b', '2026-11-24', 'getal', { onderwerp: 'Carbon' }))).toMatch(/onderwerp/);
  });

  it('asks one question at a time, the hook type first', () => {
    expect(currentQuestion([])).toBe('hook');
    expect(currentQuestion(['hook'])).toBe('vorm');
    const pair = { vraag: 'hook' as const, a: p('a', '2026-11-17', 'vraag'), b: p('b', '2026-11-24', 'getal') };
    expect(canStart([pair])).toBe(false);
    expect(testLabel(pair, 'b')).toBe('Test B');
  });
});
