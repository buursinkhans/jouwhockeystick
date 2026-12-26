'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { intentPrefetchPath } from '@/lib/prefetchIntent';

/** Mouse, keyboard and finger: each shows the visitor is about to follow a link. */
const INTENT_EVENTS = ['pointerover', 'focusin', 'touchstart'] as const;

/**
 * Fetches a page when the visitor points at, focuses or touches its link, so the click still opens at
 * once. Replaces next/link's prefetch of every link in view (components/ui/Link). One listener for
 * the whole document; the router itself skips pages it already has.
 */
export function PrefetchOnIntent() {
  const router = useRouter();
  useEffect(() => {
    const onIntent = (event: Event) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const path = intentPrefetchPath(
        { href: anchor.href, target: anchor.target, download: anchor.hasAttribute('download') },
        window.location,
      );
      if (path) router.prefetch(path);
    };
    for (const name of INTENT_EVENTS) document.addEventListener(name, onIntent, { passive: true });
    return () => {
      for (const name of INTENT_EVENTS) document.removeEventListener(name, onIntent);
    };
  }, [router]);
  return null;
}
