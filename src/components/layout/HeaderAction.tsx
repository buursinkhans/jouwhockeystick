'use client';

import { usePathname } from 'next/navigation';
import { ButtonLink } from '@/components/ui/Button';

/**
 * The main action in the header: the stickwijzer (orange), and on the shoe pages the schoenwijzer in blue
 * (owner, 2026-12-04). Orange stays reserved for the stickwijzer (docs/designsysteem.md §2).
 */
export function HeaderAction() {
  const shoes = usePathname()?.startsWith('/hockeyschoenen') ?? false;
  return (
    <ButtonLink
      href={shoes ? '/hockeyschoenen/wijzer' : '/stickwijzer'}
      variant={shoes ? 'primary' : 'accent'}
      // The compact label keeps logo, six links and this button on one row (fase 7).
      // "Schoenwijzer" is one letter longer: a little less padding on a phone keeps the menu on the same row.
      className={`order-1 min-h-11 shrink-0 py-2! text-sm! sm:px-4! lg:order-last ${shoes ? 'px-2.5! max-[400px]:text-[0.8125rem]!' : 'px-3!'}`}
    >
      {shoes ? 'Schoenwijzer' : 'Stickwijzer'}
    </ButtonLink>
  );
}
