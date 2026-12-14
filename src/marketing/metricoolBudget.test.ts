import { describe, expect, it } from 'vitest';
import { budgetFor, METRICOOL_MONTHLY_LIMIT, usedInMonth } from './metricoolBudget';

describe('usedInMonth', () => {
  it('counts each Metricool post once, only in its month, across sources', () => {
    const scheduled = [
      { uuid: 'a', moment: '2026-11-13T19:30:00' },
      { uuid: 'b', moment: '2026-11-20T19:30:00' },
      { uuid: 'c', moment: '2026-12-01T19:30:00' },
    ];
    const studio = [
      { uuid: 'a', moment: '2026-11-13T19:30:00' }, // the same post, stored in the studio
      { uuid: 'd', moment: '2026-11-03T19:30:00' }, // already published: no longer scheduled
    ];
    expect(usedInMonth('2026-11', scheduled, studio)).toBe(3);
    expect(usedInMonth('2026-12', scheduled, studio)).toBe(1);
  });
});

describe('usedInMonth: posts the calendar does not show yet', () => {
  it('counts a post that is only "bezig", has only an id, or was made in this run, once each', () => {
    const scheduled = [{ uuid: 'a', moment: '2026-12-16T19:30:00' }];
    const studio = [
      { uuid: 'a', moment: '2026-12-16T19:30:00' },
      { uuid: 'id:77', moment: '2026-12-17T19:30:00' },
      { uuid: 'bezig:posts/x:insta', moment: '2026-12-18T19:30:00' },
    ];
    const run = [{ uuid: 'b', moment: '2026-12-19T19:30:00' }];
    expect(usedInMonth('2026-12', scheduled, studio, run)).toBe(4);
  });
});

describe('budgetFor', () => {
  it('allows posts below the limit and says how many are left', () => {
    expect(budgetFor('2026-11', 18)).toEqual({ ok: true, used: 18, limit: METRICOOL_MONTHLY_LIMIT, left: METRICOOL_MONTHLY_LIMIT - 18 });
  });

  it('uses the Starter safety limit of 100 posts per month', () => {
    expect(METRICOOL_MONTHLY_LIMIT).toBe(100);
    expect(budgetFor('2026-11', 20).ok).toBe(true);
    expect(budgetFor('2026-11', 100).ok).toBe(false);
  });

  it('stops at the limit with a clear Dutch message', () => {
    const d = budgetFor('2026-11', 20, 20);
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.message).toBe('Het Metricool-tegoed voor november is op (20 van 20 posts). Niet ingepland; de eigenaar kiest: een andere maand of een groter plan.');
  });

  it('takes another limit for another plan', () => {
    expect(budgetFor('2026-11', 20, 30).ok).toBe(true);
  });
});
