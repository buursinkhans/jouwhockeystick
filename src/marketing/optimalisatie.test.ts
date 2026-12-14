import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkOptimalisatie } from './optimalisatie';

const sha = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

/** Builds a file in the exact format of marketing-motor's kennis:export. Fictional test data only. */
function build(lines: string[], count = lines.length): string {
  const body = [
    '<!-- GEGENEREERD door marketing-motor (npm run kennis:export). Niet met de hand bewerken. -->',
    '# Optimalisatie-instructies',
    '',
    `Alleen instructies die de eigenaar heeft vrijgegeven. Aantal: ${count}.`,
    '',
    ...lines.map((l) => `- ${l} <!-- h:${sha(l).slice(0, 16)} -->`),
  ].join('\n');
  return `${body}\n<!-- export-sha256:${sha(`${body}\n`)} -->\n`;
}

const rules = (file: string) => checkOptimalisatie(file).map((f) => f.rule);

describe('docs/marketing/optimalisatie.md', () => {
  it('is in order (an empty export until the owner releases an instruction)', () => {
    const file = readFileSync(new URL('../../docs/marketing/optimalisatie.md', import.meta.url), 'utf8');
    expect(checkOptimalisatie(file)).toEqual([]);
  });
});

describe('checkOptimalisatie', () => {
  it('accepts an empty export and an export with allowed lines', () => {
    expect(rules(build([]))).toEqual([]);
    expect(rules(build(['Houd een post op maximaal 80 woorden.', 'Plaats 3 tot 5 posts per week.']))).toEqual([]);
  });

  it('rejects a changed line, a changed count and a changed file', () => {
    const file = build(['Houd een post op maximaal 80 woorden.']);
    expect(rules(file.replace('maximaal 80 woorden', 'maximaal 60 woorden'))).toContain('hash-van-regel-klopt-niet');
    expect(rules(build(['Houd een post op maximaal 80 woorden.'], 2))).toContain('aantal-klopt-niet');
    expect(rules(file.replace('Aantal: 1', 'Aantal: 1 '))).toContain('hash-van-bestand-klopt-niet');
  });

  it('rejects any line that is not a fixed line or an instruction', () => {
    const file = build([]);
    const withProse = file.replace('\n<!-- export-sha256', '\nEen extra alinea met uitleg.\n<!-- export-sha256');
    expect(rules(withProse)).toContain('regel-niet-toegestaan');
    expect(rules('')).toContain('voetregel-ontbreekt');
  });

  it('rejects a result figure, a private id, a key and personal data', () => {
    expect(rules(build(['Dit gaf 12% meer bereik.']))).toContain('bedrag-of-percentage');
    expect(rules(build(['Er kwamen 340 volgers bij.']))).toContain('getal-zonder-toegestane-eenheid');
    expect(rules(build(['Zie K-test-een voor de reden.']))).toContain('prive-kennisid');
    expect(rules(build([`Gebruik ghp_${'a'.repeat(36)} hiervoor.`]))).toContain('sleutel');
    expect(rules(build(['Mail iemand@voorbeeld.nl voor de uitleg.']))).toContain('persoon-email');
  });

  it('does not repeat the text in a finding', () => {
    const findings = checkOptimalisatie(build(['Mail iemand@voorbeeld.nl voor de uitleg.']));
    expect(JSON.stringify(findings)).not.toContain('voorbeeld');
  });
});
