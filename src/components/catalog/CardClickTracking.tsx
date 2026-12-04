'use client';

import type { ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';

/**
 * Counts clicks on a stick card that open its page (product_card_click), with
 * the card's place in the list around it. Shop buttons open a new tab and have
 * their own event (retailer_click). The cards themselves stay server-rendered.
 */
export function CardClickTracking({
  page,
  filtered,
  offset = 0,
  children,
}: {
  page: 'zaalsticks';
  /** True on a list the visitor filtered. */
  filtered: boolean;
  /** Cards on earlier pages of a paged list. */
  offset?: number;
  children: ReactNode;
}) {
  return (
    <div
      onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest('a');
        const card = (event.target as HTMLElement).closest<HTMLElement>('li[data-slug]');
        if (!link || !card || link.target === '_blank') return;
        const cards = Array.from(event.currentTarget.querySelectorAll('li[data-slug]'));
        trackEvent({
          name: 'product_card_click',
          page,
          position: offset + cards.indexOf(card) + 1,
          checked: card.dataset.checked === 'true',
          filtered,
        });
      }}
    >
      {children}
    </div>
  );
}
