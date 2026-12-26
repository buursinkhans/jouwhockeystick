import { buildSearchIndex } from '@/search/buildIndex';
import { SEARCH_CONFIG } from '@/search/config';
import { searchConfigSchema } from '@/search/configSchema';

/**
 * The index of the live search in the header: hand-checked sticks, brands and
 * articles, a few tens of kilobytes, loaded on the first use of the search
 * (docs/spec/zoeken.md). Static: built once per deploy, so no function.
 */
export const dynamic = 'force-static';

export function GET() {
  // A typo in search-config.json fails the build here, without Zod in the browser.
  searchConfigSchema.parse(SEARCH_CONFIG);
  return Response.json(buildSearchIndex(new Date()), {
    // Data for the search box, not a page to find in a search engine.
    headers: { 'X-Robots-Tag': 'noindex' },
  });
}
