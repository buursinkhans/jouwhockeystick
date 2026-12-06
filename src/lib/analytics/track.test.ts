import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectPosthog, posthogUnavailable, resetPosthogClient, setPosthog } from './posthogClient';
import { trackEvent } from './track';

const posthogMock = { capture: vi.fn() };

afterEach(() => {
  vi.unstubAllGlobals();
  resetPosthogClient();
  posthogMock.capture.mockReset();
});

describe('trackEvent', () => {
  it('is a no-op when there is no window (server rendering)', () => {
    expect(() => trackEvent({ name: 'quiz_start' })).not.toThrow();
  });

  it('sends the event name and its fields as metadata to Simple Analytics', () => {
    const saEvent = vi.fn();
    vi.stubGlobal('window', { sa_event: saEvent });

    trackEvent({
      name: 'interest_submit',
      source: 'algemeen',
      hasProductSlug: false,
    });

    expect(saEvent).toHaveBeenCalledWith('interest_submit', {
      source: 'algemeen',
      hasProductSlug: false,
    });
  });

  it('never sends the session id or timestamp', () => {
    const saEvent = vi.fn();
    vi.stubGlobal('window', { sa_event: saEvent });

    trackEvent({
      name: 'question_answered',
      adviceSessionId: 'session-1',
      route: 'START',
      questionId: 'budget_band',
      answerKey: '75_125',
      productId: undefined,
      timestamp: '2026-10-02T10:00:00.000Z',
    });

    expect(saEvent).toHaveBeenCalledWith('question_answered', {
      route: 'START',
      questionId: 'budget_band',
      answerKey: '75_125',
    });
  });

  it('sends the same event and metadata to PostHog once it is initialised', () => {
    vi.stubGlobal('window', { sa_event: vi.fn() });
    setPosthog(posthogMock);

    trackEvent({
      name: 'retailer_click',
      retailer: 'bolcom',
      brand: 'Grays',
      productName: 'Grays JB 6',
      placement: 'stickwijzer',
      linkType: 'product',
    });

    expect(posthogMock.capture).toHaveBeenCalledWith('retailer_click', {
      retailer: 'bolcom',
      brand: 'Grays',
      productName: 'Grays JB 6',
      placement: 'stickwijzer',
      linkType: 'product',
    });
  });

  it('does not call PostHog when it is not initialised (local previews)', () => {
    vi.stubGlobal('window', { sa_event: vi.fn() });

    trackEvent({ name: 'quiz_start' });
    setPosthog(posthogMock);

    expect(posthogMock.capture).not.toHaveBeenCalled();
  });

  it('keeps events from before PostHog has loaded and sends them in order once it has', () => {
    vi.stubGlobal('window', { sa_event: vi.fn() });
    expectPosthog();

    trackEvent({ name: 'quiz_start', quiz: 'stick' });
    trackEvent({ name: 'interest_submit', source: 'algemeen', hasProductSlug: false });
    expect(posthogMock.capture).not.toHaveBeenCalled();

    setPosthog(posthogMock);
    expect(posthogMock.capture.mock.calls.map(([name]) => name)).toEqual(['quiz_start', 'interest_submit']);

    trackEvent({ name: 'quiz_start', quiz: 'stick' });
    expect(posthogMock.capture).toHaveBeenCalledTimes(3);
  });

  it('drops the queue when PostHog cannot load', () => {
    vi.stubGlobal('window', { sa_event: vi.fn() });
    expectPosthog();
    trackEvent({ name: 'quiz_start', quiz: 'stick' });
    posthogUnavailable();
    setPosthog(posthogMock);

    expect(posthogMock.capture).not.toHaveBeenCalled();
  });

  describe('retailer_impression (opdracht 03)', () => {
    const impression = {
      name: 'retailer_impression' as const,
      trigger: 'visible' as const,
      retailer: 'bolcom',
      brand: 'Grays',
      productName: 'Grays JB 6',
      placement: 'compare_table' as const,
      linkType: 'product' as const,
    };

    it('goes to PostHog only, never to Simple Analytics', () => {
      const saEvent = vi.fn();
      vi.stubGlobal('window', { sa_event: saEvent });
      setPosthog(posthogMock);

      trackEvent(impression);

      expect(posthogMock.capture).toHaveBeenCalledWith('retailer_impression', expect.objectContaining({ retailer: 'bolcom', trigger: 'visible' }));
      expect(saEvent).not.toHaveBeenCalled();
    });

    it('does not even create the Simple Analytics queue', () => {
      const fakeWindow: { sa_event?: unknown } = {};
      vi.stubGlobal('window', fakeWindow);
      trackEvent(impression);
      expect(fakeWindow.sa_event).toBeUndefined();
    });

    it('never pushes a quiz_start or a click out of the queue while PostHog loads', () => {
      vi.stubGlobal('window', { sa_event: vi.fn() });
      expectPosthog();
      for (let i = 0; i < 60; i++) trackEvent(impression);
      // The optional events stop at 30 waiting; the important ones still fit up to 50.
      for (let i = 0; i < 25; i++) trackEvent({ name: 'quiz_start', quiz: 'stick' });

      setPosthog(posthogMock);
      const names = posthogMock.capture.mock.calls.map(([name]) => name);
      expect(names.filter((n) => n === 'retailer_impression')).toHaveLength(30);
      expect(names.filter((n) => n === 'quiz_start')).toHaveLength(20);
    });

    it('is not sent for an internal visitor or an automated browser', () => {
      vi.stubGlobal('window', { sa_event: vi.fn() });
      vi.stubGlobal('navigator', { webdriver: true, userAgent: 'x' });
      setPosthog(posthogMock);
      trackEvent(impression);
      expect(posthogMock.capture).not.toHaveBeenCalled();
    });

    it('the existing events still go to both tools', () => {
      const saEvent = vi.fn();
      vi.stubGlobal('window', { sa_event: saEvent });
      setPosthog(posthogMock);
      trackEvent({ name: 'quiz_start', quiz: 'stick' });
      expect(saEvent).toHaveBeenCalledTimes(1);
      expect(posthogMock.capture).toHaveBeenCalledTimes(1);
    });
  });

  it('queues events that fire before the Simple Analytics script has loaded', () => {
    const fakeWindow: { sa_event?: { q?: unknown[][] } } = {};
    vi.stubGlobal('window', fakeWindow);

    trackEvent({ name: 'quiz_start' });

    expect(fakeWindow.sa_event?.q).toEqual([['quiz_start', {}]]);
  });
});
