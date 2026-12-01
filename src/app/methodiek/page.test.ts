import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MethodiekPage from './page';

// /methodiek points to /prijsvergelijker for how shops and prices are compared and does not grow (decision log 2026-12-01).
// 12677 characters of visible text on 2026-12-01, before the link was added.
const BASELINE = 12677;
const html = renderToStaticMarkup(createElement(MethodiekPage));
const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

describe('/methodiek and /prijsvergelijker', () => {
  it('links to /prijsvergelijker', () => {
    expect(html).toMatch(/href="\/prijsvergelijker"[^>]*>\s*Zo vergelijken we winkels en prijzen/);
  });

  it('is not longer than before', () => {
    expect(text.length).toBeLessThanOrEqual(BASELINE);
  });

  it('does not repeat how the prices are sorted: that is explained on /prijsvergelijker', () => {
    expect(text).not.toMatch(/Gesorteerd op prijs plus verzendkosten/);
  });
});
