import Link from 'next/link';
import { pageMetadata, CONTACT_EMAIL, LENGTH_TABLE_PATH } from '@/lib/site';
import { CLUBS_RUILEN } from '@/content/clubsRuilen';
import { ButtonLink } from '@/components/ui/Button';
import { nlDate } from '@/lib/dates';

export const metadata = pageMetadata({
  title: CLUBS_RUILEN.title,
  description: CLUBS_RUILEN.metaDescription,
  path: CLUBS_RUILEN.path,
});

const LABEL_COUNT = 8;

function PointList({ heading, points, id }: { heading: string; points: readonly string[]; id: string }) {
  return (
    <section aria-labelledby={id} className="mt-8 print:hidden">
      <h3 id={id} className="text-lg font-bold">
        {heading}
      </h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-inkt/80">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  );
}

export default function ClubsRuilenPage() {
  const c = CLUBS_RUILEN;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 print:max-w-none print:py-0">
      <h1 className="text-3xl font-bold print:hidden">{c.title}</h1>
      <p className="mt-2 text-sm text-lijngrijs print:hidden">
        Door {c.author} · gepubliceerd op <time dateTime={c.publishedAt}>{nlDate(c.publishedAt)}</time>{' '}
        · laatst gewijzigd op <time dateTime={c.updatedAt}>{nlDate(c.updatedAt)}</time>
      </p>
      <div className="mt-6 space-y-4 text-inkt print:hidden">
        {c.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <ButtonLink href={LENGTH_TABLE_PATH}>Naar de lengtetabel</ButtonLink>
        <ButtonLink href="#draaiboek" variant="secondary">
          Naar het draaiboek
        </ButtonLink>
      </div>

      <section aria-labelledby="ouders" className="mt-10 print:hidden">
        <h2 id="ouders" className="text-xl font-bold">
          {c.parentsHeading}
        </h2>
        <p className="mt-3 text-inkt/80">{c.parentsIntro}</p>
        <PointList id="stick" heading={c.stick.heading} points={c.stick.points} />
        <PointList id="schoenen" heading={c.shoes.heading} points={c.shoes.points} />
        <PointList id="kleding" heading={c.clothing.heading} points={c.clothing.points} />
        <h3 className="mt-8 text-lg font-bold">{c.growthHeading}</h3>
        {c.growth.map((paragraph) => (
          <p key={paragraph} className="mt-3 text-inkt/80">
            {paragraph}
          </p>
        ))}
      </section>

      <section aria-labelledby="draaiboek" className="mt-10 print:hidden">
        <h2 id="draaiboek" className="text-xl font-bold">
          {c.kitHeading}
        </h2>
        <p className="mt-3 text-inkt/80">{c.kitIntro}</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-inkt/80">
          {c.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="labels" className="mt-10 print:mt-0">
        <h2 id="labels" className="text-xl font-bold">
          {c.labelsHeading}
        </h2>
        <p className="mt-3 text-inkt/80 print:hidden">{c.labelsIntro}</p>
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {Array.from({ length: LABEL_COUNT }, (_, i) => (
            <li key={i} className="rounded-md border border-dashed border-lijngrijs p-3 text-sm">
              {c.labelFields.map((field) => (
                <p key={field} className="border-b border-rand py-1.5">
                  {field}:
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="platforms" className="mt-10 print:hidden">
        <h2 id="platforms" className="text-xl font-bold">
          {c.platformsHeading}
        </h2>
        <p className="mt-3 text-inkt/80">{c.platformsIntro}</p>
        <ul className="mt-4 space-y-3 text-inkt/80">
          {c.platforms.map((p) => (
            <li key={p.name}>
              <a href={p.url} rel="noopener noreferrer" target="_blank" className="font-semibold text-veld underline">
                {p.name}
              </a>
              : {p.text}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="volgende" className="mt-10 print:hidden">
        <h2 id="volgende" className="text-xl font-bold">
          {c.nextHeading}
        </h2>
        <p className="mt-3 text-inkt/80">{c.nextText}</p>
        <div className="mt-4">
          <ButtonLink href="/stickwijzer">Naar de stickwijzer</ButtonLink>
        </div>
        <p className="mt-6 text-sm text-inkt/80">{c.honesty}</p>
        <p className="mt-3 text-sm">
          <Link href="/clubs" className="underline">
            Terug naar de clubpagina
          </Link>
          {' · '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
            {CONTACT_EMAIL}
          </a>
        </p>
      </section>
    </div>
  );
}
