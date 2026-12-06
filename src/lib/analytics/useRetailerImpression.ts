import { useEffect, useRef, type RefObject } from 'react';
import { impressionKey } from './retailerClick';
import type { RetailerCommercial } from './events';
import { impressionOnClick, watchImpression, type ImpressionTrigger } from './impressions';
import { trackEvent } from './track';

/**
 * Reports `retailer_impression` for one shop button when it has been on screen long enough (see
 * impressions.ts), and gives back the function that registers the impression of a click that comes
 * first. The context is the one the click will use, so the two always match.
 */
export function useRetailerImpression(
  ref: RefObject<HTMLElement | null>,
  scope: string,
  context: RetailerCommercial,
): () => void {
  const key = impressionKey(context);
  const latest = useRef(context);
  useEffect(() => {
    latest.current = context;
  });

  const emit = useRef((trigger: ImpressionTrigger) => {
    trackEvent({ name: 'retailer_impression', ...latest.current, trigger });
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    return watchImpression(element, scope, key, emit.current);
  }, [ref, scope, key]);

  return () => impressionOnClick(scope, key, emit.current);
}
