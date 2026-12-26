import type { Product } from './types';

/**
 * One choice in the stick lists on /vergelijk. A tuple, not an object: hundreds
 * of them travel to the browser, and the keys would double the size.
 */
export type StickOption = readonly [slug: string, name: string, brand: string];

export const toStickOption = (product: Product): StickOption => [product.slug, product.name, product.brand];

/** Groups per brand, brands and names in Dutch alphabetical order; a slug listed twice counts once. */
export function groupStickOptions(options: readonly StickOption[]): Array<[brand: string, sticks: StickOption[]]> {
  const bySlug = new Map(options.map((option) => [option[0], option]));
  const byBrand = new Map<string, StickOption[]>();
  for (const option of [...bySlug.values()].sort((x, y) => x[1].localeCompare(y[1], 'nl'))) {
    byBrand.set(option[2], [...(byBrand.get(option[2]) ?? []), option]);
  }
  return [...byBrand.entries()].sort(([x], [y]) => x.localeCompare(y, 'nl'));
}
