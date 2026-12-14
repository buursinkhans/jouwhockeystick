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

  it('lets the Social-planner select, fill the Learning Gate and check it, with commands that exist', () => {
    const planner = read('docs/marketing/social-planner.md');
    const script = read('scripts/marketing-research.ts');
    for (const cmd of ['selecteer', 'toepassing']) {
      expect(planner).toContain(`marketing:research -- ${cmd}`);
      expect(script).toContain(`cmd === '${cmd}'`);
    }
    expect(planner).toContain('LEARNING GATE');
    // The planner never marks an item as checked in the render, and adds no permanent rules.
    expect(planner).toMatch(/nooit op `gecontroleerd`/);
    expect(planner).toMatch(/nooit zelf een permanente regel/);
  });

  it('keeps the Content-agent free of npm commands and reading only the public export', () => {
    const agent = read('docs/content-agent.md');
    expect(agent).toContain('docs/marketing/optimalisatie.md');
    expect(agent).toMatch(/Zelf geen npm-commando's/);
  });
});
