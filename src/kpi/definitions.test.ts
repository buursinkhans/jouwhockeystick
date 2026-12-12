import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ADVICE_PRODUCT_SHOWN_EVENT,
  COMPARISON_ACTION_EVENTS,
  COMPARISON_DEFINITION_FROM,
  COMPARISON_PAGE_VISIT_EVENTS,
  COMPARISON_VIEW,
  LEGACY_COMPARE_EVENTS,
  FILTER_USE_EVENTS,
  PRICE_COMPARISON_EVENTS,
  PRODUCT_COMPARISON_EVENTS,
  PRODUCT_INTEREST_EVENTS,
  SEARCH_EVENTS,
  SHOP_CLICK_EVENT,
  WIJZER_CANONICAL_EVENTS,
  WIJZER_LEGACY_DUPLICATE_EVENTS,
} from './definitions';
import { COMPARE_EVENTS, daysQuery } from './data';
import type { AnalyticsEvent } from '@/lib/analytics/events';

type Name = AnalyticsEvent['name'];

describe('commercial KPI definitions (decision log 2026-12-06)', () => {
  const groups = { PRODUCT_INTEREST_EVENTS, FILTER_USE_EVENTS, SEARCH_EVENTS, PRODUCT_COMPARISON_EVENTS, PRICE_COMPARISON_EVENTS, COMPARISON_PAGE_VISIT_EVENTS };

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
    const names: Name[] = [...PRODUCT_INTEREST_EVENTS, ...FILTER_USE_EVENTS, ...SEARCH_EVENTS, ...COMPARISON_ACTION_EVENTS, ...COMPARISON_PAGE_VISIT_EVENTS, SHOP_CLICK_EVENT, COMPARISON_VIEW.event, ADVICE_PRODUCT_SHOWN_EVENT, ...Object.values(WIJZER_CANONICAL_EVENTS), ...WIJZER_LEGACY_DUPLICATE_EVENTS];
    expect(new Set(names).size).toBe(names.length);
  });

  it('makes the comparison action of both kinds of comparison, and nothing else', () => {
    expect([...COMPARISON_ACTION_EVENTS].sort()).toEqual([...PRODUCT_COMPARISON_EVENTS, ...PRICE_COMPARISON_EVENTS].sort());
  });

  it('keeps a visit to a comparison page apart from using a comparison function, and keeps both events', () => {
    for (const event of COMPARISON_PAGE_VISIT_EVENTS) {
      expect(COMPARE_EVENTS as readonly string[], event).not.toContain(event);
      // The list the new definition counts (between the old list and the end of the column), not the old one.
      const query = daysQuery('2026-12-01', '2026-12-31');
      const current = query.slice(query.indexOf('AS verg_oud,') + 12, query.indexOf('AS verg,'));
      expect(current, event).not.toContain(`'${event}'`);
    }
    expect([...COMPARISON_PAGE_VISIT_EVENTS]).toEqual(['versus_view', 'compare_page_view']);
    // versus_view stays in the old list, so the days before the change keep their count.
    expect(LEGACY_COMPARE_EVENTS).toContain('versus_view');
  });

  it('puts the date of the new definition in the decision log, so the two cannot drift apart', () => {
    // The current month plus the monthly archive (docs/decision-log/).
    const log = ['docs/decision-log.md', ...readdirSync('docs/decision-log').map((f) => `docs/decision-log/${f}`)]
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    expect(log).toContain(COMPARISON_DEFINITION_FROM);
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

  it('does not count a product that was only shown as product interest (opdracht 04)', () => {
    expect(PRODUCT_INTEREST_EVENTS as readonly string[]).not.toContain(ADVICE_PRODUCT_SHOWN_EVENT);
    expect([...PRODUCT_INTEREST_EVENTS]).toEqual(['product_card_click', 'brand_stick_click']);
  });

  it('keeps one canonical pair of events per advice tool and never adds the legacy pair to it', () => {
    expect(WIJZER_CANONICAL_EVENTS).toEqual({ start: 'quiz_start', complete: 'quiz_complete' });
    for (const legacy of WIJZER_LEGACY_DUPLICATE_EVENTS) {
      expect(Object.values(WIJZER_CANONICAL_EVENTS) as string[]).not.toContain(legacy);
    }
  });
});
