import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configFingerprint, KeywordConfig, requestGroups } from './config';
import { buildReport, type MarktRapport } from './report';
import { buildSocialSignals, plannerHints, SocialSignals, VALID_DAYS } from './socialSignals';
import { emptyState, recordRun, type Dataset, type RunRecord } from './state';
import { group, monthly, seasonal } from './testData';

// Every figure here is made up (synthetic series, no market data).
const config = KeywordConfig.parse(JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8')));
const run: RunRecord = { start: 'a', eind: '2026-12-05T07:00:00.000Z', aanleiding: 'schema', provider: 'serpapi', analyseMaand: '2026-11', aanvragen: 23, budgetOver: 177, budgetOverNa: 177, groepen: { gevraagd: 15, binnen: 15 }, gerelateerd: { gevraagd: 8, binnen: 8 }, fouten: [], status: 'geslaagd', configVersie: 'v', analyseVersie: 'markt-v1' } as RunRecord;
const factor = (term: string, i: number) => (i < 48 ? 1 : /zaal|indoor/.test(term) ? 1.3 : /veld/.test(term) ? 0.7 : 1);
const ds = (): Dataset => ({
  analyseMaand: '2026-11',
  configVersie: configFingerprint(config),
  groepen: requestGroups(config).map((g, gi) => group(g.id, Object.fromEntries(g.termen.map((t, ti) => [t, monthly('2021-12', 60, (i, m) => seasonal(m, 40 + ((gi + ti) % 3) * 8, 25) * factor(t, i))])))),
  gerelateerd: [{ term: 'hockeystick', opgehaald: 'x', bron: 'serpapi', top: [], stijgend: [{ query: 'rare zoekopdracht 95', waarde: 4000, doorbraak: true }] }],
});
const own = { periode: { nu: '2026-11', vorige: '2026-10', vorigJaar: '2025-11' }, clusters: config.clusters.map((c) => ({ cluster: c.id, nu: { vertoningen: 123457, klikken: 7654, positie: 8.3 }, vorige: null, vorigJaar: null, funnel: { bezoekers: 98765, klikkers: 4321 }, aanbod: 12 })) };
const report = (over: Partial<Parameters<typeof buildReport>[0]> = {}): MarktRapport => buildReport({ config, dataset: ds(), state: recordRun(emptyState(), run, '2026-12', ds()), run, today: '2026-12-05', now: '2026-12-05T07:00:00.000Z', providerName: 'SerpApi', providerOver: 227, own: null, warnings: [], ...over });

describe('market signals for the Social-planner', () => {
  it('is valid, holds only words and dates, and never a figure', () => {
    const signals = buildSocialSignals(report({ own }), config);
    expect(SocialSignals.safeParse(signals).success).toBe(true);
    const text = JSON.stringify(signals).replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '').replace(/\d{4}-\d{2}(-\d{2})?/g, '').replace('"versie":1', '');
    expect(text).not.toMatch(/\d/);
    // Nothing of our own Search Console or PostHog figures.
    for (const own of ['123457', '7654', '98765', '4321']) expect(JSON.stringify(signals)).not.toContain(own);
  });
  it('reads the direction per theme: zaal rises, veld falls, with the pages of the theme', () => {
    const signals = buildSocialSignals(report(), config);
    const zaal = signals.themas.find((t) => t.thema === 'zaal');
    const veld = signals.themas.find((t) => t.thema === 'veld');
    expect(zaal?.richting).toBe('stijgend');
    expect(zaal?.paginas).toContain('/zaalsticks');
    expect(veld?.richting).toBe('dalend');
  });
  it('says in words why a theme has no direction: contradiction or nothing readable', () => {
    const r = report();
    const zaalTerms = new Set(['zaalhockeystick', 'zaalhockeysticks', 'zaalstick', 'zaalsticks', 'indoor hockeystick', 'zaalstick kind', 'zaalhockey']);
    const zaal = r.termen.filter((t) => zaalTerms.has(t.term));
    expect(zaal.length).toBeGreaterThan(3);
    const half = new Set(zaal.slice(0, Math.floor(zaal.length / 2)).map((t) => t.term));
    const mixed: MarktRapport = { ...r, termen: r.termen.map((t) => (half.has(t.term) ? { ...t, dagen90Jaar: { ...t.dagen90Jaar, richting: 'daalt', betrouwbaarheid: 'hoog' } } : zaalTerms.has(t.term) ? { ...t, dagen90Jaar: { ...t.dagen90Jaar, richting: 'stijgt', betrouwbaarheid: 'hoog' } } : t)) };
    const a = buildSocialSignals(mixed, config);
    expect(a.themas.find((t) => t.thema === 'zaal')).toBeUndefined();
    expect(a.geenSignaal).toContainEqual({ thema: 'zaal', reden: 'termen spreken elkaar tegen' });
    const none: MarktRapport = { ...r, termen: r.termen.map((t) => (zaalTerms.has(t.term) ? { ...t, dagen90Jaar: { ...t.dagen90Jaar, betrouwbaarheid: 'laag' } } : t)) };
    expect(buildSocialSignals(none, config).geenSignaal).toContainEqual({ thema: 'zaal', reden: 'te weinig leesbare termen' });
  });
  it('accepts one readable term (at most middel) and a two-thirds majority, and counts the broad zaalhockey term', () => {
    const r = report();
    const only = (keep: string): MarktRapport => ({ ...r, termen: r.termen.map((t) => (/zaal|indoor/.test(t.term) && t.term !== keep ? { ...t, dagen90Jaar: { ...t.dagen90Jaar, betrouwbaarheid: 'laag' } } : t)) });
    const one = buildSocialSignals(only('zaalhockey'), config).themas.find((t) => t.thema === 'zaal');
    expect(one).toMatchObject({ richting: 'stijgend', betrouwbaarheid: 'middel' });
    const major: MarktRapport = { ...r, termen: r.termen.map((t) => (t.term === 'zaalstick' ? { ...t, dagen90Jaar: { ...t.dagen90Jaar, richting: 'daalt', betrouwbaarheid: 'hoog' } } : t)) };
    expect(buildSocialSignals(major, config).themas.find((t) => t.thema === 'zaal')?.richting).toBe('stijgend');
  });
  it('leaves brands out completely, in themes, waves and ideas', () => {
    const signals = buildSocialSignals(report(), config);
    expect(signals.themas.map((t) => t.thema)).not.toContain('merken' as never);
    expect(signals.golven.map((g) => g.paginas).flat()).not.toContain('/merken');
    const brands = config.clusters.flatMap((c) => c.groepen.flatMap((g) => g.termen)).flatMap((t) => (t.merk ? [t.merk.toLowerCase()] : []));
    const text = JSON.stringify(signals).toLowerCase();
    for (const b of brands) expect(text).not.toContain(b);
  });
  it('proposes ideas only from our own keyword list, never from a raw related query', () => {
    const base = report();
    const r: MarktRapport = {
      ...base,
      signalen: [
        { code: 'geen-landingspagina', cluster: 'onbekend', term: 'rare zoekopdracht 95', titel: 't', feiten: [], interpretatie: 'i', betrouwbaarheid: 'hoog' },
        { code: 'geen-landingspagina', cluster: 'algemeen', term: 'hockeystick tweedehands', titel: 't', feiten: [], interpretatie: 'i', betrouwbaarheid: 'middel' },
        { code: 'geen-landingspagina', cluster: 'algemeen', term: 'hockeystick gewicht', titel: 't', feiten: [], interpretatie: 'i', betrouwbaarheid: 'laag' },
      ],
    };
    const ideeen = buildSocialSignals(r, config).ideeen;
    expect(ideeen.map((i) => i.onderwerp)).toEqual(['hockeystick tweedehands']);
  });
  it('is the same file for the same report (no commit without a change)', () => {
    expect(JSON.stringify(buildSocialSignals(report(), config))).toBe(JSON.stringify(buildSocialSignals(report(), config)));
  });
});

