// Relative: next.config.ts loads this file, where the @/ alias does not resolve.
import { SITE_URL } from '../site';
import { cleanValue } from './sensitiveUrls';

/**
 * PostHog (EU cloud, Frankfurt) for click behaviour, funnels and heatmaps.
 * The project key is public by design — it ends up in every page — and can
 * be overridden per environment with NEXT_PUBLIC_POSTHOG_KEY.
 */
export const POSTHOG_KEY =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ??
  'phc_yqJuZEfPVrtLYN9WUKQZP3sntQe7Q9dQ9fLjjTBNtesH';
/**
 * Measurements go through our own domain (reverse proxy, next.config.ts
 * rewrites) so ad blockers do not block the cookieless measurement
 * (decision log 2026-10-26). A neutral path, not "ingest" or "posthog", which
 * blocklists know. The rewrites forward to the EU hosts below.
 */
export const POSTHOG_PROXY_PATH = '/p8k';
export const POSTHOG_API_HOST = POSTHOG_PROXY_PATH;
export const POSTHOG_INGEST_ORIGIN = 'https://eu.i.posthog.com';
export const POSTHOG_ASSETS_ORIGIN = 'https://eu-assets.i.posthog.com';
export const POSTHOG_UI_HOST = 'https://eu.posthog.com';

const SITE_HOST = new URL(SITE_URL).hostname;
const TRACKED_HOSTS: ReadonlySet<string> = new Set([SITE_HOST, `www.${SITE_HOST}`]);

/**
 * Only the production site counts (code review 2026-11-08): local previews,
 * test runs and Netlify deploy previews (deploy-preview-*.netlify.app) must
 * not pollute the real statistics.
 */
export function isTrackedHost(hostname: string): boolean {
  return TRACKED_HOSTS.has(hostname.toLowerCase());
}

/**
 * Cleans every value of an event before PostHog sends it: the answers in the address of a shared stick
 * or shoe advice (decision log 2026-11-01) and the text typed in the search (`/zoeken?q=`, decision
 * log 2026-11-24 and 2026-12-06). Covers $current_url, $referrer, $initial_*, the links in an
 * autocapture and nested values; see sensitiveUrls.ts. The name is kept: tests and reports use it.
 */
export function withoutSharedAnswers<T extends { properties: Record<string, unknown> }>(event: T | null): T | null {
  if (!event) return event;
  const cleaned = cleanValue(event) as T;
  return cleaned;
}

/**
 * Options for posthog.init (src/instrumentation-client.ts). Cookieless: no
 * cookies, no local or session storage, no session recordings and no person
 * profiles, so the site needs no consent banner (privacy statement).
 *
 * `disable_compression`: the proxy on our domain (Next.js rewrites on
 * Netlify) damages gzip request bodies, so every event since the proxy went
 * live on 2026-10-26 was refused with HTTP 400 ("invalid GZIP data"); plain
 * JSON passes intact (decision log 2026-10-28). Events are small, so sending
 * them uncompressed costs little.
 */
export const POSTHOG_INIT_OPTIONS = {
  api_host: POSTHOG_API_HOST,
  ui_host: POSTHOG_UI_HOST,
  cookieless_mode: 'always',
  person_profiles: 'identified_only',
  capture_pageview: 'history_change',
  capture_pageleave: true,
  // Autocapture stays on as a second, independent count of shop clicks (a control for retailer_click) and
  // for heatmaps. Privacy policy (decision log 2026-12-06): no input values and no copied text (SDK defaults,
  // not changed here), no autocapture on the search results page, which repeats what was typed, and
  // `ph-no-capture` on the shoe quiz and the height calculator. Shop links show up in it with their
  // full partner URL (our own IDs and sub-ID, no visitor data). Not a KPI: never add it to retailer_click.
  autocapture: { url_ignorelist: ['/zoeken'] as string[] },
  enable_heatmaps: true,
  capture_dead_clicks: true,
  disable_session_recording: true,
  disable_surveys: true,
  disable_compression: true,
  before_send: withoutSharedAnswers,
} as const;
