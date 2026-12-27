'use client';

import Link from '@/components/ui/Link';
import type { ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';
import type { AnalyticsEvent } from '@/lib/analytics/events';

type Placement = Extract<AnalyticsEvent, { name: 'compare_page_click' }>['placement'];

/** A link to /prijsvergelijker that reports where it sat (compare_page_click). Nothing else is sent. */
export function TrackedCompareLink({ placement, className, children }: { placement: Placement; className?: string; children: ReactNode }) {
  return (
    <Link href="/prijsvergelijker" onClick={() => trackEvent({ name: 'compare_page_click', placement })} className={className}>
      {children}
    </Link>
  );
}
