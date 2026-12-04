import { describe, expect, it } from 'vitest';
import { GITHUB_BODY_LIMIT, fitPrBody } from './prBody';

// The weekly sync pull request must open even with long shop reports (decision log 2026-12-04).
describe('fitPrBody', () => {
  it('leaves a short body as it is', () => {
    expect(fitPrBody('# Sync\n- 1 stick')).toBe('# Sync\n- 1 stick');
  });

  it('drops the folded per-model lists first', () => {
    const body = `# Sync\n<details><summary>Per model</summary>\n${'- model\n'.repeat(20000)}</details>\n## Klaar`;
    const result = fitPrBody(body);
    expect(result.length).toBeLessThan(GITHUB_BODY_LIMIT);
    expect(result).toContain('## Klaar');
    expect(result).toContain('samenvatting');
  });

  it('cuts on a line boundary when that is still too long', () => {
    const result = fitPrBody('- regel met tekst\n'.repeat(10000));
    expect(result.length).toBeLessThan(GITHUB_BODY_LIMIT);
    expect(result).toMatch(/Ingekort/);
  });
});
