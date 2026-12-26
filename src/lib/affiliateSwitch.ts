/**
 * The one switch for affiliate income (decision log 2026-12-26). Off: every shop button is a plain
 * link to the shop's own page, without a network, sub-ID or tracking tag, and the texts on the site
 * say that we get no fee. On: the tracking links of src/lib/retailers.ts and the partner-link texts.
 *
 * Links and texts follow this one value, so the site can never earn a fee while it says it does not.
 * Turning it back on is a decision of the owner; the steps are in docs/winkels.md. In code, not in an
 * environment variable: a change has to pass through a pull request.
 */
export const AFFILIATE_LINKS_ENABLED: boolean = false;
