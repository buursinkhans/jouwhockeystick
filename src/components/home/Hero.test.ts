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
    expect(text).toContain('Vergelijk hockeysticks van verschillende merken en winkels.');
    expect(text).toContain('lengte, ervaring en budget');
    expect(text).toContain('maximaal drie sticks, met redenen en eerlijk waar je op inlevert');
  });

  it('keeps the line about the partner shops with their count', () => {
    expect(text).toMatch(/Per stick zie je bij welke van onze \d+ partnerwinkels hij te koop is, met de prijs incl\. verzending\./);
  });

  it('offers the three routes (2026-12-03): field and indoor sticks as buttons, one line of help with the stickwijzer', () => {
    const link = (href: string) => new RegExp(`<a [^>]*href="${href}"[^>]*>([^<]*)</a>`).exec(html);
    expect(link('/sticks')?.[1]).toBe('Vergelijk veldsticks');
    expect(link('/zaalsticks')?.[1]).toBe('Vergelijk zaalsticks');
    expect(text).toContain('Hulp nodig? Start de stickwijzer');
    // Only one orange button: field sticks.
    expect(html.match(/bg-bal /g)).toHaveLength(1);
    expect(link('/sticks')?.[0]).toContain('bg-bal ');
    const order = ['Vergelijk veldsticks', 'Vergelijk zaalsticks', 'Hulp nodig? Start de stickwijzer', 'Zo vergelijken we prijzen'];
    const at = order.map((label) => text.indexOf(label));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('keeps the hero calm: no extra text links for the quick advice or the method (2026-12-03)', () => {
    expect(html).not.toContain('href="/stickwijzer?snel"');
    expect(html).not.toContain('href="/methodiek"');
  });

  it('no longer has the fee sentence in the hero, and no example chips under the photo', () => {
    expect(text).not.toContain('Winkelvergoedingen tellen niet mee');
    expect(text).not.toContain('Bron bij elk gegeven');
    for (const chip of ['Juiste stick', 'Past bij het niveau', 'Binnen budget']) expect(text).not.toContain(chip);
  });
});
