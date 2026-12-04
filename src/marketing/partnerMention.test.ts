import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RETAILERS } from '@/lib/retailers';

// The fixed social disclosure must name every partner shop and stay identical everywhere.
describe('social partner disclosure', () => {
  const { partnerlinkZin } = JSON.parse(readFileSync('marketing/sites/jouwhockeystick.json', 'utf8')) as {
    partnerlinkZin: string;
  };

  it('names every partner shop', () => {
    for (const { label } of Object.values(RETAILERS)) expect(partnerlinkZin).toContain(label);
  });

  it('matches the sentence in the Instagram instructions', () => {
    expect(readFileSync('docs/instagram.md', 'utf8')).toContain(partnerlinkZin);
  });
});
