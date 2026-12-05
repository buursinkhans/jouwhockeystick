import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllBrands, getIndoorProducts, isFeedImport } from '@/catalog';
import { getFeedReadDates } from '@/catalog/feedDates';
import { applyCatalogFilters, hasFilters, isUntouched, parseCatalogFilters, shownPrice } from '@/catalog/filters';
import { CARBON_BANDS, inCarbonBand, statedCarbon } from '@/catalog/carbonBands';
import { BOW_LABELS } from '@/catalog/labels';
import { getOffers } from '@/catalog/offers';
import { productPath } from '@/catalog/paths';
import { pickVaried } from '@/catalog/picks';
import type { BowProfile, Product } from '@/catalog/types';
import { splitListNote } from '@/content/catalogLists';
import { ZAAL, ZAAL_SOURCES } from '@/content/zaal';
import { FaqSection } from '@/components/article/FaqSection';
import { InlineText } from '@/components/article/InlineText';
import { CampaignNote } from '@/components/campaign/CampaignNote';
import { CardClickTracking } from '@/components/catalog/CardClickTracking';
import { CatalogFilters, PRESELECTED } from '@/components/catalog/CatalogFilters';
import { ActiveFilters, BrandPills, FeedDatesLine, PageLinks } from '@/components/catalog/CatalogList';
import { FilteredViewEvent } from '@/components/catalog/FilteredViewEvent';
import { FilterTracking } from '@/components/catalog/FilterTracking';
import { ImportedSticks } from '@/components/catalog/ImportedSticks';
import { ProductGrid } from '@/components/catalog/ProductGrid';
import { TrackedBlock } from '@/components/catalog/TrackedBlock';
import { CheckIcon } from '@/components/ui/icons';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import { SizeHelp } from '@/components/zaal/SizeHelp';
import { lengthCounts } from '@/catalog/lengthCounts';
import { datesInText, nlDate } from '@/lib/dates';
import { itemListJsonLd, jsonLdHtml } from '@/lib/jsonLd';
import { absoluteUrl, pageMetadata, SITE_NAME } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: ZAAL.seoTitle,
  description: ZAAL.metaDescription,
  path: '/zaalsticks',
});

/** Filtered results per page, as on /sticks. */
const PAGE_SIZE = 48;

/** Bows from straight to strongly curved, as the filter lists them. */
const BOW_ORDER = Object.keys(BOW_LABELS) as BowProfile[];

const PLACEMENT = 'zaalkeuze';

/** From low to high on the price a visitor sees first (with a length filter: in that length). */
function byPrice(products: readonly Product[], now: Date, length?: number): Product[] {
  const price = new Map(products.map((p) => [p.slug, shownPrice(p, now, length)]));
  return [...products].sort((a, b) => price.get(a.slug)! - price.get(b.slug)! || a.name.localeCompare(b.name));
}

/** The FAQ with the count and price range computed from the catalog, so they never go stale. */
function zaalFaq(products: readonly Product[]) {
  if (products.length === 0) return [...ZAAL.faq.items];
  const prices = products.map((p) => p.priceIndicativeEur.value);
  const euro = (value: number) => `€${Math.round(value)}`;
  return [
    ...ZAAL.faq.items,
    { question: ZAAL.faq.price.question, answer: ZAAL.faq.price.answer(prices.length, euro(Math.min(...prices)), euro(Math.max(...prices))) },
  ];
}

/**
 * /zaalsticks, since 2026-12-04 the same setup as /sticks: the filters on top,
 * then picks per level, the questions and the full list, and the background
 * below. Without a filter only the hand-checked sticks are in the HTML
 * (decision log 2026-10-24).
 */
