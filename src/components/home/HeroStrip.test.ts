import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { listNames } from '@/content/vergelijken';
import { RETAILERS, retailerNames } from '@/lib/retailers';
import { Hero } from './Hero';

// The photos use next/image with static imports, which the test setup cannot size.
vi.mock('./HeroPhotos', () => ({ HeroPhotos: () => createElement('div', null, 'foto') }));

const html = renderToStaticMarkup(createElement(Hero));
const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

describe('the promise in the hero (decision log 2026-12-01)', () => {
  it('has the shop names from retailers.ts, alphabetical, with the link "Zo vergelijken we prijzen" before the text', () => {
    const names = retailerNames();
    expect(names).toHaveLength(Object.keys(RETAILERS).length);
    expect([...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'nl'))).toEqual(names);
    expect(text).toContain(`Prijzen naast elkaar van ${listNames(names)}.`);
    expect(html).toMatch(/href="\/prijsvergelijker"[^>]*>\s*Zo vergelijken we/);
    // Under both buttons, and the link comes before the text.
    expect(html.indexOf('Snel advies in 2 stappen')).toBeLessThan(html.indexOf('Zo vergelijken we prijzen'));
    expect(html.indexOf('Zo vergelijken we prijzen')).toBeLessThan(html.indexOf('Per stick zie je'));
  });

  it('puts the buttons above one paragraph that holds the shop count and the names (2026-12-02)', () => {
    expect(text).toMatch(/Per stick zie je bij welke van onze \d+ partnerwinkels hij te koop is, met de prijs incl\. verzending\. Prijzen naast elkaar van /);
    expect(html.indexOf('Start de stickwijzer')).toBeLessThan(html.indexOf('Per stick zie je'));
    expect(html.indexOf('Snel advies in 2 stappen')).toBeLessThan(html.indexOf('Per stick zie je'));
    expect(html.match(/Prijzen naast elkaar van/g)).toHaveLength(1);
  });

  it('sorts without caring about capitals: bol.com comes before Daka, HockeyCity before Jumbo Sports', () => {
    const names = retailerNames();
    expect(names.indexOf('bol.com')).toBeLessThan(names.indexOf('Daka'));
    expect(names.indexOf('HockeyCity')).toBeLessThan(names.indexOf('Jumbo Sports'));
  });
});
