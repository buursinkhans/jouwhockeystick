import Link from 'next/link';
import { shoePath } from '@/catalog/shoes';
import type { LadderEntry } from '@/catalog/shoes/brands';
import { OfferCardSummary } from '@/components/offers/OfferCardSummary';
import { SHOE_BRAND_TEXT, priceRangeText } from '@/content/shoeBrands';
import { ShoeImage } from './ShoeImage';
import { ShoeSegmentProvider } from './ShoeSegmentProvider';

/**
 * One model line in a price ladder: photo, name, field or indoor, versions, price range, shops, and the
 * shop button of the cheapest version (the same summary as every card, with its partner link note).
 */
export function ShoeLineCard({ entry }: { entry: LadderEntry }) {
  const { line, linked, cheapest } = entry;
  // Only the versions that fit the choices (voor wie, kleur).
  const groupVersions = line.versions.filter((v) => v.slugs.some((slug) => entry.slugs.includes(slug))).map((v) => v.label);
  return (
    <article className="card flex h-full flex-col p-4">
      <div className="flex h-36 items-center justify-center">
        <ShoeImage shoe={linked} className="h-32 w-32" />
      </div>
      <h4 className="mt-3 text-base leading-snug font-bold text-inkt">
        <Link href={shoePath(linked)} className="inline-flex min-h-8 items-center hover:text-veld hover:underline">
          {line.brand} {line.name}
        </Link>
      </h4>
      {entry.checked && (
        <p className="mt-1 inline-flex w-fit items-center rounded-full border border-veld/35 bg-mist px-2.5 py-0.5 text-xs font-semibold text-veld">
          {SHOE_BRAND_TEXT.checkedBadge}
        </p>
      )}
      <p className="mt-1 text-sm text-inkt/80">
        {SHOE_BRAND_TEXT.categoryLabel[line.category]} · {SHOE_BRAND_TEXT.versions}: {groupVersions.join(', ')}
      </p>
      <p className="mt-1 text-sm text-inkt/80">
        {/* This line is about every version shown; the price and button below are about one of them. */}
        {entry.slugs.length > 1 && `${SHOE_BRAND_TEXT.allVersions}: `}
        {entry.priceRange ? `${priceRangeText(entry.priceRange)} zonder verzending` : SHOE_BRAND_TEXT.noCurrentPrice} · {SHOE_BRAND_TEXT.shops(entry.shopCount)}
      </p>
      <div className="mt-auto pt-4">
        <ShoeSegmentProvider value={entry.segment ? { segment: entry.segment, group: entry.group } : null}>
          <OfferCardSummary
            brand={cheapest.brand}
            productName={`${cheapest.brand} ${cheapest.model}`}
            item={{ productSlug: cheapest.slug, productType: 'schoen', checked: entry.checked }}
            placement="schoenencatalogus"
            offers={entry.offers}
            otherVersionsElsewhere={entry.shopCount > entry.offers.length}
            compareHref={shoePath(cheapest)}
          />
        </ShoeSegmentProvider>
      </div>
    </article>
  );
}
