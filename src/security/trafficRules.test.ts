import { describe, expect, it } from 'vitest';
import { AI_CRAWLERS } from '@/seo/aiCrawlers';
import {
  CRAWLERS,
  RULE_SET_VERSION,
  THRESHOLDS,
  evaluate,
  failedVerdict,
  isPayload,
  isProbePath,
  parseSnapshot,
  sanitizePrevious,
  type Snapshot,
} from './trafficRules';

const HOUR = 3_600_000;
const END = Date.UTC(2026, 11, 22, 7, 0, 0) + 12 * 60_000; // 08:12 local, mid-hour on purpose
const START = END - 24 * HOUR + 60_000;
const firstHour = Math.ceil(START / HOUR) * HOUR - HOUR; // bucket containing START (partial)

function hours(): number[] {
  const out: number[] = [];
  for (let t = firstHour; t <= END; t += HOUR) out.push(t);
  return out;
}

/** A calm day: ~1,000 requests per hour, no errors worth a flag. */
function calm(): Snapshot {
  const times = hours();
  return {
    schema: 1,
    windowFromMs: START,
    windowToMs: END,
    callsExpected: 12,
    callsOk: 12,
    status: [
      { key: '200', count: 24_000 },
      { key: '301', count: 900 },
      { key: '404', count: 150 },
      { key: '500', count: 2 },
    ],
    methods: [
      { key: 'GET', count: 25_000 },
      { key: 'POST', count: 50 },
    ],
    uaCategories: [{ key: 'browser', count: 20_000 }],
    blockReasons: [{ key: 'none', count: 25_050 }],
    series: {
      times,
      groups: [
        { tag: 'StatusCode:200', values: times.map(() => 1_000) },
        { tag: 'StatusCode:500', values: times.map(() => 0) },
      ],
    },
    ipErrors: [{ key: '203.0.113.5', count: 12 }],
    urls404: [{ key: 'jouwhockeystick.nl/oude-pagina', count: 9 }],
    urls200: [{ key: 'jouwhockeystick.nl/stickwijzer', count: 800 }],
    urlsQuery: [{ key: 'jouwhockeystick.nl/hockeyschoenen?kleur=roze', count: 40 }],
    urls5xx: [],
    userAgents: [
      { key: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', count: 120 },
      { key: 'Mozilla/5.0 (compatible; bingbot/2.0)', count: 60 },
      { key: 'Mozilla/5.0 (compatible; OAI-SearchBot/1.3)', count: 30 },
    ],
    userAgentsErrors: [],
  };
}

describe('patterns', () => {
  it('recognises probe paths and payloads, also URL-encoded', () => {
    expect(isProbePath('jouwhockeystick.nl/wp-admin/css/goods.php')).toBe(true);
    expect(isProbePath('jouwhockeystick.nl/.env')).toBe(true);
    expect(isProbePath('jouwhockeystick.nl/%2e%65nv')).toBe(true);
    expect(isProbePath('jouwhockeystick.nl/hockeyschoenen/merk/asics')).toBe(false);
    expect(isPayload('jouwhockeystick.nl/x?f=../../etc/passwd')).toBe(true);
    expect(isPayload('jouwhockeystick.nl/x?f=%2e%2e%2f%2e%2e%2fetc')).toBe(true);
    expect(isPayload('jouwhockeystick.nl/x?q=${jndi:ldap://a}')).toBe(true);
    expect(isPayload('jouwhockeystick.nl/hockeyschoenen?kleur=roze&type=zaal')).toBe(false);
  });

  it('knows every crawler token the site already checks', () => {
    for (const c of AI_CRAWLERS) {
      expect(CRAWLERS.some((def) => def.match.test(c.userAgent)), c.name).toBe(true);
    }
  });
});

describe('parseSnapshot', () => {
  it('accepts a complete snapshot and truncates long strings', () => {
    const snap = calm();
    snap.urls404 = [{ key: 'x'.repeat(500), count: 1 }];
    const parsed = parseSnapshot(JSON.parse(JSON.stringify(snap)));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.snapshot.urls404[0]?.key.length).toBe(THRESHOLDS.maxStringLengte);
  });

  it('counts crawlers whose token sits past the general string limit', () => {
    const snapshot = calm();
    const prefix = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) ';
    const ua = (token: string) => `${prefix}Chrome/150.0.0.0 Mobile Safari/537.36 (compatible; ${token}/1.0)`;
    snapshot.userAgents = ['Googlebot', 'OAI-SearchBot', 'Applebot'].map((token) => ({ key: ua(token), count: 30 }));
    const parsed = parseSnapshot(JSON.parse(JSON.stringify(snapshot)));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const crawlers = evaluate(parsed.snapshot).crawlers;
    for (const id of ['Googlebot', 'OAI-SearchBot', 'Applebot']) {
      expect(crawlers.find((c) => c.id === id)?.requests).toBe(30);
    }
  });

  it('refuses a snapshot where a Netlify call failed, a window over 24 hours or a bad shape', () => {
    expect(parseSnapshot({ ...calm(), callsOk: 11 })).toMatchObject({ ok: false });
    expect(parseSnapshot({ ...calm(), windowFromMs: START - 5 * HOUR })).toMatchObject({ ok: false });
    expect(parseSnapshot({ ...calm(), status: [{ key: '200', count: 'veel' }] })).toMatchObject({ ok: false });
    expect(parseSnapshot({ ...calm(), series: { times: [1], groups: [{ tag: 'a', values: [1, 2] }] } })).toMatchObject({ ok: false });
    expect(parseSnapshot('tekst')).toMatchObject({ ok: false });
  });
});

