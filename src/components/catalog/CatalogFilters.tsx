import Link from '@/components/ui/Link';
import { BOW_LABELS, EXPERIENCE_LABELS } from '@/catalog/labels';
import { CARBON_BANDS, type CarbonBandId } from '@/catalog/carbonBands';
import { BUDGET_STEPS, hasFilters, STICK_GROUP_LABELS, STICK_GROUPS, type CatalogFilters as Filters } from '@/catalog/filters';
import type { BowProfile, Brand, ExperienceLevel } from '@/catalog/types';
import { buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';
import { FilterTracking } from './FilterTracking';

const inch = (n: number) => `${String(n).replace('.', ',')}"`;

/**
 * Preselected while the visitor has not used the form (owner, 2026-12-03): the most chosen adult length
 * and budget, so the opened list shows at once that there is something above and below. The list on the
 * page stays unfiltered until "Toon sticks", and a note under the form says so.
 */
export const PRESELECTED = { lengte: 36.5, budget: 100 } as const;

export type Preselection = { lengte?: number; budget?: number };

/**
 * Filter form above the catalog (redesign fase 2): a plain GET form, so it
 * works without JavaScript and every filtered list is a normal page with its
 * own URL. Only values that occur in the list are offered.
 */
export function CatalogFilters({
  action,
  filters,
  brands,
  bows,
  lengths,
  carbons = [],
  untouched = false,
  anchor = 'alle-veldsticks',
  preselected = PRESELECTED,
}: {
  action: '/sticks' | '/zaalsticks';
  filters: Filters;
  brands: readonly Brand[];
  bows: readonly BowProfile[];
  lengths: readonly number[];
  /** The carbon ranges that occur in the list. */
  carbons?: readonly CarbonBandId[];
  /** True while the address carries no filter field at all: only then the preselection applies, so a chosen "Alle lengtes" stays. */
  untouched?: boolean;
  /** The heading of the list on that page: the form lands there. */
  anchor?: string;
  /** Length and budget shown on an unused form; leave one out when the list has nothing for it. */
  preselected?: Preselection;
}) {
  const readyLength = untouched && preselected.lengte !== undefined && lengths.includes(preselected.lengte) ? preselected.lengte : undefined;
  const readyBudget = untouched ? preselected.budget : undefined;
  const length = filters.lengte ?? readyLength;
  const budget = filters.budget ?? readyBudget;
  const ready = [readyLength !== undefined && inch(readyLength), readyBudget !== undefined && `tot €${readyBudget}`].filter(Boolean);
  const field = 'block w-full min-h-11 rounded-xl border border-rand bg-white px-3 text-sm text-inkt';
  const label = 'block text-xs font-semibold tracking-wide text-lijngrijs uppercase';
  return (
    <FilterTracking page={action === '/sticks' ? 'sticks' : 'zaalsticks'}>
      <form
        // New values after a client-side navigation ("Wis filters") need new selects: they are uncontrolled.
        key={`${untouched}-${JSON.stringify(filters)}`}
        method="get"
        action={`${action}#${anchor}`}
        role="search"
        aria-label="Sticks filteren"
        className="card p-4 sm:p-5"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-groep" className={label}>
              Voor wie
            </label>
            <select id="filter-groep" name="groep" defaultValue={filters.groep ?? ''} className={`mt-1 ${field}`}>
              <option value="">Junior en volwassen</option>
              {STICK_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {STICK_GROUP_LABELS[group]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-niveau" className={label}>
              Niveau
            </label>
            <select id="filter-niveau" name="niveau" defaultValue={filters.niveau ?? ''} className={`mt-1 ${field}`}>
              <option value="">Alle niveaus</option>
              {(Object.keys(EXPERIENCE_LABELS) as ExperienceLevel[]).map((level) => (
                <option key={level} value={level}>
                  {EXPERIENCE_LABELS[level]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-lengte" className={label}>
              Lengte
            </label>
            <select id="filter-lengte" name="lengte" defaultValue={length?.toString() ?? ''} className={`mt-1 ${field}`}>
              <option value="">Alle lengtes</option>
              {lengths.map((option) => (
                <option key={option} value={option}>
                  {inch(option)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-budget" className={label}>
              Budget
            </label>
            <select id="filter-budget" name="budget" defaultValue={budget?.toString() ?? ''} className={`mt-1 ${field}`}>
              <option value="">Elk budget</option>
              {BUDGET_STEPS.map((step) => (
                <option key={step} value={step}>
                  Tot €{step}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-bow" className={label}>
              Kromming
            </label>
            <select id="filter-bow" name="bow" defaultValue={filters.bow ?? ''} className={`mt-1 ${field}`}>
              <option value="">Elke kromming</option>
              {bows.map((bow) => (
                <option key={bow} value={bow}>
                  {BOW_LABELS[bow]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-carbon" className={label}>
              Carbon
            </label>
            <select id="filter-carbon" name="carbon" defaultValue={filters.carbon ?? ''} className={`mt-1 ${field}`}>
              <option value="">Elk percentage</option>
              {CARBON_BANDS.filter((band) => carbons.includes(band.id)).map((band) => (
                <option key={band.id} value={band.id}>
                  {band.label}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <label htmlFor="filter-merk" className={label}>
              Merk
            </label>
            <select id="filter-merk" name="brand" defaultValue={filters.brand ?? ''} className={`mt-1 ${field}`}>
              <option value="">Alle merken</option>
              {brands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="submit" className={`${buttonBaseClasses} ${buttonVariantClasses.primary} min-h-11`}>
            Toon sticks
          </button>
          {hasFilters(filters) && (
            <Link href={action} className="text-sm font-semibold text-veld hover:underline">
              Wis filters
            </Link>
          )}
          {ready.length > 0 && (
            <p className="text-xs text-inkt/80">
              {ready.join(' en ')} {ready.length > 1 ? 'staan' : 'staat'} alvast klaar. De lijst filtert pas na &quot;Toon sticks&quot;.
            </p>
          )}
          <p className="text-xs text-lijngrijs">
            Budget telt de laagste actuele winkelprijs incl. verzending, of de richtprijs als er geen actuele prijs is.
          </p>
        </div>
      </form>
    </FilterTracking>
  );
}
