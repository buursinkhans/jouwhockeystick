import type { Metadata } from 'next';
import Link from '@/components/ui/Link';
import { notFound, redirect } from 'next/navigation';
import { SHOES_PATH, shoePath } from '@/catalog/shoes';
import {
  brandFacts,
  buildLadders,
  catalogDeps,
  countLines,
  facetCounts,
  filterQuery,
  getShoeBrand,
  getShoeBrands,
  isShoeBrandIndexed,
  parseShoeFilters,
  shoeBrandPath,
  type FilterKey,
} from '@/catalog/shoes/brands';
import { formerShoeBrandSlugs } from '@/catalog/shoes/formerBrands';
import { SEGMENTS } from '@/catalog/shoes/segments';
import { ShoeFinder } from '@/components/shoes/ShoeFinder';
import { ShoeResults } from '@/components/shoes/ShoeResults';
import { ShoeStatTiles } from '@/components/shoes/ShoeStatTiles';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import { PARTNER_LINK_LABEL, PARTNER_LINK_URL } from '@/content/partnerLinks';
import { SHOE_BRAND_TEXT, brandLead, brandMetaDescription, brandMetaLine, brandPageHeading, brandPageTitle, brandTiles } from '@/content/shoeBrands';
import { itemListJsonLd, jsonLdHtml } from '@/lib/jsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/site';

/**
 * One page per brand with shoe lines. A brand that lost its last line redirects to the shoe section; any
 * other address is a 404. The choices are query strings, the canonical is the brand page without them.
 */

export function generateStaticParams() {
  return [...getShoeBrands().map((b) => b.slug), ...formerShoeBrandSlugs()].map((merk) => ({ merk }));
}

type Params = { params: Promise<{ merk: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Pick<Params, 'params'>): Promise<Metadata> {
  const brand = getShoeBrand((await params).merk);
  if (!brand) return {};
  return pageMetadata({
    title: brandPageTitle(brand.brand),
    description: brandMetaDescription(brand.brand, brandFacts(brand, catalogDeps())),
    path: shoeBrandPath(brand.brand),
    // Indexed is a decision per brand, see INDEXED_SHOE_BRANDS.
    noIndex: !isShoeBrandIndexed(brand),
  });
}

export default async function ShoeBrandPage({ params, searchParams }: Params) {
  const { merk } = await params;
  const brand = getShoeBrand(merk);
  if (!brand) {
    // Temporary: the brand can return with the next feed update.
    if (formerShoeBrandSlugs().includes(merk)) redirect(SHOES_PATH);
    notFound();
  }
  const brands = getShoeBrands();
  // The brand is the page itself, never a choice in the address.
  const filters = parseShoeFilters(await searchParams, brands.map((b) => b.slug));
  delete filters.merk;
  const deps = catalogDeps();
  const facts = brandFacts(brand, deps);
  const ladders = buildLadders(brand.lines, filters, deps);
  const base = shoeBrandPath(brand.brand);
  const count = countLines(brand.lines, filters, deps);
  const anyCount = (key: FilterKey) => countLines(brand.lines, { ...filters, [key]: undefined }, deps);
  const budget = filters.budget && filters.budget !== 'alle' ? filters.budget : undefined;
  // The list as the page shows it without choices: every line once, by the page its card links to.
  const listed = buildLadders(brand.lines, {}, deps).flatMap((l) => [...SEGMENTS.flatMap((s) => l.segments[s]), ...l.unpriced]);
  const items = [...new Map(listed.map((e) => [e.line.key, { name: `${e.line.brand} ${e.line.name}`, url: absoluteUrl(shoePath(e.linked)) }])).values()];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(itemListJsonLd(`${brand.brand} hockeyschoenen in onze catalogus`, absoluteUrl(base), items)) }}
      />
      {/* One title, no eyebrow: the breadcrumb already says where you are (owner, 2026-12-04). */}
      <PageHeader
        title={brandPageHeading(brand.brand)}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Hockeyschoenen', href: SHOES_PATH },
          { label: brand.brand, href: base },
        ]}
      >
        <p className="lead">{brandLead(brand.brand)}</p>
        <div className="mt-5">
          <ShoeStatTiles tiles={brandTiles(facts)} />
        </div>
        <p className="mt-3 text-sm text-lijngrijs">{brandMetaLine(facts)}</p>
      </PageHeader>

      <PageBody>
        <ShoeFinder
          page="merk"
          brand={brand}
          brands={brands}
          filters={filters}
          facets={facetCounts(brand.lines, filters, deps, brands)}
          count={count}
          anyCount={anyCount}
        />

        <div className="mt-10">
          <ShoeResults ladders={ladders} budget={budget} filtered={Object.keys(filters).length > 0} />
        </div>

        <p className="mt-10 max-w-3xl text-inkt/80">{SHOE_BRAND_TEXT.explanation}</p>
        <p className="mt-3 text-xs text-lijngrijs">
          <Link href={PARTNER_LINK_URL} className="underline hover:text-veld">
            {PARTNER_LINK_LABEL}
          </Link>
          , de winkel is de verkoper
        </p>
        <p className="mt-6">
          <Link href={`${SHOES_PATH}${filterQuery(filters)}`} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
            {SHOE_BRAND_TEXT.backToAll} →
          </Link>
        </p>
      </PageBody>
    </>
  );
}
