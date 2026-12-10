import Link from 'next/link';
import { cardPrice, comparableOffers, pricedShopNames, sortOffers, type Offer } from '@/catalog/offers/sort';
import { RETAILERS, type RetailerPlacement } from '@/lib/retailers';
import { OFFER_TEXT, euro, shippingAt } from '@/content/offers';
import { PARTNER_LINK_LABEL, PARTNER_LINK_URL } from '@/content/partnerLinks';
import { RetailerLink } from '@/components/ui/RetailerLink';
import { clickPriceFor, type ClickProduct } from '@/lib/analytics/retailerClick';
import { CompareLink } from './CompareLink';

function Arrow({ external = false }: { external?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {external ? <path d="M7 17L17 7M8 7h9v9" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
    </svg>
  );
}

/**
 * The bottom of every product card (2026-11-05): the comparison is the hero,
 * not the shop. The lowest current total of the shops in stock, who the shops are
 * (at least two with a current price, alphabetical: 2026-12-01), "Bekijk maten en
 * prijzen" as the main action and the shop of that price as a direct link. The
 * link says "Laagste totaalprijs: [winkel]" only when it is strictly the lowest
 * (isStrictlyLowest, price only, never fee); with a tie or an unknown shipping it
 * says "Direct naar [winkel]". Same order and price rules as "Waar te koop"
 * (docs/spec/prijsvergelijking.md); without a current price the indicative price,
 * marked as such. Server-rendered: the price is in the HTML.
 */
export function OfferCardSummary({
  brand,
  productName,
  item,
  placement,
  offers,
  compareHref,
  indicativeEur = null,
  alignActions = false,
}: {
  brand: string;
  productName: string;
  /** The stick or shoe, for the shop click (decision log 2026-12-06). */
  item?: ClickProduct;
  placement: RetailerPlacement;
  offers: readonly Offer[];
  /** The "Waar te koop" block on the product page. */
  compareHref: string;
  /** Sticks have an indicative price; shoes do not. */
  indicativeEur?: number | null;
  /** Side by side (/vergelijk): fill the column and put the buttons at the bottom, so they line up. */
  alignActions?: boolean;
}) {
  const now = new Date();
  const sorted = sortOffers(offers, { size: null, now });
  // Same rule as the /zaalsticks filters (cardPrice): the price shown is the price filtered on.
  const price = cardPrice(offers, indicativeEur, now);
  const lowest = price.kind === 'shop' ? price.offer : null;
  // The direct link goes to the shop of the lowest price, else to the first in the comparison order.
  const direct = lowest ?? sorted[0] ?? null;
  const count = offers.length;
  // The shops with a current price: only these are named, so the line says what the card compares.
  const names = pricedShopNames(offers, now);
  const label = price.kind === 'shop' ? OFFER_TEXT.cardPrice : OFFER_TEXT.cardIndicative;
  // "Laagste totaalprijs" with something to compare (2026-11-09); one shop or unknown shipping: no claim.
  const strictLowest = price.kind === 'shop' && price.lowest;
  // What the direct link shows: the shop's price only when it is the price on the card.
  const comparable = comparableOffers(offers, { size: null, now });
  const directPrice = direct ? clickPriceFor(direct, comparable, lowest !== null && direct === lowest) : {};

  return (
    <div className={alignActions ? 'flex h-full flex-col' : undefined}>
      <p className="text-xs font-semibold tracking-[0.04em] text-lijngrijs uppercase">{label}</p>
      {lowest ? (
        <>
          <p className="mt-1 font-heading text-[1.75rem] leading-tight font-extrabold text-inkt tabular-nums">
            {euro(price.totalEur ?? 0)}
          </p>
          <p className="text-sm text-inkt/75">{shippingAt(lowest.shippingEur, RETAILERS[lowest.retailer].label)}</p>
          {names.length >= 2 && <p className="mt-0.5 text-sm text-inkt/75">{OFFER_TEXT.cardAtShops(names)}</p>}
        </>
      ) : (
        <>
          <p className="mt-1 font-heading text-[1.75rem] leading-tight font-extrabold text-inkt/70 tabular-nums">
            {indicativeEur !== null ? euro(indicativeEur) : '–'}
          </p>
          <p className="text-sm text-inkt/75">{count === 0 ? OFFER_TEXT.cardNoShop : OFFER_TEXT.cardNoCurrentPrice}</p>
        </>
      )}

      {direct && (
        <div className={`${alignActions ? 'mt-auto pt-4' : 'mt-4'} flex flex-col gap-1`}>
          {count > 1 ? (
            <>
              <CompareLink href={compareHref} placement={placement} offerCount={count}>
                {/*
                  "Bekijk maten en prijzen" (2026-11-09): "Vergelijk" is the tick box that puts
                  sticks side by side; two different actions no longer share one word.
                */}
                <span>{OFFER_TEXT.cardCompareShops}</span>
                <Arrow />
              </CompareLink>
              <RetailerLink
                retailer={direct.retailer}
                brand={brand}
                productName={productName}
                placement="card_chips"
                productUrl={direct.productUrl}
                offer={{ position: 1, offerCount: count, presentedCount: 1, pricedCount: comparable.length, priceShown: lowest !== null }}
                product={item}
                price={directPrice}
                className="mx-auto inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-semibold text-veld hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-veld"
              >
                {strictLowest ? OFFER_TEXT.cardLowestAt(RETAILERS[direct.retailer].label) : OFFER_TEXT.cardDirect(RETAILERS[direct.retailer].label)}
                <Arrow external />
              </RetailerLink>
            </>
          ) : (
            <>
              <RetailerLink
                retailer={direct.retailer}
                brand={brand}
                productName={productName}
                placement="card_chips"
                productUrl={direct.productUrl}
                offer={{ position: 1, offerCount: 1, presentedCount: 1, pricedCount: comparable.length, priceShown: lowest !== null }}
                product={item}
                price={directPrice}
                variant="primary"
                className="w-full"
              >
                Bekijk bij {RETAILERS[direct.retailer].label}
                <Arrow external />
              </RetailerLink>
              <p className="flex min-h-11 items-center justify-center text-sm text-lijngrijs">
                {/*
                  Shoes are linked between shops on EAN alone, so one offer does not show that no
                  other shop has this version: the shoe card says where we found it, not "alleen".
                */}
                {(item?.productType === 'schoen' ? OFFER_TEXT.cardShoeAtShop : OFFER_TEXT.cardOnlyShop)(RETAILERS[direct.retailer].label)}
              </p>
            </>
          )}
          <p className="mt-1 text-center text-xs text-lijngrijs">
            <Link href={PARTNER_LINK_URL} className="underline hover:text-veld">
              {PARTNER_LINK_LABEL}
            </Link>
            , de winkel is de verkoper
          </p>
        </div>
      )}
    </div>
  );
}
