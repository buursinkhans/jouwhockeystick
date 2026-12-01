import { VERGELIJKEN, vergelijkenMetaDescription } from '@/content/vergelijken';
import { SITE_URL, absoluteUrl } from '@/lib/site';

/**
 * Structured data for /prijsvergelijker: the page, the same kind that /methodiek has (WebPage with its dates),
 * and nothing else. Every value is text a visitor can read on the page.
 */
export function vergelijkenJsonLd({ shopCount, updatedOn }: { shopCount: number; updatedOn: string }) {
  const url = absoluteUrl(VERGELIJKEN.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: VERGELIJKEN.h1,
    description: vergelijkenMetaDescription(shopCount),
    inLanguage: 'nl-NL',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    publisher: { '@id': `${SITE_URL}/#organization` },
    datePublished: VERGELIJKEN.publishedAt,
    dateModified: updatedOn,
  };
}
