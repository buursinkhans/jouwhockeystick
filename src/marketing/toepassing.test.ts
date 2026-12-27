import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { blocking, controleer, exitCodeVoor, exportHash, formaatVan, inhoudsHash, isBeschermd, isNieuw, laadInstructies, leesLeerpoort, parseExport, resolve, selecteer, type Instructie } from './toepassing';

const require = createRequire(import.meta.url);
const file = readFileSync(new URL('../../docs/marketing/optimalisatie.md', import.meta.url), 'utf8');
const alleInstructies = parseExport(file);

const H = { alle: '13cbf28e1531fee3', data: 'c8804f730ff1432e', beeld: 'df0e009d228a8f42', tabel: 'a83c8079251065dd' };
/** The first four instructions (2026-12-14): the gate tests below are written against these. */
const instructies = alleInstructies.filter((i) => Object.values(H).includes(i.h));

describe('selecteer', () => {
  it('reads the instructions of the real export: the first four, the nine video quality standards of 2026-12-22 and the trial of 2026-12-24', () => {
    expect(alleInstructies).toHaveLength(14);
    expect(alleInstructies.slice(0, 0).concat(instructies).map((i) => i.h).sort()).toEqual(Object.values(H).sort());
  });

  it('selects the nine video quality standards where they apply, and nothing for the website or an article', () => {
    const pick = (kanaal: string, formaat: string, merk = 'jouwhockeystick') => selecteer(alleInstructies, { merk, kanaal, formaat });
    // Instagram video of this brand: the four first instructions, five generic standards and four brand standards.
    // Instagram adds the four-week trial of question forms (social channels only, not Pinterest).
    expect(pick('instagram', 'video')).toHaveLength(14);
    expect(pick('pinterest', 'beeld')).toHaveLength(13);
    // Another brand only gets the five generic standards next to the first generic instruction.
    expect(pick('instagram', 'video', 'heldernalaten')).toHaveLength(6);
    // They are for pictures and video only; the brand standards skip the website.
    expect(pick('website', 'artikel').map((i) => i.h)).toEqual([H.alle, H.data, H.tabel]);
    expect(pick('website', 'video')).toHaveLength(4 - 1 + 5);
  });

  it('selects by brand, channel and format', () => {
    const h = (kanaal: string, formaat: string, merk = 'jouwhockeystick') => selecteer(instructies, { merk, kanaal, formaat }).map((i) => i.h);
    expect(h('instagram', 'video')).toEqual([H.alle, H.data, H.beeld, H.tabel]);
    expect(h('website', 'video')).toEqual([H.alle, H.data, H.tabel]);
    expect(h('website', 'artikel')).toEqual([H.alle, H.data, H.tabel]);
    expect(h('instagram', 'artikel')).toEqual([H.alle, H.data, H.tabel]);
    expect(h('tiktok', 'beeld')).toEqual([H.alle, H.data, H.beeld, H.tabel]);
    // Another brand only gets what applies to all brands.
    expect(h('instagram', 'video', 'heldernalaten')).toEqual([H.alle]);
  });

  it('maps a studio form to a format', () => {
    expect(['carrousel', 'beeld', 'reel', 'short', 'artikel', 'iets'].map(formaatVan)).toEqual(['beeld', 'beeld', 'video', 'video', 'artikel', null]);
  });
});

describe('resolve', () => {
  const item = { onderschrift: 'tekst', slides: [{ kop: 'a' }, { kop: 'b', punten: ['x'] }] };
  it('reads paths', () => {
    expect(resolve(item, 'onderschrift')).toBe('tekst');
    expect(resolve(item, 'slides[1].kop')).toBe('b');
    expect(resolve(item, 'slides[5].kop')).toBeUndefined();
    expect(resolve(item, '')).toBeUndefined();
  });
});

