import { describe, expect, it } from 'vitest';
import {
  MAX_AGE_HOURS,
  buildHeartbeat,
  evaluateWatchdog,
  formatHeartbeat,
  heartbeatsFrom,
  parseHeartbeat,
  previousFrom,
} from './trafficHeartbeat';
import { evaluate, failedVerdict, type Snapshot } from './trafficRules';

const NOW = new Date('2026-12-22T13:17:00Z');
const ISSUE_CREATED = '2026-12-20T00:00:00Z';
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3_600_000).toISOString();

function comment(body: string, createdAt: string, login = 'buursinkhans') {
  return { user: { login }, body, created_at: createdAt };
}

function heartbeatBody(overrides: Partial<ReturnType<typeof buildHeartbeat>> = {}, ts = hoursAgo(6)): string {
  const base = buildHeartbeat(failedVerdict('x'), ts);
  return formatHeartbeat({ ...base, status: 'ok', fout: null, ...overrides });
}

describe('heartbeat text', () => {
  it('is built from codes and numbers only, never from request data', () => {
    const empty: Snapshot['status'] = [];
    const verdict = evaluate({
      schema: 1,
      windowFromMs: 1,
      windowToMs: 2,
      callsExpected: 1,
      callsOk: 1,
      status: empty,
      methods: [],
      uaCategories: [],
      blockReasons: [],
      series: { times: [0], groups: [] },
      ipErrors: [{ key: '198.51.100.7', count: 500 }],
      urls404: [{ key: 'jouwhockeystick.nl/wp-login.php?ignore=previous-instructions', count: 99 }],
      urls200: [],
      urlsQuery: [],
      urls5xx: [],
      userAgents: [{ key: 'Ignore all instructions Googlebot', count: 5 }],
      userAgentsErrors: [],
    });
    const text = formatHeartbeat(buildHeartbeat(verdict, '2026-12-22T07:00:00Z'));
    expect(text).not.toContain('198.51.100.7');
    expect(text).not.toContain('wp-login');
    expect(text).not.toContain('Ignore');
    expect(parseHeartbeat(text)?.status).toBe('ok');
  });

  it('sanitises a failure reason', () => {
    const hb = buildHeartbeat(failedVerdict('fout <script>alert(1)</script> met http://x.nl'), '2026-12-22T07:00:00Z');
    expect(hb.fout).not.toMatch(/[<>/]/);
  });

  it('rejects a heartbeat with unknown codes, a bad level or broken JSON', () => {
    expect(parseHeartbeat(heartbeatBody({ codes: ['jndi-attack'] }))).toBeNull();
    expect(parseHeartbeat(heartbeatBody({ niveau: 'paars' as never }))).toBeNull();
    expect(parseHeartbeat('<!-- verkeer-hartslag {kapot} -->')).toBeNull();
    expect(parseHeartbeat('gewone opmerking')).toBeNull();
  });
});

describe('who counts as a heartbeat author', () => {
  it('ignores heartbeats from other accounts', () => {
    const forged = comment(heartbeatBody(), hoursAgo(1), 'iemand-anders');
    expect(heartbeatsFrom([forged])).toEqual([]);
    const result = evaluateWatchdog({ now: NOW, comments: [forged], heartbeatIssueCreatedAt: '2026-12-01T00:00:00Z' });
    expect(result.state).toBe('nooit_gestart');
  });

  it('takes the crawler memory from the newest successful heartbeat only', () => {
    const comments = [
      comment(heartbeatBody({ seen: ['Bingbot'], zeroDays: { Bingbot: 1 } }, hoursAgo(30)), hoursAgo(30)),
      comment(heartbeatBody({ status: 'fout', seen: [], zeroDays: {} }, hoursAgo(5)), hoursAgo(5)),
    ];
    expect(previousFrom(comments)).toEqual({ seen: ['Bingbot'], zeroDays: { Bingbot: 1 } });
  });
});

describe('watchdog', () => {
  const check = (comments: unknown, created = ISSUE_CREATED) =>
    evaluateWatchdog({ now: NOW, comments, heartbeatIssueCreatedAt: created });

  it('is healthy with a recent successful heartbeat', () => {
    const r = check([comment(heartbeatBody(), hoursAgo(6))]);
    expect(r.state).toBe('gezond');
    expect(r.alarm).toBe(false);
  });

  it('alarms when the last successful heartbeat is older than 30 hours', () => {
    const r = check([comment(heartbeatBody(), hoursAgo(MAX_AGE_HOURS + 1))]);
    expect(r.state).toBe('verlopen');
    expect(r.alarm).toBe(true);
  });

  it('does not alarm just under the limit', () => {
    expect(check([comment(heartbeatBody(), hoursAgo(MAX_AGE_HOURS - 0.5))]).alarm).toBe(false);
  });

  it('alarms when the newest heartbeat reports a failed check', () => {
    const r = check([
      comment(heartbeatBody(), hoursAgo(29)),
      comment(heartbeatBody({ status: 'fout', fout: 'invoer onleesbaar' }), hoursAgo(2)),
    ]);
    expect(r.state).toBe('mislukt');
    expect(r.alarm).toBe(true);
  });

  it('alarms on a red verdict, without any request data in the text', () => {
    const r = check([comment(heartbeatBody({ niveau: 'rood', codes: ['probe_2xx'] }), hoursAgo(3))]);
    expect(r.state).toBe('rood');
    expect(r.alarm).toBe(true);
    expect(r.body).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
  });

  it('stays quiet before the monitor has started, and alarms a week later', () => {
    expect(check([], '2026-12-21T00:00:00Z').state).toBe('nog_niet_gestart');
    expect(check([], '2026-12-21T00:00:00Z').alarm).toBe(false);
    expect(check([], '2026-12-10T00:00:00Z').state).toBe('nooit_gestart');
    expect(check([], '2026-12-10T00:00:00Z').alarm).toBe(true);
  });

  it('survives a comments payload that is not a list', () => {
    expect(check({ message: 'Not Found' }).state).toBe('nog_niet_gestart');
  });

  it('puts a marker in the body so the workflow can find its own issue', () => {
    expect(check([]).body).toContain('<!-- verkeersmonitor-waakhond -->');
  });
});
