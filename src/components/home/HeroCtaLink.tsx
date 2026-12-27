'use client';

import Link from '@/components/ui/Link';
import type { ComponentPropsWithoutRef } from 'react';
import { trackEvent } from '@/lib/analytics/track';

/** One of the routes in the homepage hero; reports which one was chosen (homepage_hero_cta_click). */
export function HeroCtaLink({
  ctaType,
  href,
  ...props
}: { ctaType: 'field' | 'indoor' | 'stickwijzer'; href: string } & Omit<ComponentPropsWithoutRef<typeof Link>, 'href'>) {
  return (
    <Link
      href={href}
      onClick={() => trackEvent({ name: 'homepage_hero_cta_click', cta_type: ctaType, source: 'homepage_hero', destination: href })}
      {...props}
    />
  );
}