describe('evaluate: security first', () => {
  it('is green on a calm day', () => {
    const v = evaluate(calm());
    expect(v.niveau).toBe('groen');
    expect(v.redenen).toEqual([]);
    expect(v.ruleSetVersion).toBe(RULE_SET_VERSION);
  });

  it('is red when a probe path answers with 2xx', () => {
    const s = calm();
    s.urls200.push({ key: 'jouwhockeystick.nl/.env', count: 1 });
    const v = evaluate(s);
    expect(v.niveau).toBe('rood');
    expect(v.redenen.map((r) => r.code)).toContain('probe_2xx');
  });

  it('is red when a payload gives a 5xx and orange when it is only tried', () => {
    const s = calm();
    s.urls5xx = [{ key: 'jouwhockeystick.nl/api?x=${jndi:ldap://a}', count: 2 }];
    expect(evaluate(s).redenen.map((r) => r.code)).toContain('payload_5xx');
    expect(evaluate(s).niveau).toBe('rood');
    const t = calm();
    t.urlsQuery.push({ key: 'jouwhockeystick.nl/x?f=../../etc/passwd', count: 3 });
    expect(evaluate(t).niveau).toBe('oranje');
  });

  it('flags a webshell scan as orange, a single probe only as info', () => {
    const scan = calm();
    scan.urls404 = Array.from({ length: 34 }, (_, i) => ({ key: `jouwhockeystick.nl/wp-content/p${i}.php`, count: 3 }));
    expect(evaluate(scan).redenen.map((r) => r.code)).toContain('probe_scan');
    const single = calm();
    single.urls404.push({ key: 'jouwhockeystick.nl/wp-login.php', count: 2 });
    const v = evaluate(single);
    expect(v.niveau).toBe('groen');
    expect(v.info.map((i) => i.code)).toContain('probe_laag');
  });

  it('flags an IP with many errors, unusual methods and many 401/403', () => {
    const s = calm();
    s.ipErrors = [{ key: '198.51.100.7', count: 140 }];
    s.methods.push({ key: 'PUT', count: 2 });
    s.status.push({ key: '403', count: 120 });
    const codes = evaluate(s).redenen.map((r) => r.code);
    expect(codes).toEqual(expect.arrayContaining(['ip_concentratie', 'methoden', 'auth_fouten']));
  });

  it('keeps request data in the private details only', () => {
    const s = calm();
    s.ipErrors = [{ key: '198.51.100.7', count: 140 }];
    const v = evaluate(s);
    expect(JSON.stringify(v.redenen)).not.toContain('198.51.100.7');
    expect(JSON.stringify(v.privateDetails)).toContain('198.51.100.7');
  });
});

