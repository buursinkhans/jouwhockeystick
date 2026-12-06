import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LIVE_VISITORS } from '../analytics-report/hogql';
import {
  CHANNELS,
  FUNNELS,
  INTELLIGENCE_QUERIES,
  channelSql,
  funnelQuery,
  interpretationLevel,
  interpretationSql,
  trafficChannel,
} from './intelligence';

const all = () => [
  ...FUNNELS.map((f) => funnelQuery(f, '2026-12-01', '2026-12-31')),
  ...INTELLIGENCE_QUERIES.map((q) => q.build('2026-12-01', '2026-12-31', '2026-12-07')),
];

describe('traffic channels', () => {
  it.each([
    ['www.google.com', 'google'],
    ['google.nl', 'google'],
    ['www.bing.com', 'bing'],
    ['duckduckgo.com', 'other_search'],
    ['l.instagram.com', 'social'],
    ['t.co', 'social'],
    ['utm:ig', 'social'],
    ['utm:nieuwsbrief', 'campaign'],
    ['chatgpt.com', 'ai_referral'],
    ['utm:chatgpt.com', 'ai_referral'],
    ['perplexity.ai', 'ai_referral'],
    ['$direct', 'direct_unknown'],
    ['', 'direct_unknown'],
    ['jouwhockeystick.nl', 'own_site'],
    ['hockeyblog.example', 'other_site'],
    ['mychatgpt.example', 'other_site'],
  ])('%s is %s', (source, channel) => {
    expect(trafficChannel(source)).toBe(channel);
  });

  it('keeps an AI agent apart from an AI referral and from unknown traffic', () => {
    expect(trafficChannel('$direct', 'ai_agent')).toBe('ai_agent');
    expect(trafficChannel('chatgpt.com', 'visitor')).toBe('ai_referral');
    expect(CHANNELS).toContain('direct_unknown');
  });

  it('builds the SQL from the same patterns and the same AI lists', () => {
    const sql = channelSql('src');
    expect(sql).toContain("'chatgpt.com'");
    expect(sql).toContain("'utm:chatgpt.com'");
    expect(sql).not.toContain('\\');
  });
});

describe('interpretation levels (owner, 2026-12-06)', () => {
  it('reads the boundaries', () => {
    expect(interpretationLevel(99, 50)).toBe('indicatief');
    expect(interpretationLevel(500, 9)).toBe('indicatief');
    expect(interpretationLevel(100, 10)).toBe('voorlopig inzicht');
    expect(interpretationLevel(499, 100)).toBe('voorlopig inzicht');
    expect(interpretationLevel(500, 29)).toBe('voorlopig inzicht');
    expect(interpretationLevel(500, 30)).toBe('beter onderbouwd inzicht');
  });
  it('has the same numbers in SQL', () => {
    const sql = interpretationSql('v', 'k');
    expect(sql).toContain('v >= 500 AND k >= 30');
    expect(sql).toContain('v >= 100 AND k >= 10');
  });
});

describe('the seven funnels', () => {
  it('has seven, with unique ids and at least a direct condition and a note', () => {
    expect(FUNNELS.map((f) => f.id)).toEqual(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7']);
    for (const f of FUNNELS) {
      expect(f.direct).toContain('retailer_click');
      expect(f.note.length).toBeGreaterThan(20);
    }
  });

  it('reads order inside the session and the same Amsterdam day', () => {
    for (const f of FUNNELS) {
      const q = funnelQuery(f, '2026-12-01', '2026-12-31');
      expect(q).toContain('> t_entry');
      expect(q).toContain("toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))");
    }
  });

  it('does not count a click from a card without a product page as drop-out', () => {
    const q = funnelQuery(FUNNELS[0]!, '2026-12-01', '2026-12-31');
    expect(q).toContain('klik_zonder_tussenstap');
    expect(q).toContain('met_winkelklik');
    // The completion test does not demand any optional step.
    expect(q).not.toMatch(/countIf\(\(t_click[^)]*t_productpagina/);
  });

  it('requires the required steps before a click in the advice funnels', () => {
    for (const id of ['F2', 'F3']) {
      const q = funnelQuery(FUNNELS.find((f) => f.id === id)!, '2026-12-01', '2026-12-31');
      expect(q).toContain('t_click > f_afgerond');
    }
  });

  it('separates the two advice tools on the quiz property', () => {
    expect(funnelQuery(FUNNELS[1]!, '2026-12-01', '2026-12-31')).toContain("coalesce(toString(properties.quiz), 'stick') = 'stick'");
    expect(funnelQuery(FUNNELS[2]!, '2026-12-01', '2026-12-31')).toContain("'schoen'");
  });
});

describe('every query', () => {
  it('applies the live site and the visitor filter once, to numerator and denominator alike', () => {
    for (const q of all()) {
      if (q.includes('Q02') || q.includes('Q10')) continue; // these two show what the filter leaves out
      expect(q, q.slice(0, 60)).toContain(LIVE_VISITORS);
      expect(q.split(LIVE_VISITORS).length - 1).toBe(1);
    }
  });

  it('never reads free text, a full address or a body height', () => {
    for (const q of all()) {
      expect(q).not.toMatch(/properties\.(q|query|searchText|heightCm|height_cm|\$current_url|\$referrer)\b/);
      expect(q).not.toContain('$raw_user_agent');
    }
  });

  it('never selects a person identifier', () => {
    for (const q of all()) expect(q).not.toMatch(/distinct_id|person_id|\$device_id/);
  });

  it('has an id, a question and a caveat for every analysis', () => {
    const ids = INTELLIGENCE_QUERIES.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of INTELLIGENCE_QUERIES) {
      expect(q.question.length).toBeGreaterThan(10);
      expect(q.caveat.length).toBeGreaterThan(10);
    }
  });

  it('makes the shop impressions count only from their first day', () => {
    const q = INTELLIGENCE_QUERIES[0]!.build('2026-12-01', '2026-12-31', '2026-12-09');
    expect(q).toContain("d >= toDate('2026-12-09')");
  });
});

describe('the handover document', () => {
  it('contains every query exactly as the code builds it, so the two cannot drift apart', () => {
    const doc = readFileSync('docs/audits/posthog-2027-phase04-handover.md', 'utf8');
    for (const q of all()) expect(doc, q.split('\n')[0]).toContain(q);
  });
});
