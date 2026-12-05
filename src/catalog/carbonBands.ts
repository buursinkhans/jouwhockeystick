import { DIRECT_MIN_CARBON, HIGH_CARBON, SOFT_MAX_CARBON } from '@/advice-engine/carbon';
import type { Product } from './types';

/**
 * The carbon ranges of the catalog filter, with the same limits as the table
 * in /kennis/meer-carbon-hockeystick-beter (the stickwijzer's rule of thumb).
 * Only a percentage a brand or shop states counts: a missing percentage, or
 * one that is our own estimate, never matches a range.
 */
export const CARBON_BANDS = [
  { id: 'tot-30', min: 0, max: SOFT_MAX_CARBON, label: `Tot ${SOFT_MAX_CARBON}%` },
  { id: '31-69', min: SOFT_MAX_CARBON + 1, max: DIRECT_MIN_CARBON - 1, label: `${SOFT_MAX_CARBON + 1} tot ${DIRECT_MIN_CARBON - 1}%` },
  { id: '70-84', min: DIRECT_MIN_CARBON, max: HIGH_CARBON - 1, label: `${DIRECT_MIN_CARBON} tot ${HIGH_CARBON - 1}%` },
  { id: '85-plus', min: HIGH_CARBON, max: 100, label: `${HIGH_CARBON}% en meer` },
] as const;

export type CarbonBandId = (typeof CARBON_BANDS)[number]['id'];

export const CARBON_BAND_IDS = CARBON_BANDS.map((band) => band.id) as [CarbonBandId, ...CarbonBandId[]];

export const carbonBand = (id: CarbonBandId) => CARBON_BANDS.find((band) => band.id === id)!;

/** The percentage as stated by a brand or shop, or undefined. */
export function statedCarbon(product: Product): number | undefined {
  const carbon = product.carbonPercentage;
  return carbon && carbon.source !== 'editorial-estimate' ? carbon.value : undefined;
}

export function inCarbonBand(product: Product, id: CarbonBandId): boolean {
  const value = statedCarbon(product);
  const band = carbonBand(id);
  return value !== undefined && value >= band.min && value <= band.max;
}
