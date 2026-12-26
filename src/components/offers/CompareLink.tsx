'use client';

import Link from '@/components/ui/Link';
import type { ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';
import type { ComparePlacement } from '@/lib/retailers';

/** The primary action on a product card: open the price comparison on the product page. */
export function CompareLink({
  href,
  placement,
  offerCount,
  children,
}: {
  href: string;
  placement: ComparePlacement;
  offerCount: number;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={() => trackEvent({ name: 'offer_compare_click', placement, offerCount })}
      className="pc-cta pc-next"
    >
      {children}
    </Link>
  );
}
