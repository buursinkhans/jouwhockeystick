import { getSizeAdvice, type SizeAdvice } from '@/advice-engine/sizeAdvice';

/**
 * The length helper on /zaalsticks ("Weet je je maat niet?"). The finder that
 * lived here (2026-11-09) was replaced by the catalog filters on 2026-12-04.
 * Pure and small, so it runs in the browser.
 */

/** Heights the length method covers (the stickwijzer validates the same range). */
export const MIN_HEIGHT_CM = 95;
export const MAX_HEIGHT_CM = 210;

/** The length advice for a height without shoes; the same method as the stickwijzer. */
export function sizeAdviceFor(heightCm: number): SizeAdvice | null {
  if (!Number.isInteger(heightCm) || heightCm < MIN_HEIGHT_CM || heightCm > MAX_HEIGHT_CM) return null;
  return getSizeAdvice(heightCm);
}

export type SizeOption = {
  inch: number;
  /** An indoor stick exists in this length. */
  available: boolean;
  /**
   * Only when not available: the nearest length one size shorter (within 1.5
   * inch), never longer. The same limit as findShorterSize in the stickwijzer.
   */
  shorter?: number;
};

/** The advised length and its alternative, set against the lengths in the catalog. */
export function sizeOptions(advice: SizeAdvice, lengths: readonly number[]): SizeOption[] {
  const advised = advice.alternativeInch === undefined ? [advice.primaryInch] : [advice.primaryInch, advice.alternativeInch];
  return advised.map((size, index) => {
    if (lengths.includes(size)) return { inch: size, available: true };
    const near = index === 0 ? lengths.filter((l) => l < size && size - l <= 1.5) : [];
    return { inch: size, available: false, ...(near.length > 0 && { shorter: Math.max(...near) }) };
  });
}
