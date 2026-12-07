import { describe, expect, it } from 'vitest';
import { FUNNELS, INTELLIGENCE_QUERIES } from './intelligence';
import { SHOP_QUERIES } from './shopQueries';
import { allQueries, firstSeenLines, formatLine, postHogDetail, runChecks } from './queryCheck';

describe('the manual query check', () => {
  const all = allQueries('2027-01-01', '2027-01-03', '2026-12-08');

  it('covers every funnel and every analysis', () => {
    expect(all.map((q) => q.id).sort()).toEqual([...FUNNELS.map((f) => f.id), ...INTELLIGENCE_QUERIES.map((q) => q.id), ...SHOP_QUERIES.map((q) => q.id), 'ORG'].sort());
  });

  it('logs only the outcome and the row count, never a value', async () => {
    const secret = 987654321;
    const lines = await runChecks(all, async () => [[secret, 'verzonnen'], [secret + 1, 'verzonnen']]);
    const log = lines.map(formatLine).join('\n');
    expect(log).not.toContain(String(secret));
    expect(log).not.toContain('verzonnen');
    expect(log).toContain('F1: uitgevoerd, 2 rijen');
  });

  it('turns a failure into a line, shortens it and removes addresses, and goes on with the next query', async () => {
    const lines = await runChecks(all, async (query) => {
      if (query.includes('-- Q03')) throw new Error(`PostHog-query mislukt (HTTP 400): ${'x'.repeat(500)} https://eu.posthog.com/api/projects/1/query/?token=SECRET`);
      return [];
    });
    const q3 = lines.find((l) => l.id === 'Q03')!;
    expect(q3.ok).toBe(false);
    expect(q3.fout.length).toBeLessThanOrEqual(200);
    expect(formatLine(q3)).not.toContain('https://');
    expect(lines.find((l) => l.id === 'Q04')!.ok).toBe(true);
    expect(lines).toHaveLength(all.length);
  });

  it('can run a chosen set only', async () => {
    const lines = await runChecks(all, async () => [], ['F2', 'Q08']);
    expect(lines.map((l) => l.id)).toEqual(['F2', 'Q08']);
  });

  it('never runs more than one query at a time', async () => {
    let active = 0;
    let max = 0;
    await runChecks(all, async () => { active++; max = Math.max(max, active); await new Promise((r) => setTimeout(r, 1)); active--; return []; });
    expect(max).toBe(1);
  });

  it('shows the PostHog detail of a rejected query (HTTP 400) and nothing else of the answer', () => {
    const body = '{"type":"validation_error","code":"unsupported","detail":"Unsupported function: substring","attr":null,"secret":"987654321"}';
    const error = new Error(`PostHog-query mislukt (HTTP 400): ${body}`);
    expect(postHogDetail(error)).toBe('Unsupported function: substring');
    const line = formatLine({ id: 'Q01', ok: false, rows: null, ms: 5, fout: 'PostHog-query mislukt (HTTP 400) | PostHog: Unsupported function: substring' });
    expect(line).toContain('Unsupported function: substring');
    expect(line).not.toContain('987654321');
  });

  it('shows no detail for any other error, and scrubs addresses and tokens from the detail', () => {
    expect(postHogDetail(new Error('PostHog-query mislukt (HTTP 500): {"detail":"interne fout 5"}'))).toBeNull();
    expect(postHogDetail(new Error('PostHog weigert de sleutel (HTTP 403)'))).toBeNull();
    expect(postHogDetail(new Error('PostHog-query mislukt (HTTP 400): {"detail":"zie https://x.example/a?token=SECRET"}'))).not.toMatch(/SECRET|https/);
  });

  it('keeps the detail out of a run for an error without one', async () => {
    const lines = await runChecks(allQueries('2027-01-01', '2027-01-03', '2026-12-08'), async () => { throw new Error('PostHog-query mislukt (HTTP 400): {"type":"x"}'); }, ['Q01']);
    expect(lines[0]!.fout).toBe('PostHog-query mislukt (HTTP 400)');
  });

  it('prints for Q10 only the first and last day per observation, never the count', async () => {
    const rows = [['product_card_click', 'page=sticks', '2026-12-08', '2026-12-09', 123456789], ['retailer_impression', 'trigger=visible', null, null, 5]];
    expect(firstSeenLines(rows)).toEqual(['product_card_click | page=sticks | eerste dag 2026-12-08 | laatste dag 2026-12-09', 'retailer_impression | trigger=visible | eerste dag ? | laatste dag ?']);
    const lines = await runChecks(allQueries('2027-01-01', '2027-01-03', '2026-12-08'), async () => rows, ['Q10', 'Q03']);
    expect(lines.find((l) => l.id === 'Q10')!.dagen).toHaveLength(2);
    expect(lines.find((l) => l.id === 'Q03')!.dagen).toBeUndefined();
    expect(JSON.stringify(lines)).not.toContain('123456789');
  });
});
