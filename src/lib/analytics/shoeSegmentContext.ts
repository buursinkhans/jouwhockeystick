import { createContext, useContext } from 'react';

/**
 * The price segment and group of the shoe a shop button belongs to (decision log 2026-12-04), so a click
 * can be counted with them. Null on sticks and wherever a shoe has no segment. No personal data.
 */
export type ShoeSegmentValue = { segment: 'instap' | 'midden' | 'top'; group: 'senior' | 'junior' };

export const ShoeSegmentContext = createContext<ShoeSegmentValue | null>(null);

export const useShoeSegment = (): ShoeSegmentValue | null => useContext(ShoeSegmentContext);
