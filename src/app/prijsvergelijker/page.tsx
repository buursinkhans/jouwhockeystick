import Link from '@/components/ui/Link';
import { getAllProducts } from '@/catalog';
import { buildComparePage } from '@/catalog/comparePage';
import { getFeedReadDates } from '@/catalog/feedDates';
import { getOffers } from '@/catalog/offers';
import { DAKA_OFFERS } from '@/catalog/offers/daka';
import { CompareViewTracking } from '@/components/compare/CompareViewTracking';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import {
  INTRO,
  VERGELIJKEN,
  longDate,
  reportSection,
  sectionsAfterShops,
  sectionsBeforeShops,
  shopsHeading,
  updatedLine,
  vergelijkenMetaDescription,
  type Section,
  type TextPart,
} from '@/content/vergelijken';
import { jsonLdHtml } from '@/lib/jsonLd';
import { RETAILERS } from '@/lib/retailers';
import { CONTACT_EMAIL, pageMetadata } from '@/lib/site';
import { vergelijkenJsonLd } from '@/lib/vergelijkenJsonLd';
import { nlDate } from '@/lib/dates';

// The counts depend on which prices are still current (14 days), so the page is rebuilt daily, like the homepage.
export const revalidate = 86400;

export const metadata = pageMetadata({
  title: VERGELIJKEN.metaTitle,
  description: vergelijkenMetaDescription(Object.keys(RETAILERS).length),
  path: VERGELIJKEN.path,
});

function Parts({ parts }: { parts: readonly TextPart[] }) {
  return (
    <>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          part
        ) : part.link.startsWith('mailto:') ? (
          <a key={index} href={part.link} className="font-semibold break-all text-veld hover:underline">
            {part.label}
          </a>
        ) : (
          <Link key={index} href={part.link} className="font-semibold text-veld hover:underline">
            {part.label}
          </Link>
        ),
      )}
    </>
  );
}

function SectionView({ section, first = false }: { section: Section; first?: boolean }) {
  return (
    // The first section sits right under the page body's own top padding: no extra margin there.
    <section id={section.id} aria-labelledby={`${section.id}-kop`} className={`${first ? '' : 'mt-10 '}scroll-mt-24`}>
      <h2 id={`${section.id}-kop`} className="text-xl font-bold">
        {section.heading}
      </h2>
      {section.steps && (
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-inkt/80">
          {section.steps.map((step) => (
            <li key={step.lead}>
              <span className="font-semibold text-inkt">{step.lead}</span>
              <Parts parts={step.text} />
            </li>
          ))}
        </ol>
      )}
      {section.paragraphs?.map((parts, index) => (
        <p key={index} className="mt-3 leading-relaxed text-inkt/80">
          <Parts parts={parts} />
        </p>
      ))}
      {section.list && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-inkt/80">
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * /prijsvergelijker: how we compare sticks and shop prices (decision log 2026-12-01, phase 2). The text is the
 * owner's, in src/content/vergelijken.ts; every number, name and date on it is read from data
 * (src/catalog/comparePage.ts). Shop names only as text: no logos, and no link to any shop.
 */
export default function VergelijkenPage() {
  const now = new Date();
  const data = buildComparePage({
    products: getAllProducts(now, { includeImported: true }),
    offersOf: getOffers,
    now,
    // The date of the last feed read in the repository, never today.
    updatedOn: getFeedReadDates()?.to ?? null,
    yearlessLinks: Object.values(DAKA_OFFERS.sticks).filter((match) => match.method === 'naam-zonder-jaar').length,
  });
  const modified = data.updatedOn ?? VERGELIJKEN.publishedAt;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(vergelijkenJsonLd({ shopCount: data.shopCount, updatedOn: modified })) }} />
      <CompareViewTracking />
      <PageHeader
        eyebrow="Vergelijken"
        title={VERGELIJKEN.h1}
        width="lezen"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: VERGELIJKEN.breadcrumb, href: VERGELIJKEN.path },
        ]}
      >
        <p className="text-lg leading-relaxed text-inkt/80">{INTRO}</p>
        <p className="mt-3 text-sm text-lijngrijs">
          Door {VERGELIJKEN.author} · gepubliceerd op <time dateTime={VERGELIJKEN.publishedAt}>{nlDate(VERGELIJKEN.publishedAt)}</time> · laatst gewijzigd op{' '}
          <time dateTime={modified}>{nlDate(modified)}</time>
        </p>
      </PageHeader>

      <PageBody width="lezen">
        {sectionsBeforeShops(data).map((section, index) => (
          <SectionView key={section.id} section={section} first={index === 0} />
        ))}

        <section id="winkels" aria-labelledby="winkels-kop" className="mt-10 scroll-mt-24">
          <h2 id="winkels-kop" className="text-xl font-bold">
            {shopsHeading(data.shopCount)}
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.shops.map((shop) => (
              <li key={shop.id} className="card flex h-full min-w-0 flex-col break-words p-5">
                <h3 className="text-lg font-bold">{shop.name}</h3>
                <p className="mt-1 text-inkt/80">
                  {shop.sticks} {shop.sticks === 1 ? 'stick' : 'sticks'} uit onze catalogus
                </p>
                <p className="mt-3 text-sm text-inkt/80">
                  <span className="font-semibold text-inkt">Verzending:</span> {shop.shipping}
                </p>
                {shop.shippingUnknown && <p className="mt-1 text-sm text-inkt/80">Wat onbekend is, staat erbij; voor de volgorde rekenen we dat als €0.</p>}
                <p className="mt-auto pt-3 text-xs text-lijngrijs">
                  Bron: {shop.source}. Nagekeken op {longDate(shop.checkedAt)}.
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-inkt/80">Een link naar de winkel zelf staat hier niet. De knoppen staan alleen bij een concrete stick.</p>
        </section>

        {sectionsAfterShops(data).map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
        <SectionView section={reportSection(CONTACT_EMAIL)} />

        {data.updatedOn && <p className="mt-8 text-sm text-lijngrijs">{updatedLine(data.updatedOn)}</p>}
        <p className="mt-6 text-sm">
          Meer over hoe het advies werkt:{' '}
          <Link href="/methodiek" className="font-semibold text-veld hover:underline">
            Zo werkt ons advies
          </Link>
          .
        </p>
      </PageBody>
    </>
  );
}