describe('controleer (Learning Gate)', () => {
  const base = {
    titel: 'Meer carbon in de zaal?',
    onderschrift: 'Meer carbon in een zaalstick levert vaak weinig op. Bekijk de zaalsticks.',
    scenes: [{ soort: 'opening', kop: 'Meer carbon? In de zaal niet per se' }, { soort: 'tabel', kop: 'Zaal: wat telt', rijen: [['Slaan', 'Mag niet']] }, { soort: 'slot', knop: 'Bekijk de zaalsticks' }],
  };
  const gate = (toegepast: unknown[], extra: Record<string, unknown> = {}) => ({
    klantdoel: 'Ouder wil weten of meer carbon in een zaalstick zin heeft',
    zakelijkDoel: 'Bezoek aan de kennispagina over de zaalstick',
    functie4P: 'push',
    kernboodschap: 'In de zaal levert meer carbon weinig op',
    vervolgstap: 'Bekijk de zaalsticks',
    behouden: [{ wat: 'De bronpagina als enige feitenbron', bron: 'document:bronpagina' }],
    toegepast,
    meting: { kpi: 'Bezoeken via de campagne', moment: 'na 7 dagen' },
    ...extra,
  });
  const entry = (h: string, o: Record<string, unknown> = {}): Record<string, unknown> => ({ h, status: 'toegepast', hoe: `Concreet verwerkt in deze uiting voor ${h.slice(0, 4)}`, waar: ['scenes[0].kop'], ...o });
  const all = (o: Record<string, unknown> = {}): Record<string, unknown>[] => [entry(H.alle, { waar: ['scenes[0]'] }), { h: H.data, status: 'toegepast', nvt: 'De uiting bevat geen cijfers of effectclaim', waar: [] }, entry(H.beeld, { waar: ['scenes[2].knop'], hoe: 'Eén knop in het slot, de tweede oproep is vervallen' }), entry(H.tabel, { waar: ['scenes[1]'], hoe: 'Tabelscene met drie bronfeiten uit de kennispagina' })].map((e) => ({ ...e, ...o }));
  const opts: { kanalen: string[]; formaat: string } = { kanalen: ['instagram', 'tiktok'], formaat: 'video' };
  const rules = (item: Record<string, unknown>, o = opts, i: readonly Instructie[] = instructies) => controleer(item, i, o).findings.map((f) => f.rule);

  it('does not block an item without a Learning Gate', () => {
    const r = controleer(base, instructies, { ...opts, fase: 'publicatie' });
    expect(r.geenLeerpoort).toBe(true);
    expect(r.findings).toEqual([]);
    expect(r.geselecteerd.map((g) => g.kanaal)).toEqual(['instagram', 'tiktok']);
  });

  it('accepts a complete gate at approval', () => {
    const r = controleer({ ...base, leerpoort: gate(all()) }, instructies, { ...opts, fase: 'goedkeuring' });
    expect(r.findings).toEqual([]);
  });

  it('asks for an instruction that applies but is not in the gate', () => {
    const item = { ...base, leerpoort: gate(all().slice(0, 3)) };
    expect(rules(item)).toContain('instructie-niet-verwerkt');
    expect(controleer(item, instructies, { ...opts, fase: 'goedkeuring' }).findings.find((f) => f.rule === 'instructie-niet-verwerkt')?.level).toBe('P0');
    expect(controleer(item, instructies, opts).findings.find((f) => f.rule === 'instructie-niet-verwerkt')?.level).toBe('P1');
  });

  it('checks every channel an item goes to, also when an entry names only some of them', () => {
    const only = all().map((e) => (e.h === H.beeld ? { ...e, kanalen: ['instagram'] } : e));
    const found = controleer({ ...base, leerpoort: gate(only) }, instructies, opts).findings.filter((f) => f.rule === 'instructie-niet-verwerkt');
    expect(found.map((f) => f.detail)).toEqual([expect.stringContaining('tiktok')]);
  });

  it('refuses a reference to a field that is not there or is empty', () => {
    const bad = all().map((e) => (e.h === H.tabel ? { ...e, waar: ['scenes[9]'] } : e));
    expect(rules({ ...base, leerpoort: gate(bad) })).toContain('verwijzing-ongeldig');
    const empty = all().map((e) => (e.h === H.tabel ? { ...e, waar: ['scenes[2].tekst'] } : e));
    expect(rules({ ...base, leerpoort: gate(empty) })).toContain('verwijzing-ongeldig');
  });

  it('refuses a made-up instruction id', () => {
    expect(rules({ ...base, leerpoort: gate([...all(), entry('0123456789abcdef')]) })).toContain('instructie-onbekend');
  });

  it('keeps the three stages apart: planned, applied, checked in the render', () => {
    const planned = all().map((e) => (e.nvt ? e : { ...e, status: 'voorgenomen' }));
    const item = { ...base, leerpoort: gate(planned) };
    expect(rules(item)).toEqual([]);
    expect(controleer(item, instructies, { ...opts, fase: 'goedkeuring' }).findings.map((f) => f.rule)).toContain('nog-niet-toegepast');
    const applied = { ...base, leerpoort: gate(all()) };
    expect(controleer(applied, instructies, { ...opts, fase: 'publicatie' }).findings.map((f) => f.rule)).toContain('nog-niet-gecontroleerd');
    const checked = all().map((e) => (e.nvt ? e : { ...e, status: 'gecontroleerd', gecontroleerd: { door: 'mens', op: '2026-12-15' } }));
    expect(controleer({ ...base, leerpoort: gate(checked) }, instructies, { ...opts, fase: 'publicatie' }).findings).toEqual([]);
    const noWho = all().map((e) => (e.nvt ? e : { ...e, status: 'gecontroleerd' }));
    expect(rules({ ...base, leerpoort: gate(noWho) })).toContain('controle-ontbreekt');
  });

  it('is not fooled by ticking: the same explanation everywhere, or the instruction pasted back', () => {
    const same = all().map((e) => (e.nvt ? e : { ...e, hoe: 'Verwerkt in de uiting zoals gevraagd in de instructie' }));
    expect(rules({ ...base, leerpoort: gate(same) })).toContain('dezelfde-toelichting');
    const paste = all().map((e) => (e.h === H.beeld ? { ...e, hoe: instructies.find((i) => i.h === H.beeld)!.tekst } : e));
    expect(rules({ ...base, leerpoort: gate(paste) })).toContain('hoe-herhaalt-instructie');
    const lazy = all().map((e) => ({ ...e, nvt: 'Past niet bij deze uiting, zie boven', waar: [] }));
    expect(rules({ ...base, leerpoort: gate(lazy) })).toContain('veel-nvt');
  });

  it('checks the single main action', () => {
    const item = { ...base, cta: 'Bekijk de zaalsticks op de site', leerpoort: gate(all()) };
    expect(rules(item)).toContain('meerdere-hoofdacties');
    expect(rules({ ...base, cta: 'Bekijk de zaalsticks', leerpoort: gate(all()) })).not.toContain('meerdere-hoofdacties');
  });

  it('allows figures with a source and refuses figures without one or a result claim', () => {
    const withFigure = { ...base, onderschrift: 'Een zaalseizoen duurt 3 maanden.', leerpoort: gate(all(), { feiten: [{ tekst: 'Het zaalseizoen duurt 3 maanden', bron: 'pagina:/kennis/zaalstick-voor-kinderen' }] }) };
    expect(rules(withFigure)).not.toContain('getal-zonder-bron');
    expect(rules({ ...withFigure, leerpoort: gate(all()) })).toContain('getal-zonder-bron');
    expect(rules({ ...base, onderschrift: 'Dit levert 40% meer bereik op.', leerpoort: gate(all()) })).toContain('prestatieclaim');
  });

  it('reports missing or conflicting knowledge, and refuses an unknown part of the gate', () => {
    const none = rules({ ...base, leerpoort: gate([]) }, { kanalen: ['pinterest'], formaat: 'tekst' }, instructies.slice(2, 3));
    expect(none).toContain('signaal-ontbreekt');
    const signal = { signalen: [{ soort: 'ontbreekt', tekst: 'Geen kennis over dit kanaal en formaat' }] };
    expect(rules({ ...base, leerpoort: gate([], signal) }, { kanalen: ['pinterest'], formaat: 'tekst' }, instructies.slice(2, 3))).not.toContain('signaal-ontbreekt');
    const conflict = { signalen: [{ soort: 'tegenstrijdig', tekst: 'Twee instructies sluiten elkaar hier uit' }] };
    expect(blocking(controleer({ ...base, leerpoort: gate(all(), conflict) }, instructies, { ...opts, fase: 'goedkeuring' }).findings).map((f) => f.rule)).toContain('tegenstrijdige-kennis');
    expect(rules({ ...base, leerpoort: gate(all(), { standaard: 'nieuwe regel' }) })).toContain('leerpoort-ongeldig');
  });

  it('needs either a description of what changed or a reason why not', () => {
    const noHow = all().map((e) => (e.h === H.alle ? { h: e.h, status: 'toegepast', waar: ['scenes[0]'] } : e));
    expect(rules({ ...base, leerpoort: gate(noHow) })).toContain('leerpoort-ongeldig');
  });

  it('allows operational feedback and a hypothesis without a new permanent rule', () => {
    const extra = {
      operationeel: [{ feedback: 'De opening was te lang voor een video zonder geluid', aanpassing: 'Opening ingekort tot zes woorden', bron: 'onderzoeker:2026-w50' }],
      hypothese: { tekst: 'Een tabelscene houdt kijkers langer vast dan lopende tekst', toets: 'Gepaarde test met dezelfde weekdag en tijd, 7 dagen' },
    };
    expect(rules({ ...base, leerpoort: gate(all(), extra) })).toEqual([]);
  });
});

