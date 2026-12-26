import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * The site's internal link: next/link without prefetching every link that scrolls into view. On a
 * catalog page that fetched more than a hundred pages nobody opened (/sticks: 145 requests, about
 * 1 MB). PrefetchOnIntent fetches a page when the mouse or keyboard focus rests on its link instead.
 * The HTML is the same `<a href>`, so crawlers see no difference. Import this, not next/link
 * (eslint rule), and pass `prefetch` only where a page must be fetched ahead.
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
