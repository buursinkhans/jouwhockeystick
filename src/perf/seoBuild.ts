/**
 * SEO/GEO check on the built HTML, next to the size budget (scripts/bundle-budget.ts). A change that
 * makes pages lighter must not remove what search engines need: links a crawler can follow without
 * JavaScript, the canonical address and the noindex rules. The live site is checked weekly
 * (scripts/technical-seo.ts); this runs in the pull request, before anything is online.
 */

export type BuiltPage = { route: string; html: string };

/**
 * Sitemap pages that may stand without a link. The Black Friday page is only linked from the campaign
 * note while the campaign runs (found by this check on 2026-12-26).
 */
export const SEASONAL_PAGES: readonly string[] = ['/black-friday-hockey'];

/** One address per page: no trailing slash, no fragment. */
const normalise = (url: string) => url.replace(/#.*$/, '').replace(/\/$/, '');

export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => normalise(m[1]!));
}

const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const isNoindex = (html: string) => /<meta name="robots" content="[^"]*noindex/.test(html);

/** Targets of the `<a href>` links to this site that are in the HTML itself (not in the React payload). */
function linksOf(html: string, siteUrl: string): string[] {
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, '');
  return [...markup.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)]
    .map((m) => m[1]!)
    .filter((href) => href.startsWith('/') || href.startsWith(siteUrl))
    .map((href) => normalise(new URL(href, siteUrl).toString()));
}

/**
 * Problems, in Dutch for the CI log. Pages rendered on request (filters, comparisons) are not in the
 * build and are only checked as link targets.
 */
export function seoProblems(pages: readonly BuiltPage[], sitemapXml: string, siteUrl: string): string[] {
  const listed = new Set(sitemapUrls(sitemapXml));
  if (listed.size === 0) return ['De sitemap is leeg.'];
  const problems: string[] = [];
  const linked = new Set<string>();
  for (const { route, html } of pages) {
    const url = normalise(new URL(route, siteUrl).toString());
    // A link to itself (breadcrumbs, menu) does not make a page findable.
    for (const target of linksOf(html, siteUrl)) if (target !== url) linked.add(target);
    const inSitemap = listed.has(url);
    if (route.startsWith('/aanbod/') && !isNoindex(html)) problems.push(`${route}: feedpagina zonder noindex.`);
    if (!inSitemap) continue;
    if (isNoindex(html)) problems.push(`${route}: staat in de sitemap én op noindex.`);
    const canonical = canonicalOf(html);
    if (canonical === undefined || normalise(canonical) !== url) {
      problems.push(`${route}: canonical is ${canonical ?? 'niet aanwezig'}.`);
    }
  }
  const seasonal = new Set(SEASONAL_PAGES.map((path) => normalise(new URL(path, siteUrl).toString())));
  for (const url of listed) {
    if (!linked.has(url) && !seasonal.has(url)) problems.push(`${url}: staat in de sitemap, maar geen enkele pagina linkt ernaartoe.`);
  }
  return problems;
}
