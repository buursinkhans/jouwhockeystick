import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VISIBLE_MS, impressionOnClick, resetImpressions, watchImpression, type ImpressionTrigger } from './impressions';

/** A stand-in for the browser's IntersectionObserver that the tests drive by hand. */
class FakeObserver {
  static instances: FakeObserver[] = [];
  static options: IntersectionObserverInit[] = [];
  targets = new Set<Element>();
  constructor(
    private callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    FakeObserver.instances.push(this);
    FakeObserver.options.push(options ?? {});
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
  /** The browser reports the visible part of a target. */
  report(target: Element, ratio: number) {
    if (!this.targets.has(target)) return;
    this.callback(
      [{ target, intersectionRatio: ratio, isIntersecting: ratio > 0 } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

const doc = { visibilityState: 'visible' as 'visible' | 'hidden', listeners: [] as Array<() => void> };
const fakeDocument = {
  get visibilityState() {
    return doc.visibilityState;
  },
  addEventListener: (_: string, listener: () => void) => doc.listeners.push(listener),
  removeEventListener: (_: string, listener: () => void) => {
    doc.listeners = doc.listeners.filter((l) => l !== listener);
  },
};

const observer = () => FakeObserver.instances[0]!;
const element = () => ({}) as Element;
const log: Array<[string, ImpressionTrigger]> = [];
const emitter = (name: string) => (trigger: ImpressionTrigger) => {
  log.push([name, trigger]);
};
const tick = (ms: number) => vi.advanceTimersByTime(ms);
const setVisibility = (value: 'visible' | 'hidden') => {
  doc.visibilityState = value;
  for (const listener of [...doc.listeners]) listener();
};

beforeEach(() => {
  vi.useFakeTimers();
  FakeObserver.instances = [];
  FakeObserver.options = [];
  log.length = 0;
  doc.visibilityState = 'visible';
  doc.listeners = [];
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  vi.stubGlobal('document', fakeDocument);
});

afterEach(() => {
  resetImpressions();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('when a shop button is an impression', () => {
  it('counts a button that is half in view for half a second', () => {
    const el = element();
    watchImpression(el, '/sticks/x', 'bol|x', emitter('bol'));
    observer().report(el, 0.5);
    tick(VISIBLE_MS - 1);
    expect(log).toEqual([]);
    tick(1);
    expect(log).toEqual([['bol', 'visible']]);
  });

  it('asks the browser for the half threshold, with one observer for all buttons', () => {
    watchImpression(element(), '/p', 'a', emitter('a'));
    watchImpression(element(), '/p', 'b', emitter('b'));
    watchImpression(element(), '/p', 'c', emitter('c'));
    expect(FakeObserver.instances).toHaveLength(1);
    expect(FakeObserver.options[0]).toEqual({ threshold: [0.5] });
  });

  it('does not count a button that is less than half in view', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 0.49);
    tick(5000);
    expect(log).toEqual([]);
  });

  it('does not count a button that was in view for less than half a second', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(400);
    observer().report(el, 0);
    tick(5000);
    expect(log).toEqual([]);
  });

  it('does not count while the page is in the background, and counts when it comes back', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    setVisibility('hidden');
    observer().report(el, 1);
    tick(5000);
    expect(log).toEqual([]);
    setVisibility('visible');
    tick(VISIBLE_MS);
    expect(log).toEqual([['a', 'visible']]);
  });

  it('stops the count when the tab goes to the background in the middle of the half second', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(300);
    setVisibility('hidden');
    tick(5000);
    expect(log).toEqual([]);
    setVisibility('visible');
    tick(VISIBLE_MS - 1);
    expect(log).toEqual([]);
    tick(1);
    expect(log).toEqual([['a', 'visible']]);
  });

  it('a hidden button never reports in view, so it is never counted (a folded row, a closed details)', () => {
    const el = element();
    watchImpression(el, '/p', 'folded', emitter('folded'));
    // The browser reports no intersection for an element without a box.
    observer().report(el, 0);
    tick(10000);
    expect(log).toEqual([]);
  });

  it('a button that is mounted later (a row opened by the visitor) counts once it is in view', () => {
    const first = element();
    watchImpression(first, '/p', 'row1', emitter('row1'));
    observer().report(first, 1);
    tick(VISIBLE_MS);
    const opened = element();
    watchImpression(opened, '/p', 'row3', emitter('row3'));
    observer().report(opened, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([
      ['row1', 'visible'],
      ['row3', 'visible'],
    ]);
  });
});

describe('one impression per thing seen in one pageview', () => {
  it('scrolling away and back does not count again', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    for (let i = 0; i < 3; i++) {
      observer().report(el, 1);
      tick(VISIBLE_MS);
      observer().report(el, 0);
    }
    expect(log).toEqual([['a', 'visible']]);
  });

  it('a re-render or a StrictMode remount of the same button does not count again', () => {
    const el = element();
    const stop = watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    // StrictMode: cleanup, then the same effect again, in the same tick.
    stop();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([['a', 'visible']]);
  });

  it('a StrictMode remount before the half second is over still gives exactly one', () => {
    const el = element();
    const stop = watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(200);
    stop();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([['a', 'visible']]);
  });

  it('a new component for the same shop and product in the same place (a remount) does not count again', () => {
    const first = element();
    const stop = watchImpression(first, '/p', 'a', emitter('a'));
    observer().report(first, 1);
    tick(VISIBLE_MS);
    stop();
    const second = element();
    watchImpression(second, '/p', 'a', emitter('a'));
    observer().report(second, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([['a', 'visible']]);
  });

  it('reopening a folded block does not count the rows that were already seen', () => {
    const row = element();
    watchImpression(row, '/p', 'row1', emitter('row1'));
    observer().report(row, 1);
    tick(VISIBLE_MS);
    const stop = watchImpression(element(), '/p', 'row1', emitter('row1'));
    stop();
    const again = element();
    watchImpression(again, '/p', 'row1', emitter('row1'));
    observer().report(again, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([['row1', 'visible']]);
  });

  it('another shop, another product or another place is another impression', () => {
    const els = [element(), element(), element()];
    watchImpression(els[0]!, '/p', 'bol|stick-a|compare_table|1', emitter('bol-a'));
    watchImpression(els[1]!, '/p', 'passa|stick-a|compare_table|2', emitter('passa-a'));
    watchImpression(els[2]!, '/p', 'bol|stick-a|card_chips|1', emitter('bol-a-card'));
    for (const el of els) observer().report(el, 1);
    tick(VISIBLE_MS);
    expect(log.map(([name]) => name).sort()).toEqual(['bol-a', 'bol-a-card', 'passa-a']);
  });

  it('a new amount or a new position (after a size choice) is a new impression, a repeat of it is not', () => {
    const el = element();
    let stop = watchImpression(el, '/p', 'bol|x|1|€100', emitter('first'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    // The visitor chooses a length: same button, new amount and position. The effect re-runs with a new key.
    stop();
    stop = watchImpression(el, '/p', 'bol|x|2|€120', emitter('after size'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    // Back to the first length: that was seen already.
    stop();
    watchImpression(el, '/p', 'bol|x|1|€100', emitter('first again'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    expect(log).toEqual([
      ['first', 'visible'],
      ['after size', 'visible'],
    ]);
  });

  it('a new pageview is counted again: the same product on another page, and the same page after leaving it', () => {
    const el = element();
    let stop = watchImpression(el, '/sticks/a', 'k', emitter('a'));
    observer().report(el, 1);
    tick(VISIBLE_MS);

    // Navigation to a page that has shop buttons itself: the new page mounts before the old one unmounts.
    const next = element();
    watchImpression(next, '/sticks/b', 'k', emitter('b'));
    stop();
    observer().report(next, 1);
    tick(VISIBLE_MS);

    // Navigation to a page without shop buttons and back to the first page.
    vi.runAllTimers();
    const back = element();
    stop = watchImpression(back, '/sticks/a', 'k', emitter('a again'));
    observer().report(back, 1);
    tick(VISIBLE_MS);

    expect(log).toEqual([
      ['a', 'visible'],
      ['b', 'visible'],
      ['a again', 'visible'],
    ]);
  });

  it('leaving a page with shop buttons and returning to it is a new pageview', () => {
    const el = element();
    const stop = watchImpression(el, '/sticks/a', 'k', emitter('first visit'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    stop();
    tick(10); // the page stayed without shop buttons for a moment
    const back = element();
    watchImpression(back, '/sticks/a', 'k', emitter('second visit'));
    observer().report(back, 1);
    tick(VISIBLE_MS);
    expect(log.map(([name]) => name)).toEqual(['first visit', 'second visit']);
  });

  it('stops all timers when a button leaves before the half second is over', () => {
    const el = element();
    const stop = watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(200);
    stop();
    tick(5000);
    expect(log).toEqual([]);
  });
});

describe('a click before the half second is over', () => {
  it('registers the impression first, as a click-confirmed one', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(200);
    impressionOnClick('/p', 'a', emitter('a'));
    expect(log).toEqual([['a', 'click']]);
  });

  it('is not registered again when the half second is over afterwards', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(200);
    impressionOnClick('/p', 'a', emitter('a'));
    tick(5000);
    expect(log).toEqual([['a', 'click']]);
  });

  it('adds nothing when the button was counted as seen already, however often it is clicked', () => {
    const el = element();
    watchImpression(el, '/p', 'a', emitter('a'));
    observer().report(el, 1);
    tick(VISIBLE_MS);
    impressionOnClick('/p', 'a', emitter('a'));
    impressionOnClick('/p', 'a', emitter('a'));
    expect(log).toEqual([['a', 'visible']]);
  });

  it('counts one impression for repeated clicks on a button that was never seen long enough', () => {
    impressionOnClick('/p', 'a', emitter('a'));
    impressionOnClick('/p', 'a', emitter('a'));
    expect(log).toEqual([['a', 'click']]);
  });

  it('works without IntersectionObserver: the clicks still have their impression', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const stop = watchImpression(element(), '/p', 'a', emitter('a'));
    expect(stop).toBeTypeOf('function');
    impressionOnClick('/p', 'a', emitter('a'));
    expect(log).toEqual([['a', 'click']]);
  });
});
