'use client';

import type { ReactNode } from 'react';
import { changedFields } from '@/lib/analytics/changedFields';
import { trackEvent } from '@/lib/analytics/track';

const FIELDS = ['groep', 'niveau', 'lengte', 'budget', 'bow', 'carbon', 'brand'] as const;

/**
 * Reports "filters used" on /sticks and /zaalsticks (catalog_filter,
 * 2026-12-04): a submit of the filter form, or a click on a brand button
 * (a link with data-brand). Only the chosen filter values, which all come from
 * the form's own options. The form stays a plain GET form without JavaScript.
 */
export function FilterTracking({ page, children }: { page: 'sticks' | 'zaalsticks'; children: ReactNode }) {
  return (
    <div
      onSubmitCapture={(event) => {
        const form = event.target as HTMLFormElement;
        const data = new FormData(form);
        const chosen: Partial<Record<(typeof FIELDS)[number], string>> = {};
        for (const field of FIELDS) {
          const value = data.get(field);
          if (typeof value === 'string' && value) chosen[field] = value;
        }
        // `changed`: the fields the visitor changed on the form; the rest was filled in when it opened (opdracht 04).
        trackEvent({ name: 'catalog_filter', page, source: 'form', ...chosen, changed: changedFields(form.elements as unknown as Parameters<typeof changedFields>[0], FIELDS).join(',') });
      }}
      onClickCapture={(event) => {
        const brand = (event.target as HTMLElement).closest('a')?.dataset.brand;
        if (brand) trackEvent({ name: 'catalog_filter', page, source: 'merkknop', brand });
      }}
    >
      {children}
    </div>
  );
}
