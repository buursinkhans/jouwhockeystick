import Link from '@/components/ui/Link';
import type { Ladder } from '@/catalog/shoes/brands';
import { SEGMENTS, type ShoeSegment } from '@/catalog/shoes/segments';
import { FINDER_TEXT, SHOE_BRAND_TEXT, segmentRange } from '@/content/shoeBrands';
import { CardClickTracking } from '@/components/catalog/CardClickTracking';
import { ShoeLineCard } from './ShoeLineCard';

/** The facts of a model line that the click measurement reads (src/lib/analytics/cardClick.ts). */
function cardData(entry: Ladder['segments'][ShoeSegment][number]) {
  return {
    'data-slug': entry.linked.slug,
    'data-checked': entry.checked,
    'data-brand': entry.line.brand,
    'data-type': 'schoen',
  } as const;
}

/**
 * The shoes that fit the choices, per group (heren en dames, junior) and price segment. Cheapest first
 * inside a segment; with a budget chosen only that segment. `cap` keeps a long list short on the overview:
 * the rest is one click away (the budget filter for that segment).
 */
export function ShoeResults({
  ladders,
  budget,
  cap,
  moreHref,
  filtered = false,
}: {
  ladders: readonly Ladder[];
  budget?: ShoeSegment;
  cap?: number;
  moreHref?: (segment: ShoeSegment) => string;
  /** True when the visitor chose a filter (voor wie, veld of zaal, budget, kleur); the click then says so. */
  filtered?: boolean;
}) {
  const shown = budget ? [budget] : SEGMENTS;
  return (
    <div className="space-y-12">
      {ladders.map((ladder) => (
        <section key={ladder.group} aria-labelledby={`groep-${ladder.group}`}>
          <h2 id={`groep-${ladder.group}`} className="text-2xl font-bold">
            {SHOE_BRAND_TEXT.groupHeading[ladder.group]} <span className="font-normal text-lijngrijs">({FINDER_TEXT.results(ladder.count)})</span>
          </h2>
          {/* One column on a phone; the three segments side by side only on a wide screen. */}
          <div className={`mt-4 grid gap-8 ${shown.length > 1 ? 'lg:grid-cols-3 lg:gap-4' : ''}`}>
            {shown.map((segment) => {
              const entries = ladder.segments[segment];
              const visible = cap ? entries.slice(0, cap) : entries;
              return (
                <div key={segment}>
                  <h3 className="text-xl font-bold">
                    {SHOE_BRAND_TEXT.segmentHeading[segment]} <span className="text-base font-normal text-lijngrijs">({entries.length})</span>
                  </h3>
                  <p className="text-sm text-lijngrijs">Adviesprijs {segmentRange(segment, ladder.group)}</p>
                  {entries.length === 0 ? (
                    <p className="mt-3 text-sm text-inkt/80">{SHOE_BRAND_TEXT.emptySegment}</p>
                  ) : (
                    <CardClickTracking page="hockeyschoenen" filtered={filtered}>
                      <ul className={`mt-3 grid gap-4 sm:grid-cols-2 ${shown.length > 1 ? 'lg:grid-cols-1' : 'lg:grid-cols-3'}`}>
                        {visible.map((entry) => (
                          <li key={entry.line.key} {...cardData(entry)}>
                            <ShoeLineCard entry={entry} />
                          </li>
                        ))}
                      </ul>
                    </CardClickTracking>
                  )}
                  {moreHref && entries.length > visible.length && (
                    <Link href={moreHref(segment)} scroll={false} className="mt-3 inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
                      Alle {entries.length} in {SHOE_BRAND_TEXT.segmentHeading[segment].toLowerCase()} →
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
          {ladder.unpriced.length > 0 && !budget && (
            <div className="mt-6">
              <h3 className="text-lg font-bold">{SHOE_BRAND_TEXT.unpricedHeading}</h3>
              <CardClickTracking page="hockeyschoenen" filtered={filtered}>
                <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(cap ? ladder.unpriced.slice(0, cap) : ladder.unpriced).map((entry) => (
                    <li key={entry.line.key} {...cardData(entry)}>
                      <ShoeLineCard entry={entry} />
                    </li>
                  ))}
                </ul>
              </CardClickTracking>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
