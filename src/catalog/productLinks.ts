import type { ProductTarget } from '@/content/types';
import { getFieldProducts, getIndoorProducts } from './index';
import { applyCatalogFilters, filterQuery, parseCatalogFilters } from './filters';
import { catalogDeps, catalogLines, countLines, filterQuery as shoeQuery } from './shoes/brands';
import { SHOES_PATH } from './shoes';

/**
 * A link from an article to a filtered list. The article names the filters;
 * the address and the number of results come from the same code as the list,
 * so the two cannot disagree.
 */
export const STICK_LIST = {
  veld: { path: '/sticks', anchor: 'alle-veldsticks', products: getFieldProducts },
  zaal: { path: '/zaalsticks', anchor: 'alle-zaalsticks', products: getIndoorProducts },
} as const;

export function productTargetHref(target: ProductTarget): string {
  if (target.category === 'schoenen') return `${SHOES_PATH}${shoeQuery(target.filters)}`;
  const { path, anchor } = STICK_LIST[target.category];
  const query = filterQuery(target.filters);
  return query ? `${path}${query}#${anchor}` : path;
}

/**
 * How many results the list shows for these filters. Undefined where the
 * number depends on today's shop prices (a budget filter): the page is built
 * once a day and the list is made on request.
 */
export function productTargetCount(target: ProductTarget, now: Date = new Date()): number | undefined {
  if (target.category === 'schoenen') return countLines(catalogLines(), target.filters, catalogDeps());
  if (target.filters.budget !== undefined) return undefined;
  const products = STICK_LIST[target.category].products(now, { includeImported: true });
  const brands = [...new Set(products.map((p) => p.brand))];
  // Through the same parser as the address, so a value the list would ignore cannot count here.
  const parsed = parseCatalogFilters(Object.fromEntries(Object.entries(target.filters).map(([k, v]) => [k, String(v)])), brands);
  if (Object.keys(parsed).length !== Object.keys(target.filters).length) return 0;
  return applyCatalogFilters(products, parsed, now).length;
}
