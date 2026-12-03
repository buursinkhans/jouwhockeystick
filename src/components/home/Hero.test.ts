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

  it('offers the three routes (2026-12-03): field and indoor sticks as buttons, the stickwijzer as a link under them', () => {
    const link = (href: string) => new RegExp(`<a [^>]*href="${href.replace('?', '\\?')}"[^>]*>([^<]*)</a>`).exec(html);
    expect(link('/sticks')?.[1]).toBe('Vergelijk veldsticks');
    expect(link('/zaalsticks')?.[1]).toBe('Vergelijk zaalsticks');
    expect(link('/stickwijzer?snel')?.[1]).toContain('Snel advies in 2 stappen');
    expect(text).toContain('Hulp nodig? Start de stickwijzer');
    expect(html).toContain('href="/methodiek"');
    // Only one orange button: field sticks. The stickwijzer link has no button background.
    expect(html.match(/bg-bal /g)).toHaveLength(1);
    expect(link('/sticks')?.[0]).toContain('bg-bal ');
    const order = ['Vergelijk veldsticks', 'Vergelijk zaalsticks', 'Hulp nodig? Start de stickwijzer', 'Snel advies in 2 stappen', 'Zo werkt ons advies', 'Zo vergelijken we prijzen'];
    const at = order.map((label) => text.indexOf(label));
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(at.every((i) => i >= 0)).toBe(true);
  });

  it('no longer has the fee sentence in the hero, and no example chips under the photo', () => {
    expect(text).not.toContain('Winkelvergoedingen tellen niet mee');
    expect(text).toContain('Zo werkt ons advies');
    expect(text).not.toContain('Bron bij elk gegeven');
    for (const chip of ['Juiste stick', 'Past bij het niveau', 'Binnen budget']) expect(text).not.toContain(chip);
  });
});
