import type { AnalyticsEvent } from './events';
import { isInternalVisitor } from './internal';
import { capture } from './posthogClient';

type EventMetadata = Record<string, string | number | boolean>;
type SaEvent = ((name: string, metadata?: EventMetadata) => void) & {
  q?: unknown[][];
};

declare global {
  interface Window {
    sa_event?: SaEvent;
  }
}

/**
 * Fields that never leave the browser. The session id only ties a wizard's
 * own events together locally and the timestamp is redundant; both
 * analytics tools run without cookies or visitor ids and we keep it that way.
 */
const LOCAL_ONLY_FIELDS = new Set(['name', 'adviceSessionId', 'timestamp']);

/**
 * Events that go to PostHog only. A shop impression happens several times per visit and is only useful
 * next to the clicks in PostHog; Simple Analytics would count each one as a custom event and has no
 * place for them in its reports (decision log 2026-12-06, opdracht 03).
 */
const POSTHOG_ONLY_EVENTS = new Set<AnalyticsEvent['name']>(['retailer_impression']);

/** Events that may be dropped when PostHog is still loading and the queue is filling up (see posthogClient.ts). */
const OPTIONAL_EVENTS = new Set<AnalyticsEvent['name']>(['retailer_impression']);

function toMetadata(event: AnalyticsEvent): EventMetadata {
  const metadata: EventMetadata = {};
  for (const [key, value] of Object.entries(event)) {
    if (!LOCAL_ONLY_FIELDS.has(key) && value !== undefined) {
      metadata[key] = value;
    }
  }
  return metadata;
}

/**
 * Sends an event to Simple Analytics (visitor counts) and PostHog (funnels).
 * Simple Analytics calls made before its script has loaded are queued the
 * same way the official snippet does. PostHog gets the event once it has
 * loaded (queued until then, see posthogClient.ts); on local previews it is
 * never loaded, so they stay out of the statistics. No-ops during server
 * rendering.
 */
export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window === 'undefined' || isInternalVisitor()) {
    return;
  }

  const metadata = toMetadata(event);

  if (!POSTHOG_ONLY_EVENTS.has(event.name)) {
    if (!window.sa_event) {
      const queue: SaEvent = (...args) => {
        (queue.q ??= []).push(args);
      };
      window.sa_event = queue;
    }
    window.sa_event(event.name, metadata);
  }

  capture(event.name, metadata, { optional: OPTIONAL_EVENTS.has(event.name) });
}
