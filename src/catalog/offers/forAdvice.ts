import type { AdviceResult } from '@/advice-engine/types';
import { getOffers } from './index';
import type { AdviceOffers, Offer } from './sort';

/**
 * Server only: the offers of every stick an advice shows (its results and the
 * other-size options), looked up once so the stickwijzer in the browser gets
 * prices without loading the feeds (code review 2026-12-12).
 */
export function offersForAdvice(advice: Pick<AdviceResult, 'results' | 'otherSizeOptions'>): AdviceOffers {
  const offers: Record<string, readonly Offer[]> = {};
  for (const item of [...advice.results, ...advice.otherSizeOptions]) {
    offers[item.product.slug] ??= getOffers(item.product);
  }
  return offers;
}
