/** What of a link decides whether its page is worth fetching ahead. */
export type IntentLink = { href: string; target: string; download: boolean };

/**
 * The path to prefetch when a visitor points at a link, or null. Only other pages of this
 * site without a query: an address with a query is rendered on request (filters, comparisons, search,
 * the interest form), so fetching it on a mere hover would cost a server render for nothing.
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

/** How long the mouse or the keyboard focus stays on a link before that counts as intent. */
export const INTENT_DELAY_MS = 100;

/**
 * Waits for the pointer or focus to stay: a page that scrolls under a resting mouse and a visitor
 * tabbing through a list pass many links without meaning to open any.
 */
export function intentTimer(run: (path: string) => void, delay = INTENT_DELAY_MS) {
  let path: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    clearTimeout(timer);
    path = null;
  };
  return {
    cancel,
    enter(next: string | null) {
      if (next !== null && next === path) return;
      cancel();
      if (next === null) return;
      path = next;
      timer = setTimeout(() => run(next), delay);
    },
  };
}
