import { STICK_SEO_OVERRIDES } from '../catalog/seoOverrides';
import { BRAND_PAGES, brandPagePath } from '../catalog/brandPageDefinitions';
import { SERIES, seriesPath } from '../catalog/seriesDefinitions';

/**
 * IndexNow (decision log 2026-10-24): after a production deploy we tell Bing
 * and the other IndexNow search engines which pages changed, so nobody has to
 * request indexing by hand. Google does not take part in IndexNow.
 *
 * The key is public by design: the protocol checks it at keyLocation on our
 * own site (public/<key>.txt). It is not a secret and does not belong in
 * GitHub Secrets.
 */
export const INDEXNOW_KEY = '1f363273e4734b3e6969d44451a7b316';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const SITE_HOST = 'jouwhockeystick.nl';
const SITE = `https://${SITE_HOST}`;

/** Content files whose page path is known; shared code (layout, components) is not listed. */
const CONTENT_PAGES: Record<string, string> = {
  'src/content/zaal.ts': '/zaalsticks',
  'src/content/veld.ts': '/sticks',
  'src/content/home.ts': '/',
  'src/content/methodiek.ts': '/methodiek',
  'src/content/methode.ts': '/methodiek',
  'src/content/vergelijken.ts': '/prijsvergelijker',
  'src/content/brands.ts': '/merken',
  'src/content/clubs.ts': '/clubs',
  'src/content/privacy.ts': '/privacy',
};

/**
 * Shared data files that decide the text of a known set of pages: when such a
 * file changes, every page it covers is reported (wave 0, 2026-11-22). Without
 * this, a changed search-result title in a shared file would not be sent.
 */
const seriesPaths = () => SERIES.map((series) => seriesPath(series.slug));
const brandPaths = () => BRAND_PAGES.map((brand) => brandPagePath(brand.slug));
const COVERED_PAGES: Record<string, () => string[]> = {
  'src/catalog/seoOverrides.ts': () => Object.keys(STICK_SEO_OVERRIDES).map((slug) => `/sticks/${slug}`),
  // The series comparisons under /vergelijk/<reeks> (wave 1): their members, gate and text.
  'src/catalog/seriesDefinitions.ts': seriesPaths,
  'src/catalog/series.ts': seriesPaths,
  'src/content/series.ts': seriesPaths,
  // The brand pages under /merken/<merk> (decision log 2026-11-23): their brands, gate, text and the profiles they show.
  'src/catalog/brandPageDefinitions.ts': brandPaths,
  'src/catalog/brandPages.ts': brandPaths,
  'src/content/brandPage.ts': brandPaths,
  'src/content/brands.ts': brandPaths,
};

/**
 * The page path for one changed file, or null when the file is not one
 * page's own content (shared code, tests, docs, workflows).
 */
export function pathForFile(file: string): string | null {
  if (/\.test\.tsx?$/.test(file)) return null;
  const own = CONTENT_PAGES[file];
  if (own) return own;
  const product = file.match(/^src\/catalog\/products\/([a-z0-9-]+)\.ts$/);
  if (product) return `/sticks/${product[1]}`;
  const article = file.match(/^src\/content\/articles\/([a-z0-9-]+)\.ts$/);
  if (article) return `/kennis/${article[1]}`;
  const post = file.match(/^src\/content\/blogPosts\/([a-z0-9-]+)\.ts$/);
  if (post) return `/blog/${post[1]}`;
  // A static route's own page file; dynamic routes ([slug]) are shared code.
  const route = file.match(/^src\/app\/((?:[a-z0-9-]+\/)*)page\.tsx$/);
  if (route && !route[1]?.includes('[')) {
    return `/${(route[1] ?? '').replace(/\/$/, '')}`;
  }
  return null;
}

export function absolute(path: string): string {
  return new URL(path, SITE).toString();
}

/** Unique absolute URLs for the changed files, before the sitemap filter. */
export function urlsForFiles(files: readonly string[]): string[] {
  const paths = [
    ...files.map(pathForFile).filter((path): path is string => path !== null),
    ...files.flatMap((file) => COVERED_PAGES[file]?.() ?? []),
  ];
  return [...new Set(paths.map(absolute))];
}

/** Only URLs that are in the sitemap: never noindex pages such as /aanbod or /interesse. */
export function inSitemap(
  urls: readonly string[],
  sitemapUrls: readonly string[],
): string[] {
  const allowed = new Set(sitemapUrls.map((u) => u.replace(/\/$/, '')));
  return urls.filter((u) => allowed.has(u.replace(/\/$/, '')));
}

const trimSlash = (url: string) => url.replace(/\/$/, '');

/**
 * Sitemap pages that were never reported (decision log 2026-12-26). The file
 * mapping above misses pages that come from shared data (feed imports, shoes),
 * and a failed run would otherwise lose its pages for good.
 */
export function unreported(sitemap: readonly string[], reported: readonly string[]): string[] {
  const known = new Set(reported.map(trimSlash));
  return sitemap.filter((url) => !known.has(trimSlash(url)));
}

/** The list to remember after a successful run: everything reported so far that is still in the sitemap. */
export function reportedAfter(sitemap: readonly string[], reported: readonly string[], sent: readonly string[]): string[] {
  const known = new Set([...reported, ...sent].map(trimSlash));
  return sitemap.filter((url) => known.has(trimSlash(url)));
}

export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(
    (m) => m[1] ?? '',
  );
}

export function payload(urlList: readonly string[]) {
  return {
    host: SITE_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
    urlList: [...urlList],
  };
}
