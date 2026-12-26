import type { SearchConfig } from './configSchema';
import raw from './search-config.json';

/**
 * The settings of the header search, kept in `search-config.json` so they can
 * be changed without programming (handbook: docs/spec/zoeken.md). Zod checks
 * the file during the build and in the tests (configSchema.ts), so a typo fails
 * with a clear message instead of breaking the search. No Zod here: this module
 * is loaded in the browser on every page.
 *
 * Deliberately not here: a popularity score per stick. The owner decided
 * (2026-11-24) that version 1 has none, because there is no source for it yet.
 */
export type { SearchConfig };

export const SEARCH_CONFIG: SearchConfig = raw;
