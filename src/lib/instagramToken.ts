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
 * The API call that stores a new token. Netlify sets one deploy context with
 * PATCH; the value shared by all contexts is replaced with PUT on the variable.
 */
export function envWrite(
  context: string,
  token: string,
): { method: 'PATCH' | 'PUT'; body: unknown } {
  if (context !== 'all') {
    return { method: 'PATCH', body: { context, value: token } };
  }
  return {
    method: 'PUT',
    body: {
      key: INSTAGRAM_TOKEN_KEY,
      values: [{ context, value: token }],
    },
  };
}

/**
 * Netlify's own explanation of a refused call, safe for public logs: anything
 * that could be a token or ID is masked.
 */
export function safeApiMessage(text: string): string {
  let message = text;
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === 'object' && body !== null && 'message' in body) {
      message = String(body.message);
    }
  } catch {
    // Not JSON: use the text as it is.
  }
  return message.replace(/[A-Za-z0-9_-]{16,}/g, '***').slice(0, 200);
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
