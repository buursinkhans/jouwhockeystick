'use client';

import { usePathname } from 'next/navigation';
import { useRef, type MouseEvent, type ReactNode } from 'react';
import {
  RETAILERS,
  RETAILER_NETWORK,
  affiliateSubId,
  type RetailerId,
  type RetailerPlacement,
} from '@/lib/retailers';
import { useAdviceClick } from '@/lib/analytics/adviceContext';
import { useVersusReeks } from '@/lib/analytics/versusContext';
import { useShoeSegment } from '@/lib/analytics/shoeSegmentContext';
import { isFromSearch } from '@/lib/analytics/searchContext';
import { clickTypeOf, retailerContext, type ClickPrice, type ClickProduct, type ShopOffer } from '@/lib/analytics/retailerClick';
import { useRetailerImpression } from '@/lib/analytics/useRetailerImpression';
import { shopPageOf } from '@/lib/analytics/shopPage';
import { trackEvent } from '@/lib/analytics/track';
import { buttonBaseClasses, buttonVariantClasses } from './Button';

type Props = {
  retailer: RetailerId;
  /** Stick or shoe brand (shoe brands are not in the stick Brand list). */
  brand: string;
  productName: string;
  placement: RetailerPlacement;
  /** Direct product page; without it the link goes to a search. */
  productUrl?: string;
  className?: string;
  variant?: keyof typeof buttonVariantClasses;
  /** In "Waar te koop": the place in the sorted list, the number of shops and whether an amount was shown. */
  offer?: ShopOffer;
  /** The product behind the link and what the visitor saw at this shop (decision log 2026-12-06). */
  product?: ClickProduct;
  price?: ClickPrice;
  /** Accessible name when the visible text alone does not name the shop. */
  ariaLabel?: string;
  children: ReactNode;
};

export function RetailerLink({
  retailer,
  brand,
  productName,
  placement,
  productUrl,
  className = '',
  variant,
  offer,
  product,
  price,
  ariaLabel,
  children,
}: Props) {
  const advice = useAdviceClick();
  const versusReeks = useVersusReeks();
  const shoeSegment = useShoeSegment();
  const pathname = usePathname();
  const page = shopPageOf(pathname);
  const ref = useRef<HTMLAnchorElement>(null);
  // One context for the click and for the impression, so they always say the same (opdracht 03).
  const context = retailerContext({
    retailer,
    brand,
    productName,
    placement,
    linkType: productUrl ? 'product' : 'search',
    network: RETAILER_NETWORK[retailer],
    page,
    offer,
    product,
    price,
    extra: { ...advice, ...shoeSegment, ...(isFromSearch() && { fromSearch: true as const }) },
  });
  const registerImpression = useRetailerImpression(ref, pathname ?? '', context);
  const url = RETAILERS[retailer].getUrl({
    productName,
    brand,
    // The page goes in front of a generic placement, so the partner report keeps where the card sat.
    placement: affiliateSubId(placement, page),
    productUrl,
  });

  if (!url) {
    return null;
  }

  const variantClass = variant
    ? `${buttonBaseClasses} ${buttonVariantClasses[variant]}`
    : '';

  /**
   * One report per activation: a click (also Ctrl/Cmd and Enter) or a middle-button click. The two
   * never both fire for one action, and a right button or the context menu is not an activation.
   */
  function report(event: MouseEvent<HTMLAnchorElement>) {
    const clickType = clickTypeOf(event.nativeEvent);
    if (!clickType) return;
    // On a series comparison the click is also counted with its series (2026-11-22).
    if (versusReeks) {
      trackEvent({ name: 'versus_retailer_click', page: 'versus', reeks: versusReeks, retailer });
    }
    // A click shows the button was on screen: its impression comes first when the half second is not over yet.
    registerImpression();
    trackEvent({ name: 'retailer_click', ...context, clickType });
  }

  return (
    <a
      ref={ref}
      href={url}
      target="_blank"
      rel="noopener noreferrer sponsored"
      aria-label={ariaLabel}
      className={`${variantClass} ${className}`.trim()}
      onClick={report}
      onAuxClick={report}
    >
      {children}
    </a>
  );
}
