'use client';

import Link from '@/components/ui/Link';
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

/** A choice in the shoe finder: a plain link (works without JavaScript), counted as shoe_filter. */
export function ShoeFilterLink({
  page,
  merk,
  filter,
  value,
  href,
  active = false,
  className,
  children,
}: {
  page: 'overzicht' | 'merk';
  merk?: string;
  filter: 'wie' | 'type' | 'budget' | 'kleur' | 'merk' | 'wijzig' | 'opnieuw';
  value: string;
  href: string;
  active?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? 'true' : undefined}
      className={className}
      onClick={() => trackEvent({ name: 'shoe_filter', page, ...(merk && { merk }), filter, value })}
    >
      {children}
    </Link>
  );
}
