'use client';

import { useEffect, useState } from 'react';
import { groupStickOptions, type StickOption } from '@/catalog/compareOptions';
import { buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';

const FIELDS = [
  { id: 'a', label: 'Stick 1' },
  { id: 'b', label: 'Stick 2' },
  /** The third stick is optional (UX phase 2, 2026-11-08). */
  { id: 'c', label: 'Stick 3 (optioneel)' },
] as const;

/**
 * The three stick lists on /vergelijk. A plain GET form, so a comparison is a
 * normal address. The page sends only the hand-checked sticks plus the chosen
 * ones; the sticks from the shop feeds (noindex) are added in the browser from
 * one cached file, so the same hundreds of options are not rendered three
 * times on every request. Without JavaScript, or when that file fails, a link
 * asks the server for the full lists (`?alle=1`).
 */
export function CompareForm({
  options,
  selected,
  complete,
  allHref,
}: {
  options: readonly StickOption[];
  selected: { a?: string; b?: string; c?: string };
  /** True when `options` already holds every stick. */
  complete: boolean;
  /** This page with every stick in the lists, rendered by the server. */
  allHref: string;
}) {
  const [extra, setExtra] = useState<readonly StickOption[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (complete) return;
    let cancelled = false;
    fetch('/data/vergelijk-sticks.json')
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const all = (await response.json()) as StickOption[];
        if (!cancelled) setExtra(all);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [complete]);

  const groups = groupStickOptions([...options, ...extra]);
  const fallback = (
    <p className="text-sm text-inkt/80 sm:col-span-3">
      Staat je stick er niet bij?{' '}
      <a href={allHref} rel="nofollow" className="font-semibold text-veld underline">
        Toon alle sticks in de lijsten
      </a>
    </p>
  );

  return (
    <form method="get" className="card grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:p-5">
      {FIELDS.map(({ id, label }) => (
        <div key={id}>
          <label htmlFor={id} className="block text-sm font-medium">
            {label}
          </label>
          <select
            // A new choice in the address needs a new list: it is uncontrolled.
            key={selected[id] ?? ''}
            id={id}
            name={id}
            defaultValue={selected[id] ?? ''}
            className="mt-1 min-h-11 w-full rounded-xl border border-rand bg-white px-3 py-2"
          >
            <option value="" disabled={id !== 'c'}>
              {id === 'c' ? 'Geen derde stick' : 'Kies een stick'}
            </option>
            {groups.map(([brand, sticks]) => (
              <optgroup key={brand} label={brand}>
                {sticks.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      ))}
      {!complete && (failed ? fallback : <noscript>{fallback}</noscript>)}
      <div className="sm:col-span-3">
        <button type="submit" className={`${buttonBaseClasses} ${buttonVariantClasses.primary} min-h-11`}>
          Vergelijk
        </button>
      </div>
    </form>
  );
}
