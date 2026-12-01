'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics/track';

/** Reports compare_page_view once when /prijsvergelijker is opened. Renders nothing. */
export function CompareViewTracking() {
  useEffect(() => {
    trackEvent({ name: 'compare_page_view', placement: 'vergelijken_page' });
  }, []);
  return null;
}
