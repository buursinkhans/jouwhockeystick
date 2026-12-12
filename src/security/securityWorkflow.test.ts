import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Guards the split of security.yml (security review 2026-12-12, docs/beveiliging.md):
// new package versions from `npm update` never run next to a token that can write.
const workflow = readFileSync('.github/workflows/security.yml', 'utf8');

function job(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:\n`);
  expect(start, `job ${name}`).toBeGreaterThan(-1);
  const next = workflow.slice(start + 1).search(/\n {2}[a-z-]+:\n/);
  const text = next === -1 ? workflow.slice(start) : workflow.slice(start, start + 1 + next);
  // Without comment lines, so only what runs counts.
  return text
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .join('\n');
}

describe('security.yml', () => {
  it('grants nothing at workflow level', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m);
  });

  it('runs npm update only in a job that cannot write code', () => {
    const update = job('update');
    expect(update).toContain('npm update');
    expect(update).toMatch(/permissions:\s*\n\s*contents: read\s*\n\s*outputs:/);
    expect(update).not.toMatch(/: write/);
    expect(update).not.toMatch(/secrets\.[A-Z_]/);
    expect(update).toContain('persist-credentials: false');
    expect(job('check')).not.toContain('npm update');
    expect(job('check')).not.toMatch(/contents: write/);
  });

  it('opens the PR without running anything from the update', () => {
    const pr = job('pr');
    expect(pr).toContain('contents: write');
    expect(pr).not.toMatch(/\bnpm\b|\bnpx\b|\bnode\b/);
    expect(pr).toContain('package.json verandert meer dan versies');
    expect(pr).toContain('registry.npmjs.org');
  });
});
