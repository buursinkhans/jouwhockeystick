import { getOffers } from '@/catalog/offers';
import type { Product } from '@/catalog/types';
import type { RetailerPlacement } from '@/lib/retailers';
import { OfferCardSummary } from './OfferCardSummary';
import { compareHref } from './WhereToBuy';

/**
 * Under every stick card (catalog, compare page, indoor selector): the lowest
 * current total, the number of shops, "Bekijk maten en prijzen" to the stick page
 * and a direct link to the shop of that price (OfferCardSummary). No current
 * price: the indicative price, marked as such.
 */
export function OfferSummary({
  product,
  placement,
  alignActions,
}: {
  product: Product;
  placement: RetailerPlacement;
  alignActions?: boolean;
}) {
  return (
    <OfferCardSummary
      brand={product.brand}
      productName={product.name}
      item={{ productSlug: product.slug, productType: 'stick', checked: product.feedImport === undefined }}
      placement={placement}
      offers={getOffers(product)}
      compareHref={compareHref(product, null)}
      indicativeEur={product.priceIndicativeEur.value}
      alignActions={alignActions}
    />
  );
}
