import { describe, expect, it } from 'vitest';
import { intentPrefetchPath, type IntentLink } from './prefetchIntent';

const current = { origin: 'https://jouwhockeystick.nl', pathname: '/sticks' };
const link = (href: string, extra: Partial<IntentLink> = {}): IntentLink => ({
  href: new URL(href, 'https://jouwhockeystick.nl/sticks').href,
  target: '',
  download: false,
  ...extra,
});

describe('intentPrefetchPath', () => {
  it('returns the path of another page of the site', () => {
    expect(intentPrefetchPath(link('/sticks/grays-jb6-composite'), current)).toBe('/sticks/grays-jb6-composite');
    expect(intentPrefetchPath(link('/stickwijzer#vraag'), current)).toBe('/stickwijzer');
  });

  it('skips addresses that are rendered on request', () => {
    for (const href of ['/sticks?brand=Grays', '/vergelijk?a=x&b=y', '/interesse?product=x', '/zoeken?q=grays']) {
      expect(intentPrefetchPath(link(href), current)).toBeNull();
    }
  });

  it('skips the current page, files, other sites and links that leave the tab', () => {
    expect(intentPrefetchPath(link('#vragen'), current)).toBeNull();
    expect(intentPrefetchPath(link('/sitemap.xml'), current)).toBeNull();
    expect(intentPrefetchPath(link('https://www.passasports.nl/x'), current)).toBeNull();
    expect(intentPrefetchPath(link('mailto:info@example.nl'), current)).toBeNull();
    expect(intentPrefetchPath(link('/kennis', { target: '_blank' }), current)).toBeNull();
    expect(intentPrefetchPath(link('/kennis', { download: true }), current)).toBeNull();
  });
});
