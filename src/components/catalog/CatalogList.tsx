import Link from '@/components/ui/Link';
import { filterLabels, filterQuery, type CatalogFilters } from '@/catalog/filters';
import { LIST_TEXT } from '@/content/catalogLists';
import type { Brand } from '@/catalog/types';
import { nlDate } from '@/lib/dates';

/** The parts /sticks and /zaalsticks share around their list. */

/** When the shop feeds were read, above the filters. */
export function FeedDatesLine({ dates }: { dates: { from: string; to: string } | null | undefined }) {
  if (!dates) return null;
  return (
    <p className="text-sm text-lijngrijs">
      Aanbod en winkelprijzen gelezen{' '}
      {dates.from === dates.to ? (
        <>
          op <time dateTime={dates.to}>{nlDate(dates.to)}</time>
        </>
      ) : (
        <>
          tussen <time dateTime={dates.from}>{nlDate(dates.from)}</time> en{' '}
          <time dateTime={dates.to}>{nlDate(dates.to)}</time>
        </>
      )}
    </p>
  );
}

const PILL = 'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium';
const pill = (active: boolean) => `${PILL} ${active ? 'border-veld bg-veld text-white' : 'border-lijngrijs text-inkt/80 hover:border-veld'}`;

/** One button per brand above the unfiltered list. */
export function BrandPills({ path, brands, active }: { path: string; brands: readonly Brand[]; active?: Brand }) {
  return (
    <div className="mt-6 flex flex-wrap gap-2">
      <Link href={path} aria-current={!active ? 'page' : undefined} className={pill(!active)}>
        Alle merken
      </Link>
      {brands.map((brand) => (
        <Link
          key={brand}
          href={`${path}?brand=${encodeURIComponent(brand)}`}
          data-brand={brand}
          aria-current={active === brand ? 'page' : undefined}
          className={pill(active === brand)}
        >
          {brand}
        </Link>
      ))}
    </div>
  );
}

/**
 * The active filters above a filtered list. Each one is a link to the same
 * list without it, so removing works without JavaScript.
 */
export function ActiveFilters({
  path,
  anchor,
  filters,
  withoutCarbon,
}: {
  path: string;
  anchor: string;
  filters: CatalogFilters;
  /** Sticks without a stated carbon percentage: they never match a carbon range. */
  withoutCarbon: number;
}) {
  const active = filterLabels(filters);
  return (
    <div className="mt-3">
      <ul aria-label={LIST_TEXT.active} className="flex flex-wrap items-center gap-2">
        {active.map(({ key, label }) => {
          const query = filterQuery({ ...filters, [key]: undefined });
          return (
            <li key={key}>
              <Link
                href={`${path}${query}${query ? `#${anchor}` : ''}`}
                aria-label={LIST_TEXT.remove(label)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-veld bg-white px-4 text-sm font-medium text-veld hover:bg-krijt"
              >
                {label}
                <span aria-hidden="true">×</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link href={path} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-veld underline hover:no-underline">
            {LIST_TEXT.clear}
          </Link>
        </li>
      </ul>
      {filters.lengte !== undefined && <p className="mt-2 text-xs text-inkt/80">{LIST_TEXT.lengthNote}</p>}
      {filters.carbon && withoutCarbon > 0 && <p className="mt-1 text-xs text-inkt/80">{LIST_TEXT.carbonNote(withoutCarbon)}</p>}
    </div>
  );
}

/** The numbered pages under a filtered list; every page keeps the filters. */
export function PageLinks({
  path,
  anchor,
  filters,
  pageCount,
  current,
}: {
  path: string;
  anchor: string;
  filters: CatalogFilters;
  pageCount: number;
  current: number;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagina's" className="mt-8 flex flex-wrap items-center gap-2">
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={`${path}${filterQuery(filters, n > 1 ? { pagina: String(n) } : {})}#${anchor}`}
          aria-current={n === current ? 'page' : undefined}
          className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 text-sm font-medium ${
            n === current ? 'border-veld bg-veld text-white' : 'border-rand text-inkt/80 hover:border-veld'
          }`}
        >
          {n}
        </Link>
      ))}
    </nav>
  );
}
