import Link from '@/components/ui/Link';
import { SHOES_PATH, getCuratedShoes, getImportedShoes } from '@/catalog/shoes';
import { brandFacts, buildLadders, catalogDeps, catalogLines, countLines, facetCounts, filterQuery, getShoeBrands, parseShoeFilters, type FilterKey } from '@/catalog/shoes/brands';
import { ShoeFinder } from '@/components/shoes/ShoeFinder';
import { FilteredViewEvent } from '@/components/catalog/FilteredViewEvent';
import { ShoeResults } from '@/components/shoes/ShoeResults';
import { ShoeBrandGrid } from '@/components/shoes/ShoeBrandGrid';
import type { Shoe } from '@/catalog/shoes/types';
import { InlineText } from '@/components/article/InlineText';
import { TrackedBlock } from '@/components/catalog/TrackedBlock';
import { FitCheck } from '@/components/shoes/FitCheck';
import { ShoeArticleLinks } from '@/components/shoes/ShoeArticleLinks';
import { shoeArticleLink, shoeArticleLinks } from '@/content/shoeArticles';
import { CardClickTracking } from '@/components/catalog/CardClickTracking';
import { ShoeCard } from '@/components/shoes/ShoeCard';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import { CampaignNote } from '@/components/campaign/CampaignNote';
import { CERTAINTY_TEXT, HOCKEYSCHOENEN, intentFactLine, intentFacts } from '@/content/hockeyschoenen';
import { SHOE_BRAND_TEXT } from '@/content/shoeBrands';
import { RETAILERS } from '@/lib/retailers';
import { pageMetadata } from '@/lib/site';
import { nlDate } from '@/lib/dates';

export const metadata = pageMetadata({
  title: HOCKEYSCHOENEN.seoTitle,
  description: HOCKEYSCHOENEN.metaDescription,
  path: SHOES_PATH,
});

