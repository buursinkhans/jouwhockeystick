import { describe, expect, it } from 'vitest';
import {
  COMPARISON_ACTION_EVENTS,
  COMPARISON_DEFINITION_FROM,
  COMPARISON_VIEW,
  LEGACY_COMPARE_EVENTS,
  FILTER_USE_EVENTS,
  PRICE_COMPARISON_EVENTS,
  PRODUCT_COMPARISON_EVENTS,
  PRODUCT_INTEREST_EVENTS,
  SEARCH_EVENTS,
  SHOP_CLICK_EVENT,
} from './definitions';
import { COMPARE_EVENTS, daysQuery } from './data';
import type { AnalyticsEvent } from '@/lib/analytics/events';

type Name = AnalyticsEvent['name'];

describe('commercial KPI definitions (decision log 2026-12-06)', () => {
  const groups = { PRODUCT_INTEREST_EVENTS, FILTER_USE_EVENTS, SEARCH_EVENTS, PRODUCT_COMPARISON_EVENTS, PRICE_COMPARISON_EVENTS };

  it('gives every event to one measure only: no click is counted under two names', () => {
    const seen = new Map<string, string>();
    for (const [group, events] of Object.entries(groups)) {
      for (const event of events) {
        expect(seen.get(event), `${event} is in ${seen.get(event)} and ${group}`).toBeUndefined();
        seen.set(event, group);
      }
    }
    expect(seen.has(SHOP_CLICK_EVENT)).toBe(false);
  });

  it('names real events', () => {
    // A type check: every name below has to be an event the site can send.
    const names: Name[] = [...PRODUCT_INTEREST_EVENTS, ...FILTER_USE_EVENTS, ...SEARCH_EVENTS, ...COMPARISON_ACTION_EVENTS, SHOP_CLICK_EVENT, COMPARISON_VIEW.event];
    expect(new Set(names).size).toBe(names.length);
  });

  it('makes the comparison action of both kinds of comparison, and nothing else', () => {
    expect([...COMPARISON_ACTION_EVENTS].sort()).toEqual([...PRODUCT_COMPARISON_EVENTS, ...PRICE_COMPARISON_EVENTS].sort());
  });

  it('does not count a shop click, a filter, a shoe filter or a block click as a comparison action', () => {
    for (const event of ['retailer_click', 'versus_retailer_click', 'catalog_filter', 'shoe_filter', 'catalog_block_click', 'product_card_click', 'indoor_selection']) {
      expect(COMPARE_EVENTS as readonly string[], event).not.toContain(event);
    }
  });

  it('keeps the old list for the days before the change, with the block click and the filter in it', () => {
    expect(LEGACY_COMPARE_EVENTS).toContain('catalog_block_click');
    expect(LEGACY_COMPARE_EVENTS).toContain('catalog_filter');
    const query = daysQuery('2026-11-01', '2026-12-31');
    expect(query).toContain(`if(d < toDate('${COMPARISON_DEFINITION_FROM}'), verg_oud > 0, verg > 0)`);
  });

  it('defines a comparison view as an offer with at least two shops with a current price', () => {
    expect(COMPARISON_VIEW).toEqual({ event: 'offer_block_view', condition: 'pricedCount >= 2' });
  });
});
