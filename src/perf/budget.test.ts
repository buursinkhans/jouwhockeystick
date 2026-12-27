import { describe, expect, it } from 'vitest';
import { BUDGET, budgetReport, overBudget, scriptSources } from './budget';

describe('size budget', () => {
  it('reads the same-origin scripts of a page once each', () => {
    const html = '<script src="/_next/static/chunks/a.js" async></script><script src="/_next/static/chunks/a.js"></script><script src="https://scripts.simpleanalyticscdn.com/latest.js"></script><script>inline()</script><script defer src="/_next/static/chunks/b.js"></script><script src="/_next/static/chunks/polyfill.js" noModule=""></script>';
    expect(scriptSources(html)).toEqual(['/_next/static/chunks/a.js', '/_next/static/chunks/b.js']);
  });

  it('flags pages and chunks over budget, worst first', () => {
    const findings = overBudget(
      [
        { route: '/ok', jsBytes: BUDGET.pageJs, htmlBytes: BUDGET.html, htmlRawBytes: BUDGET.htmlRaw },
        { route: '/zwaar', jsBytes: BUDGET.pageJs * 2, htmlBytes: 1, htmlRawBytes: BUDGET.htmlRaw + 1 },
      ],
      [{ file: 'catalog.js', bytes: BUDGET.chunk * 10 }],
    );
    expect(findings.map((f) => [f.kind, f.name])).toEqual([
      ['chunk', 'catalog.js'],
      ['pageJs', '/zwaar'],
      ['htmlRaw', '/zwaar'],
    ]);
  });

  it('reports in Dutch, with or without findings', () => {
    expect(budgetReport([{ route: '/', jsBytes: 1024, htmlBytes: 1024, htmlRawBytes: 1024 }], [])).toContain('Alles binnen het budget');
    const report = budgetReport([{ route: '/kennis/x', jsBytes: 3 * 1024 * 1024, htmlBytes: 1024, htmlRawBytes: 1024 }], []);
    expect(report).toContain('1 keer boven het budget');
    expect(report).toContain('| JavaScript bij het laden | `/kennis/x` | 3072 KB | 240 KB |');
  });
});
