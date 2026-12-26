/** What of a link decides whether its page is worth fetching ahead. */
export type IntentLink = { href: string; target: string; download: boolean };

/**
 * The path to prefetch when a visitor points at or touches a link, or null. Only other pages of this
 * site without a query: an address with a query is rendered on request (filters, comparisons, search,
 * the interest form), so fetching it on a mere touch would cost a server render for nothing.
 */
export function intentPrefetchPath(link: IntentLink, current: { origin: string; pathname: string }): string | null {
  if ((link.target && link.target !== '_self') || link.download) return null;
  let url: URL;
  try {
    url = new URL(link.href);
  } catch {
    return null;
  }
  if (url.origin !== current.origin || url.search) return null;
  // The same page (an anchor link), or a file such as /sitemap.xml.
  if (url.pathname === current.pathname || url.pathname.split('/').pop()!.includes('.')) return null;
  return url.pathname;
}
