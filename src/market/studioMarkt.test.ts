import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { studioRegistry } from '@/kpi/studioRegistry';
import { configFingerprint, KeywordConfig, requestGroups } from './config';
import { buildReport, type MarktRapport } from './report';
import { emptyState, recordRun, type Dataset, type RunRecord } from './state';
import { group, monthly, seasonal } from './testData';

/** markt.js and the review library, loaded the way the page loads them. Every figure here is made up (DEMO, no market data). */
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const config = KeywordConfig.parse(JSON.parse(readFileSync('data/markt-trends/zoekwoorden.json', 'utf8')));
const run: RunRecord = { start: 'a', eind: '2026-12-05T07:00:00.000Z', aanleiding: 'schema', provider: 'serpapi', analyseMaand: '2026-11', aanvragen: 23, budgetOverNa: 177, groepen: { gevraagd: 15, binnen: 15 }, gerelateerd: { gevraagd: 8, binnen: 8 }, fouten: [], status: 'geslaagd', configVersie: 'v', analyseVersie: 'markt-v1' };
const ds = (): Dataset => ({
  analyseMaand: '2026-11', configVersie: configFingerprint(config),
  groepen: requestGroups(config).map((g, gi) => group(g.id, Object.fromEntries(g.termen.map((t, ti) => [t, monthly('2021-12', 60, (i, m) => seasonal(m, 40 + ((gi + ti) % 3) * 8, 25) * (i >= 48 ? 1.2 : 1))])))),
  gerelateerd: [{ term: 'hockeystick', opgehaald: 'x', bron: 'serpapi', top: [], stijgend: [{ query: 'hockeystick carbon 95', waarde: 4000, doorbraak: true }] }],
});
const report = (over: Partial<Parameters<typeof buildReport>[0]> = {}): MarktRapport => buildReport({ config, dataset: ds(), state: recordRun(emptyState(), run, '2026-12', ds()), run, today: '2026-12-05', now: '2026-12-05T07:00:00.000Z', providerName: 'SerpApi', providerOver: 227, own: null, warnings: [], ...over });

function load() {
  const win: Json = { JhsRegistry: studioRegistry() };
  new Function('window', readFileSync('social/studio/kpi.js', 'utf8'))(win);
  new Function('window', readFileSync('social/studio/kpi-overview.js', 'utf8'))(win);
  new Function('window', readFileSync('social/studio/kpi-review.js', 'utf8'))(win);
  new Function('window', readFileSync('social/studio/markt.js', 'utf8'))(win);
  return { M: win.JhsMarkt as { read(c: Json): Json; section(c: Json): string; compact(c: Json): string }, R: win.JhsReview as Json, O: win.JhsOverview as Json };
}
const { M, R } = load();

