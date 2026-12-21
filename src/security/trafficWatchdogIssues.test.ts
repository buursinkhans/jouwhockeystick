import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

// Integration test of scripts/traffic-watchdog-issues.sh against a fake `gh`: proves that the
// weekly "Beveiligingscontrole" issue is never touched and that at most one alert issue exists.
const script = resolve(__dirname, '../../scripts/traffic-watchdog-issues.sh');
const fake = resolve(__dirname, 'testing/fake-gh.mjs');

interface Issue {
  number: number;
  title: string;
  body: string;
  labels: string[];
  state: string;
  comments: string[];
  createdAt: string;
}

let dir: string;
let stateFile: string;

function read(): { next: number; issues: Issue[] } {
  return JSON.parse(readFileSync(stateFile, 'utf8')) as { next: number; issues: Issue[] };
}

function run(args: string[]) {
  return spawnSync('bash', [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${dir}/bin:${process.env.PATH}`, FAKE_GH_STATE: stateFile, GH_REPO: 'x/y' },
  });
}

function body(marker = true): string {
  const file = join(dir, 'alarm.md');
  writeFileSync(file, `${marker ? '<!-- verkeersmonitor-waakhond -->\n' : ''}Status: verlopen`);
  writeFileSync(`${file}.title`, 'Verkeersmonitor: aandacht nodig');
  return file;
}

const weekly: Issue = {
  number: 5,
  title: 'Beveiligingscontrole',
  body: 'weekly report',
  labels: ['beveiliging'],
  state: 'open',
  comments: [],
  createdAt: '2026-12-01T00:00:00Z',
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'waakhond-'));
  stateFile = join(dir, 'state.json');
  writeFileSync(stateFile, JSON.stringify({ next: 10, issues: [{ ...weekly }] }));
  writeFileSync(`${stateFile}.log`, '');
  const bin = join(dir, 'bin');
  spawnSync('mkdir', ['-p', bin]);
  copyFileSync(fake, join(bin, 'gh'));
  chmodSync(join(bin, 'gh'), 0o755);
});

describe('traffic-watchdog-issues.sh', () => {
  it('creates the heartbeat issue once and reuses it', () => {
    const first = run(['heartbeat']);
    expect(first.status).toBe(0);
    expect(first.stdout).toContain('number=10');
    expect(first.stdout).toContain('created=2026-12-22T13:00:00Z');
    const second = run(['heartbeat']);
    expect(second.stdout).toContain('number=10');
    expect(read().issues.filter((i) => i.title === 'Verkeersmonitor hartslag')).toHaveLength(1);
  });

  it('creates ONE alert issue, updates it on repeat and closes it when healthy, never touching the weekly issue', () => {
    expect(run(['alert', body(), 'verlopen', 'true']).status).toBe(0);
    expect(run(['alert', body(), 'verlopen', 'true']).status).toBe(0);
    let issues = read().issues;
    const alerts = issues.filter((i) => i.body.includes('verkeersmonitor-waakhond'));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.state).toBe('open');
    expect(alerts[0]?.comments).toHaveLength(1);

    expect(run(['alert', body(false), 'gezond', 'false']).status).toBe(0);
    issues = read().issues;
    expect(issues.find((i) => i.number === 10)?.state).toBe('closed');
    expect(issues.find((i) => i.number === 5)).toEqual(weekly);

    // a new problem after recovery opens a fresh issue (the closed one is not reused)
    run(['alert', body(), 'rood', 'true']);
    expect(read().issues.filter((i) => i.body.includes('verkeersmonitor-waakhond') && i.state === 'open')).toHaveLength(1);
  });

  it('does nothing when healthy and no alert issue exists', () => {
    const result = run(['alert', body(false), 'gezond', 'false']);
    expect(result.stdout).toContain('geen melding nodig');
    expect(read().issues).toEqual([weekly]);
  });

  it('never edits a beveiliging issue without the marker, even with a similar title', () => {
    const lookalike: Issue = { ...weekly, number: 6, title: 'Verkeersmonitor: aandacht nodig', body: 'handmatig issue' };
    writeFileSync(stateFile, JSON.stringify({ next: 10, issues: [{ ...weekly }, lookalike] }));
    run(['alert', body(), 'verlopen', 'true']);
    const issues = read().issues;
    expect(issues.find((i) => i.number === 6)).toEqual(lookalike);
    expect(issues.find((i) => i.number === 5)).toEqual(weekly);
    expect(issues.filter((i) => i.body.includes('verkeersmonitor-waakhond'))).toHaveLength(1);
  });
});
