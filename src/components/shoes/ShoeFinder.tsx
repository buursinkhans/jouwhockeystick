import { SHOES_PATH } from '@/catalog/shoes';
import { filterQuery, shoeBrandPath, type FacetOption, type FilterKey, type ShoeBrand, type ShoeFilters } from '@/catalog/shoes/brands';
import type { ColourFamily } from '@/catalog/shoes/colours';
import type { ShoeSegment } from '@/catalog/shoes/segments';
import { FINDER_TEXT, budgetOptionLabel } from '@/content/shoeBrands';
import { ShoeFilterLink } from './ShoeBrandLinks';

type Props = {
  page: 'overzicht' | 'merk';
  /** On a brand page the brand is fixed: no brand step. */
  brand?: ShoeBrand;
  brands: readonly ShoeBrand[];
  filters: ShoeFilters;
  facets: Record<FilterKey, FacetOption[]>;
  /** Models that fit the choices so far. */
  count: number;
  /** Models of the page without any choice: the "any" option of a step counts back to this. */
  anyCount: (key: FilterKey) => number;
};

/**
 * The shoe finder (decision log 2026-12-04): one question at a time on a phone, all of them side by side
 * from lg, with the number of shoes each answer leaves. Every answer is a plain link, so it works without
 * JavaScript and every choice has its own address; the canonical stays the page without choices. The
 * "game" is the count going down to your pair, never points or "best".
 */
