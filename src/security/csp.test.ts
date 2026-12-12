import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { POSTHOG_PROXY_PATH } from '@/lib/analytics/posthog';
import { contentSecurityPolicy } from './csp';

const directive = (policy: string, name: string) =>
  policy
    .split(';')
    .map((d) => d.trim().split(/\s+/))
    .find(([n]) => n === name)
    ?.slice(1) ?? [];

const sourceFiles = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f))
  .map((f) => readFileSync(join('src', f), 'utf8'));

describe('Content-Security-Policy (security review 2026-11-13, enforced 2026-12-12)', () => {
  const policy = contentSecurityPolicy();

  it('allows every external script the site loads', () => {
    const scripts = sourceFiles.flatMap((code) =>
      [...code.matchAll(/<Script[^>]*\bsrc="(https:\/\/[^/"]+)/g)].map((m) => m[1]!),
    );
    expect(scripts.length).toBeGreaterThan(0);
    for (const origin of scripts) expect(directive(policy, 'script-src'), origin).toContain(origin);
  });

  it('sends analytics only to the own domain (PostHog proxy) and the Simple Analytics queue', () => {
    expect(POSTHOG_PROXY_PATH.startsWith('/')).toBe(true);
    expect(directive(policy, 'connect-src')).toEqual(["'self'", 'https://queue.simpleanalyticscdn.com']);
  });

  it('keeps the frame rule and the safe defaults, without a report address', () => {
    expect(directive(policy, 'frame-ancestors')).toEqual(["'self'"]);
    expect(directive(policy, 'object-src')).toEqual(["'none'"]);
    expect(directive(policy, 'form-action')).toEqual(["'self'"]);
    expect(policy).not.toMatch(/report-uri|report-to/);
    expect(directive(policy, 'script-src')).not.toContain("'unsafe-eval'");
    expect(directive(contentSecurityPolicy({ dev: true }), 'script-src')).toContain("'unsafe-eval'");
  });

  it('is enforced, not report-only', () => {
    const config = readFileSync('next.config.ts', 'utf8');
    expect(config).not.toContain('Content-Security-Policy-Report-Only');
    expect(config).toMatch(/key: 'Content-Security-Policy',\s*value: contentSecurityPolicy\(/);
  });

  it('keeps Zod without eval: every browser module with a schema imports the setup first', () => {
    const zodModules = readdirSync('src', { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
      .map((f) => join('src', f))
      .filter((f) => /^(src\/(search|advice-engine|shoe-advice|interest|catalog|content|sources)\/)/.test(f))
      .filter((f) => /from 'zod/.test(readFileSync(f, 'utf8')));
    expect(zodModules.length).toBeGreaterThan(0);
    for (const f of zodModules) {
      const firstImport = readFileSync(f, 'utf8').split('\n').find((line) => line.startsWith('import '));
      expect(firstImport, f).toBe("import '@/lib/zodSetup';");
    }
  });
});