describe('Markt & Trends in the tab SEO', () => {
  it('draws every part the owner asked for', () => {
    const html = M.section({ markt: { ok: true, value: report() } });
    for (const part of ['Samenvatting van de markt', 'Advies deze maand', 'Ontwikkeling per productcategorie', 'Maand- en jaarvergelijking', 'Historische zoektrends', 'Seizoenskalender', 'Verwachting komende 90 dagen', 'Snel stijgende zoekwoorden', 'Nieuwe zoekwoordkansen', 'Markt tegenover onze eigen SEO-prestaties', 'content- en assortimentskansen', 'Datakwaliteit en betrouwbaarheid', 'API-gebruik en kosten', 'Status van de laatste automatische update']) expect(html, part).toContain(part);
    expect(html).toContain('Feiten (uit de gegevens)');
    expect(html).toContain('Hypotheses (nog te toetsen)');
    expect(html).toContain('geen zoekvolume');
    expect(html).toContain('hockeystick carbon 95');
  });
  it('says what happens when there is no report, a failed part, or a failed run', () => {
    expect(M.section({})).toContain('Nog geen Markt');
    expect(M.section({ markt: { ok: false, reden: 'Markt & Trends: het bestand kon niet worden geopend.' } })).toContain('kon niet worden geopend');
    const failed = report({ run: { ...run, status: 'mislukt', fouten: ['Groep x: SerpApi gaf HTTP 500.'] }, warnings: ['De ophaalrun mislukte.'] });
    const html = M.section({ markt: { ok: true, value: failed } });
    expect(html).toContain('De laatste run is mislukt');
    expect(html).toContain('laatste geldige dataset');
  });
  it('escapes every text of the report: nothing from it is ever markup', () => {
    const r = report();
    const evil = '<img src=x onerror=alert(1)>"\'&';
    r.samenvatting.feiten = [evil];
    r.voorstellen = [{ query: evil, bron: evil, soort: 'stijgend', waarde: 1, doorbraak: false, cluster: null }];
    r.advies = { acties: [{ ...(report().advies.acties[0] ?? { prioriteit: 1, titel: 't', aanleiding: 'a', gegevens: [], interpretatie: 'i', actie: 'a', verwachteImpact: 'v', inspanning: 'klein', betrouwbaarheid: 'laag', succesindicator: 's', kpiId: 'SEO-02', evaluatieDatum: '2027-01-01', categorie: 'SEO/GEO', doel: 1, cluster: 'a' }), titel: evil }], nietsWijzigen: null };
    r.run.waarschuwingen = [evil];
    const html = M.section({ markt: { ok: true, value: r } }) + M.compact({ markt: { ok: true, value: r } });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
  it('shows "niets wijzigen" with its reason when there is no action', () => {
    const r = report();
    r.advies = { acties: [], nietsWijzigen: 'Geen afwijking. Advies: niets wijzigen.' };
    expect(M.section({ markt: { ok: true, value: r } })).toContain('Niets wijzigen.');
  });
  it('marks unreadable comparisons as "onvoldoende data" and never as a trend', () => {
    const r = report();
    r.clusters[0] = { ...(r.clusters[0] as MarktRapport['clusters'][number]), maand: { verhouding: null, richting: 'onbekend', betrouwbaarheid: 'onvoldoende data', termen: 0 } };
    const html = M.section({ markt: { ok: true, value: r } });
    expect(html).toContain('onvoldoende data');
  });
  it('draws a short summary in KPI Overzicht with the usage and the first proposal', () => {
    const html = M.compact({ markt: { ok: true, value: report() } });
    expect(html).toContain('Markt &amp; Trends');
    expect(html).toContain('23 van 200 API-aanvragen');
    expect(html).toContain('href="#seo"');
  });
  it('has no calculation of its own, no network, no storage and no eval', () => {
    const src = readFileSync('social/studio/markt.js', 'utf8');
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|localStorage|sessionStorage|eval\(|new Function|crypto\.subtle|\.set\(|innerHTML\s*=\s*[^;]*location/);
  });
});

describe('wired into the studio without a new main tab', () => {
  const studio = readFileSync('social/studio/index.html', 'utf8');
  it('adds containers inside SEO and KPI, one script, and no new tab', () => {
    expect(studio).toContain('id="markt-body"');
    expect(studio).toContain('id="kp-markt"');
    expect(studio.indexOf('src="markt.js"')).toBeGreaterThan(studio.indexOf('src="kpi-review-tab.js"'));
    expect(studio).not.toContain('data-view="markt"');
    expect(studio.indexOf('id="markt-body"')).toBeGreaterThan(studio.indexOf('id="view-seo"'));
    expect(studio.indexOf('id="markt-body"')).toBeLessThan(studio.indexOf('id="view-weekrapport"'));
    expect(studio.indexOf('id="kp-markt"')).toBeGreaterThan(studio.indexOf('id="view-kpi"'));
    expect(studio.indexOf('id="kp-markt"')).toBeLessThan(studio.indexOf('id="view-verkoop"'));
  });
  it('is part of the publication list of the studio', () => {
    expect(readFileSync('social/studio/README.md', 'utf8')).toContain('"markt.js": "social/studio/markt.js"');
  });
});

describe('inside the existing management review (no second review)', () => {
  const baseInput = () => ({ now: '2026-12-13T09:00:00Z', type: 'maand', periodLabel: 'Vorige maand', today: '2026-12-13', rows: [], targetFor: () => null, zoek: { z: null, toont: false }, pagina: null, analyses: [], nietVrijgegeven: [], kwaliteit: null, reviews: [], actions: [] });
  it('adds Markt & Trends to the one analysis package', () => {
    const packet = R.buildPacket({ ...baseInput(), markt: report() }) as Json;
    expect(packet.marktEnTrends.beschikbaar).toBe(true);
    expect(packet.marktEnTrends.soortGegevens).toMatch(/Geen zoekvolume/);
    expect(packet.marktEnTrends.clusters).toHaveLength(6);
    expect(packet.marktEnTrends.regelgebaseerdAdvies).toBeTruthy();
    expect(packet.marktEnTrends.datakwaliteit.leesbaar).toBeGreaterThan(0);
    expect(packet.pakketVersie).toBe(1);
    expect(Object.keys(packet)).toContain('kpis');
  });
  it('keeps old packages working: without a report the part says so', () => {
    const packet = R.buildPacket(baseInput()) as Json;
    expect(packet.marktEnTrends).toMatchObject({ beschikbaar: false });
    expect(packet.kpis).toEqual([]);
  });
  it('contains no secret, key, user id, e-mail address or opaque string', () => {
    const text = JSON.stringify(R.buildPacket({ ...baseInput(), markt: report() }), null, 1);
    expect(R.scanForLeaks(text)).toEqual([]);
    expect(text).not.toMatch(/SERPAPI|api_key|VERKOOP_SLEUTEL/);
  });
  it('tells ChatGPT to combine, to name the confidence, and to keep three actions over all sources', () => {
    expect(R.MANAGEMENT_PROMPT).toContain('marktEnTrends');
    expect(R.MANAGEMENT_PROMPT).toContain('hoogstens drie acties');
    expect(R.MANAGEMENT_PROMPT).toContain('niets te wijzigen');
    expect(R.MANAGEMENT_PROMPT).toContain('niet een tweede');
  });
  it('leaves the review schema, import and validation gate as they were', () => {
    const example = JSON.stringify(R.EXAMPLE_REVIEW);
    const ctx = { kpiIds: Object.keys(studioRegistry().kpis), knownActionIds: [], existingReviewIds: [], today: '2027-01-20' };
    expect((R.validateReview(example, ctx) as Json).ok).toBe(true);
    expect(R.SCHEMA_VERSION).toBe(1);
    // A market field in a review is still refused: the report never travels back through the import.
    const withMarket = JSON.stringify({ ...R.EXAMPLE_REVIEW, marktEnTrends: {} });
    expect((R.validateReview(withMarket, ctx) as Json).ok).toBe(false);
  });
  it('the page passes the report to the package only when it was read', () => {
    const tab = readFileSync('social/studio/kpi-review-tab.js', 'utf8');
    expect(tab).toContain('f.c.markt.ok ? f.c.markt.value : null');
  });
});
