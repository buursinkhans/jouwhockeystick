// Daily traffic check (task "Verkeersmonitor", docs/verkeersmonitor.md).
// Reads the compact snapshot that the scheduled Claude task built from
// read-only Netlify Observability calls, applies the fixed rules and writes
//   - the public heartbeat comment (only codes and numbers) to --out;
//   - the verdict as JSON on stdout (includes truncated request data for the
//     task's private answer: never copy it to GitHub).
// Exit code 0 = successful check, 2 = failed check (the heartbeat then says so).
// Needs no `npm ci`: run with
//   node --experimental-strip-types --no-warnings --import ./scripts/ts-register.mjs \
//     scripts/traffic-check.ts --input snap.json [--comments comments.json] --out hartslag.md
import { readFileSync, writeFileSync } from 'node:fs';
import { buildHeartbeat, DEFAULT_ALLOWED_LOGINS, formatHeartbeat, previousFrom } from '../src/security/trafficHeartbeat';
import { evaluate, failedVerdict, parseSnapshot, sanitizePrevious, type Previous } from '../src/security/trafficRules';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function readJson(path: string | undefined): unknown {
  if (!path) return undefined;
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

const out = arg('out');
if (!out) {
  console.error('Gebruik: --input snap.json [--comments comments.json] --out hartslag.md');
  process.exit(64);
}

const allowed = (process.env.VERKEER_TOEGESTANE_LOGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const logins = allowed.length > 0 ? allowed : [...DEFAULT_ALLOWED_LOGINS];

let previous: Previous = { seen: [], zeroDays: {} };
try {
  previous = sanitizePrevious(previousFrom(readJson(arg('comments')) ?? [], logins));
} catch {
  // Unreadable comments only cost the crawler memory, never the check.
}

let verdict = failedVerdict('invoer onleesbaar', previous);
try {
  const parsed = parseSnapshot(readJson(arg('input')));
  verdict = parsed.ok ? evaluate(parsed.snapshot, previous) : failedVerdict(parsed.fout, previous);
} catch {
  // keep the failed verdict
}

writeFileSync(out, formatHeartbeat(buildHeartbeat(verdict, new Date().toISOString())));
console.log(JSON.stringify(verdict, null, 1));
process.exit(verdict.status === 'ok' ? 0 : 2);
