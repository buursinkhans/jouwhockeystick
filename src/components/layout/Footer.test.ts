import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { retailerNames } from '@/lib/retailers';
import { Footer } from './Footer';

describe('Footer', () => {
  it('names the partner shops, says the shop is the seller, and how current prices are', () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect(html).toContain('bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports; de winkel is de verkoper');
    expect(html).toMatch(/Winkelprijzen werken we wekelijks bij/);
    expect(html).not.toMatch(/bol\.com of PassaHockey\./);
  });

  it('has a row of the shop names, alphabetical, above the partner notice, with a link to /prijsvergelijker (2026-12-01)', () => {
    const html = renderToStaticMarkup(createElement(Footer));
    const row = html.indexOf('Prijzen naast elkaar van');
    expect(row).toBeGreaterThan(-1);
    expect(html.slice(row, html.indexOf('Aankopen verlopen'))).toContain(retailerNames().join(' · '));
    expect(row).toBeLessThan(html.indexOf('Aankopen verlopen'));
    expect(html).toMatch(/href="\/prijsvergelijker"[^>]*>Zo vergelijken we</);
    // The existing notice is unchanged.
    expect(html).toContain('Aankopen verlopen via onze partnerwinkels bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports; de winkel is de verkoper');
  });

  it('keeps the pages that left the main menu reachable', () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect(html).toContain('href="/vergelijk"');
    expect(html).toContain('href="/blog"');
  });
});
