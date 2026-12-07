import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyInternalParam, AUTOMATION_TOKEN, INTERNAL_KEY, isAutomatedBrowser, isInternalVisitor } from './internal';
import { resetPosthogClient, setPosthog } from './posthogClient';
import { trackEvent } from './track';

function memoryStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetPosthogClient();
});

describe('own automation (decision log 2026-12-06)', () => {
  it('counts a browser driven by webdriver as internal, with or without the stored flag', () => {
    expect(isAutomatedBrowser({ webdriver: true, userAgent: 'Mozilla/5.0 Chrome/149' })).toBe(true);
    expect(isInternalVisitor(memoryStore(), { webdriver: true })).toBe(true);
    expect(isInternalVisitor(null, { webdriver: true })).toBe(true);
  });

  it('counts a user agent with the token as internal, in any case', () => {
    expect(isAutomatedBrowser({ userAgent: `Mozilla/5.0 Chrome/149 ${AUTOMATION_TOKEN}` })).toBe(true);
    expect(isAutomatedBrowser({ userAgent: 'Mozilla/5.0 JHS-INTERN' })).toBe(true);
  });

  it('does not touch a regular visitor, whatever the browser, device or origin', () => {
    for (const userAgent of [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36',
    ]) {
      expect(isAutomatedBrowser({ webdriver: false, userAgent })).toBe(false);
      expect(isInternalVisitor(memoryStore(), { userAgent })).toBe(false);
    }
    expect(isAutomatedBrowser({})).toBe(false);
    expect(isAutomatedBrowser(undefined)).toBe(typeof navigator === 'undefined' ? false : isAutomatedBrowser(navigator));
  });

  it('sends nothing from an automated browser, to neither tool', () => {
    const posthog = { capture: vi.fn() };
    const saEvent = vi.fn();
    vi.stubGlobal('window', { sa_event: saEvent });
    vi.stubGlobal('navigator', { webdriver: true, userAgent: 'Mozilla/5.0' });
    setPosthog(posthog);
    trackEvent({ name: 'catalog_filter', page: 'sticks', source: 'form' });
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(saEvent).not.toHaveBeenCalled();
  });
});

describe('own visits', () => {
  it('switches on with ?intern=aan and off with ?intern=uit', () => {
    const store = memoryStore();
    expect(applyInternalParam('?intern=aan', store)).toBe('aan');
    expect(isInternalVisitor(store)).toBe(true);
    expect(applyInternalParam('?x=1&intern=uit', store)).toBe('uit');
    expect(isInternalVisitor(store)).toBe(false);
  });

  it('does nothing for a regular visit: no parameter, another value, or no storage', () => {
    const store = memoryStore();
    expect(applyInternalParam('', store)).toBeNull();
    expect(applyInternalParam('?intern=ja', store)).toBeNull();
    expect(applyInternalParam('?intern=aan', null)).toBeNull();
    expect(store.data.size).toBe(0);
    expect(isInternalVisitor(store)).toBe(false);
    expect(isInternalVisitor(null)).toBe(false);
  });

  it('counts the visit as regular when the storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(applyInternalParam('?intern=aan', broken)).toBeNull();
    expect(isInternalVisitor(broken)).toBe(false);
  });

  it('sends no event, to neither tool, from a browser that switched it on', () => {
    const saEvent = vi.fn();
    const posthog = { capture: vi.fn() };
    vi.stubGlobal('window', { sa_event: saEvent, localStorage: memoryStore({ [INTERNAL_KEY]: '1' }) });
    setPosthog(posthog);
    trackEvent({ name: 'quiz_start' });
    expect(saEvent).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('still sends events from every other browser', () => {
    const saEvent = vi.fn();
    const posthog = { capture: vi.fn() };
    vi.stubGlobal('window', { sa_event: saEvent, localStorage: memoryStore() });
    setPosthog(posthog);
    trackEvent({ name: 'quiz_start' });
    expect(saEvent).toHaveBeenCalledWith('quiz_start', {});
    expect(posthog.capture).toHaveBeenCalledWith('quiz_start', {});
  });
});
