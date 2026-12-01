/**
 * Stick matches with Jumbo Sports that the owner confirmed by hand (same model and model year):
 * slug → product page on jumbosports.com, without query. The feed has an EAN on nearly every row,
 * so most matches with sticks that PassaHockey also sells are 'zeker' on EAN; a 'twijfel' (same
 * name, another EAN or no PassaHockey EAN) is listed in the weekly sync PR and can be confirmed
 * here. A confirmed page gets a button only while the feed lists stock (scripts/jumbo-feed.ts).
 * Edited by hand, never by the sync.
 */
export const JUMBO_CONFIRMED: Readonly<Record<string, string>> = {
  // The Balling sticks checked by hand on 2026-12-01 (Jumbo Sports names no model year, so no name match is certain).
  'balling-neo-25-lowbow': 'https://www.jumbosports.com/balling-neo-25-lowbow-3453367022',
  'balling-evo-40-lowbow': 'https://www.jumbosports.com/balling-evo-40-lowbow-3453367019',
  'balling-power-97-probow': 'https://www.jumbosports.com/balling-power-97-probow-3453367008',
  'balling-balance-55-probow': 'https://www.jumbosports.com/balling-balance-55-probow-3453367018',
  'balling-control-75-lowbow': 'https://www.jumbosports.com/balling-control-75-lowbow-3453367011',
};

/** Rejected by the owner: no Jumbo Sports button for this slug, whatever the match. */
export const JUMBO_REJECTED: ReadonlySet<string> = new Set<string>();
