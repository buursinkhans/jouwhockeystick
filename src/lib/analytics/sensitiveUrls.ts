/**
 * Keeps what a visitor typed or answered out of the statistics (decision log
 * 2026-11-01 for shared advice, 2026-11-24 for the search text, 2026-12-06 for
 * the rest). A web address can carry both: `/zoeken?q=<typed text>` and
 * `/stickwijzer/advies?a=<answers>`. PostHog adds the address to almost every
 * event ($current_url, $referrer, $initial_*, $session_entry_*, links in an
 * autocapture), so the cleaning runs over every value of an event, nested
 * values too, just before it is sent (see `before_send` in posthog.ts).
 *
 * Only the address is cleaned: the page keeps working and the counts that
 * are allowed (queryLength, results) are untouched. Plain strings only, no
 * dependencies, so next.config.ts can import it.
 */

/** A character that ends an address inside a longer string (HTML attributes, quotes, whitespace). */
const END = `[^#\\s"'<>]`;

/** Pages whose whole query is private: the search page, and a shared stick or shoe advice. */
const PRIVATE_QUERY = new RegExp(`(\\/(?:zoeken|stickwijzer\\/advies|hockeyschoenen\\/wijzer\\/advies))\\?${END}*`, 'g');

/** A search-like parameter on any other address, kept out as a safety net. */
const SEARCH_PARAM = new RegExp(`([?&])(?:q|query|search|zoek|zoekterm|zoekopdracht)=${END.replace(']', '&]')}*(&?)`, 'gi');

/**
 * One string, cleaned. A removed parameter takes its own `?` or `&` with it unless another parameter
 * follows, so no address ends in a lone `?`, and plain text that happens to end in one stays as it is.
 */
export function withoutPrivateQuery(value: string): string {
  if (!value.includes('?')) return value;
  return value
    .replace(PRIVATE_QUERY, '$1')
    .replace(SEARCH_PARAM, (_match, separator: string, next: string) => (next ? separator : ''));
}

/**
 * How deep a value is cleaned. An event is JSON from the SDK and is not nested this deep; a value that is
 * (or that points back to itself) is dropped rather than sent unclean, so the guard can never let a
 * search text through.
 */
const MAX_DEPTH = 32;

/** Any value of an event, cleaned: strings, and the strings inside arrays and plain objects, at any depth. */
export function cleanValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return withoutPrivateQuery(value);
  if (value === null || typeof value !== 'object') return value;
  // A Date (the `timestamp` of an event) has no own entries: rebuilding it as an object turns it into `{}`,
  // and PostHog then refuses every event with HTTP 400 (decision log 2026-12-08). It holds no text to clean.
  if (value instanceof Date) return value;
  if (depth >= MAX_DEPTH) return null;
  if (Array.isArray(value)) return value.map((item) => cleanValue(item, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cleanValue(item, depth + 1)]));
}
