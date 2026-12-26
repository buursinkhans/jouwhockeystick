import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTENT_DELAY_MS, intentPrefetchPath, intentTimer, type IntentLink } from './prefetchIntent';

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

describe('intentTimer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs once for a link the pointer stays on', () => {
    const run = vi.fn();
    const timer = intentTimer(run);
    timer.enter('/kennis');
    vi.advanceTimersByTime(INTENT_DELAY_MS / 2);
    timer.enter('/kennis'); // the pointer moves to a child of the same link
    vi.advanceTimersByTime(INTENT_DELAY_MS / 2);
    expect(run.mock.calls).toEqual([['/kennis']]);
  });

  it('does nothing for a link that is only passed, left or clicked', () => {
    const run = vi.fn();
    const timer = intentTimer(run);
    timer.enter('/a');
    timer.enter('/b');
    timer.enter(null);
    timer.enter('/c');
    timer.cancel();
    vi.advanceTimersByTime(INTENT_DELAY_MS * 2);
    expect(run).not.toHaveBeenCalled();
  });
});
