import { describe, expect, it } from 'vitest';
import { getAllProducts, isFeedImport } from '.';
import { groupStickOptions, toStickOption, type StickOption } from './compareOptions';

describe('groupStickOptions', () => {
  const options: StickOption[] = [
    ['b2', 'Beta 2', 'Brabo'],
    ['a1', 'Zed', 'adidas'],
    ['b1', 'Beta 1', 'Brabo'],
    ['b1', 'Beta 1', 'Brabo'],
  ];

  it('groups by brand, alphabetical within and between brands, each stick once', () => {
    expect(groupStickOptions(options)).toEqual([
      ['adidas', [['a1', 'Zed', 'adidas']]],
      ['Brabo', [['b1', 'Beta 1', 'Brabo'], ['b2', 'Beta 2', 'Brabo']]],
    ]);
  });

  it('keeps every stick of the catalog, hand-checked and from the feeds', () => {
    const all = getAllProducts(new Date(), { includeImported: true });
    expect(all.some(isFeedImport)).toBe(true);
    const listed = groupStickOptions(all.map(toStickOption)).flatMap(([, sticks]) => sticks.map(([slug]) => slug));
    expect(new Set(listed)).toEqual(new Set(all.map((p) => p.slug)));
  });
});