describe('new items versus older items', () => {
  const hash = exportHash(file)!;
  const item = { titel: 'Zaalstick', onderschrift: 'Meer carbon in een zaalstick levert vaak weinig op.', aangemaakt: '2026-12-20T09:00:00Z' };
  const opts = { kanalen: ['instagram'], formaat: 'beeld', nieuw: true, exportHash: hash };
  const gate = (extra: Record<string, unknown> = {}) => ({
    klantdoel: 'Ouder wil weten of meer carbon in een zaalstick zin heeft',
    zakelijkDoel: 'Bezoek aan de kennispagina over de zaalstick',
    functie4P: 'push',
    kernboodschap: 'In de zaal levert meer carbon weinig op',
    vervolgstap: 'Bekijk de zaalsticks',
    behouden: [{ wat: 'De bronpagina als enige feitenbron', bron: 'document:bronpagina' }],
    toegepast: [
      { h: H.alle, status: 'toegepast', hoe: 'Opening noemt de klantvraag en legt het jargon uit', waar: ['onderschrift'] },
      { h: H.data, status: 'toegepast', nvt: 'De uiting bevat geen cijfers of effectclaim', waar: [] },
      { h: H.beeld, status: 'toegepast', hoe: 'Eén vervolgstap in het onderschrift, geen tweede oproep', waar: ['onderschrift'] },
      { h: H.tabel, status: 'toegepast', hoe: 'Een controleerbaar feit van de bronpagina in plaats van een aanname', waar: ['onderschrift'] },
    ],
    meting: { kpi: 'Bezoeken via de campagne', moment: 'na 7 dagen' },
    kennisselectie: { status: 'gelukt', exportHash: hash, op: '2026-12-20T09:01:00Z' },
    ...extra,
  });
  const r = (i: Record<string, unknown>, fase: 'concept' | 'goedkeuring' | 'publicatie', o: Record<string, unknown> = {}) => controleer(i, instructies, { ...opts, fase, ...o });

  it('knows which items are new, and nothing is new until the owner switches it on', () => {
    expect(isNieuw(item, null)).toBe(false);
    expect(isNieuw(item, undefined)).toBe(false);
    expect(isNieuw(item, '2026-12-20')).toBe(true);
    expect(isNieuw(item, '2026-12-21')).toBe(false);
    expect(isNieuw({ titel: 'zonder datum' }, '2026-12-20')).toBe(false);
  });

  it('keeps the gate optional for an older item and requires it for a new one', () => {
    const old = controleer(item, instructies, { ...opts, nieuw: false, fase: 'publicatie' });
    expect(old.findings).toEqual([]);
    expect(old.blokkeert).toBe(false);
    const missing = r(item, 'goedkeuring');
    expect(missing.verplicht).toBe(true);
    expect(missing.blokkeert).toBe(true);
    expect(missing.findings.map((f) => f.rule)).toEqual(['leerpoort-verplicht']);
    // A reminder at concept, a stop from approval on.
    expect(r(item, 'concept').blokkeert).toBe(false);
    expect(r(item, 'concept').findings[0]?.level).toBe('P1');
  });

  it('protects an item that was approved before the switch-on when only the gate is incomplete', () => {
    const approved = { ...item, aangemaakt: '2026-12-10T09:00:00Z', metricoolAkkoord: { op: '2026-12-12T10:00:00Z', v: 2 } };
    // A valid gate that skips instructions that apply: the coverage per channel is a gate-completeness finding.
    const incomplete = { ...approved, leerpoort: gate({ toegepast: [{ h: H.alle, status: 'toegepast', hoe: 'Opening noemt de klantvraag en legt het jargon uit', waar: ['onderschrift'] }] }) };
    expect(isBeschermd(approved, '2026-12-28')).toBe(true);
    const open = controleer(incomplete, instructies, { ...opts, nieuw: false, fase: 'publicatie' });
    expect(open.blokkeert).toBe(true);
    const safe = controleer(incomplete, instructies, { ...opts, nieuw: false, beschermd: true, fase: 'publicatie' });
    expect(safe.blokkeert).toBe(false);
    expect(safe.findings.length).toBe(open.findings.length);
    expect(safe.findings.every((f) => f.level === 'P1')).toBe(true);
    expect(safe.findings.some((f) => f.detail.includes('beschermd'))).toBe(true);
  });

  it('keeps hard quality checks blocking for a protected item', () => {
    const approved = { ...item, aangemaakt: '2026-12-10T09:00:00Z', metricoolAkkoord: { op: '2026-12-12T10:00:00Z', v: 2 } };
    const claim = { ...approved, onderschrift: 'Dit levert 40% meer bereik op.', leerpoort: gate({ toegepast: [{ h: H.alle, status: 'toegepast', hoe: 'Opening noemt de klantvraag en legt het jargon uit', waar: ['onderschrift'] }] }) };
    const r1 = controleer(claim, instructies, { ...opts, nieuw: false, beschermd: true, fase: 'publicatie' });
    expect(r1.blokkeert).toBe(true);
    expect(r1.findings.some((f) => f.level === 'P0' && f.rule === 'prestatieclaim')).toBe(true);
    const unknown = { ...approved, leerpoort: gate({ toegepast: [{ h: 'deadbeefdeadbeef', status: 'toegepast', hoe: 'Opening noemt de klantvraag en legt het jargon uit', waar: ['onderschrift'] }] }) };
    const r2 = controleer(unknown, instructies, { ...opts, nieuw: false, beschermd: true, fase: 'publicatie' });
    expect(r2.blokkeert).toBe(true);
    expect(r2.findings.some((f) => f.level === 'P0' && f.rule === 'instructie-onbekend')).toBe(true);
  });

  it('protects nothing before the switch-on, nothing that is new, and nothing approved on or after the date', () => {
    const approved = { ...item, aangemaakt: '2026-12-10T09:00:00Z', metricoolAkkoord: { op: '2026-12-12T10:00:00Z', v: 2 } };
    expect(isBeschermd(approved, null)).toBe(false);
    expect(isBeschermd({ ...item, aangemaakt: '2026-12-29T09:00:00Z', metricoolAkkoord: { op: '2026-12-12T10:00:00Z' } }, '2026-12-28')).toBe(false);
    expect(isBeschermd({ ...approved, metricoolAkkoord: { op: '2026-12-28T07:00:00Z', v: 2 } }, '2026-12-28')).toBe(false);
    expect(isBeschermd({ ...approved, metricoolAkkoord: undefined }, '2026-12-28')).toBe(false);
    // A new item is never softened, whatever the flag says.
    const nieuwItem = { ...item, aangemaakt: '2026-12-29T09:00:00Z' };
    expect(controleer(nieuwItem, instructies, { ...opts, nieuw: true, beschermd: true, fase: 'goedkeuring' }).blokkeert).toBe(true);
  });

  it('never lets a missing or failed knowledge selection pass for a new item', () => {
    const noSel = { ...item, leerpoort: Object.fromEntries(Object.entries(gate()).filter(([k]) => k !== 'kennisselectie')) };
    expect(r(noSel, 'goedkeuring').findings.map((f) => f.rule)).toContain('kennisselectie-ontbreekt');
    expect(r(noSel, 'goedkeuring').blokkeert).toBe(true);
    const failed = { ...item, leerpoort: gate({ kennisselectie: { status: 'mislukt', op: '2026-12-20T09:01:00Z' } }) };
    expect(r(failed, 'concept').blokkeert).toBe(true);
    expect(r(failed, 'concept').findings.map((f) => f.rule)).toContain('kennisselectie-mislukt');
  });

  it('notices that the export changed after the selection', () => {
    const stale = { ...item, leerpoort: gate() };
    expect(r(stale, 'goedkeuring', { exportHash: 'a'.repeat(64) }).findings.map((f) => f.rule)).toContain('export-gewijzigd');
    expect(r(stale, 'goedkeuring').findings.map((f) => f.rule)).not.toContain('export-gewijzigd');
  });

  it('holds a new item at publication until the owner checked the rendered item, and again after a change', () => {
    const unchecked = { ...item, leerpoort: gate(), bijgewerkt: '2026-12-20T10:00:00Z' };
    const held = r(unchecked, 'publicatie');
    expect(held.blokkeert).toBe(true);
    expect(held.findings.map((f) => f.rule)).toContain('uiting-niet-gecontroleerd');
    const checked = { ...unchecked, leerpoortControle: { door: 'mens', op: '2026-12-20T10:00:30Z' } };
    expect(r(checked, 'publicatie').findings).toEqual([]);
    const changed = { ...checked, bijgewerkt: '2026-12-20T12:00:00Z' };
    expect(r(changed, 'publicatie').findings.map((f) => f.rule)).toContain('controle-verouderd');
    expect(r(changed, 'publicatie').blokkeert).toBe(true);
    // The approval updates the item a moment after the check; that is not a change.
    expect(r({ ...checked, bijgewerkt: '2026-12-20T10:02:00Z' }, 'publicatie').findings).toEqual([]);
  });

  it('notices a content change after approval even when the modification date did not move', () => {
    const base = { ...item, leerpoort: gate(), scenes: [{ soort: 'opening', kop: 'Low bow of mid bow?' }], bijgewerkt: '2026-12-20T10:00:00Z' };
    const checked = { ...base, leerpoortControle: { door: 'mens', op: '2026-12-20T10:00:30Z', inhoud: inhoudsHash(base) } };
    expect(r(checked, 'publicatie').findings).toEqual([]);
    const silent = { ...checked, scenes: [{ soort: 'opening', kop: 'Meer carbon is altijd beter?' }] };
    expect(r(silent, 'publicatie').findings.map((f) => f.rule)).toContain('controle-verouderd');
    expect(r(silent, 'publicatie').blokkeert).toBe(true);
    // Writing channel fields later (the planner and the Publiceerder do) is not a content change.
    const planned = { ...checked, kanalen: { reels: 'ingepland' }, metricool: { reels: { uuid: '1' } }, bijgewerkt: '2026-12-21T09:00:00Z' };
    expect(r(planned, 'publicatie').findings).toEqual([]);
  });

  it('keeps the fingerprint equal to the one the Studio writes', () => {
    const studio = require('../../social/studio/leerpoort.js') as { inhoudsHash: (i: unknown) => string; verouderd: (i: unknown) => boolean; controleVoor: (i: unknown, nu?: string) => { leerpoortControle?: { inhoud: string } } };
    const sample = { titel: 'Bow', scenes: [{ soort: 'opening', kop: 'Kop ë', nested: { b: 2, a: [1, null] } }], hashtags: ['#a'], kanalen: { x: 1 }, leerpoort: { a: 1 } };
    expect(studio.inhoudsHash(sample)).toBe(inhoudsHash(sample));
    expect(studio.inhoudsHash({ ...sample, kanalen: { y: 2 } })).toBe(inhoudsHash(sample));
    expect(studio.inhoudsHash({ ...sample, titel: 'Bow 2' })).not.toBe(inhoudsHash(sample));
    // Goedkeuren writes a check only for an item with a Learning Gate, and a later change makes it stale.
    expect(studio.controleVoor(sample, '2026-12-20T10:00:00Z')).toEqual({ leerpoortControle: { door: 'mens', op: '2026-12-20T10:00:00Z', inhoud: inhoudsHash(sample) } });
    expect(studio.controleVoor({ titel: 'zonder gate' })).toEqual({});
    const approved = { ...sample, ...studio.controleVoor(sample, '2026-12-20T10:00:00Z') };
    expect(studio.verouderd(approved)).toBe(false);
    expect(studio.verouderd({ ...approved, titel: 'Anders' })).toBe(true);
  });

  it('refuses a gate with an unknown field and reads a complete one', () => {
    expect(leesLeerpoort({ ...gate(), standaard: 'nieuwe regel' }).ok).toBe(false);
    expect(leesLeerpoort(gate()).ok).toBe(true);
    expect(leesLeerpoort('tekst').ok).toBe(false);
  });
});

