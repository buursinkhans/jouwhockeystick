import { HeroPhotos } from './HeroPhotos';
import { HomeBlockLink } from './HomeBlockLink';
import { buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';
import { HeroCtaLink } from './HeroCtaLink';
import Link from 'next/link';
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
const LINK = 'inline-flex min-h-8 items-center font-semibold text-veld hover:underline';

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
          {/* Two ways to browse: field first (orange), indoor next to it. The advice is one level lower, so the three do not compete. */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <HeroCtaLink
              ctaType="field"
              href="/sticks"
              className={`${buttonBaseClasses} ${buttonVariantClasses.accent} min-h-12 px-7 text-base`}
            >
              Vergelijk veldsticks
            </HeroCtaLink>
            <HeroCtaLink
              ctaType="indoor"
              href="/zaalsticks"
              className={`${buttonBaseClasses} ${buttonVariantClasses.secondary} min-h-12 px-7 text-base`}
            >
              Vergelijk zaalsticks
            </HeroCtaLink>
          </div>
          <div className="mt-3 text-base">
            <p>
              <HeroCtaLink ctaType="stickwijzer" href="/stickwijzer" className={LINK}>
                Hulp nodig? Start de stickwijzer →
              </HeroCtaLink>
            </p>
            <p className="flex flex-wrap gap-x-6">
              {/* For parents and beginners: the same stickwijzer with only four questions (UX phase 1). */}
              <HeroCtaLink ctaType="stickwijzer" href="/stickwijzer?snel" className={LINK}>
                Snel advies in 2 stappen →
              </HeroCtaLink>
              <Link href="/methodiek" className={LINK}>
                Zo werkt ons advies →
              </Link>
            </p>
          </div>
          {/* Stays in the hero: the seven partner shops are part of the offer (owner, 2026-12-01). The link comes first, the text is kept narrow so the block reads squarer (owner, 2026-12-02). The names come from retailers.ts, alphabetical. */}
          <div className="mt-6">
            <TrackedCompareLink placement="hero_strip" className={`${LINK} text-base`}>
              Zo vergelijken we prijzen →
            </TrackedCompareLink>
            <p className="mt-1 max-w-[33rem] text-base leading-relaxed text-inkt/80">
              Per stick zie je bij welke van onze {shops} partnerwinkels hij te koop is, met de prijs incl. verzending. Prijzen naast elkaar van {listNames(retailerNames())}.
            </p>
          </div>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}
