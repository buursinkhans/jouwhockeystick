/**
 * Which kind of page a shop link sits on, read from the address (decision log 2026-12-06). The same
 * product card sits on /sticks, /zaalsticks, in articles and in search results, and since 2026-12-01 all
 * of them say `card_chips` in the partner report. The page keeps that difference: PostHog gets it as
 * `page`, and the partner link gets it in front of the generic placement (see affiliateSubId).
 * One lowercase word per page, no hyphens or underscores, so it fits every network's sub-ID.
 *
 * One list of rules for both readers: the browser and the scripts (shopPageOf), and the reports that
 * classify older events by their `$pathname` in HogQL (shopPageSql). Events from before the property
 * `page` existed get their page from the address this way; nothing is guessed that the address does not say.
 */
export const SHOP_PAGES = [
  'home',
  'sticks',
  'zaalsticks',
  'stickpagina',
  'stickwijzer',
  'vergelijk',
  'versus',
  'merk',
  'kennis',
  'blog',
  'hockeyschoenen',
  'schoenpagina',
  'schoenmerk',
  'schoenwijzer',
  'zoeken',
  'blackfriday',
  'overig',
] as const;
export type ShopPage = (typeof SHOP_PAGES)[number];

/** 'exact' = this path only; 'sub' = a path below it; 'both' = either. The first rule that fits wins. */
type Rule = { path: string; match: 'exact' | 'sub' | 'both'; page: ShopPage };

export const SHOP_PAGE_RULES: readonly Rule[] = [
  { path: '/sticks', match: 'exact', page: 'sticks' },
  { path: '/sticks', match: 'sub', page: 'stickpagina' },
  { path: '/zaalsticks', match: 'exact', page: 'zaalsticks' },
  { path: '/zaalsticks', match: 'sub', page: 'stickpagina' },
  { path: '/stickwijzer', match: 'both', page: 'stickwijzer' },
  { path: '/vergelijk', match: 'exact', page: 'vergelijk' },
  { path: '/vergelijk', match: 'sub', page: 'versus' },
  { path: '/merken', match: 'both', page: 'merk' },
  { path: '/kennis', match: 'both', page: 'kennis' },
  { path: '/blog', match: 'both', page: 'blog' },
  { path: '/zoeken', match: 'both', page: 'zoeken' },
  { path: '/black-friday-hockey', match: 'both', page: 'blackfriday' },
  { path: '/hockeyschoenen/wijzer', match: 'both', page: 'schoenwijzer' },
  { path: '/hockeyschoenen/merk', match: 'exact', page: 'hockeyschoenen' },
  { path: '/hockeyschoenen/merk', match: 'sub', page: 'schoenmerk' },
  { path: '/hockeyschoenen', match: 'exact', page: 'hockeyschoenen' },
  { path: '/hockeyschoenen', match: 'sub', page: 'schoenpagina' },
];

const trimmed = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

export function shopPageOf(pathname: string | null | undefined): ShopPage | null {
  if (!pathname) return null;
  const path = trimmed(pathname);
  if (path === '/') return 'home';
  for (const rule of SHOP_PAGE_RULES) {
    const exact = path === rule.path;
    const sub = path.startsWith(`${rule.path}/`);
    if ((rule.match !== 'sub' && exact) || (rule.match !== 'exact' && sub)) return rule.page;
  }
  return 'overig';
}

/**
 * The same rules as a HogQL expression over the address column, for reports on events that have no
 * `page` property yet. `pathExpr` is e.g. `toString(properties.$pathname)`.
 */
export function shopPageSql(pathExpr: string): string {
  const path = `coalesce(nullIf(replaceRegexpOne(${pathExpr}, '/+$', ''), ''), '/')`;
  const tests = SHOP_PAGE_RULES.flatMap((rule) => {
    const exact = `${path} = '${rule.path}'`;
    const sub = `startsWith(${path}, '${rule.path}/')`;
    const condition = rule.match === 'exact' ? exact : rule.match === 'sub' ? sub : `(${exact} OR ${sub})`;
    return [condition, `'${rule.page}'`];
  });
  return `multiIf(${path} = '/', 'home', ${tests.join(', ')}, 'overig')`;
}
