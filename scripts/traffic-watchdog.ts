// Watchdog of the Verkeersmonitor (workflow "Verkeersmonitor waakhond").
// Reads the heartbeat issue's comments and decides whether the daily task is
// healthy. Writes the alert text to --body and prints one line, `state=<state>`
// and `alarm=true|false`, to stdout and to GITHUB_OUTPUT. The text comes from
// fixed templates; no comment text is ever copied.
// Run with: node --experimental-strip-types --no-warnings --import ./scripts/ts-register.mjs \
//   scripts/traffic-watchdog.ts --comments c.json --issue-created 2026-12-22T00:00:00Z --body issue.md
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { DEFAULT_ALLOWED_LOGINS, evaluateWatchdog } from '../src/security/trafficHeartbeat';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const commentsPath = arg('comments');
const created = arg('issue-created');
const bodyPath = arg('body');
if (!commentsPath || !created || !bodyPath || Number.isNaN(Date.parse(created))) {
  console.error('Gebruik: --comments c.json --issue-created <ISO-datum> --body issue.md');
  process.exit(64);
}

const extra = (process.env.VERKEER_TOEGESTANE_LOGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const result = evaluateWatchdog({
  now: new Date(),
  comments: JSON.parse(readFileSync(commentsPath, 'utf8')) as unknown,
  heartbeatIssueCreatedAt: created,
  allowedLogins: extra.length > 0 ? extra : [...DEFAULT_ALLOWED_LOGINS],
});
writeFileSync(bodyPath, result.body);
writeFileSync(`${bodyPath}.title`, result.title);
const lines = `state=${result.state}\nalarm=${result.alarm}\n`;
process.stdout.write(lines);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines);
