import '@/lib/zodSetup';
import { z } from 'zod';
import { CARBON_BAND_IDS, carbonBand, inCarbonBand, type CarbonBandId } from './carbonBands';
import { BOW_LABELS, EXPERIENCE_LABELS } from './labels';
import { getOffers, lowestTotal } from './offers';
import { ADULT_MIN_LENGTH_INCH, isJuniorStick } from './similar';
import { bowProfileSchema, experienceLevelSchema, type Brand, type Product } from './types';

/**
 * The catalog filters on /sticks and /zaalsticks (redesign fase 2,
 * 2026-11-03): a plain GET form, read on the server, so they work without
 * JavaScript and the canonical stays the unfiltered page. Unknown or
 * malformed values are ignored, never an error.
 */
export const BUDGET_STEPS = [50, 100, 150, 200, 300] as const;

/** Junior = only made in lengths under 36.5 inch; volwassen = made in 36.5 inch or longer. */
export const STICK_GROUPS = ['junior', 'volwassen'] as const;
export type StickGroup = (typeof STICK_GROUPS)[number];
export const STICK_GROUP_LABELS: Record<StickGroup, string> = {
  junior: 'Junior (tot 36")',
  volwassen: `Volwassen (vanaf ${String(ADULT_MIN_LENGTH_INCH).replace('.', ',')}")`,
};

const filterSchema = z.object({
  brand: z.string().optional(),
  groep: z.enum(STICK_GROUPS).optional().catch(undefined),
  carbon: z.enum(CARBON_BAND_IDS).optional().catch(undefined),
  niveau: experienceLevelSchema.optional().catch(undefined),
  bow: bowProfileSchema.optional().catch(undefined),
  // Whole and half inches (36,5" exists). The upper bound is above the longest stick on offer: it was 39
  // while the list offered 39,5" from the catalog, and that choice was silently ignored (2026-12-04).
  lengte: z.coerce
    .number()
    .min(18)
    .max(42)
    .refine((n) => Number.isInteger(n * 2))
    .optional()
    .catch(undefined),
  budget: z.coerce
    .number()
    .refine((n) => (BUDGET_STEPS as readonly number[]).includes(n))
    .optional()
    .catch(undefined),
});

export type CatalogFilters = {
  brand?: Brand;
  groep?: StickGroup;
  carbon?: CarbonBandId;
  niveau?: z.infer<typeof experienceLevelSchema>;
  bow?: z.infer<typeof bowProfileSchema>;
  lengte?: number;
  budget?: number;
};

export function parseCatalogFilters(
  params: Record<string, string | string[] | undefined>,
  brands: readonly Brand[],
): CatalogFilters {
  const first = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) || undefined;
  };
  const parsed = filterSchema.parse({
    brand: first('brand'),
    groep: first('groep'),
    carbon: first('carbon'),
    niveau: first('niveau'),
    bow: first('bow'),
    lengte: first('lengte'),
    budget: first('budget'),
  });
  const brand = brands.find((b) => b === parsed.brand);
  return {
    ...(brand && { brand }),
    ...(parsed.groep && { groep: parsed.groep }),
    ...(parsed.carbon && { carbon: parsed.carbon }),
    ...(parsed.niveau && { niveau: parsed.niveau }),
    ...(parsed.bow && { bow: parsed.bow }),
    ...(parsed.lengte !== undefined && { lengte: parsed.lengte }),
    ...(parsed.budget !== undefined && { budget: parsed.budget }),
  };
}

/** The query keys the stick filters read (src/lib/filterRoutes.ts routes them to the dynamic view). */
export const CATALOG_FILTER_KEYS = Object.keys(filterSchema.shape);

/** True when the address has no filter field at all (not even an empty "Alle ..."): the form has not been used. */
export const isUntouched = (params: Record<string, string | string[] | undefined>) =>
  Object.keys(filterSchema.shape).every((key) => params[key] === undefined);

export const hasFilters = (filters: CatalogFilters) => Object.keys(filters).length > 0;

/**
 * The price a visitor sees first: the lowest current shop total (fresh and
 * in stock), otherwise the indicative price. With a length filter, only
 * shops with that length count.
 */
export function shownPrice(product: Product, now: Date, length?: number): number {
  return lowestTotal(getOffers(product), { size: length ?? null, now }) ?? product.priceIndicativeEur.value;
}

export function applyCatalogFilters(products: readonly Product[], filters: CatalogFilters, now: Date): Product[] {
  return products.filter(
    (p) =>
      (!filters.brand || p.brand === filters.brand) &&
      (!filters.groep || isJuniorStick(p) === (filters.groep === 'junior')) &&
      (!filters.carbon || inCarbonBand(p, filters.carbon)) &&
      (!filters.niveau || p.experienceLevel.value === filters.niveau) &&
      (!filters.bow || p.bowProfile?.value === filters.bow) &&
      (filters.lengte === undefined || p.lengthsInches.value.includes(filters.lengte)) &&
      (filters.budget === undefined || shownPrice(p, now, filters.lengte) <= filters.budget),
  );
}

/** What each active filter says, in the order of the form. */
export function filterLabels(filters: CatalogFilters): { key: keyof CatalogFilters; label: string }[] {
  const labels: { key: keyof CatalogFilters; label: string | undefined }[] = [
    { key: 'groep', label: filters.groep && STICK_GROUP_LABELS[filters.groep] },
    { key: 'niveau', label: filters.niveau && EXPERIENCE_LABELS[filters.niveau] },
    { key: 'lengte', label: filters.lengte === undefined ? undefined : `${String(filters.lengte).replace('.', ',')}"` },
    { key: 'budget', label: filters.budget === undefined ? undefined : `Tot €${filters.budget}` },
    { key: 'bow', label: filters.bow && BOW_LABELS[filters.bow] },
    { key: 'carbon', label: filters.carbon && `Carbon: ${carbonBand(filters.carbon).label.toLowerCase()}` },
    { key: 'brand', label: filters.brand },
  ];
  return labels.flatMap(({ key, label }) => (label ? [{ key, label }] : []));
}

export { filterQuery } from './filterQuery';
