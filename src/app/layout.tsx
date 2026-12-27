import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CompareBar } from '@/components/compare/CompareBar';
import { FilterLinkNavigation } from '@/components/layout/FilterLinkNavigation';
import { PrefetchOnIntent } from '@/components/layout/PrefetchOnIntent';
import { FACEBOOK, INSTAGRAM, PINTEREST } from '@/content/social';
import {
  CONTACT_EMAIL,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
  pageMetadata,
} from '@/lib/site';
import { jsonLdHtml } from '@/lib/jsonLd';

// Self-hosted by next/font at build time: no request to Google from the
// visitor's browser (merkinstructie §2.2 prefers self-hosting for privacy).
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-bricolage',
  display: 'swap',
});
const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#1846A3',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  // Pinterest website claim (public token). Removing it drops the claim.
  verification: { other: { 'p:domain_verify': '063dfafff1c24f9b95f996d395260ba5' } },
  ...pageMetadata({ description: DEFAULT_DESCRIPTION, path: '/' }),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
};

// Describes only what is visible on every page: the site name and the
// contact address in the footer.
const siteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      email: CONTACT_EMAIL,
      description: DEFAULT_DESCRIPTION,
      // The same icon that is visible in the header.
      logo: `${SITE_URL}/icon-512.png`,
      // All visible as links in the footer.
      sameAs: [INSTAGRAM.url, FACEBOOK.url, PINTEREST.url],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: 'nl-NL',
      description: DEFAULT_DESCRIPTION,
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="nl"
      className={`h-full antialiased ${bricolage.variable} ${instrumentSans.variable}`}
    >
      <body className="flex min-h-full flex-col bg-white font-sans text-inkt">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(siteJsonLd) }}
        />
        <a
          href="#inhoud"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-inkt focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
        >
          Direct naar de inhoud
        </a>
        <FilterLinkNavigation />
        <PrefetchOnIntent />
        <Header />
        <main id="inhoud" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer />
        {/* Shows itself only when sticks are ticked to compare (UX phase 2). */}
        <CompareBar />
        {/* Simple Analytics: cookieless, no visitor ids. Events go through src/lib/analytics/track.ts. */}
        <Script
          src="https://scripts.simpleanalyticscdn.com/latest.js"
          strategy="afterInteractive"
        />
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://queue.simpleanalyticscdn.com/noscript.gif"
            alt=""
            referrerPolicy="no-referrer-when-downgrade"
          />
        </noscript>
      </body>
    </html>
  );
}
