'use client';

import type { ReactNode } from 'react';
import { productDestination } from '@/lib/analytics/productDestination';
import { trackEvent } from '@/lib/analytics/track';

/**
 * Counts the step from an article to products. One listener around the article:
 * the links stay plain server-rendered links. A size link in the length table
 * sends length_table_click instead; the calculator counts its own links.
 */
export function ArticleProductTracking({
  sourcePage,
  sourcePageType,
  category,
  children,
}: {
  sourcePage: string;
  sourcePageType: 'kennis' | 'blog';
  category: string;
  children: ReactNode;
}) {
  return (
    <div
      onClickCapture={(event) => {
        const link = (event.target as HTMLElement).closest('a');
        const destination = link && productDestination(link.getAttribute('href') ?? '');
        if (!link || !destination) return;
        const component = link.closest<HTMLElement>('[data-component]')?.dataset.component;
        if (component === 'rekenhulp') return;
        if (component === 'lengtetabel') {
          trackEvent({
            name: 'length_table_click',
            sourcePage,
            lengthInch: new URL(link.href).searchParams.get('lengte') ?? '',
            productCategory: destination.destinationPage === '/zaalsticks' ? 'zaal' : 'veld',
            destinationPage: destination.destinationPage,
          });
          return;
        }
        trackEvent({
          name: 'knowledge_to_product_click',
          sourcePage,
          sourcePageType,
          category,
          ...destination,
          componentType: component === 'productblok' ? 'productblok' : 'tekstlink',
        });
      }}
    >
      {children}
    </div>
  );
}
