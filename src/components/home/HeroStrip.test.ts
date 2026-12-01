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
  it('has one small line under the two buttons, with the shop names from retailers.ts, alphabetical', () => {
    const names = retailerNames();
    expect(names).toHaveLength(Object.keys(RETAILERS).length);
    expect([...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'nl'))).toEqual(names);
    expect(text).toContain(`Prijzen naast elkaar van ${listNames(names)}.`);
    expect(html).toMatch(/href="\/prijsvergelijker"[^>]*>\s*Zo vergelijken we/);
    // Under both buttons, before the trust line.
    expect(html.indexOf('Of kies snel advies in 2 stappen')).toBeLessThan(html.indexOf('Prijzen naast elkaar van'));
    expect(html.indexOf('Prijzen naast elkaar van')).toBeLessThan(html.indexOf('Winkelvergoedingen tellen niet mee'));
  });

  it('sorts without caring about capitals: bol.com comes before Daka, HockeyCity before Jumbo Sports', () => {
    const names = retailerNames();
    expect(names.indexOf('bol.com')).toBeLessThan(names.indexOf('Daka'));
    expect(names.indexOf('HockeyCity')).toBeLessThan(names.indexOf('Jumbo Sports'));
  });
});
