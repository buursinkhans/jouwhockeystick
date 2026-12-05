import type { Product } from './types';

/** Sticks per length in inches, the same count the length filter gives. */
export function lengthCounts(products: readonly Product[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const product of products) {
    for (const length of new Set(product.lengthsInches.value)) counts[length] = (counts[length] ?? 0) + 1;
  }
  return counts;
}
