import { HeroPhotos } from './HeroPhotos';
import { HomeBlockLink } from './HomeBlockLink';
import { ButtonLink } from '@/components/ui/Button';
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

/**
 * The one trust claim under the button, in a single quiet line (owner, 2026-12-01; before it were two
 * checks and a third line with the link). "Winkelvergoedingen tellen niet mee" holds because the score
 * has no input for fees, shop or brand; the partner links are disclosed at every shop button and
 * explained on /methodiek. "Bron bij elk gegeven" is shown at every property in the advice instead.
 */
function TrustLine() {
  return (
    <p className="mt-6 text-sm text-inkt/80">
      Winkelvergoedingen tellen niet mee in het advies.{' '}
      <Link href="/methodiek" className="inline-flex min-h-6 items-center font-semibold text-veld hover:underline">
        Zo werkt ons advies →
      </Link>
    </p>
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
          {/* Stays in the hero: the seven partner shops are part of the offer (owner, 2026-12-01). */}
          <p className="mt-3 text-base leading-relaxed text-inkt/80">
            Per stick zie je bij welke van onze {shops} partnerwinkels hij te
            koop is, met de prijs incl. verzending.
          </p>
          {/* One action, with the quick route as a quiet link under it, not next to it. */}
          <div className="mt-8 flex flex-col items-start gap-1">
            <ButtonLink href="/stickwijzer" variant="accent" className="min-h-12 px-7 text-base">
              Start de stickwijzer
            </ButtonLink>
            {/* For parents and beginners: the same stickwijzer with only four questions (UX phase 1). */}
            <HomeBlockLink
              block="hero"
              href="/stickwijzer?snel"
              className="inline-flex min-h-11 items-center gap-1 text-base font-semibold text-veld hover:underline"
            >
              Of kies snel advies in 2 stappen →
            </HomeBlockLink>
          </div>
          {/* The promise, one small line under the two actions: the names come from retailers.ts, alphabetical (decision log 2026-12-01). */}
          <p className="mt-4 text-sm text-inkt/80">
            Prijzen naast elkaar van {listNames(retailerNames())}.{' '}
            <TrackedCompareLink placement="hero_strip" className="inline-flex min-h-6 items-center font-semibold text-veld hover:underline">
              Zo vergelijken we →
            </TrackedCompareLink>
          </p>
          <TrustLine />
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}
