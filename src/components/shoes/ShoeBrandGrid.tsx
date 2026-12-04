import { brandFacts, catalogDeps, shoeBrandPath, type ShoeBrand } from '@/catalog/shoes/brands';
import { SHOE_BRAND_TEXT, priceRangeText } from '@/content/shoeBrands';
import { ShoeBrandCardLink } from './ShoeBrandLinks';

/** The brand cards on /hockeyschoenen: counts and price range per brand, within the chosen filters. */
export function ShoeBrandGrid({ brands }: { brands: readonly ShoeBrand[] }) {
  const deps = catalogDeps();
  const shown = brands;
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shown.map((brand) => {
        const facts = brandFacts(brand, deps);
        const kinds = [
          ...(facts.veld ? [`veld ${facts.veld}${facts.unknown ? ` (${facts.unknown} niet bevestigd)` : ''}`] : []),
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
              href={shoeBrandPath(brand.brand)}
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
