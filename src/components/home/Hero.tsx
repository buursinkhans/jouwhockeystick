import { HeroPhotos } from './HeroPhotos';
import { HomeBlockLink } from './HomeBlockLink';
import { buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';
import { HeroCtaLink } from './HeroCtaLink';
import { getTrustFacts } from '@/catalog/trustFacts';
import { TrackedCompareLink } from '@/components/compare/TrackedCompareLink';
import { listNames } from '@/content/vergelijken';
import { retailerNames } from '@/lib/retailers';
import { BRAND_PAYOFF } from '@/lib/site';

/**
 * Photos of a youth player (see HeroPhotos). Illustrative only: no product, size or price. Reason
 * chips under the photo ("Juiste stick", "Past bij het niveau", "Binnen budget") left on 2026-12-01
 * (owner, UX review): they said nothing without a product next to them and drew dead clicks (PostHog,
 * October 2026). The whole visual leads to the stickwijzer. It repeats the stickwijzer link, so it is
 * hidden from screen readers and skipped by the keyboard.
 */
function HeroVisual() {
  return (
    <HomeBlockLink
      block="hero"
      href="/stickwijzer"
      aria-hidden="true"
      tabIndex={-1}
      className="relative mx-auto block w-full max-w-sm md:mt-2.5"
    >
      <HeroPhotos />
    </HomeBlockLink>
  );
}

/** Every text link in the hero looks the same (owner, 2026-12-02). */
const LINK = 'inline-flex items-center font-semibold text-veld hover:underline';

const BUTTON_SIZE = 'min-h-12 w-full px-7 text-base sm:w-auto';

/** Homepage hero; the pay-off sits under the header logo (owner, 2026-11-04). */
export function Hero() {
  const { shops } = getTrustFacts();
  return (
    // Fase 7: a calm krijt-to-white field without the pattern, a larger title
    // with a short lead, and the photo as the one strong image.
    <section className="bg-gradient-to-b from-krijt to-white">
      <div className="mx-auto grid max-w-5xl items-center md:items-start gap-10 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-12 md:grid-cols-[1.2fr_0.8fr] md:gap-14">
        <div>
          {/* One type scale (owner, 2026-11-12): the shared eyebrow, the title, the lead, one body grey and one link style. */}
          <p className="eyebrow">{BRAND_PAYOFF}</p>
          <h1 className="mt-4 text-[2.6rem] text-inkt sm:text-6xl">
            Vind de hockeystick die bij jou past
          </h1>
          {/* Comparing first, advice next to it (owner, 2026-12-03). Length, experience and budget stay in it for search. */}
          <p className="mt-5 text-lg leading-relaxed text-inkt/80 sm:text-xl">
            Vergelijk hockeysticks van verschillende merken en winkels. Twijfel je? De stickwijzer kijkt naar lengte,
            ervaring en budget en geeft maximaal drie sticks, met redenen en eerlijk waar je op inlevert.
          </p>
          {/*
            Three levels, one thing per level (UX pass, 2026-12-03): the two ways to browse as buttons (full width
            on a phone), one line of help, and below a divider how the prices are compared. The quick advice is
            the first question of the stickwijzer itself; "Zo werkt ons advies" is further down the page and in the footer.
          */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <HeroCtaLink ctaType="field" href="/sticks" className={`${buttonBaseClasses} ${buttonVariantClasses.accent} ${BUTTON_SIZE}`}>
              Vergelijk veldsticks
            </HeroCtaLink>
            <HeroCtaLink ctaType="indoor" href="/zaalsticks" className={`${buttonBaseClasses} ${buttonVariantClasses.secondary} ${BUTTON_SIZE}`}>
              Vergelijk zaalsticks
            </HeroCtaLink>
          </div>
          <p className="mt-3 text-base text-inkt/80">
            Hulp nodig?{' '}
            <HeroCtaLink ctaType="stickwijzer" href="/stickwijzer" className={`${LINK} min-h-8`}>
              Start de stickwijzer →
            </HeroCtaLink>
          </p>
          {/* Stays in the hero: the seven partner shops are part of the offer (owner, 2026-12-01). The link comes first (owner, 2026-12-02). The names come from retailers.ts, alphabetical. */}
          {/* As wide as the text above and a size smaller, so it reads as a footnote of the hero (owner, 2026-12-10). */}
          <div className="mt-5 border-t border-rand pt-4">
            <TrackedCompareLink placement="hero_strip" className={`${LINK} min-h-6 text-[0.9375rem]`}>
              Zo vergelijken we prijzen →
            </TrackedCompareLink>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-inkt/80">
              Per stick zie je bij welke van onze {shops} partnerwinkels hij te koop is, met de prijs incl. verzending. Prijzen naast elkaar van {listNames(retailerNames())}.
            </p>
          </div>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}
