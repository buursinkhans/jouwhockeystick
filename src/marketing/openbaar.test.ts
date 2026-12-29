import { describe, expect, it } from 'vitest';
import { applyPatch, emptyState, openbarePatch } from '../../video/studio/social-state.mjs';
import { fillWeeks, isoWeek, socialSection, weeklyStartsQuery } from '@/analytics-report/conversion';
import { privateLines } from './openbaar';

describe('social figures stay out of the public repository', () => {
  const result = { id: 'a', kanaal: 'insta', datum: '2026-12-01', labels: { hook: 'vraag' }, waarde: 120, bewaard: 3, gedeeld: 1, blijven: 40, meting: 'gemeten' };
  const patch = { id: 'patch-0001', resultaten: { 'insta/a': result }, onderzoek: { week: '53', hypothesen: [{ status: 'aanwijzing', kanalen: [{ kanaal: 'insta', uitkomst: { indexA: 1.4, indexB: 1, beter: 'A' } }] }] } };

  it('removes the figures before the patch is sent', () => {
    const json = JSON.stringify(openbarePatch(patch));
    for (const key of ['waarde', 'bewaard', 'gedeeld', 'blijven', 'indexA', 'indexB']) expect(json).not.toContain(`"${key}"`);
    expect(json).toContain('"beter":"A"');
  });

  it('keeps what was stored before and adds no new figure', () => {
    const state = { ...emptyState(), resultaten: { 'insta/a': { ...result, waarde: 90 } } };
    const next = applyPatch(state, patch);
    expect(next.resultaten['insta/a']).toMatchObject({ waarde: 90 });
    expect(JSON.stringify(applyPatch(emptyState(), patch))).not.toContain('"waarde"');
  });

  it('names lines and a week block with figures, and lets site and search figures pass', () => {
    expect(privateLines('Bereik: 301 deze week')).toHaveLength(1);
    expect(privateLines('Beeld haalde 1,3× de mediaan.')).toHaveLength(1);
    expect(privateLines('<!-- weekcijfers [{"week":"2026-W53","bereik":301}] -->')).toHaveLength(1);
    expect(privateLines([
      'Bereik: zie Marketingstudio (2026-W53).',
      'Winkelkliks uit social: 3 deze week.',
      'Bing: 2 vertoningen.',
      '<!-- weekcijfers [{"week":"2026-W53","bereik":null,"bewaard":null,"gedeeld":null,"blijvenPerHook":{}}] -->',
    ].join('\n'))).toEqual([]);
  });
});

describe('one rule for the weekly starts', () => {
  it('uses the same social rule in the series as in the rest of the report', () => {
    const sql = weeklyStartsQuery('2026-10-05', '1 = 1');
    expect(sql).toContain("$entry_utm_medium) = 'social'");
    expect(sql).toContain("IN ('youtube', 'yt')");
  });

  it('fills weeks without starts as zero and marks the current week', () => {
    const weeks = fillWeeks([['2026-12-14', 4, 1]], '2026-12-29');
    expect(weeks).toEqual([
      { monday: '2026-12-14', total: 4, social: 1, partial: false },
      { monday: '2026-12-21', total: 0, social: 0, partial: false },
      { monday: '2026-12-28', total: 0, social: 0, partial: true },
    ]);
    expect([isoWeek('2026-12-28'), isoWeek('2027-01-04')]).toEqual(['W53', 'W01']);
    expect(socialSection([], [], [], weeks).join('\n')).toContain('W51');
  });
});
