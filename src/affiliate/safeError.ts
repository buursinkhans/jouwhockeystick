/**
 * What may reach a public log (opdracht 05, final review). The repository and its Actions logs are public. An error
 * from a network, from PostHog or from Google can carry text of the other side (a SOAP fault, an OAuth detail, an echo
 * of a request), and in a failing call that text must never be printed. This keeps only what we wrote ourselves: our
 * own message, or the part of it up to and including the HTTP status; everything after it, every address and every
 * token-like string goes. Amounts, transactions and answers never pass through here because they are never in an error.
 */
const SECRETISH = /(authorization:?\s*(bearer\s+)?\S+|bearer\s+\S+|token=\S+|api[_-]?key\S*|secret\S*|password\S*)/gi;

export function safeError(e: unknown, max = 160): string {
  const raw = e instanceof Error ? e.message : '';
  if (!raw) return 'onbekende fout';
  // Everything the other side sent follows the status: cut right after "HTTP 4xx" or "HTTP 5xx" (and a closing parenthesis).
  const status = raw.match(/^[\s\S]*?HTTP\s\d{3}\)?/);
  const own = status ? status[0] : raw;
  return own.replace(/https?:\/\/\S+/g, '[adres]').replace(SECRETISH, '[verwijderd]').replace(/\s+/g, ' ').trim().slice(0, max) || 'onbekende fout';
}
