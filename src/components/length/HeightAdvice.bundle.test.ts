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

/** Every source file that ends up in the bundle of `entry`; type-only imports are erased. */
function reachable(entry: string): string[] {
  const seen = new Set<string>([entry]);
  for (const file of seen) {
    const source = readFileSync(file, 'utf8');
    const statements = source.matchAll(
      /^(?:import|export)\s+(?!type\s)(?:[^;'"]*?from\s+)?['"]([^'"]+)['"]/gm,
    );
    for (const [, spec] of statements) {
      const target = resolve(file, spec!);
      if (target) seen.add(target);
    }
  }
  return [...seen].map((file) => path.relative(SRC, file));
}

describe('HeightAdvice bundle', () => {
  const files = reachable(path.join(SRC, 'components/length/HeightAdvice.tsx'));

  it('follows the imports of the length helper', () => {
    expect(files).toContain(path.join('content', 'stickwijzer', 'sizeCopy.ts'));
  });

  it('does not pull the catalog into the browser', () => {
    const data = files.filter((file) =>
      /^catalog\/(index\.ts|imported|offers|products|shoes)/.test(file.split(path.sep).join('/')),
    );
    expect(data).toEqual([]);
  });
});
