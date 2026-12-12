'use client';

import { useEffect } from 'react';
import { needsFullNavigation } from '@/lib/filterRoutes';

/**
 * Opens a link to a filtered catalog page (/sticks, /zaalsticks, /hockeyschoenen and the shoe
 * brand pages with a filter) as a normal page load, so the server applies the filters
 * (decision log 2026-12-12). Listens in the capture phase, before next/link handles the click.
 * New tabs, modifier keys and other links are left alone.
 */
export function FilterLinkNavigation() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]');
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href, window.location.href);
      if (!needsFullNavigation(url, window.location.origin)) return;
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(url.href);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
