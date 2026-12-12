import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('src');

function resolve(from: string, spec: string): string | undefined {
  const base = spec.startsWith('@/')
    ? path.join(SRC, spec.slice(2))
    : spec.startsWith('.')
      ? path.resolve(path.dirname(from), spec)
      : undefined;
  if (!base) return undefined;
  return [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, base].find(
    (file) => existsSync(file) && statSync(file).isFile(),
  );
}

/**
 * Every source file that ends up in the browser bundle of `entry`. Type-only
 * imports are erased, and a 'use server' module is a call to the server, so
 * its own imports stay there.
 */
function reachable(entry: string): string[] {
  const seen = new Set<string>([entry]);
  for (const file of seen) {
    const source = readFileSync(file, 'utf8');
    if (file !== entry && /^['"]use server['"]/.test(source.trimStart())) continue;
    const statements = source.matchAll(
      /^(?:import|export)\s+(?!type\s)(?:[^;'"]*?from\s+)?['"]([^'"]+)['"]/gm,
    );
    for (const [, spec] of statements) {
      const target = resolve(file, spec!);
      if (target) seen.add(target);
    }
  }
  return [...seen].map((file) => path.relative(SRC, file).split(path.sep).join('/'));
}

/** The catalog and the shop feeds; offers/sort.ts holds only the sorting rules. */
const CATALOG_DATA = /^catalog\/(index\.ts|imported|offers\/(?!sort\.ts$)|products|shoes)/;

// Code review 2026-12-12: the stickwijzer loaded 2.3 MB of catalog and feeds in the browser.
describe.each([
  'components/stickwijzer/QuizForm.tsx',
  'components/stickwijzer/SharedAdvice.tsx',
])('%s bundle', (entry) => {
  const files = reachable(path.join(SRC, entry));

  it('follows the imports down to the shop block', () => {
    expect(files).toContain('components/offers/WhereToBuy.tsx');
    expect(files).toContain('catalog/offers/sort.ts');
  });

  it('does not pull the catalog or the feeds into the browser', () => {
    expect(files.filter((file) => CATALOG_DATA.test(file))).toEqual([]);
  });
});
