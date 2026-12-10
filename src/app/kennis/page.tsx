import Link from 'next/link';
import { getAllArticles } from '@/content';
import { groupArticles, readingMinutes } from '@/content/kennisThemes';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import { absoluteUrl, pageMetadata } from '@/lib/site';
import { FaqSection } from '@/components/article/FaqSection';
import { kennisFaq } from '@/content/landingFaqs';
import { nlDate } from '@/lib/dates';
import { TrackedBlock } from '@/components/catalog/TrackedBlock';

const SEO_TITLE = 'Kennisbank: hockeysticks & hockeyschoenen';

export const metadata = {
  ...pageMetadata({
    title: SEO_TITLE,
    description:
      'Alles over hockeysticks en hockeyschoenen. Onafhankelijke uitleg over sticklengte, carbon, kromming, grip, pasvorm en het vergelijken van hockeymateriaal.',
    path: '/kennis',
  }),
  // The owner's exact title, with the site name capitalised (2026-12-10).
  title: { absolute: `${SEO_TITLE} | JouwHockeystick.nl` },
};

/** The two ways on, above the article lists. */
const START = [
  {
    href: '/kennis/hoe-kies-je-de-juiste-hockeystick',
    title: 'Welke hockeystick past bij jou?',
    text: 'Ontdek waar je op moet letten bij het kiezen van een nieuwe stick.',
    cta: 'Lees het keuzeadvies',
  },
  {
    href: '/stickwijzer',
    title: 'Vind jouw hockeystick',
    text: 'Ontdek met de Stickwijzer welke sticks passen bij jouw speelstijl en niveau.',
    cta: 'Start de Stickwijzer',
  },
] as const;


export default function KennisIndexPage() {
  const groups = groupArticles(getAllArticles());

  return (
    <>
      <PageHeader
        eyebrow="Kennis & onafhankelijk advies"
        compact
        title="Kennisbank"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Kennisbank', href: '/kennis' },
        ]}
      >
        {/* Same type and width as the intro on /sticks and /zaalsticks. */}
        <p className="lead font-semibold">
          Alles wat je wilt weten over hockeysticks en hockeyschoenen.
        </p>
        <div className="mt-3 space-y-3 lead">
          <p>
            Welke hockeystick past bij jou? Wat betekent het carbonpercentage van een stick? Welke lengte en
            kromming kies je? En waar let je op bij het kopen van hockeyschoenen?
          </p>
          <p>
            In onze kennisbank vind je onafhankelijke uitleg, praktische tips en keuzeadvies. Zo begrijp je de
            verschillen, kun je producten beter vergelijken en maak je een keuze die past bij jouw spel.
          </p>
        </div>

        <nav aria-label="Thema's" className="mt-6 flex flex-wrap gap-2">
          {groups.map((group) => (
            <a
              key={group.id}
              href={`#${group.id}`}
              className="inline-flex min-h-11 items-center rounded-full border border-rand bg-white px-4 text-sm font-medium text-inkt/80 shadow-card hover:border-veld hover:text-veld"
            >
              {group.heading} <span className="ml-1 text-lijngrijs">({group.articles.length})</span>
            </a>
          ))}
        </nav>
      </PageHeader>

      <PageBody compact>
        <section aria-labelledby="start-heading">
          <h2 id="start-heading" className="sr-only">
            Direct aan de slag
          </h2>
          <TrackedBlock page="kennis" block="advies">
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {START.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="card card-link flex h-full flex-col p-4 sm:p-5">
                    <h3 className="text-lg leading-snug font-semibold text-inkt">{item.title}</h3>
                    <p className="mt-1 text-sm text-inkt/80">{item.text}</p>
                    <p className="mt-auto pt-2 text-sm font-semibold text-veld">
                      {item.cta} <span aria-hidden="true">→</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </TrackedBlock>
        </section>

        {groups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-heading`}
            className="mt-10 sm:mt-12"
          >
            <h2 id={`${group.id}-heading`} className="text-2xl font-bold">
              {group.heading}
            </h2>
            {group.intro && <p className="mt-1 text-inkt/80">{group.intro}</p>}
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {group.articles.map((article) => (
                <li key={article.slug}>
                  <Link
                    href={`/kennis/${article.slug}`}
                    className="card card-link flex h-full flex-col p-5"
                  >
                    <h3 className="text-lg leading-snug font-semibold text-inkt">{article.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-inkt/80">{article.metaDescription}</p>
                    <p className="mt-auto pt-4 text-xs text-lijngrijs">
                      {readingMinutes(article)} min lezen · bijgewerkt op{' '}
                      <time dateTime={article.updatedAt}>{nlDate(article.updatedAt)}</time>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <FaqSection
          id="kennis-faq-heading"
          heading="Veelgestelde vragen"
          items={kennisFaq()}
          url={absoluteUrl('/kennis')}
          className="mt-14"
        />
      </PageBody>
    </>
  );
}
