import { productPath } from '@/catalog/paths';
import Link from '@/components/ui/Link';
import type { Product } from '@/catalog/types';
import { OfferSummary } from '@/components/offers/OfferSummary';
import { ProductImage } from './ProductImage';
import { ProductProsAndCons } from './ProductProsAndCons';
import { ProductFacts } from './ProductFacts';
import { CompareToggle } from '@/components/compare/CompareToggle';
import type { RetailerPlacement } from '@/lib/retailers';
import { inch } from '@/content/offers';

/**
 * Fills the height of its grid cell, with the shop row pinned to the
 * bottom, so cards in one row line up regardless of text length.
 */
export function ProductCard({
  product,
  placement = 'catalogus',
  showLengths = false,
}: {
  product: Product;
  /** Where the card sits, for the shop links (bol.com sub-ID and the other networks). */
  placement?: RetailerPlacement;
  /** The lengths it comes in (on /zaalsticks, where visitors filter on length; 2026-11-09). */
  showLengths?: boolean;
}) {
  const lengths = product.lengthsInches.value;
  return (
    // Fase 7: the whole card opens the stick page (the name's link is stretched
    // over it); the shop row sits above that layer so it stays its own link.
    <article className="group pc">
      <div className="pc-media">
        <ProductImage product={product} className="pc-img" />
      </div>
      <p className="pc-brand">
        {product.brand}
      </p>
      <h3 className="pc-name">
        <Link
          href={productPath(product)}
          className="pc-link"
        >
          {product.name}
        </Link>
      </h3>
      <ProductFacts product={product} />
      {showLengths && lengths.length > 0 && (
        <p className="mt-2 text-sm text-inkt/80">
          <span className="font-semibold text-inkt">Maten:</span> {lengths.map(inch).join(', ')}
        </p>
      )}
      <p className="pc-summary">
        {product.summary}
      </p>
      <div className="pc-split">
        <ProductProsAndCons product={product} limit={1} stacked compact />
      </div>
      <div className="pc-foot">
        <OfferSummary product={product} placement={placement} />
        <div className="pc-compare">
          <CompareToggle slug={product.slug} name={product.name} />
        </div>
      </div>
    </article>
  );
}
