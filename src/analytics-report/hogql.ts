// Read-only HogQL queries against PostHog (EU). Needs a personal API key with
// only the "Query Read" permission (POSTHOG_PERSONAL_API_KEY, GitHub Secret)
// and the project id (POSTHOG_PROJECT_ID, repository variable).
// Shared by the weekly conversion report and the daily figures (scripts/).
import { POSTHOG_UI_HOST } from '../lib/analytics/posthog';
import { VISITOR } from './visitorFilter';

/** Only events from the live site count, never from previews or localhost. */
export const LIVE_HOSTS = ['jouwhockeystick.nl', 'www.jouwhockeystick.nl'];

/**
 * The one filter of every report: the live site, and only what counts as a
 * visitor (./visitorFilter.ts). Until 2026-12-06 a second test read `$raw_user_agent`, which
 * PostHog removes after processing, so it never matched; the bot test now reads the browser name
 * inside VISITOR (decision log 2026-12-06).
 */
export const LIVE_VISITORS = [
  `properties.$host IN (${LIVE_HOSTS.map((h) => `'${h}'`).join(', ')})`,
  VISITOR,
].join(' AND ');

export type PosthogConfig = { key: string; projectId: string };

export function readPosthogConfig(): PosthogConfig {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const projectId = process.env.POSTHOG_PROJECT_ID;
  if (!key) throw new Error('POSTHOG_PERSONAL_API_KEY ontbreekt (GitHub Secrets).');
  if (!projectId || !/^\d+$/.test(projectId)) {
    throw new Error('POSTHOG_PROJECT_ID ontbreekt of is geen getal (GitHub-variabele).');
  }
  return { key, projectId };
}

export async function hogql(config: PosthogConfig, query: string, name: string): Promise<unknown[][]> {
  const response = await fetch(`${POSTHOG_UI_HOST}/api/projects/${config.projectId}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `PostHog weigert de sleutel (HTTP ${response.status}). Controleer of de personal API key de rechten "Query Read" heeft en bij dit project hoort. ${detail}`,
      );
    }
    throw new Error(`PostHog-query mislukt (HTTP ${response.status}): ${detail}`);
  }
  const body = (await response.json()) as { results?: unknown[][] };
  return body.results ?? [];
}

/** Like `hogql`, but with the column names of the answer, for a table the studio draws from the analysis queries. */
export async function hogqlTable(config: PosthogConfig, query: string, name: string): Promise<{ kolommen: string[]; rijen: unknown[][] }> {
  const response = await fetch(`${POSTHOG_UI_HOST}/api/projects/${config.projectId}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { kind: 'HogQLQuery', query }, name }),
  });
  if (!response.ok) throw new Error(`PostHog-query mislukt (HTTP ${response.status})`);
  const body = (await response.json()) as { results?: unknown[][]; columns?: unknown[] };
  return { kolommen: (body.columns ?? []).map(String), rijen: body.results ?? [] };
}
