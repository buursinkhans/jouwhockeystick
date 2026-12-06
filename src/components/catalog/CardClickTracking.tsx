'use client';

import type { ReactNode } from 'react';
import { buildCardClick } from '@/lib/analytics/cardClick';
import { trackEvent } from '@/lib/analytics/track';

/**
 * Counts clicks on a product card that open its page (product_card_click), with
 * the card's place in the list around it. Shop buttons open a new tab and have
 * their own event (retailer_click). The cards themselves stay server-rendered:
 * each card is an `li` with `data-slug`, `data-checked`, `data-brand` and `data-type`
 * (ProductGrid, the shoe lists). One wrapper per list; never nest two of them.
 */
export function CardClickTracking({
  page,
  filtered,
  offset = 0,
  children,
}: {
  page: 'zaalsticks' | 'sticks' | 'hockeyschoenen' | 'zoeken';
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
        const click = buildCardClick({ page, filtered, position: offset + cards.indexOf(card) + 1, card: card.dataset });
        if (click) trackEvent(click);
      }}
    >
      {children}
    </div>
  );
}

/**
 * The same event for an advised product (stickwijzer, schoenwijzer): a click on a link inside the advice card
 * that opens the product's own page. The card is not an `li` in a list, so the advice passes what it knows:
 * the role and the place in the advice. Shop buttons inside the card are `target="_blank"` and stay
 * retailer_click; the "Vergelijk" link goes to /vergelijk, not to the product, and is not counted here.
 */
export function AdviceProductClick({
  page,
  slug,
  brand,
  type,
  checked,
  role,
  rank,
  productHref,
  children,
}: {
  page: 'stickwijzer' | 'schoenwijzer';
  slug: string;
  brand: string;
  type: 'stick' | 'schoen';
  checked: boolean;
  role: string;
  rank: number;
  /** The path of the product's page; only a link to exactly this path counts. */
  productHref: string;
  children: ReactNode;
}) {
  return (
    // `contents`: the wrapper has no box of its own, so the card keeps its place in the grid or the stack.
    <div
      className="contents"
      onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest('a');
        if (!link || link.target === '_blank' || link.getAttribute('href') !== productHref) return;
        const click = buildCardClick({
          page,
          filtered: false,
          position: rank,
          card: { slug, brand, type, checked: String(checked), role },
        });
        if (click) trackEvent(click);
      }}
    >
      {children}
    </div>
  );
}