describe('plannerHints', () => {
  const signals = () => buildSocialSignals(report(), config);
  const live = ['/zaalsticks', '/stickwijzer', '/kennis/hockeystick-lengte-tabel'];
  it('prefers only live pages of rising themes, with the reason', () => {
    const h = plannerHints(signals(), '2026-12-10', live);
    if (!h.geldig) throw new Error(h.reden);
    expect(h.voorkeurThemas).toContain('zaal');
    expect(h.voorkeurThemas).not.toContain('veld');
    expect(h.voorkeurPaginas.every((p) => live.includes(p.pagina))).toBe(true);
    expect(h.voorkeurPaginas.find((p) => p.pagina === '/zaalsticks')?.reden).toMatch(/stijgt/);
    expect(h.regels.join(' ')).toMatch(/nooit tekst in een post/);
  });
  it('ignores an expired, missing or malformed file and says why', () => {
    const s = signals();
    const late = new Date(Date.parse(`${s.geldigTot}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    expect(plannerHints(s, late, live)).toMatchObject({ geldig: false });
    expect(plannerHints(s, s.geldigTot, live)).toMatchObject({ geldig: true });
    expect(plannerHints(null, '2026-12-10', live)).toMatchObject({ geldig: false });
    expect(plannerHints({ ...s, themas: [{ thema: 'merken' }] }, '2026-12-10', live)).toMatchObject({ geldig: false });
    expect(VALID_DAYS).toBe(45);
  });
  it('lists a wave while its preparation window runs or opens within six weeks, with live pages only', () => {
    const s: SocialSignals = { ...signals(), golven: [{ thema: 'advies', maand: '2027-03', voorbereidenVanaf: '2027-01-04', voorbereidenTot: '2027-02-01', paginas: ['/stickwijzer', '/kennis/bestaat-niet'] }], geldigTot: '2027-01-31' };
    const soon = plannerHints(s, '2026-12-13', live);
    if (!soon.geldig) throw new Error(soon.reden);
    expect(soon.voorbereiding).toEqual([{ thema: 'advies', maand: '2027-03', voorbereidenVanaf: '2027-01-04', voorbereidenTot: '2027-02-01', nu: false, paginas: ['/stickwijzer'] }]);
    const far = plannerHints(s, '2026-11-01', live);
    expect(far.geldig && far.voorbereiding).toEqual([]);
    const running = plannerHints(s, '2027-01-10', live);
    expect(running.geldig && running.voorbereiding[0]?.nu).toBe(true);
  });
});
