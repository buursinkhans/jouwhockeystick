import { describe, expect, it } from 'vitest';
import { alarms, CrawlStatsAnswer, formatIndexReport, latestInIndex, type IndexInput } from './indexation';

const page = (path: string, indexed: boolean) => ({ url: `https://jouwhockeystick.nl${path}`, indexed, state: indexed ? 'Submitted and indexed' : 'Discovered - currently not indexed' });
const input = (o: Partial<IndexInput> = {}): IndexInput => ({
  date: '2026-12-28',
  sitemapCount: 2,
  google: { ok: true, value: [page('/sticks', true), page('/zaalsticks', true)] },
  googleFailed: 0,
  bingInIndex: { ok: true, value: 2 },
  keyPages: [{ path: '/sticks', live: { ok: true, value: { status: 200, noindex: false } }, bing: { ok: true, value: { crawled: '2026-12-14', status: 200 } } }],
  ...o,
});

describe('indexation alarms', () => {
  it('stays silent when everything is in', () => {
    expect(alarms(input())).toEqual([]);
  });

  it('raises the share and the missing key page', () => {
    const found = alarms(input({ google: { ok: true, value: [page('/sticks', false), page('/zaalsticks', true)] }, bingInIndex: { ok: true, value: 1 } }));
    expect(found).toHaveLength(3);
    expect(found.join(' ')).toContain('/sticks niet geïndexeerd');
    expect(found.join(' ')).toContain('Bing: 1 pagina');
  });

  it('raises a blocked or never crawled key page', () => {
    const keyPages = [{ path: '/sticks', live: { ok: true as const, value: { status: 200, noindex: true } }, bing: { ok: true as const, value: { crawled: null, status: null } } }];
    expect(alarms(input({ keyPages }))).toHaveLength(2);
  });

  it('shows missing data as missing, not as zero', () => {
    const text = formatIndexReport(input({ google: { ok: false, reden: 'HTTP 403.' }, bingInIndex: { ok: false, reden: 'sleutel ontbreekt.' } }));
    expect(text).toContain('Ontbreekt: HTTP 403.');
    expect(alarms(input({ google: { ok: false, reden: 'x' }, bingInIndex: { ok: false, reden: 'x' } }))).toEqual([]);
  });

  it('takes the newest day of the crawl statistics', () => {
    const answer = CrawlStatsAnswer.parse({ d: [{ Date: '/Date(2000)/', InIndex: 54 }, { Date: '/Date(1000)/', InIndex: 10 }] });
    expect(latestInIndex(answer)).toBe(54);
    expect(latestInIndex({ d: [] })).toBeNull();
  });
});
