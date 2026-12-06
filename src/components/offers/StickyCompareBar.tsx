'use client';

import { useEffect, useState } from 'react';
import { trackEvent } from '@/lib/analytics/track';
import { OFFER_TEXT } from '@/content/offers';

/**
 * A bar at the bottom of a stick page on a phone (decision log 2026-12-01): "Vergelijk N winkels",
 * a jump to "Waar te koop". Only for a stick with at least two shops that have a current price
 * (the page decides; N comes from the offers), and it hides itself while "Waar te koop" is in view.
 * No cookie and no storage; the one event it sends has no personal data.
 */
export function StickyCompareBar({ count, targetId, placement }: { count: number; targetId: string; placement: 'sticky_bar' }) {
  const [targetInView, setTargetInView] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => setTargetInView(entries.some((entry) => entry.isIntersecting)), { threshold: 0.2 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (targetInView) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-rand bg-white/95 px-4 py-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden print:hidden">
      <a
        href={`#${targetId}`}
        onClick={() => trackEvent({ name: 'offer_compare_click', placement, offerCount: count })}
        className="flex min-h-12 w-full items-center justify-center rounded-full bg-veld px-5 text-base font-bold text-white"
      >
        {OFFER_TEXT.stickyCompare(count)}
      </a>
    </div>
  );
}
