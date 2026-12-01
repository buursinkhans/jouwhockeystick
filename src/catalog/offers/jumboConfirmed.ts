/**
 * Stick matches with Jumbo Sports that the owner confirmed by hand (same model and model year):
 * slug → product page on jumbosports.com, without query. The feed has an EAN on nearly every row,
 * so most matches with sticks that PassaHockey also sells are 'zeker' on EAN; a 'twijfel' (same
 * name, another EAN or no PassaHockey EAN) is listed in the weekly sync PR and can be confirmed
 * here. A confirmed page gets a button only while the feed lists stock (scripts/jumbo-feed.ts).
 * Edited by hand, never by the sync.
 */
export const JUMBO_CONFIRMED: Readonly<Record<string, string>> = {};

/** Rejected by the owner: no Jumbo Sports button for this slug, whatever the match. */
export const JUMBO_REJECTED: ReadonlySet<string> = new Set<string>();
