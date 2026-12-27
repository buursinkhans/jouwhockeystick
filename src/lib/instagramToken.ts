/**
 * Pure helpers for the monthly Instagram token refresh
 * (scripts/instagram-token-refresh.ts). Kept free of network calls so they
 * can be tested; the token itself is never logged.
 */

export const INSTAGRAM_TOKEN_KEY = 'INSTAGRAM_ACCESS_TOKEN';

/** One value of a Netlify environment variable, per deploy context. */
export type NetlifyEnvValue = { context: string; value: string };

/**
 * The value the live site uses: the production one, else the one shared by
 * all contexts. Branch or preview values are never picked.
 */
export function liveEnvValue(
  values: NetlifyEnvValue[],
): NetlifyEnvValue | null {
  return (
    values.find((v) => v.context === 'production') ??
    values.find((v) => v.context === 'all') ??
    null
  );
}

/** Removes whitespace, line breaks and quotes pasted around a token. */
export function cleanToken(raw: string): string {
  return raw
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

/**
 * What a token looks like, without revealing any of it: safe for public
 * GitHub Actions logs.
 */
export function describeToken(token: string): string {
  const shape = [
    `${token.length} tekens`,
    /^IG/.test(token)
      ? 'begint zoals een Instagram-token'
      : 'begint níet zoals een Instagram-token (IG…)',
  ];
  if (/\s/.test(token)) shape.push('bevat spaties of enters');
  if (/^\*+$/.test(token)) shape.push('is afgeschermd (alleen sterretjes)');
  return shape.join(', ');
}

/**
 * What Netlify's account endpoints take to identify the team of a site. The
 * site response does not always carry account_id; the slug works as well.
 */
export function accountKey(site: {
  account_id?: string;
  account_slug?: string;
}): string | null {
  return site.account_id || site.account_slug || null;
}

/**
 * The shape of an unexpected API response: field names only, never values,
 * so it is safe for public GitHub Actions logs.
 */
export function describeResponse(body: unknown): string {
  if (Array.isArray(body)) return `Antwoord is een lijst (${body.length} items).`;
  if (typeof body !== 'object' || body === null) {
    return `Antwoord is van het type ${typeof body}.`;
  }
  const keys = Object.keys(body).sort().join(', ');
  return keys ? `Velden in het antwoord: ${keys}.` : 'Antwoord is leeg.';
}

export type RefreshResponse = {
  access_token?: unknown;
  expires_in?: unknown;
  error?: { message?: unknown };
};

/** A refreshed long-lived token, or why the refresh failed (without the token). */
export function parseRefresh(
  status: number,
  body: RefreshResponse,
): { token: string; expiresInDays: number } | { error: string } {
  if (
    status === 200 &&
    typeof body.access_token === 'string' &&
    body.access_token.length > 20 &&
    typeof body.expires_in === 'number'
  ) {
    return {
      token: body.access_token,
      expiresInDays: Math.floor(body.expires_in / 86_400),
    };
  }
  const message =
    typeof body.error?.message === 'string' ? body.error.message : 'onbekend';
  return { error: `Instagram gaf HTTP ${status}: ${message}` };
}
