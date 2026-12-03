import { brandFacts, catalogDeps, hasGroup, matchesType, shoeBrandPath, type ShoeBrand, type TypeFilter } from '@/catalog/shoes/brands';
import type { ShoeGroup } from '@/catalog/shoes/segments';
import { SHOE_BRAND_TEXT, priceRangeText } from '@/content/shoeBrands';
import { ShoeBrandCardLink } from './ShoeBrandLinks';

/** The brand cards on /hockeyschoenen: counts and price range per brand, within the chosen filters. */
export function ShoeBrandGrid({ brands, type, group }: { brands: readonly ShoeBrand[]; type?: TypeFilter; group?: ShoeGroup }) {
  const deps = catalogDeps();
  const shown = brands
    .map((brand) => ({ ...brand, lines: brand.lines.filter((l) => matchesType(l, type) && hasGroup(l, group)) }))
    .filter((brand) => brand.lines.length > 0);
  if (!shown.length) return <p className="mt-4 text-inkt/80">{SHOE_BRAND_TEXT.gridNone}</p>;
  const query = new URLSearchParams({ ...(type && { type }), ...(group && { leeftijd: group }) }).toString();
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((brand) => {
        const facts = brandFacts(brand, deps);
        const kinds = [
          ...(facts.veld ? [`veld ${facts.veld}`] : []),
          ...(facts.zaal ? [`zaal ${facts.zaal}`] : []),
          ...(facts.junior ? [`junior ${facts.junior}`] : []),
        ];
        return (
          <li key={brand.slug} className="card flex h-full flex-col p-5">
            <h3 className="text-lg font-bold">{brand.brand}</h3>
            <p className="mt-1 text-inkt/80">
              {facts.lines} {facts.lines === 1 ? 'modellijn' : 'modellijnen'}
            </p>
            <p className="mt-1 text-sm text-inkt/80">{kinds.length ? kinds.join(' · ') : 'veld of zaal nog niet bekend'}</p>
            <p className="mt-1 text-sm text-inkt/80">{facts.priceRange ? `${priceRangeText(facts.priceRange)} zonder verzending` : SHOE_BRAND_TEXT.noCurrentPrice}</p>
            <ShoeBrandCardLink
              merk={brand.slug}
              href={query ? `${shoeBrandPath(brand.brand)}?${query}` : shoeBrandPath(brand.brand)}
              className="mt-auto inline-flex min-h-11 items-center pt-2 font-semibold text-veld hover:underline"
            >
              {SHOE_BRAND_TEXT.cardLink(brand.brand)} →
            </ShoeBrandCardLink>
          </li>
        );
      })}
    </ul>
  );
}
