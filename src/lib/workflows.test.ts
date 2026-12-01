import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// Already in node_modules through ESLint; used here only to read the workflow files.
import { load } from 'js-yaml';

/**
 * Every GitHub workflow must be valid YAML with at least one job. A broken
 * file is refused by GitHub without any run, so the weekly sync silently
 * stopped for a day (decision log 2026-11-04); this test catches it in CI.
 */
const DIR = '.github/workflows';
const files = readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f));

describe('GitHub workflows', () => {
  it.each(files)('%s is valid YAML with jobs and steps', (file) => {
    const doc = load(readFileSync(`${DIR}/${file}`, 'utf8')) as { jobs?: Record<string, { steps?: unknown[]; uses?: string }> };
    expect(doc?.jobs, file).toBeTypeOf('object');
    for (const [name, job] of Object.entries(doc.jobs ?? {})) {
      expect(Array.isArray(job.steps) || typeof job.uses === 'string', `${file}: ${name}`).toBe(true);
    }
  });

  it('runs the Daka step after HockeyCity in the weekly sync, and lets its shoe file into the PR', () => {
    const text = readFileSync(`${DIR}/passa-sync.yml`, 'utf8');
    expect(text.indexOf('daka:feed')).toBeGreaterThan(text.indexOf('hockeycity:feed'));
    expect(text.match(/src\/catalog\/shoes\/importedDaka\.ts/g)?.length).toBe(3);
  });

  it('runs the Decathlon step after Daka in the weekly sync, and lets its shoe file into the PR', () => {
    const text = readFileSync(`${DIR}/passa-sync.yml`, 'utf8');
    expect(text.indexOf('decathlon:feed')).toBeGreaterThan(text.indexOf('daka:feed'));
    expect(text.match(/src\/catalog\/shoes\/importedDecathlon\.ts/g)?.length).toBe(3);
  });

  it('the Decathlon feed check has a dry run that never writes', () => {
    const text = readFileSync(`${DIR}/decathlon-feed-check.yml`, 'utf8');
    expect(text).toMatch(/decathlon:feed -- proefrun\.md/);
    expect(text).not.toMatch(/--write/);
  });

  it('runs the Jumbo Sports step after Decathlon, and lets its shoe file and report into the PR', () => {
    const text = readFileSync(`${DIR}/passa-sync.yml`, 'utf8');
    expect(text.indexOf('jumbo:feed')).toBeGreaterThan(text.indexOf('decathlon:feed'));
    expect(text.match(/src\/catalog\/shoes\/importedJumbo\.ts/g)?.length).toBe(3);
    expect(text).toMatch(/cat "\$RUNNER_TEMP\/jumbosports\.md"/);
  });
});
