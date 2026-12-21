import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

// The files the routines and agents read from main.
const OPDRACHTEN = ['docs/marketing/social-planner.md', 'docs/marketing/onderzoeker.md', 'docs/marketing/weekrapport.md', 'docs/marketing/publiceerder.md', 'docs/content-agent.md'];

describe('the routine instructions and the knowledge', () => {
  it.each(OPDRACHTEN)('%s never points to the private repository or a private id', (file) => {
    const text = read(file);
    expect(text).not.toMatch(/marketing-motor/i);
    expect(text).not.toMatch(/kennis\/items|kennis\/export/);
    expect(text).not.toMatch(/\bK-[a-z]{2,4}-[a-z]-\d{3}\b/);
  });

  it('only names commands that exist, in every instruction a routine reads', () => {
    const research = read('scripts/marketing-research.ts');
    const kennis = read('scripts/kennis.ts');
    const found = { research: new Set<string>(), kennis: new Set<string>() };
    for (const file of OPDRACHTEN) {
      const text = read(file);
      for (const m of text.matchAll(/marketing:research -- ([a-z]+)/g)) found.research.add(m[1]!);
      for (const m of text.matchAll(/run --silent kennis -- ([a-z]+)/g)) found.kennis.add(m[1]!);
    }
    // The commands the integrated PRs add must stay available.
    for (const cmd of ['controle', 'vervolledig', 'paarresultaat', 'lessen', 'kpi', 'markt', 'hypothesen']) expect(found.research, cmd).toContain(cmd);
    for (const cmd of ['selecteer', 'toepassing']) expect(found.kennis, cmd).toContain(cmd);
    for (const cmd of found.research) expect(research, cmd).toContain(`cmd === '${cmd}'`);
    for (const cmd of found.kennis) expect(kennis, cmd).toContain(`cmd === '${cmd}'`);
  });

  it('tells the Social-planner to look back on stored feedback and on the Onderzoeker outcomes, without making them permanent', () => {
    const planner = read('docs/marketing/social-planner.md');
    for (const needle of ['state/feedback', 'leerpoort.operationeel', 'state.onderzoek', 'hypothesen', 'aanwijzing, geen bewijs', 'herkomst: "proef"', 'Verwijder nooit een opdracht met `feedback`']) expect(planner, needle).toContain(needle);
    expect(planner).toContain('geen permanente regel');
    // The Onderzoeker feeds the loop: results carry their item, the outcomes go into the state, the Weekrapport reports them.
    const onderzoeker = read('docs/marketing/onderzoeker.md');
    for (const needle of ['item: "<collectie>/<doc_id>"', 'marketing:research -- hypothesen', 'hypothesen: [{item']) expect(onderzoeker, needle).toContain(needle);
    expect(read('docs/marketing/weekrapport.md')).toContain('state.onderzoek.hypothesen');
  });

  it('checks the packages before the first marketing:research in every routine that uses it', () => {
    for (const file of ['docs/marketing/social-planner.md', 'docs/marketing/onderzoeker.md', 'docs/marketing/weekrapport.md']) {
      const text = read(file);
      const check = text.indexOf('Pakkettencontrole');
      const first = text.indexOf('marketing:research');
      expect(check, file).toBeGreaterThan(-1);
      expect(first, file).toBeGreaterThan(-1);
      expect(check, file).toBeLessThan(first);
    }
  });

  it('lets the Social-planner fill the Learning Gate and check it, never marking it as checked', () => {
    const planner = read('docs/marketing/social-planner.md');
    expect(planner).toContain('LEARNING GATE');
    expect(planner).toMatch(/nooit op `gecontroleerd`/);
    expect(planner).toMatch(/nooit zelf een permanente regel/);
    expect(planner).toContain('kennis -- toepassing /tmp/item.json');
  });

  it('holds new items at the Publiceerder and records the owner\'s check', () => {
    const publiceerder = read('docs/marketing/publiceerder.md');
    expect(publiceerder).toContain('STAP 1b');
    expect(publiceerder).toMatch(/kennis -- toepassing \/tmp\/doc\.json .* auto publicatie/);
    expect(publiceerder.indexOf('STAP 1b')).toBeLessThan(publiceerder.indexOf('STAP 2 — Beelden'));
    expect(read('docs/marketing/toepassing.md')).toContain('leerpoortControle');
  });

  it('keeps the Content-agent free of npm commands and reading only the public export', () => {
    const agent = read('docs/content-agent.md');
    expect(agent).toContain('docs/marketing/optimalisatie.md');
    expect(agent).toMatch(/Zelf geen npm-commando's/);
  });
});
