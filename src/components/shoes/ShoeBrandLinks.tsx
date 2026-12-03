'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';

/** A link to a brand page from a brand card or a model page; counted per brand (shoe_brand_card_click). */
export function ShoeBrandCardLink({ merk, href, className, children }: { merk: string; href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => trackEvent({ name: 'shoe_brand_card_click', merk })}>
      {children}
    </Link>
  );
}

/** A filter on a brand page: a plain link, counted (shoe_brand_filter). */
export function ShoeBrandFilterLink({
  merk,
  filter,
  value,
  href,
  active,
  className,
  children,
}: {
  merk: string;
  filter: 'type' | 'leeftijd';
  value: string;
  href: string;
  active: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={className}
      onClick={() => trackEvent({ name: 'shoe_brand_filter', merk, filter, value })}
    >
      {children}
    </Link>
  );
}
