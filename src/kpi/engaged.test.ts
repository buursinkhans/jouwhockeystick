import { describe, expect, it } from 'vitest';
import { engagedDaysQuery, engagedPagesQuery, Kpi, parseEngaged } from './data';
import { ENGAGEMENT_ACTION_EVENTS } from './definitions';
import { LIVE_VISITORS } from '../analytics-report/hogql';
import { effectiveValidation } from './registry';

const periode = { start: '2026-12-01', end: '2026-12-02' };

describe('engaged sessions (GRO-02)', () => {
  it('uses the same visitor filter as the other figures, for days and pages', () => {
    for (const query of [engagedDaysQuery(periode.start, periode.end), engagedPagesQuery(periode.start, periode.end)]) {
      expect(query).toContain(LIVE_VISITORS);
      expect(query).toContain('pv >= 2 OR actions > 0 OR (seconds >= 10 AND scroll >= 0.25)');
    }
  });

  it('never counts autocapture or an event that fires by itself on a page view', () => {
    const actions: readonly string[] = ENGAGEMENT_ACTION_EVENTS;
    for (const passive of ['$autocapture', 'retailer_impression', 'offer_block_view', 'filtered_product_view', 'brand_view', 'versus_view', 'compare_page_view', 'search_results']) {
      expect(actions).not.toContain(passive);
    }
  });

  it('fills a day without sessions with zero and reads the pages', () => {
    const value = parseEngaged([['2026-12-02', 4, 1]], [['/sticks', 8, 6, 2, 2]], ['2026-12-01', '2026-12-02'], periode);
    expect(value.dagen).toEqual([['2026-12-01', 0, 0], ['2026-12-02', 4, 1]]);
    expect(value.paginas).toEqual([{ key: '/sticks', sessies: 8, betrokken: 6, organisch: 2, organischBetrokken: 2 }]);
  });

  it('is optional in the daily figures, so older files stay readable', () => {
    expect(Kpi.shape.betrokken.safeParse(undefined).success).toBe(true);
  });

  it('shows no management figure until a person has checked it', () => {
    expect(effectiveValidation('GRO-02')?.state).toBe('niet_gevalideerd');
  });
});
