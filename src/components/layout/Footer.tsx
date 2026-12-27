import Image from 'next/image';
import Link from '@/components/ui/Link';
import { Logo } from '@/components/brand/Logo';
import { TrackedCompareLink } from '@/components/compare/TrackedCompareLink';
import { retailerNames } from '@/lib/retailers';
import { CONTACT_EMAIL, SITE_NAME } from '@/lib/site';
import { FACEBOOK, INSTAGRAM, PINTEREST } from '@/content/social';
import { FacebookIcon, InstagramIcon, PinterestIcon } from '@/components/ui/icons';

/**
 * Footer in columns (redesign fase 4): what a visitor wants to do (kiezen),
 * learn (leren) and who is behind it (over ons), so pages that left the main
 * menu (Vergelijk, Blog) stay one click away.
 */
const FOOTER_COLUMNS: ReadonlyArray<{ heading: string; links: ReadonlyArray<{ href: string; label: string }> }> = [
  {
    heading: 'Kiezen',
    links: [
      { href: '/stickwijzer', label: 'Stickwijzer' },
      { href: '/sticks', label: 'Veldsticks' },
      { href: '/zaalsticks', label: 'Zaalsticks' },
      { href: '/hockeyschoenen', label: 'Hockeyschoenen' },
      { href: '/vergelijk', label: 'Sticks vergelijken' },
    ],
  },
  {
    heading: 'Leren',
    links: [
      { href: '/kennis', label: 'Kennisbank' },
      { href: '/blog', label: 'Blog' },
      { href: '/merken', label: 'Merken' },
      { href: '/kennis/waar-koop-je-een-hockeystick', label: 'Waar koop je een stick?' },
    ],
  },
  {
    heading: 'Over ons',
    links: [
      { href: '/over-ons', label: 'Over ons' },
      { href: '/methodiek', label: 'Zo werkt ons advies' },
      { href: '/clubs', label: 'Voor hockeyclubs' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
];

/**
 * The badge Simple Analytics requires on its free plan (decision log 2026-12-09). The link is theirs,
 * unchanged: they detect the badge by it. The image is an unchanged copy of their badge in our footer
 * colours and without a visitor count, served from our own domain, so showing it requests nothing elsewhere.
 */
const SIMPLE_ANALYTICS_BADGE_URL = 'https://www.simpleanalytics.com?utm_source=jouwhockeystick.nl&utm_content=badge';

export function Footer() {
  return (
    <footer className="focus-ring-light print:hidden bg-hex-dark bg-veld text-nl-negatief">
      <div className="mx-auto max-w-5xl px-4 pt-16 pb-10 text-sm sm:px-6 sm:pt-20">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo variant="wordmark-negative" size={30} tagline />
            <p className="mt-6 max-w-sm">
              <span className="font-semibold text-white">Prijzen naast elkaar van</span> {retailerNames().join(' · ')}.{' '}
              <TrackedCompareLink placement="footer_strip" className="inline-flex min-h-8 items-center font-semibold text-white underline hover:no-underline">
                Zo vergelijken we
              </TrackedCompareLink>
            </p>
            <p className="mt-4 max-w-sm">
              Aankopen verlopen via onze partnerwinkels bol.com, PassaHockey,
              Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports; de winkel is de verkoper. Winkelprijzen werken we
              wekelijks bij en richtprijzen zijn een indicatie: de actuele prijs
              zie je bij de winkel.
            </p>
            <p className="mt-4">
              <a
                href={INSTAGRAM.url}
                rel="me noopener noreferrer"
                target="_blank"
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-white hover:underline"
              >
                <InstagramIcon size={22} />
                {INSTAGRAM.label}{' '}
                <span className="font-normal text-nl-negatief">
                  @{INSTAGRAM.handle}
                </span>
              </a>
              <br />
              <a
                href={FACEBOOK.url}
                rel="me noopener noreferrer"
                target="_blank"
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-white hover:underline"
              >
                <FacebookIcon size={22} />
                {FACEBOOK.label}
              </a>
              <br />
              <a
                href={PINTEREST.url}
                rel="me noopener noreferrer"
                target="_blank"
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-white hover:underline"
              >
                <PinterestIcon size={22} />
                {PINTEREST.label}
              </a>
            </p>
          </div>
          {FOOTER_COLUMNS.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h2 className="text-xs font-semibold tracking-wide text-nl-negatief uppercase">{column.heading}</h2>
              <ul className="mt-3 space-y-1">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-8 items-center font-semibold text-white hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
                {column.heading === 'Over ons' && (
                  <li>
                    <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex min-h-8 items-center font-semibold break-all text-white hover:underline">
                      {CONTACT_EMAIL}
                    </a>
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
          <p>
            &copy; {new Date().getFullYear()} {SITE_NAME} · We verkopen zelf niets
          </p>
          <a
            href={SIMPLE_ANALYTICS_BADGE_URL}
            referrerPolicy="origin"
            rel="noopener"
            target="_blank"
            className="inline-block shrink-0"
          >
            {/* Fixed size (their small variant, same proportions as the file): no layout shift. */}
            <Image src="/badges/simple-analytics.svg" width={168} height={40} alt="Simple Analytics" unoptimized />
          </a>
        </div>
      </div>
    </footer>
  );
}
