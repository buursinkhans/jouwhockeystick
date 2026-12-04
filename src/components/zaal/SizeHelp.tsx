'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { MAX_HEIGHT_CM, MIN_HEIGHT_CM, sizeAdviceFor, sizeOptions } from '@/catalog/indoorFinder';
import { ZAAL } from '@/content/zaal';
import { inch } from '@/content/offers';
import { sizeAdviceText } from '@/content/stickwijzer/resultCopy';
import { filterQuery } from '@/catalog/filters';
import { LENGTH_TABLE_PATH } from '@/lib/site';

const TEXT = ZAAL.sizeHelp;
const subscribe = () => () => {};

/**
 * "Weet je je maat niet?" under the filters on /zaalsticks (2026-12-04): a
 * height gives the length advice of the stickwijzer, with a link to the list
 * filtered on that stick length. The height itself stays in this component:
 * not in the address, not in an event (ph-no-capture keeps autocapture out).
 * Without JavaScript only the link to the length table shows.
 */
export function SizeHelp({ lengths }: { lengths: readonly number[] }) {
  const [height, setHeight] = useState('');
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  const heightCm = height === '' ? NaN : Number(height);
  const advice = sizeAdviceFor(heightCm);
  const link = (size: number) => `/zaalsticks${filterQuery({ lengte: size })}#alle-zaalsticks`;

  return (
    <details className="ph-no-capture card p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-inkt">{TEXT.summary}</summary>
      {inBrowser && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label htmlFor="zaal-lengte" className="text-sm font-semibold">
              {TEXT.heightLabel}
            </label>
            <input
              id="zaal-lengte"
              type="number"
              inputMode="numeric"
              min={MIN_HEIGHT_CM}
              max={MAX_HEIGHT_CM}
              value={height}
              onChange={(event) => setHeight(event.target.value)}
              aria-describedby="zaal-lengte-hulp"
              className="min-h-11 w-24 rounded-lg border border-lijngrijs bg-white px-3"
            />
            <span className="text-sm text-inkt/80">{TEXT.heightUnit}</span>
          </div>
          <div id="zaal-lengte-hulp" className="mt-2 text-sm text-inkt/80" aria-live="polite">
            {advice ? (
              <>
                <p className="font-semibold text-inkt">
                  {TEXT.advice}: {inch(advice.primaryInch)}
                  {advice.alternativeInch !== undefined && ` (of ${inch(advice.alternativeInch)})`}
                </p>
                {sizeAdviceText(advice).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <ul className="mt-2 space-y-1">
                  {sizeOptions(advice, lengths).map((option) => (
                    <li key={option.inch}>
                      {option.available ? (
                        <Link href={link(option.inch)} className="inline-flex min-h-11 items-center font-semibold text-veld underline">
                          {TEXT.show(inch(option.inch))}
                        </Link>
                      ) : (
                        <>
                          <span>{TEXT.none(inch(option.inch))}</span>{' '}
                          {option.shorter !== undefined && (
                            <Link href={link(option.shorter)} className="font-semibold text-veld underline">
                              {TEXT.shorter(inch(option.shorter))}
                            </Link>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            ) : height.length >= 3 ? (
              <p className="text-red-700">{TEXT.invalid(MIN_HEIGHT_CM, MAX_HEIGHT_CM)}</p>
            ) : (
              <p>{TEXT.help}</p>
            )}
          </div>
        </>
      )}
      <p className="mt-2 text-sm">
        <Link href={LENGTH_TABLE_PATH} className="text-veld underline">
          {TEXT.table}
        </Link>
      </p>
    </details>
  );
}
