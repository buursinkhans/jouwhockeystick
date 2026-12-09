import { SEASON_BAND } from '@/content/home';
import {
  buttonBaseClasses,
  buttonVariantClasses,
} from '@/components/ui/Button';
import { HomeBlockLink } from './HomeBlockLink';

/**
 * The compact indoor block under the hero, for visitors looking for an indoor
 * stick, which the (field-only) stickwijzer cannot advise. Blue, not orange:
 * orange stays reserved for the stickwijzer. Both links are in the first HTML
 * and report `home_block_click` with block "season". One tinted card as wide as
 * the search card below it, so text, link and button read as one thing (owner,
 * 2026-12-10). On a phone the button spans the width; from tablet width it sits
 * to the right of the text.
 */
export function SeasonBand() {
  const { heading, body, cta, readMore } = SEASON_BAND;
  return (
    <section aria-labelledby="seizoen-heading" className="bg-white">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 rounded-[1.25rem] border border-rand/80 bg-krijt/70 p-5 shadow-card md:flex-row md:items-center md:justify-between md:gap-8 md:px-8 md:py-6">
          <div className="max-w-2xl">
            <h2 id="seizoen-heading" className="text-xl font-bold">
              {heading}
            </h2>
            <p className="mt-1 text-inkt/80">{body}</p>
            <p className="mt-1 text-[0.9375rem]">
              <HomeBlockLink
                block="season"
                href={readMore.href}
                className="inline-flex min-h-8 items-center font-semibold text-veld underline underline-offset-2 hover:text-inkt"
              >
                {readMore.label}
              </HomeBlockLink>
            </p>
          </div>
          <HomeBlockLink
            block="season"
            href={cta.href}
            className={`${buttonBaseClasses} ${buttonVariantClasses.primary} min-h-12 w-full shrink-0 justify-center md:w-auto`}
          >
            {cta.label}
          </HomeBlockLink>
        </div>
      </div>
    </section>
  );
}
