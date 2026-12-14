import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blocking, controleer, formaatVan, parseExport, resolve, selecteer, type Instructie } from './toepassing';

const file = readFileSync(new URL('../../docs/marketing/optimalisatie.md', import.meta.url), 'utf8');
const instructies = parseExport(file);

const H = { alle: '13cbf28e1531fee3', data: 'c8804f730ff1432e', beeld: 'df0e009d228a8f42', tabel: 'a83c8079251065dd' };

describe('selecteer', () => {
  it('reads the instructions of the real export', () => {
    expect(instructies.map((i) => i.h)).toEqual(Object.values(H));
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
