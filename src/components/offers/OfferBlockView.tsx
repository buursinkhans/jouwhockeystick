'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';
import type { RetailerPlacement } from '@/lib/retailers';

/**
 * Reports `offer_block_view` once, when "Waar te koop" comes into view. Only
 * this wrapper runs in the browser; the block itself stays server-rendered.
 */
export function OfferBlockView({
  placement,
  offerCount,
  pricedCount,
  inSizeCount,
  children,
}: {
  placement: RetailerPlacement;
  offerCount: number;
  pricedCount: number;
  /** Shops with the advised length in stock; only in an advice. */
  inSizeCount?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          trackEvent({
            name: 'offer_block_view',
            placement,
            offerCount,
            pricedCount,
            ...(inSizeCount !== undefined && { inSizeCount }),
          });
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [placement, offerCount, pricedCount, inSizeCount]);

  return <div ref={ref}>{children}</div>;
}
