import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CatalogFilters } from './CatalogFilters';

// The length list opens around the adult lengths (decision log 2026-12-03).
const lengths = [18, 32, 36, 36.5, 37.5, 38.5];
const render = (lengte?: number) =>
  renderToStaticMarkup(
    createElement(CatalogFilters, { action: '/sticks', filters: lengte ? { lengte } : {}, brands: [], bows: [], lengths }),
  );
const optionsOf = (html: string) => {
  const select = /<select id="filter-lengte"[\s\S]*?<\/select>/.exec(html)?.[0] ?? '';
  return [...select.matchAll(/<option value="([^"]*)"( selected="")?/g)].map((m) => ({ value: m[1], selected: Boolean(m[2]) }));
};

describe('the length filter', () => {
  it('has "Alle lengtes" just before 36,5", with every length still offered in rising order', () => {
    expect(optionsOf(render()).map((o) => o.value)).toEqual(['18', '32', '36', '', '36.5', '37.5', '38.5']);
  });

  it('selects "Alle lengtes" when no length is chosen, although it is not the first option', () => {
    expect(optionsOf(render()).filter((o) => o.selected)).toEqual([{ value: '', selected: true }]);
  });

  it('selects the chosen length', () => {
    expect(optionsOf(render(37.5)).filter((o) => o.selected)).toEqual([{ value: '37.5', selected: true }]);
  });
});
