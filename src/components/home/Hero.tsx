import { HeroPhotos } from './HeroPhotos';
import { HomeBlockLink } from './HomeBlockLink';
import { ButtonLink, buttonBaseClasses, buttonVariantClasses } from '@/components/ui/Button';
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
 * October 2026). The whole visual leads to the stickwijzer. It repeats the main button, so it is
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
          {/* The promise first, in one short lead; length, experience and budget stay in it for search (UX review, 2026-12-01). */}
          <p className="mt-5 text-lg leading-relaxed text-inkt/80 sm:text-xl">
            Beantwoord een paar vragen over lengte, ervaring en budget. Je
            krijgt maximaal drie sticks, met de redenen waarom ze passen en
            eerlijk waar je op inlevert.
          </p>
          {/* Two actions side by side: the main one in orange, the quick route as a quiet second button (owner, 2026-12-02). */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/stickwijzer" variant="accent" className="min-h-12 px-7 text-base">
              Start de stickwijzer
            </ButtonLink>
            {/* For parents and beginners: the same stickwijzer with only four questions (UX phase 1). */}
            <HomeBlockLink
              block="hero"
              href="/stickwijzer?snel"
              className={`${buttonBaseClasses} ${buttonVariantClasses.secondary} min-h-12 px-7 text-base`}
            >
              Snel advies in 2 stappen
            </HomeBlockLink>
          </div>
          {/* The link to how the advice works sits right under the buttons (owner, 2026-12-02); the fee sentence left the hero. */}
          <p className="mt-4 text-base">
            <Link href="/methodiek" className="inline-flex min-h-6 items-center font-semibold text-veld hover:underline">
              Zo werkt ons advies →
            </Link>
          </p>
          {/* Stays in the hero: the seven partner shops are part of the offer (owner, 2026-12-01). The link comes first, the text is kept narrow so the block reads squarer (owner, 2026-12-02). The names come from retailers.ts, alphabetical. */}
          <div className="mt-8">
            <TrackedCompareLink placement="hero_strip" className="inline-flex min-h-6 items-center text-base font-semibold text-veld hover:underline">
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
