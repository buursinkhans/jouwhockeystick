import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { isUntouched, type CatalogFilters as Filters } from '@/catalog/filters';
import { CatalogFilters } from './CatalogFilters';

// Preselected length and budget on a form that was not used yet (decision log 2026-12-03).
const lengths = [18, 32, 36, 36.5, 37.5, 38.5];
const render = (filters: Filters = {}, untouched = true) =>
  renderToStaticMarkup(createElement(CatalogFilters, { action: '/sticks', filters, brands: [], bows: [], lengths, untouched }));
const optionsOf = (html: string, id: string) => {
  const select = new RegExp(`<select id="${id}"[^]*?</select>`).exec(html)?.[0] ?? '';
  return [...select.matchAll(/<option value="([^"]*)"( selected="")?/g)].map((m) => ({ value: m[1], selected: Boolean(m[2]) }));
};
const chosen = (html: string, id: string) => optionsOf(html, id).find((o) => o.selected)?.value;

describe('the length and budget filters', () => {
  it('keeps "Alle lengtes" and "Elk budget" at the top, with the lengths in rising order', () => {
    expect(optionsOf(render(), 'filter-lengte').map((o) => o.value)).toEqual(['', '18', '32', '36', '36.5', '37.5', '38.5']);
    expect(optionsOf(render(), 'filter-budget')[0]?.value).toBe('');
  });

  it('preselects 36,5 inch and up to 100 euro on an unused form, and says that nothing is filtered yet', () => {
    const html = render();
    expect(chosen(html, 'filter-lengte')).toBe('36.5');
    expect(chosen(html, 'filter-budget')).toBe('100');
    expect(html).toContain('De lijst filtert pas na');
  });

  it('shows what the visitor chose, also "Alle lengtes" and "Elk budget", after the form was used', () => {
    expect(chosen(render({ lengte: 37.5 }, false), 'filter-lengte')).toBe('37.5');
    const all = render({}, false);
    expect(chosen(all, 'filter-lengte')).toBe('');
    expect(chosen(all, 'filter-budget')).toBe('');
    expect(all).not.toContain('De lijst filtert pas na');
  });

  it('counts a form as used as soon as the address has a filter field, even an empty one', () => {
    expect(isUntouched({})).toBe(true);
    expect(isUntouched({ pagina: '2' })).toBe(true);
    expect(isUntouched({ lengte: '', budget: '', brand: '', niveau: '', bow: '' })).toBe(false);
  });
});

describe('the same form on /zaalsticks (decision log 2026-12-04)', () => {
  const zaal = (preselected: { lengte?: number; budget?: number }) =>
    renderToStaticMarkup(
      createElement(CatalogFilters, { action: '/zaalsticks', anchor: 'alle-zaalsticks', preselected, filters: {}, brands: [], bows: [], lengths, untouched: true }),
    );

  it('lands on its own list', () => {
    expect(zaal({})).toContain('action="/zaalsticks#alle-zaalsticks"');
    expect(render()).toContain('action="/sticks#alle-veldsticks"');
  });

  it('preselects only the values the page passes', () => {
    const html = zaal({ budget: 100 });
    expect(chosen(html, 'filter-lengte')).toBe('');
    expect(chosen(html, 'filter-budget')).toBe('100');
    expect(html).toContain('tot €100 staat alvast klaar');
    expect(zaal({})).not.toContain('alvast klaar');
  });
});