export default async function HockeyschoenenPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const brands = getShoeBrands();
  const filters = parseShoeFilters(await searchParams, brands.map((b) => b.slug));
  const type = filters.type && filters.type !== 'alle' ? filters.type : undefined;
  const wie = filters.wie && filters.wie !== 'alle' ? filters.wie : undefined;
  // A model with unknown field/indoor only shows without a type filter: unknown is never a match.
  const matches = (shoe: Shoe) => (!type || shoe.category.value === type) && (!wie || (wie === 'junior') === (shoe.ageGroup === 'junior'));
  const checked = getCuratedShoes().filter(matches);
  // The intent sections always count the whole catalog, whatever the filter.
  const facts = intentFacts(getCuratedShoes(), getImportedShoes());
  const lines = catalogLines();
  const deps = catalogDeps();
  const count = countLines(lines, filters, deps);
  const anyCount = (key: FilterKey) => countLines(lines, { ...filters, [key]: undefined }, deps);
  const chosen = Object.keys(filters).length > 0;
  const budget = filters.budget && filters.budget !== 'alle' ? filters.budget : undefined;
  const readOn = brands.map((b) => brandFacts(b, deps).updatedOn).filter((d): d is string => d !== null).sort().at(-1) ?? null;

  return (
    <>
      {/* One title, no eyebrow: the breadcrumb already says where you are (owner, 2026-12-04). */}
      <PageHeader
        title={HOCKEYSCHOENEN.title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Hockeyschoenen', href: SHOES_PATH },
        ]}
      >
        {/*
          The finder is the page (owner, 2026-12-04): a short answer, one line of facts, then straight into choosing.
          The schoenwijzer is the second route, for doubt about fit; author and dates moved to the end of the page.
        */}
        <TrackedBlock page="hockeyschoenen" block="intro">
          <p className="lead">
            <InlineText text={HOCKEYSCHOENEN.intro} />
          </p>
          <p className="mt-2 text-sm text-lijngrijs">{HOCKEYSCHOENEN.factLine(lines.length, brands.length, Object.keys(RETAILERS).length, readOn && nlDate(readOn))}</p>
        </TrackedBlock>
        <div className="mt-6">
          <TrackedBlock page="hockeyschoenen" block="filters">
            <ShoeFinder page="overzicht" brands={brands} filters={filters} facets={facetCounts(lines, filters, deps, brands)} count={count} anyCount={anyCount} />
          </TrackedBlock>
        </div>
        <p className="mt-4 text-base text-inkt/80">
          {HOCKEYSCHOENEN.wizardLead}{' '}
          <Link href="/hockeyschoenen/wijzer" className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
            {HOCKEYSCHOENEN.wizardButton} →
          </Link>
        </p>
        <CampaignNote page="hockeyschoenen" />
      </PageHeader>

      <PageBody>

        {chosen && <FilteredViewEvent category="schoenen" filters={filters} resultCount={count} />}
        <TrackedBlock page="hockeyschoenen" block="modellen">
          {chosen ? (
            // With a choice made: the shoes that fit, nine per segment, the rest one click away.
            <div className="mt-10">
              <ShoeResults ladders={buildLadders(lines, filters, deps)} budget={budget} filtered cap={budget ? undefined : 9} moreHref={(segment) => `${SHOES_PATH}${filterQuery({ ...filters, budget: segment })}`} />
            </div>
          ) : (
            <section aria-labelledby="merken-kop" className="mt-10">
              <h2 id="merken-kop" className="text-2xl font-bold">
                {SHOE_BRAND_TEXT.gridHeading}
              </h2>
              <p className="mt-2 text-inkt/80">{SHOE_BRAND_TEXT.gridIntro}</p>
              <ShoeBrandGrid brands={brands} />
            </section>
          )}

          <section aria-labelledby="gecontroleerd-kop" className="mt-12">
            <h2 id="gecontroleerd-kop" className="text-2xl font-bold">
              {HOCKEYSCHOENEN.checked.heading} <span className="font-normal text-lijngrijs">({checked.length})</span>
            </h2>
            <p className="mt-2 text-inkt/80">{HOCKEYSCHOENEN.checked.intro}</p>
            {checked.length === 0 ? (
              <p className="mt-4 text-inkt/80">{HOCKEYSCHOENEN.checked.none}</p>
            ) : (
              <CardClickTracking page="hockeyschoenen" filtered={false}>
                <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {checked.map((shoe) => (
                    <li key={shoe.slug} data-slug={shoe.slug} data-checked="true" data-brand={shoe.brand} data-type="schoen">
                      <ShoeCard shoe={shoe} />
                    </li>
                  ))}
                </ul>
              </CardClickTracking>
            )}
          </section>
        </TrackedBlock>

        <TrackedBlock page="hockeyschoenen" block="intenties">
          <div className="mt-12 space-y-10">
            {(['veld', 'zaal', 'kinderen'] as const).map((intent) => {
              const section = HOCKEYSCHOENEN.intents[intent];
              const article = shoeArticleLink(section.articleSlug);
              return (
                <section key={intent} aria-labelledby={`intentie-${intent}`}>
                  <h2 id={`intentie-${intent}`} className="text-2xl font-bold">
                    {section.heading}
                  </h2>
                  <h3 className="mt-3 text-lg font-semibold">{section.question}</h3>
                  <p className="mt-2 text-inkt/80">{section.answer}</p>
                  <p className="mt-2 text-sm text-inkt/80">{intentFactLine(intent, facts)}</p>
                  <ul className="mt-2 flex flex-col gap-1">
                    <li>
                      <Link href={section.filterHref} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
                        {section.filterLabel}
                      </Link>
                    </li>
                    {article && (
                      <li>
                        <Link href={article.href} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
                          Lees: {article.title}
                        </Link>
                      </li>
                    )}
                  </ul>
                </section>
              );
            })}
          </div>
        </TrackedBlock>

        <section aria-labelledby="status-kop" className="mt-12">
          <h2 id="status-kop" className="text-2xl font-bold">
            {HOCKEYSCHOENEN.status.heading}
          </h2>
          <dl className="mt-3 space-y-3">
            {Object.values(CERTAINTY_TEXT).map(({ label, text }) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd className="text-inkt/80">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <TrackedBlock page="hockeyschoenen" block="pascontrole">
          <div>
            <FitCheck />
          </div>
        </TrackedBlock>

        <div>
          <ShoeArticleLinks links={shoeArticleLinks()} />
        </div>

        <p className="mt-12 text-sm text-lijngrijs">
          Door {HOCKEYSCHOENEN.author} · gepubliceerd op{' '}
          <time dateTime={HOCKEYSCHOENEN.publishedAt}>{nlDate(HOCKEYSCHOENEN.publishedAt)}</time> · bijgewerkt op{' '}
          <time dateTime={HOCKEYSCHOENEN.updatedAt}>{nlDate(HOCKEYSCHOENEN.updatedAt)}</time>
        </p>
      </PageBody>
    </>
  );
}
