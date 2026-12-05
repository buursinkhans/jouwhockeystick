/** Which product page an internal link points to, for the statistics. Null for every other page. */
export type ProductDestination = {
  destinationPage: string;
  destinationType: 'lijst' | 'product' | 'merk' | 'vergelijking';
  /** Filter names and values from the address, in one fixed order. */
  filterTypes: string;
  filterValues: string;
};

const LISTS = ['/sticks', '/zaalsticks', '/hockeyschoenen'];

export function productDestination(href: string): ProductDestination | null {
  if (!href.startsWith('/') || href.startsWith('//')) return null;
  const url = new URL(href, 'https://jouwhockeystick.nl');
  const path = url.pathname;
  const type: ProductDestination['destinationType'] | null = LISTS.includes(path)
    ? 'lijst'
    : path.startsWith('/merken/') || path.startsWith('/hockeyschoenen/merk/')
      ? 'merk'
      : path === '/prijsvergelijker' || path.startsWith('/vergelijk/')
        ? 'vergelijking'
        : (path.startsWith('/sticks/') || path.startsWith('/hockeyschoenen/')) && path !== '/hockeyschoenen/wijzer' && !path.startsWith('/hockeyschoenen/wijzer/')
          ? 'product'
          : null;
  if (!type) return null;
  const filters = [...url.searchParams].filter(([, value]) => value).sort(([a], [b]) => a.localeCompare(b));
  return {
    destinationPage: path,
    destinationType: type,
    filterTypes: filters.map(([key]) => key).join(','),
    filterValues: filters.map(([, value]) => value).join(','),
  };
}
