import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkOptimalisatie } from './optimalisatie';

const sha = (t: string) => createHash('sha256').update(t, 'utf8').digest('hex');

const TAG = '[jouwhockeystick | instagram, tiktok | video, beeld]';

/** Builds a file in the exact format of marketing-motor's kennis:export: a scope tag in front of each line. Fictional test data only. */
function build(texts: string[], count = texts.length): string {
  const lines = texts.map((t) => (t.startsWith('[') ? t : `${TAG} ${t}`));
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

  it('requires the scope tag in front of every instruction', () => {
    expect(rules(build(['[alle merken | alle kanalen | alle formaten] Houd een post op maximaal 80 woorden.']))).toEqual([]);
    expect(rules(build(['[jouwhockeystick | website | artikel] Plaats 3 tot 5 posts per week.']))).toEqual([]);
    // Without a tag: write the line itself, so build() does not add one.
    const plain = build([]).replace('Aantal: 0.', 'Aantal: 1.');
    const line = 'Houd een post op maximaal 80 woorden.';
    const body = `${plain.slice(0, plain.lastIndexOf('<!-- export-sha256'))}- ${line} <!-- h:${sha(line).slice(0, 16)} -->\n`;
    expect(rules(`${body}<!-- export-sha256:${sha(body)} -->\n`)).toContain('scope-ontbreekt');
  });

  it('rejects an invalid scope: unknown value, all combined with a named one, a double value', () => {
    for (const tag of [
      '[jouwhockeystick | onbekend | video]',
      '[jouwhockeystick | alle kanalen, instagram | video]',
      '[jouwhockeystick | instagram, instagram | video]',
      '[jouwhockeystick | instagram | alle formaten, video]',
      '[onbekend merk | instagram | video]',
    ]) {
      expect(rules(build([`${tag} Houd een post kort.`])), tag).toContain('scope-ongeldig');
    }
  });

  it('keeps the instructions of other concepts out of this public repository', () => {
    expect(rules(build(['[heldernalaten | alle kanalen | alle formaten] Houd een post kort.']))).toContain('scope-ander-merk');
  });

  it('accepts the 4P term but not a result that looks like it', () => {
    expect(rules(build(['Benoem de functie binnen het 4P-ritme.']))).toEqual([]);
    expect(rules(build(['Het 4P3 ritme gaf 5000 weergaven.']))).toContain('getal-zonder-toegestane-eenheid');
  });

  it('does not repeat the text in a finding', () => {
    const findings = checkOptimalisatie(build(['Mail iemand@voorbeeld.nl voor de uitleg.']));
    expect(JSON.stringify(findings)).not.toContain('voorbeeld');
  });
});
