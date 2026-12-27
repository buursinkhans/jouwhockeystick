import type { RetailerPlacement } from '@/lib/retailers';
import Link from '@/components/ui/Link';
import { isShoeFeedImport, shoePath } from '@/catalog/shoes';
import { segmentOfShoe } from '@/catalog/shoes/brands';
import type { Shoe } from '@/catalog/shoes/types';
import { AGE_LABEL, CATEGORY_LABEL } from '@/content/hockeyschoenen';
import { SHOE_BRAND_TEXT } from '@/content/shoeBrands';
import { NonMarkingWarning } from './NonMarkingWarning';
import { ShoeImage } from './ShoeImage';
import { ShoeSegmentProvider } from './ShoeSegmentProvider';
import { ShoeStatus } from './ShoeStatus';
import { ShoeOfferSummary } from './ShoeWhereToBuy';

/** A shoe in the overview, like ProductCard: photo, name, kind, status and the cheapest shop. */
export function ShoeCard({ shoe, placement }: { shoe: Shoe; placement?: RetailerPlacement }) {
  return (
    // Same treatment as ProductCard (fase 7): the whole card opens the model page.
    <article className="group pc">
      <div className="pc-media">
        <ShoeImage shoe={shoe} className="pc-img" />
      </div>
      <p className="pc-brand">{shoe.brand}</p>
      <h3 className="pc-name">
        <Link href={shoePath(shoe)} className="pc-link">
          {shoe.model}
        </Link>
      </h3>
      {!isShoeFeedImport(shoe) && (
        <p className="mt-1 inline-flex w-fit items-center rounded-full border border-veld/35 bg-mist px-2.5 py-0.5 text-xs font-semibold text-veld">
          {SHOE_BRAND_TEXT.checkedBadge}
        </p>
      )}
      <p className="mt-1 text-sm text-inkt/80">
        {CATEGORY_LABEL[shoe.category.value]} · {AGE_LABEL[shoe.ageGroup]}
      </p>
      <div className="mt-3">
        <ShoeStatus shoe={shoe} compact />
        <NonMarkingWarning shoe={shoe} compact />
      </div>
      <div className="pc-foot">
        <ShoeSegmentProvider value={segmentOfShoe(shoe.slug)}>
          <ShoeOfferSummary shoe={shoe} placement={placement} />
        </ShoeSegmentProvider>
      </div>
    </article>
  );
}
