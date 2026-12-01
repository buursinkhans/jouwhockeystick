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

  it('has two buttons side by side (main and quick route), the "how it works" link right under them, and keeps all three links', () => {
    expect(html.match(/href="\/stickwijzer"/g)?.length).toBeGreaterThanOrEqual(1);
    expect(html).toContain('href="/stickwijzer?snel"');
    expect(html).toContain('href="/methodiek"');
    expect(text).toContain('Start de stickwijzer');
    expect(text).toContain('Snel advies in 2 stappen');
    expect(text).not.toContain('Of kies snel advies');
    expect(html.indexOf('Start de stickwijzer')).toBeLessThan(html.indexOf('Snel advies in 2 stappen'));
    expect(html.indexOf('Snel advies in 2 stappen')).toBeLessThan(html.indexOf('Zo werkt ons advies'));
    expect(html.indexOf('Zo werkt ons advies')).toBeLessThan(html.indexOf('Zo vergelijken we prijzen'));
  });

  it('no longer has the fee sentence in the hero, and no example chips under the photo', () => {
    expect(text).not.toContain('Winkelvergoedingen tellen niet mee');
    expect(text).toContain('Zo werkt ons advies');
    expect(text).not.toContain('Bron bij elk gegeven');
    for (const chip of ['Juiste stick', 'Past bij het niveau', 'Binnen budget']) expect(text).not.toContain(chip);
  });
});
