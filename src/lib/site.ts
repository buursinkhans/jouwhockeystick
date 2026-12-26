import type { Metadata } from 'next';
import { AFFILIATE_LINKS_ENABLED } from './affiliateSwitch';

export const SITE_URL = 'https://jouwhockeystick.nl';
export const SITE_NAME = 'jouwhockeystick.nl';
export const CONTACT_EMAIL = 'info@jouwhockeystick.nl';
/** Pay-off from the brand guideline (merkinstructie §1). */
export const BRAND_PAYOFF = 'Eerlijk stickadvies op maat';

export const DEFAULT_TITLE =
  'jouwhockeystick.nl — vind de hockeystick die bij je past';
export const DEFAULT_DESCRIPTION =
  // Not partnerText: next.config.ts loads this file, where the "@/" alias of that module does not resolve.
  `Advies voor een hockeystick die past bij lengte, ervaring, speelwensen en budget. ${
    AFFILIATE_LINKS_ENABLED ? 'Winkelvergoedingen tellen niet mee.' : 'Geen vergoeding van winkels.'
  } Per stick zie je redenen en bronnen.`;

/** Search results cut titles and descriptions off around these lengths. */
const MAX_TITLE_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 158;

/** The length table, linked from stick pages and the advice (decision log 2026-10-29). */
export const LENGTH_TABLE_PATH = '/kennis/hockeystick-lengte-tabel';

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  const cut = text.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:—-]+$/, '')}…`;
}

/**
 * Per-page metadata with a canonical URL and matching Open Graph tags.
 * `path` is the stable URL of the page without query string, so filtered or
 * parameterised variants all point at one canonical address.
 */
export function pageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: {
  title?: string;
  description: string;
  path: string;
  noIndex?: boolean;
}): Metadata {
  const metaDescription = truncate(description, MAX_DESCRIPTION_LENGTH);
  const withSuffix = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;

  return {
    // A long title drops the site suffix instead of being cut off mid-sentence.
    ...(title && {
      title: withSuffix.length > MAX_TITLE_LENGTH ? { absolute: title } : title,
    }),
    description: metaDescription,
    alternates: { canonical: path },
    openGraph: {
      title: title ?? DEFAULT_TITLE,
      description: metaDescription,
      url: path,
      siteName: SITE_NAME,
      locale: 'nl_NL',
      type: 'website',
      // Setting openGraph on a page replaces the inherited one, so the shared
      // brand image (public/og-image.png) is listed on every page.
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${BRAND_PAYOFF}`,
        },
      ],
    },
    twitter: { card: 'summary_large_image' },
    ...(noIndex && { robots: { index: false, follow: true } }),
  };
}
