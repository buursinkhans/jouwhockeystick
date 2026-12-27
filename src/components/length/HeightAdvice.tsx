'use client';

import Link from '@/components/ui/Link';
import { useEffect, useRef, useState } from 'react';
import { MAX_HEIGHT_CM, MIN_HEIGHT_CM, sizeAdviceFor, sizeOptions } from '@/catalog/indoorFinder';
import { LENGTH_HELP as TEXT } from '@/content/lengthHelp';
import { inch } from '@/content/offers';
import { sizeAdviceText } from '@/content/stickwijzer/sizeCopy';
import { filterQuery } from '@/catalog/filterQuery';
import { trackEvent } from '@/lib/analytics/track';
import { SizeCardShare } from './SizeCardShare';

export type HeightTarget = {
  category: 'veld' | 'zaal';
  path: string;
  anchor: string;
  /** Sticks per length, as the length filter counts them. */
  counts: Readonly<Record<string, number>>;
};

/**
 * A height gives the length advice of the stickwijzer, with links to the list
 * filtered on that stick length. The height stays in this component: not in the
 * address, not in an event (ph-no-capture keeps autocapture out).
 */
export function HeightAdvice({
  inputId,
  sourcePage,
  targets,
  shareCard = false,
}: {
  inputId: string;
  sourcePage: string;
  targets: readonly HeightTarget[];
  /** Offer the shareable size card under the advice (decision log 2026-12-24). */
  shareCard?: boolean;
}) {
  const [height, setHeight] = useState('');
  const advice = sizeAdviceFor(height === '' ? NaN : Number(height));
  const advised = advice ? String(advice.primaryInch) : '';
  const category = targets[0]?.category ?? 'veld';
  const sent = useRef(new Set<string>());

  useEffect(() => {
    if (!advised || sent.current.has(advised)) return;
    // Wait for the typing to stop, so a half-typed height is not counted.
    const timer = window.setTimeout(() => {
      sent.current.add(advised);
      trackEvent({ name: 'length_calculator_used', sourcePage, lengthInch: advised, productCategory: category });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [advised, sourcePage, category]);

  function productLink(target: HeightTarget, size: number, label: string) {
    return (
      <Link
        href={`${target.path}${filterQuery({ lengte: size })}#${target.anchor}`}
        onClick={() => trackEvent({ name: 'length_calculator_product_click', sourcePage, lengthInch: String(size), destinationPage: target.path })}
        className="inline-flex min-h-11 items-center font-semibold text-veld underline underline-offset-2"
      >
        {label}
      </Link>
    );
  }

  return (
    <div className="ph-no-capture" data-component="rekenhulp">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {TEXT.heightLabel}
        </label>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={MIN_HEIGHT_CM}
          max={MAX_HEIGHT_CM}
          value={height}
          onChange={(event) => setHeight(event.target.value)}
          aria-describedby={`${inputId}-hulp`}
          className="min-h-11 w-24 rounded-lg border border-lijngrijs bg-white px-3"
        />
        <span className="text-sm text-inkt/80">{TEXT.heightUnit}</span>
      </div>
      <noscript>
        <p className="mt-2 text-sm text-inkt/80">{TEXT.noScript}</p>
      </noscript>
      <div id={`${inputId}-hulp`} className="mt-2 text-sm text-inkt/80" aria-live="polite">
        {advice ? (
          <>
            <p className="text-base font-semibold text-inkt">
              {TEXT.advice}: {inch(advice.primaryInch)}
              {advice.alternativeInch !== undefined && ` (of ${inch(advice.alternativeInch)})`}
            </p>
            {sizeAdviceText(advice).map((line) => (
              <p key={line}>{line}</p>
            ))}
            {targets.map((target) => {
              const noun = TEXT.noun[target.category];
              const options = sizeOptions(advice, Object.keys(target.counts).map(Number));
              return (
                <ul key={target.category} className="mt-2">
                  {options.map((option) => (
                    <li key={option.inch}>
                      {option.available ? (
                        productLink(target, option.inch, TEXT.show(target.counts[option.inch]!, noun, inch(option.inch)))
                      ) : (
                        <>
                          <p>{TEXT.none(noun, inch(option.inch))}</p>
                          {option.shorter !== undefined && (
                            <>
                              {productLink(target, option.shorter, TEXT.shorter(target.counts[option.shorter]!, noun, inch(option.shorter)))}
                              <p>{TEXT.shorterNote}</p>
                            </>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              );
            })}
            {shareCard && <SizeCardShare advice={advice} heightCm={Number(height)} sourcePage={sourcePage} />}
          </>
        ) : height.length >= 3 ? (
          <p className="text-red-700">{TEXT.invalid(MIN_HEIGHT_CM, MAX_HEIGHT_CM)}</p>
        ) : (
          <p>{TEXT.help}</p>
        )}
      </div>
    </div>
  );
}
