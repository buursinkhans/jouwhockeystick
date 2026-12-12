import { describe, expect, it } from 'vitest';
import { Dagcijfers } from './dailyMetrics';
import { cleanUtm, MAX_CAMPAIGNS, parseSocial, socialChannel, socialQuery } from './socialVisits';

describe('socialChannel', () => {
  it('maps utm sources and referrers to a network', () => {
    expect(socialChannel('utm:ig')).toBe('instagram');
    expect(socialChannel('utm:instagram')).toBe('instagram');
    expect(socialChannel('l.instagram.com')).toBe('instagram');
    expect(socialChannel('m.facebook.com')).toBe('facebook');
    expect(socialChannel('utm:fb')).toBe('facebook');
    expect(socialChannel('utm:youtube')).toBe('youtube');
    expect(socialChannel('www.youtube.com')).toBe('youtube');
    expect(socialChannel('utm:tiktok')).toBe('tiktok');
    expect(socialChannel('utm:pinterest')).toBe('pinterest');
    expect(socialChannel('nl.pinterest.com')).toBe('pinterest');
    expect(socialChannel('www.linkedin.com')).toBe('overig');
  });
  it('leaves search, direct and AI out', () => {
    expect(socialChannel('www.google.com')).toBeNull();
    expect(socialChannel('$direct')).toBeNull();
    expect(socialChannel('chatgpt.com')).toBeNull();
    expect(socialChannel('utm:nieuwsbrief')).toBeNull();
  });
});

describe('cleanUtm', () => {
  it('keeps only a short safe key', () => {
    expect(cleanUtm('20261209-Sticks-vergelijken')).toBe('20261209-sticks-vergelijken');
    expect(cleanUtm('<script>alert(1)</script>')).toBe('script-alert-1-script');
    expect(cleanUtm(null)).toBe('');
    expect(cleanUtm('x'.repeat(200))).toHaveLength(80);
  });
});

describe('socialQuery', () => {
  it('uses the visitor filter and the Amsterdam day', () => {
    const q = socialQuery('2026-11-14', '2026-12-11', 'FILTER');
    expect(q).toContain('AND FILTER');
    expect(q).toContain("toDateTime('2026-12-12 00:00:00', 'Europe/Amsterdam')");
    expect(q).toContain("HAVING countIf(event = '$pageview') > 0");
  });
});

describe('parseSocial', () => {
  const days = ['2026-12-09', '2026-12-10', '2026-12-11'];
  const rows = [
    ['2026-12-09', 'utm:youtube', 'welke-hockeystick-kopen', '20261209-sticks-vergelijken', 1, 0, 0],
    ['2026-12-10', 'utm:ig', '', 'link_in_bio', 2, 1, 1],
    ['2026-12-10', 'www.google.com', '', '', 30, 5, 4],
    ['2026-12-11', 'm.facebook.com', '', '', '1', '1', '0'],
    ['2026-11-01', 'utm:ig', '', 'link_in_bio', 9, 9, 9],
  ];
  const s = parseSocial(rows, days);

  it('counts only social visits on days of the period', () => {
    expect(s.periode).toEqual({ start: '2026-12-09', end: '2026-12-11' });
    expect(s.dagen.map((d) => d.bezoekers)).toEqual([1, 2, 1]);
    expect(s.dagen[1]).toEqual({ date: '2026-12-10', bezoekers: 2, wijzerStart: 1, winkelklikken: 1 });
  });
  it('groups per network, most visitors first', () => {
    expect(s.kanalen).toEqual([
      { kanaal: 'instagram', bezoekers: 2, wijzerStart: 1, winkelklikken: 1 },
      { kanaal: 'facebook', bezoekers: 1, wijzerStart: 1, winkelklikken: 0 },
      { kanaal: 'youtube', bezoekers: 1, wijzerStart: 0, winkelklikken: 0 },
    ]);
  });
  it('keeps campaigns with a utm value only', () => {
    expect(s.campagnes).toEqual([
      { kanaal: 'instagram', campagne: '', inhoud: 'link_in_bio', bezoekers: 2, wijzerStart: 1, winkelklikken: 1 },
      { kanaal: 'youtube', campagne: 'welke-hockeystick-kopen', inhoud: '20261209-sticks-vergelijken', bezoekers: 1, wijzerStart: 0, winkelklikken: 0 },
    ]);
  });
  it('caps the campaigns', () => {
    const many = Array.from({ length: MAX_CAMPAIGNS + 5 }, (_, i) => ['2026-12-09', 'utm:youtube', `c${i}`, '', 1, 0, 0]);
    expect(parseSocial(many, days).campagnes).toHaveLength(MAX_CAMPAIGNS);
  });
  it('fits in the daily figures', () => {
    const base = { versie: 1, gemaakt: 'x', site: 'x', posthog: { ok: false, reden: 'x' }, google: { ok: false, reden: 'x' }, bing: { ok: false, reden: 'x' } };
    expect(Dagcijfers.safeParse({ ...base, social: { ok: true, value: s } }).success).toBe(true);
    expect(Dagcijfers.safeParse(base).success).toBe(true);
  });
});
