import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Hero } from './Hero';

// The photos use next/image with static imports, which the test setup cannot size.
vi.mock('./HeroPhotos', () => ({ HeroPhotos: () => createElement('div', null, 'foto') }));

const html = renderToStaticMarkup(createElement(Hero));
const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

describe('Hero (UX review, decision log 2026-12-01)', () => {
  it('has one H1 and keeps the search words length, experience and budget in the lead', () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(text).toContain('Vind de hockeystick die bij jou past');
    expect(text).toContain('Beantwoord een paar vragen over lengte, ervaring en budget.');
    expect(text).toContain('eerlijk waar je op inlevert');
  });

  it('keeps the line about the partner shops with their count', () => {
    expect(text).toMatch(/Per stick zie je bij welke van onze \d+ partnerwinkels hij te koop is, met de prijs incl\. verzending\./);
  });

  it('has one button, the quick route as a text link under it, and keeps all three links', () => {
    expect(html.match(/href="\/stickwijzer"/g)?.length).toBeGreaterThanOrEqual(1);
    expect(html).toContain('href="/stickwijzer?snel"');
    expect(html).toContain('href="/methodiek"');
    expect(text).toContain('Start de stickwijzer');
    expect(text).toContain('Of kies snel advies in 2 stappen');
    expect(html.indexOf('Start de stickwijzer')).toBeLessThan(html.indexOf('Of kies snel advies in 2 stappen'));
  });

  it('shows one trust line and no example chips under the photo', () => {
    expect(text).toContain('Winkelvergoedingen tellen niet mee in het advies. Zo werkt ons advies');
    expect(text).not.toContain('Bron bij elk gegeven');
    for (const chip of ['Juiste stick', 'Past bij het niveau', 'Binnen budget']) expect(text).not.toContain(chip);
  });
});