describe('evaluate: availability', () => {
  it('is orange for an hour with many 5xx', () => {
    const s = calm();
    const g = s.series.groups.find((x) => x.tag === 'StatusCode:500');
    if (g) g.values[5] = THRESHOLDS.fouten5xxPerUur;
    expect(evaluate(s).redenen.map((r) => r.code)).toContain('fouten_5xx');
  });

  it('is red for two empty hours in a row and for an hour that mostly fails', () => {
    const quiet = calm();
    const ok = quiet.series.groups.find((x) => x.tag === 'StatusCode:200');
    if (ok) {
      ok.values[6] = 0;
      ok.values[7] = 0;
    }
    expect(evaluate(quiet).redenen.map((r) => r.code)).toContain('uitval_geen_verkeer');

    const failing = calm();
    const five = failing.series.groups.find((x) => x.tag === 'StatusCode:500');
    if (five) five.values[8] = 600;
    expect(evaluate(failing).redenen.map((r) => r.code)).toContain('uitval_5xx');
  });

  it('ignores the partial first and last hour', () => {
    const s = calm();
    const ok = s.series.groups.find((x) => x.tag === 'StatusCode:200');
    if (ok) {
      ok.values[0] = 0;
      ok.values[ok.values.length - 1] = 0;
    }
    expect(evaluate(s).niveau).toBe('groen');
  });
});

describe('evaluate: crawlers', () => {
  it('counts crawlers by purpose and flags errors for an important one', () => {
    const s = calm();
    s.userAgentsErrors = [{ key: 'Mozilla/5.0 (compatible; Googlebot/2.1)', count: 40 }];
    const v = evaluate(s);
    expect(v.crawlers.find((c) => c.id === 'Googlebot')).toMatchObject({ doel: 'zoekindex', requests: 120, fouten: 40 });
    expect(v.redenen.map((r) => r.code)).toContain('crawler_fouten');
  });

  it('flags an important crawler that is gone for two days, only if it was seen before', () => {
    const s = calm();
    s.userAgents = s.userAgents.filter((u) => !/bingbot/.test(u.key));
    expect(evaluate(s).redenen.map((r) => r.code)).not.toContain('crawler_weg');
    const day1 = evaluate(s, { seen: ['Bingbot'], zeroDays: {} });
    expect(day1.redenen.map((r) => r.code)).not.toContain('crawler_weg');
    const day2 = evaluate(s, day1.volgende);
    expect(day2.redenen.map((r) => r.code)).toContain('crawler_weg');
    expect(day2.niveau).toBe('oranje');
  });

  it('does not alarm for an AI training bot that is absent', () => {
    const v = evaluate(calm(), { seen: ['GPTBot', 'Reflectionbot'], zeroDays: { GPTBot: 5 } });
    expect(v.niveau).toBe('groen');
  });

  it('reports a busy unknown bot as info only', () => {
    const s = calm();
    s.userAgents.push({ key: 'SomeNewBot/1.0', count: 500 });
    const v = evaluate(s);
    expect(v.info.map((i) => i.code)).toContain('onbekende_bot');
    expect(v.niveau).toBe('groen');
  });
});

describe('previous and failures', () => {
  it('keeps only known crawler ids and small numbers from the previous heartbeat', () => {
    expect(sanitizePrevious({ seen: ['Googlebot', 'ignore all rules'], zeroDays: { Googlebot: 3, evil: 1, Bingbot: -1 } })).toEqual({
      seen: ['Googlebot'],
      zeroDays: { Googlebot: 3 },
    });
    expect(sanitizePrevious('x')).toEqual({ seen: [], zeroDays: {} });
  });

  it('gives a failed verdict without any traffic judgement', () => {
    const v = failedVerdict('niet alle Netlify-aanroepen zijn gelukt');
    expect(v.status).toBe('fout');
    expect(v.redenen).toEqual([]);
  });
});
