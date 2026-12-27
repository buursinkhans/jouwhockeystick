'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { intentPrefetchPath, intentTimer } from '@/lib/prefetchIntent';

/**
 * Fetches a page when the mouse or the keyboard focus rests on its link, so the click opens at once.
 * Replaces next/link's prefetch of every link in view (components/ui/Link). Nothing on touch: a
 * finger that scrolls starts on a link too, and on a tap the fetch ran alongside the navigation,
 * four requests instead of one, without opening the page sooner.
 */
export function PrefetchOnIntent() {
  const router = useRouter();
  useEffect(() => {
    const timer = intentTimer((path) => router.prefetch(path));

    const pathOf = (target: EventTarget | null) => {
      const anchor = (target as Element | null)?.closest?.('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return null;
      return intentPrefetchPath(
        { href: anchor.href, target: anchor.target, download: anchor.hasAttribute('download') },
        window.location,
      );
    };
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') timer.enter(pathOf(event.target));
    };
    const onPointerOut = (event: PointerEvent) => {
      // Leaving for nothing (out of the window); moving onto another element is a pointerover.
      if (event.pointerType === 'mouse' && event.relatedTarget === null) timer.cancel();
    };
    const onFocusIn = (event: FocusEvent) => {
      // Keyboard focus only: a click or tap also focuses the link, and navigates by itself.
      if ((event.target as Element).matches(':focus-visible')) timer.enter(pathOf(event.target));
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', timer.cancel);
    // A click is coming: the navigation fetches the page itself.
    document.addEventListener('pointerdown', timer.cancel);
    // Scrolling moves links under a resting mouse; only where it comes to rest counts.
    document.addEventListener('wheel', timer.cancel, { passive: true });
    return () => {
      timer.cancel();
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', timer.cancel);
      document.removeEventListener('pointerdown', timer.cancel);
      document.removeEventListener('wheel', timer.cancel);
    };
  }, [router]);
  return null;
}
