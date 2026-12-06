import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VISITOR } from '../analytics-report/visitorFilter';
import { SHOP_QUERIES, shopQuery } from './shopQueries';
import { QUERY_VALIDATION } from './registry';

const handover = readFileSync('docs/audits/posthog-2027-phase03-handover.md', 'utf8').replace(/\r\n/g, '\n');

describe('the shop analyses of opdracht 03', () => {
  it('are equal to the handover they come from, so the code and the document cannot drift apart', () => {
    for (const q of SHOP_QUERIES) {
      expect(handover, q.id).toContain(`### ${q.handoverNummer}. `);
      expect(handover, q.id).toContain(q.template);
    }
  });

  it('fill in the first full day and the visitor filter once, with no placeholder left', () => {
    for (const q of SHOP_QUERIES) {
      const sql = shopQuery(q, '2026-12-08');
      expect(sql).not.toMatch(/<start>|\{VISITOR\}|\{TRAFFIC_SEGMENT\}/);
      expect(sql).toContain("toDateTime('2026-12-08 00:00:00')");
      expect(sql.split(VISITOR).length - 1).toBe(1);
    }
  });

  it('read no free text, no address and no identifier', () => {
    for (const q of SHOP_QUERIES) expect(q.template).not.toMatch(/\$current_url|\$referrer|distinct_id|properties\.q\b/);
  });

  it('are all behind the validation gate until a person has checked a figure', () => {
    for (const q of SHOP_QUERIES) expect(QUERY_VALIDATION[q.id]!.state).toBe('niet_gevalideerd');
  });

  it('measure by the visible trigger and keep the three kinds of impressions apart', () => {
    expect(SHOP_QUERIES[0]!.template).toContain("toString(properties.trigger) = 'visible'");
    expect(SHOP_QUERIES[0]!.template).toContain("toString(properties.trigger) = 'click'");
  });
});
