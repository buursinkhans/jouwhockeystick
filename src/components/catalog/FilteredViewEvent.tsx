'use client';

import { useEffect, useRef } from 'react';
import { trackEvent } from '@/lib/analytics/track';

/**
 * Reports that a filtered list was shown, once per set of filters, with the
 * number of results. Only filter names and values from the address.
 */
export function FilteredViewEvent({
  category,
  filters,
  resultCount,
}: {
  category: 'veld' | 'zaal' | 'schoenen';
  filters: object;
  resultCount: number;
}) {
  const entries = Object.entries(filters as Record<string, unknown>)
    .filter(([, value]) => value !== undefined && value !== 'alle')
    .sort(([a], [b]) => a.localeCompare(b));
  const types = entries.map(([key]) => key).join(',');
  const values = entries.map(([, value]) => String(value)).join(',');
  const sent = useRef('');
  useEffect(() => {
    const key = `${category}|${types}|${values}`;
    if (!types || sent.current === key) return;
    sent.current = key;
    trackEvent({ name: 'filtered_product_view', productCategory: category, filterTypes: types, filterValues: values, resultCount });
  }, [category, types, values, resultCount]);
  return null;
}