export function ShoeFinder({ page, brand, brands, filters, facets, count, anyCount }: Props) {
  const steps: FilterKey[] = page === 'merk' ? ['wie', 'type', 'budget', 'kleur'] : ['wie', 'type', 'budget', 'kleur', 'merk'];
  const done = steps.filter((key) => filters[key] !== undefined).length;
  const active = steps.find((key) => filters[key] === undefined);
  const base = brand ? shoeBrandPath(brand.brand) : SHOES_PATH;
  const merk = brand?.slug;
  // Choosing a brand on the overview goes to that brand page, the other choices kept.
  const hrefFor = (key: FilterKey, value: string) =>
    key === 'merk' && value !== 'alle' ? `${shoeBrandPath(brands.find((b) => b.slug === value)!.brand)}${filterQuery(filters, ['merk'])}` : `${base}${filterQuery({ ...filters, [key]: value })}`;
  const without = (key: FilterKey) => `${base}${filterQuery(filters, [key])}`;
  const group = filters.wie === 'junior' ? 'junior' : 'senior';

  const label = (key: FilterKey, value: string): string => {
    if (value === 'alle') return FINDER_TEXT.steps[key].any;
    if (key === 'wie') return FINDER_TEXT.who[value as 'heren'];
    if (key === 'type') return FINDER_TEXT.type[value as 'veld'];
    if (key === 'budget') return budgetOptionLabel(value as ShoeSegment, group);
    if (key === 'kleur') return FINDER_TEXT.colour[value as ColourFamily];
    return brands.find((b) => b.slug === value)?.brand ?? value;
  };

  const chip = 'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium';
  const swatch: Partial<Record<ColourFamily, string>> = {
    wit: 'bg-white', zwart: 'bg-inkt', grijs: 'bg-gray-400', blauw: 'bg-veld', groen: 'bg-green-600', geel: 'bg-yellow-400',
    oranje: 'bg-bal', rood: 'bg-red-600', roze: 'bg-pink-400', paars: 'bg-purple-600', bruin: 'bg-amber-800',
    multicolor: 'bg-[conic-gradient(var(--color-bal),var(--color-veld),#16a34a,var(--color-bal))]',
  };

  return (
    <section aria-labelledby="finder-kop" className="card p-4 sm:p-6">
      {/* Title left, the count right, on one row also on a phone: the first question stays in view. */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="finder-kop" className="text-xl font-bold sm:text-2xl">
            {FINDER_TEXT.heading}
          </h2>
          <p className="mt-0.5 text-sm text-lijngrijs">{FINDER_TEXT.step(done, steps.length)}</p>
        </div>
        <p className="shrink-0 text-right leading-tight" aria-live="polite">
          <span className="block font-heading text-2xl font-extrabold text-veld tabular-nums sm:text-3xl">{count}</span>
          <span className="text-xs text-inkt/80 sm:text-sm">{FINDER_TEXT.fits(count)}</span>
        </p>
      </div>
      {/* Progress: one bar per step, filled when answered. */}
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {steps.map((key) => (
          <span key={key} className={`h-1.5 flex-1 rounded-full ${filters[key] !== undefined ? 'bg-veld' : 'bg-rand'}`} />
        ))}
      </div>

      <ol className="mt-5 grid gap-3 lg:grid-cols-2">
        {steps.map((key, index) => {
          const value = filters[key];
          const isActive = key === active;
          const options = facets[key];
          return (
            <li key={key} className={`rounded-2xl border p-3 sm:p-4 ${isActive ? 'border-veld bg-mist' : 'border-rand'} ${key === 'kleur' || key === 'merk' ? 'lg:col-span-2' : ''}`}>
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${value !== undefined ? 'bg-veld text-white' : isActive ? 'border-2 border-veld text-veld' : 'border border-rand text-lijngrijs'}`}
                  aria-hidden="true"
                >
                  {value !== undefined ? '✓' : index + 1}
                </span>
                <h3 className="text-base font-bold">{FINDER_TEXT.steps[key].title}</h3>
                {value !== undefined && (
                  <span className="ml-auto flex items-center gap-3 text-sm">
                    <span className="font-semibold text-inkt">{label(key, value)}</span>
                    <ShoeFilterLink page={page} merk={merk} filter="wijzig" value={key} href={without(key)} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
                      {FINDER_TEXT.change}
                    </ShoeFilterLink>
                  </span>
                )}
              </div>
              {value === undefined && (
                // The step being asked is open everywhere; later steps open on a wide screen only.
                <ul className={`mt-3 flex-wrap gap-2 ${isActive ? 'flex' : 'hidden lg:flex'}`}>
                  <li>
                    <ShoeFilterLink page={page} merk={merk} filter={key} value="alle" href={hrefFor(key, 'alle')} className={`${chip} border-lijngrijs bg-white text-inkt hover:border-veld`}>
                      {FINDER_TEXT.steps[key].any}
                      <span className="text-lijngrijs tabular-nums">{anyCount(key)}</span>
                    </ShoeFilterLink>
                  </li>
                  {options.map((option) => (
                    <li key={option.value}>
                      {option.count === 0 ? (
                        <span aria-disabled="true" className={`${chip} cursor-not-allowed border-rand text-lijngrijs/70 line-through decoration-transparent`}>
                          {key === 'kleur' && <span className={`h-3.5 w-3.5 rounded-full border border-rand ${swatch[option.value as ColourFamily] ?? ''}`} />}
                          {label(key, option.value)}
                          <span className="tabular-nums">0</span>
                        </span>
                      ) : (
                        <ShoeFilterLink page={page} merk={merk} filter={key} value={option.value} href={hrefFor(key, option.value)} className={`${chip} border-lijngrijs bg-white text-inkt hover:border-veld`}>
                          {key === 'kleur' && <span className={`h-3.5 w-3.5 rounded-full border border-rand ${swatch[option.value as ColourFamily] ?? ''}`} />}
                          {label(key, option.value)}
                          <span className="text-lijngrijs tabular-nums">{option.count}</span>
                        </ShoeFilterLink>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {isActive && key === 'budget' && filters.wie === 'junior' && <p className="mt-2 text-sm text-inkt/80">{FINDER_TEXT.juniorBudget}</p>}
              {key === 'kleur' && value !== undefined && value !== 'alle' && <p className="mt-2 text-xs text-lijngrijs">{FINDER_TEXT.colourNote}</p>}
            </li>
          );
        })}
      </ol>

      {count === 0 ? (
        <div className="mt-5 rounded-2xl bg-krijt p-4">
          <p className="font-semibold">{FINDER_TEXT.none}</p>
          <p className="mt-1 text-sm text-inkt/80">{FINDER_TEXT.noneHint}</p>
        </div>
      ) : (
        (count <= 5 || !active) &&
        done > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-krijt p-4">
            <div>
              <p className="text-lg font-bold">{FINDER_TEXT.found(count)}</p>
              <p className="text-sm text-inkt/80">{FINDER_TEXT.foundNext}</p>
            </div>
            <a href={`${SHOES_PATH}#pascontrole`} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
              {FINDER_TEXT.fitCheck} →
            </a>
          </div>
        )
      )}

      {done > 0 && (
        <p className="mt-3">
          <ShoeFilterLink page={page} merk={merk} filter="opnieuw" value="alle" href={base} className="inline-flex min-h-11 items-center text-sm font-semibold text-veld hover:underline">
            {FINDER_TEXT.reset}
          </ShoeFilterLink>
        </p>
      )}
    </section>
  );
}
