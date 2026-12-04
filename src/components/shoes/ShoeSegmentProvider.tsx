'use client';

import type { ReactNode } from 'react';
import { ShoeSegmentContext, type ShoeSegmentValue } from '@/lib/analytics/shoeSegmentContext';

/** Gives the shop buttons inside it the segment and group of their shoe, for retailer_click. */
export function ShoeSegmentProvider({ value, children }: { value: ShoeSegmentValue | null; children: ReactNode }) {
  return <ShoeSegmentContext.Provider value={value}>{children}</ShoeSegmentContext.Provider>;
}