describe('laadInstructies and the commands', () => {
  it('passes the real export and fails closed on a changed file', () => {
    const ok = laadInstructies(file);
    expect(ok.ok).toBe(true);
    expect(laadInstructies(file.replace('Benoem vooraf', 'Benoem later')).ok).toBe(false);
    expect(laadInstructies(null).ok).toBe(false);
    expect(laadInstructies('').ok).toBe(false);
  });

  const root = new URL('../../', import.meta.url).pathname;
  const run = (cwd: string, args: string[]) => {
    try {
      const stdout = execFileSync('node', ['--experimental-strip-types', '--no-warnings', '--import', join(root, 'scripts/ts-register.mjs'), join(root, 'scripts/kennis.ts'), ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return { code: 0, out: JSON.parse(stdout) as Record<string, unknown> };
    } catch (e) {
      const err = e as { status: number; stdout: string };
      return { code: err.status, out: JSON.parse(err.stdout) as Record<string, unknown> };
    }
  };
  const workdir = (exportText: string, vanaf: string | null) => {
    const dir = mkdtempSync(join(tmpdir(), 'kennis-'));
    mkdirSync(join(dir, 'docs/marketing'), { recursive: true });
    mkdirSync(join(dir, 'marketing/sites'), { recursive: true });
    writeFileSync(join(dir, 'docs/marketing/optimalisatie.md'), exportText);
    writeFileSync(join(dir, 'marketing/sites/jouwhockeystick.json'), JSON.stringify({ leerpoortVerplichtVanaf: vanaf }));
    return dir;
  };

  it('selects with the real export, without any installed package, and returns the selection record', () => {
    const dir = workdir(file, null);
    const r = run(dir, ['selecteer', 'instagram,website', 'video']);
    expect(r.code).toBe(0);
    expect(r.out.ok).toBe(true);
    expect((r.out.kennisselectie as { exportHash: string }).exportHash).toBe(exportHash(file));
    expect((r.out.perKanaal as { instructies: unknown[] }[]).map((p) => p.instructies.length)).toEqual([14, 8]);
  });

  it('stops with exit 4 on a changed export, and blocks a new item', () => {
    const tampered = workdir(file.replace('Benoem vooraf', 'Benoem later'), '2026-12-01');
    expect(run(tampered, ['selecteer', 'instagram', 'video']).code).toBe(4);
    const itemFile = join(tampered, 'item.json');
    writeFileSync(itemFile, JSON.stringify({ aangemaakt: '2026-12-20T09:00:00Z', titel: 'x' }));
    const blocked = run(tampered, ['toepassing', itemFile, 'instagram', 'video', 'goedkeuring']);
    expect(blocked.code).toBe(3);
    expect(blocked.out.blokkeert).toBe(true);
    // The same broken file only reports for an older item.
    const older = workdir(file.replace('Benoem vooraf', 'Benoem later'), '2027-01-01');
    writeFileSync(join(older, 'item.json'), JSON.stringify({ aangemaakt: '2026-12-20T09:00:00Z', titel: 'x' }));
    expect(run(older, ['toepassing', join(older, 'item.json'), 'instagram', 'video', 'goedkeuring']).code).toBe(4);
  });
});

describe('exit code of the gate check', () => {
  const f = (level: 'P0' | 'P1', rule: string) => ({ level, rule, detail: 'x' });
  it('stops a new item on any blocking finding', () => {
    expect(exitCodeVoor([], true)).toBe(0);
    expect(exitCodeVoor([f('P1', 'export-gewijzigd')], true)).toBe(0);
    expect(exitCodeVoor([f('P0', 'instructie-niet-verwerkt')], true)).toBe(3);
  });
  it('lets an older item carry on when only the gate is incomplete, and stops it on a hard quality check', () => {
    expect(exitCodeVoor([f('P0', 'instructie-niet-verwerkt'), f('P0', 'nog-niet-gecontroleerd')], false)).toBe(4);
    expect(exitCodeVoor([f('P0', 'instructie-niet-verwerkt'), f('P0', 'prestatieclaim')], false)).toBe(3);
    expect(exitCodeVoor([f('P0', 'controle-verouderd')], false)).toBe(3);
  });
});
