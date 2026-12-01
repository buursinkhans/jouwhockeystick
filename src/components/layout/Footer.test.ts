import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Footer } from './Footer';

describe('Footer', () => {
  it('names the partner shops, says the shop is the seller, and how current prices are', () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect(html).toContain('bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports; de winkel is de verkoper');
    expect(html).toMatch(/Winkelprijzen werken we wekelijks bij/);
    expect(html).not.toMatch(/bol\.com of PassaHockey\./);
  });

  it('keeps the pages that left the main menu reachable', () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect(html).toContain('href="/vergelijk"');
    expect(html).toContain('href="/blog"');
  });
});