export default async function ZaalsticksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const now = new Date();
  const allProducts = getIndoorProducts(now, { includeImported: true });
  const curated = allProducts.filter((p) => !isFeedImport(p));
  const brands = getAllBrands(now, 'zaal', { includeImported: true });
  const filters = parseCatalogFilters(params, brands);
  const filtered = hasFilters(filters);
  const showLanding = !filtered;
  const matching = filtered ? byPrice(applyCatalogFilters(allProducts, filters, now), now, filters.lengte) : [];
  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const pageNumber = Math.min(pageCount, Math.max(1, Number(params.pagina) || 1));
  const products = filtered ? matching.slice((pageNumber - 1) * PAGE_SIZE, pageNumber * PAGE_SIZE) : byPrice(curated, now);
  const importedCount = filtered ? 0 : allProducts.length - curated.length;

  const bows = BOW_ORDER.filter((bow) => allProducts.some((p) => p.bowProfile?.value === bow));
  const lengths = [...new Set(allProducts.flatMap((p) => p.lengthsInches.value))].sort((a, b) => a - b);
  const carbons = CARBON_BANDS.filter((band) => allProducts.some((p) => inCarbonBand(p, band.id))).map((band) => band.id);
  // Preselected only when the indoor list has something for it.
  const preselected = {
    ...(lengths.includes(PRESELECTED.lengte) && { lengte: PRESELECTED.lengte }),
    ...(allProducts.some((p) => shownPrice(p, now) <= PRESELECTED.budget) && { budget: PRESELECTED.budget }),
  };
  const estimatedLevels = allProducts.filter((p) => p.experienceLevel.source === 'editorial-estimate').length;
  const withoutBow = allProducts.filter((p) => !p.bowProfile).length;
  const shops = new Set(allProducts.flatMap((p) => getOffers(p).map((o) => o.retailer))).size;
  const url = absoluteUrl('/zaalsticks');

  // Describes only what is visible on the unfiltered page: the article, its author and the listed sticks.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: ZAAL.title,
    author: { '@type': 'Organization', name: ZAAL.author },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    datePublished: ZAAL.publishedAt,
    dateModified: ZAAL.updatedAt,
    description: ZAAL.metaDescription,
    mainEntityOfPage: url,
  };
  const itemList = itemListJsonLd(
    'Zaalhockeysticks met de hand nagekeken',
    url,
    products.map((product) => ({ name: product.name, url: absoluteUrl(productPath(product)) })),
  );

  return (
    <>
      {showLanding && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(itemList) }} />
        </>
      )}
      <PageHeader
        eyebrow="Zaalhockey"
        title={ZAAL.title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: ZAAL.navLabel, href: '/zaalsticks' },
        ]}
      >
        <FeedDatesLine dates={getFeedReadDates()} />
        <TrackedBlock page="zaalsticks" block="intro">
          <p className="mt-5 lead">
            <InlineText text={ZAAL.intro} />
          </p>
        </TrackedBlock>

        <div id="zaal-selector-heading" className="mt-8 scroll-mt-24">
          <CatalogFilters
            action="/zaalsticks"
            anchor="alle-zaalsticks"
            preselected={preselected}
            filters={filters}
            brands={brands}
            bows={bows}
            lengths={lengths}
            carbons={carbons}
            untouched={isUntouched(params)}
          />
        </div>
        <div className="mt-3">
          <SizeHelp counts={lengthCounts(allProducts)} />
        </div>
        <p className="mt-3 text-xs text-inkt/80">
          {ZAAL.filterNotes.level(estimatedLevels, allProducts.length)}
          {withoutBow > 0 && ` ${ZAAL.filterNotes.bow(withoutBow)}`}
        </p>
        <CampaignNote page="zaalsticks" />
      </PageHeader>

      <PageBody>
        {showLanding && (
          <section aria-labelledby="zaal-niveau-heading">
            <h2 id="zaal-niveau-heading" className="text-2xl font-bold">
              {ZAAL.levels.heading}
            </h2>
            <p className="mt-2 text-inkt/80">{ZAAL.levels.intro}</p>
            <TrackedBlock page="zaalsticks" block="levels">
              <CardClickTracking page="zaalsticks" filtered={false}>
                {ZAAL.levels.groups.map((group) => {
                  const picks = pickVaried(curated.filter((p) => p.experienceLevel.value === group.level));
                  return picks.length ? (
                    <div key={group.level} className="mt-6">
                      <h3 className="text-lg font-semibold">{group.heading}</h3>
                      <div className="mt-3">
                        <ProductGrid products={picks} placement={PLACEMENT} showLengths />
                      </div>
                    </div>
                  ) : null;
                })}
              </CardClickTracking>
              <p className="mt-6">
                <a href="#alle-zaalsticks" className="font-semibold text-veld hover:underline">
                  {ZAAL.levels.allLink} ({allProducts.length}) ↓
                </a>
              </p>
            </TrackedBlock>
          </section>
        )}

        {showLanding && (
          // Visible questions and their FAQPage markup from one source (FaqSection).
          <FaqSection
            id="zaal-faq-heading"
            heading={ZAAL.faq.heading}
            items={zaalFaq(allProducts)}
            url={url}
            wrap={(list) => (
              <TrackedBlock page="zaalsticks" block="faq">
                {list}
              </TrackedBlock>
            )}
          />
        )}

        <h2 id="alle-zaalsticks" className="mt-12 scroll-mt-24 text-2xl font-bold">
          {ZAAL.list.heading}
        </h2>
        <TrackedBlock page="zaalsticks" block="stickwijzer">
          <p className="mt-2 max-w-3xl text-sm text-inkt/80">
            <InlineText text={ZAAL.stickwijzerNote} />
          </p>
        </TrackedBlock>

        {/* With filters active the form above already holds the brand. */}
        {!filtered && (
          <FilterTracking page="zaalsticks">
            <BrandPills path="/zaalsticks" brands={brands} active={filters.brand} />
          </FilterTracking>
        )}

        <h3 className="mt-8 text-xl font-bold">
          {filtered ? ZAAL.list.filtered(matching.length) : ZAAL.list.all}{' '}
          {!filtered && <span className="font-normal text-lijngrijs">({allProducts.length})</span>}
        </h3>
        {filtered && (
          <>
            <ActiveFilters path="/zaalsticks" anchor="alle-zaalsticks" filters={filters} withoutCarbon={allProducts.filter((p) => statedCarbon(p) === undefined).length} />
            <FilteredViewEvent category="zaal" filters={filters} resultCount={matching.length} />
          </>
        )}
        <p className="mt-2 max-w-3xl text-sm text-inkt/80">
          {ZAAL.list.sortNote(shops)}
        </p>
        {importedCount > 0 && <p className="mt-2 text-sm text-inkt/80">{splitListNote(curated.length, importedCount)}</p>}
        {filtered && matching.length === 0 && (
          <p className="mt-3 text-inkt/80">
            {ZAAL.list.none}{' '}
            <Link href="/interesse?source=algemeen" className="font-semibold text-veld hover:underline">
              {ZAAL.list.personalAdvice}
            </Link>
            .
          </p>
        )}
        <CardClickTracking page="zaalsticks" filtered={filtered} offset={filtered ? (pageNumber - 1) * PAGE_SIZE : 0}>
          {products.length > 0 && (
            <div className="mt-4">
              <ProductGrid products={products} placement={PLACEMENT} showLengths />
            </div>
          )}
          <ImportedSticks page="zaalsticks" file="aanbod-zaal.json" count={importedCount} placement={PLACEMENT} showLengths />
        </CardClickTracking>
        {filtered && <PageLinks path="/zaalsticks" anchor="alle-zaalsticks" filters={filters} pageCount={pageCount} current={pageNumber} />}

        <section className="mt-16 border-t border-rand pt-10" aria-labelledby="zaal-regels-heading">
          <h2 id="zaal-regels-heading" className="text-2xl font-bold">
            {ZAAL.differences.heading}
          </h2>
          <ul className="mt-4 max-w-3xl space-y-3 text-inkt/80">
            {ZAAL.differences.items.map((item) => (
              <li key={item.title}>
                <span className="font-semibold text-inkt">{item.title}.</span> {item.body}{' '}
                <span className="text-xs text-lijngrijs">Onafhankelijke bron: {item.source}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-8 text-lg font-bold">{ZAAL.stickRules.heading}</h3>
          <div className="mt-2 max-w-3xl space-y-3 text-inkt/80">
            {ZAAL.stickRules.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <p className="mt-2 text-xs text-lijngrijs">
            Onafhankelijke bron: FIH Rules of Indoor Hockey en Rules of Hockey, regels 2.17 en 2.18 en de stickspecificatie.
            Fabrikantgegevens: Grays.
          </p>
        </section>

        <section className="mt-12" aria-labelledby="zaal-keuze-heading">
          <h2 id="zaal-keuze-heading" className="text-2xl font-bold">
            {ZAAL.choosing.heading}
          </h2>
          <ul className="mt-4 max-w-3xl space-y-3 text-inkt/80">
            {ZAAL.choosing.items.map((item) => (
              <li key={item.title}>
                <span className="font-semibold text-inkt">{item.title}.</span> {item.body}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-lijngrijs">
            Redactionele adviesregel. {ZAAL.choosing.note}{' '}
            <Link href="/methodiek" className="underline">
              Zo werkt ons advies
            </Link>
          </p>
        </section>

        <section className="mt-12" aria-labelledby="zaal-werkwijze-heading">
          <h2 id="zaal-werkwijze-heading" className="text-2xl font-bold">
            {ZAAL.howWeWork.heading}
          </h2>
          <ul className="mt-4 max-w-3xl space-y-3 text-inkt/80">
            {ZAAL.howWeWork.items.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckIcon size={16} className="mt-1 shrink-0 text-veld" />
                <span>
                  <InlineText text={item} />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-inkt/80">
            <InlineText text={ZAAL.shoesNote} />
          </p>
        </section>

        <section className="mt-12 border-t border-rand pt-8">
          <h2 className="text-xl font-bold">Bronnen</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-inkt/80">
            {Object.values(ZAAL_SOURCES).map((source) => (
              <li key={source.url}>
                <a href={source.url} rel="noopener noreferrer" className="text-veld underline">
                  {datesInText(source.label)}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-lijngrijs">
            Door {ZAAL.author} · gepubliceerd op <time dateTime={ZAAL.publishedAt}>{nlDate(ZAAL.publishedAt)}</time> · laatst gewijzigd op{' '}
            <time dateTime={ZAAL.updatedAt}>{nlDate(ZAAL.updatedAt)}</time>
          </p>
        </section>
      </PageBody>
    </>
  );
}
