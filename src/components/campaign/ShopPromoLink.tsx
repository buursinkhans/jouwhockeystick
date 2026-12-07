'use client';

import { usePathname } from 'next/navigation';
import { useRef, type MouseEvent, type ReactNode } from 'react';
import { trackEvent } from '@/lib/analytics/track';
import { clickTypeOf, retailerContext } from '@/lib/analytics/retailerClick';
import { useRetailerImpression } from '@/lib/analytics/useRetailerImpression';
import { shopPageOf } from '@/lib/analytics/shopPage';
import { RETAILERS, RETAILER_NETWORK, shopPageTrackingUrl, type RetailerId, type RetailerPlacement } from '@/lib/retailers';
import { buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';

/**
 * A tracked button to a shop's own action page (/black-friday-hockey). Counted
 * as retailer_click with linkType 'actie', so it sits in the same report as
 * the product buttons. Renders nothing when the URL is not on the shop's domain.
 */
export function ShopPromoLink({
  retailer,
  url,
  placement,
  children,
}: {
  retailer: RetailerId;
  url: string;
  placement: RetailerPlacement;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const page = shopPageOf(pathname);
  const ref = useRef<HTMLAnchorElement>(null);
  const context = retailerContext({
    retailer,
    brand: 'actie',
    productName: `${RETAILERS[retailer].label} actiepagina`,
    placement,
    linkType: 'actie',
    network: RETAILER_NETWORK[retailer],
    page,
    product: { productType: 'actie' },
  });
  const registerImpression = useRetailerImpression(ref, pathname ?? '', context);
  const href = shopPageTrackingUrl(retailer, url, placement);
  if (!href) return null;

  function report(event: MouseEvent<HTMLAnchorElement>) {
    const clickType = clickTypeOf(event.nativeEvent);
    if (!clickType) return;
    registerImpression();
    trackEvent({ name: 'retailer_click', ...context, clickType });
  }

  return (
    <a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className={`${buttonBaseClasses} ${buttonVariantClasses.secondary}`}
      onClick={report}
      onAuxClick={report}
    >
      {children}
    </a>
  );
}
