/**
 * Catalog pages with a static landing and a dynamic filtered view (decision
 * log 2026-12-12). Without a filter in the address, /sticks, /zaalsticks,
 * /hockeyschoenen and the shoe brand pages are built once and served from the
 * CDN; with a filter, a rewrite sends the same address to the dynamic route
 * under `FILTERED_SEGMENT`, which renders the same view with the filters. The
 * visitor and Google only ever see the public address; the canonical stays the
 * page without filters.
 *
 * Kept free of imports, because next.config.ts reads it. A test checks the
 * keys against the filter parsers (src/catalog/filters.ts, shoes/brands.ts).
 */

export const FILTERED_SEGMENT = 'gefilterd';

/** The query keys of the stick catalog filters, plus the page number. */
export const STICK_FILTER_KEYS = ['brand', 'groep', 'carbon', 'niveau', 'bow', 'lengte', 'budget', 'pagina'] as const;

/** The query keys of the shoe choices (`leeftijd` is the old name of `wie`). */
export const SHOE_FILTER_KEYS = ['wie', 'leeftijd', 'type', 'budget', 'kleur', 'merk'] as const;

export const FILTERED_PAGES = [
  { source: '/sticks', keys: STICK_FILTER_KEYS },
  { source: '/zaalsticks', keys: STICK_FILTER_KEYS },
  { source: '/hockeyschoenen', keys: SHOE_FILTER_KEYS },
  { source: '/hockeyschoenen/merk/:merk', keys: SHOE_FILTER_KEYS },
] as const;

export type FilterRewrite = {
  source: string;
  has: { type: 'query'; key: string }[];
  destination: string;
};

/** One rewrite per page and key: a rewrite's `has` list means all of them, and any one key is enough. */
export function filterRewrites(): FilterRewrite[] {
  return FILTERED_PAGES.flatMap(({ source, keys }) =>
    keys.map((key) => ({ source, has: [{ type: 'query' as const, key }], destination: `${source}/${FILTERED_SEGMENT}` })),
  );
}

/** The internal address itself is never a page of its own: a direct visit goes to the public one, query kept. */
export function filterRedirects(): { source: string; destination: string; permanent: true }[] {
  return FILTERED_PAGES.map(({ source }) => ({ source: `${source}/${FILTERED_SEGMENT}`, destination: source, permanent: true }));
}

/**
 * Netlify's CDN leaves the query string out of its cache key unless a response says otherwise
 * (Netlify-Vary). Without this, the cached static page would also answer `?wie=heren`: the
 * filters would seem to do nothing. Only the filter keys count, so `utm_source` and the like
 * still share the one cached page.
 */
export function filterVaryHeaders(): { source: string; headers: { key: string; value: string }[] }[] {
  return FILTERED_PAGES.map(({ source, keys }) => ({
    source,
    headers: [{ key: 'Netlify-Vary', value: `query=${keys.join('|')}` }],
  }));
}

/**
 * True for an address with a filter on one of these pages. The client-side router sees the
 * static page behind such an address and fetches it without the query (the rewrite only
 * happens on the server), so the filters would seem to do nothing after a click. Such a
 * link is opened as a normal page load instead (FilterLinkNavigation, SiteSearch).
 */
export function needsFullNavigation(url: URL, origin: string): boolean {
  if (url.origin !== origin) return false;
  const page = FILTERED_PAGES.find(({ source }) =>
    new RegExp(`^${source.replace(':merk', '[^/]+')}/?$`).test(url.pathname),
  );
  return page !== undefined && page.keys.some((key) => url.searchParams.has(key));
}
