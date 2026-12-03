import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SHOES_PATH, shoePath } from '@/catalog/shoes';
import {
  brandFacts,
  buildLadders,
  catalogDeps,
  getShoeBrand,
  getShoeBrands,
  shoeBrandPath,
  type TypeFilter,
} from '@/catalog/shoes/brands';
import { SEGMENTS, type ShoeGroup } from '@/catalog/shoes/segments';
import { ShoeBrandFilterLink } from '@/components/shoes/ShoeBrandLinks';
import { ShoeLineCard } from '@/components/shoes/ShoeLineCard';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';
import { HOCKEYSCHOENEN } from '@/content/hockeyschoenen';
import { PARTNER_LINK_LABEL, PARTNER_LINK_URL } from '@/content/partnerLinks';
import { SHOE_BRAND_TEXT, brandIntroText, brandMetaDescription, brandPageHeading, brandPageTitle, brandUpdatedLine, segmentRange } from '@/content/shoeBrands';
import { itemListJsonLd, jsonLdHtml } from '@/lib/jsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/site';

/** One page per brand with shoe lines; any other address is a 404. The filters are query strings, the canonical is the brand page without them. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getShoeBrands().map((b) => ({ merk: b.slug }));
}

type Params = { params: Promise<{ merk: string }>; searchParams: Promise<{ type?: string; leeftijd?: string }> };

const asType = (value: string | undefined): TypeFilter | undefined => (value === 'veld' || value === 'zaal' ? value : undefined);
const asGroup = (value: string | undefined): ShoeGroup | undefined => (value === 'junior' || value === 'senior' ? value : undefined);

export async function generateMetadata({ params }: Pick<Params, 'params'>): Promise<Metadata> {
  const brand = getShoeBrand((await params).merk);
  if (!brand) return {};
  return pageMetadata({
    title: brandPageTitle(brand.brand),
    description: brandMetaDescription(brand.brand, brandFacts(brand, catalogDeps())),
    path: shoeBrandPath(brand.brand),
  });
}

export default async function ShoeBrandPage({ params, searchParams }: Params) {
  const brand = getShoeBrand((await params).merk);
  if (!brand) notFound();
  const query = await searchParams;
  const type = asType(query.type);
  const group = asGroup(query.leeftijd);
  const deps = catalogDeps();
  const facts = brandFacts(brand, deps);
  const ladders = buildLadders(brand.lines, { type, group }, deps);
  const base = shoeBrandPath(brand.brand);
  const href = (nextType: TypeFilter | undefined, nextGroup: ShoeGroup | undefined) => {
    const search = new URLSearchParams({ ...(nextType && { type: nextType }), ...(nextGroup && { leeftijd: nextGroup }) }).toString();
    return search ? `${base}?${search}` : base;
  };
  const { filters } = HOCKEYSCHOENEN;
  const updated = brandUpdatedLine(facts);
  const filterClass = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium ${active ? 'border-veld bg-veld text-white' : 'border-lijngrijs text-inkt/80 hover:border-veld'}`;
  const option = (label: string, filter: 'type' | 'leeftijd', value: string, target: string, active: boolean) => (
    <ShoeBrandFilterLink key={`${filter}-${value}`} merk={brand.slug} filter={filter} value={value} href={target} active={active} className={filterClass(active)}>
      {label}
    </ShoeBrandFilterLink>
  );
  // The list as the unfiltered page shows it: every line once, by the page its card links to.
  const listed = buildLadders(brand.lines, {}, deps).flatMap((l) => [...SEGMENTS.flatMap((s) => l.segments[s]), ...l.unpriced]);
  const items = [...new Map(listed.map((e) => [e.line.key, { name: `${e.line.brand} ${e.line.name}`, url: absoluteUrl(shoePath(e.linked)) }])).values()];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(itemListJsonLd(`${brand.brand} hockeyschoenen in onze catalogus`, absoluteUrl(base), items)) }}
      />
      <PageHeader
        eyebrow="Hockeyschoenen"
        title={brandPageHeading(brand.brand)}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Hockeyschoenen', href: SHOES_PATH },
          { label: brand.brand, href: base },
        ]}
      >
        <p className="lead">{brandIntroText(brand.brand, facts)}</p>
        {updated && <p className="mt-3 text-sm text-lijngrijs">{updated}</p>}
      </PageHeader>

      <PageBody>
        <nav aria-label={filters.legend} className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {option(filters.type.all, 'type', 'alle', href(undefined, group), !type)}
            {option(filters.type.veld, 'type', 'veld', href('veld', group), type === 'veld')}
            {option(filters.type.zaal, 'type', 'zaal', href('zaal', group), type === 'zaal')}
          </div>
          <div className="flex flex-wrap gap-2">
            {option(filters.age.all, 'leeftijd', 'alle', href(type, undefined), !group)}
            {option(filters.age.junior, 'leeftijd', 'junior', href(type, 'junior'), group === 'junior')}
            {option(filters.age.senior, 'leeftijd', 'senior', href(type, 'senior'), group === 'senior')}
          </div>
        </nav>

        {ladders.length === 0 && <p className="mt-8 text-inkt/80">{SHOE_BRAND_TEXT.noLines}</p>}
        {ladders.map((ladder) => (
          <section key={ladder.group} aria-labelledby={`groep-${ladder.group}`} className="mt-10">
            <h2 id={`groep-${ladder.group}`} className="text-2xl font-bold">
              {SHOE_BRAND_TEXT.groupHeading[ladder.group]} <span className="font-normal text-lijngrijs">({ladder.count})</span>
            </h2>
            {/* One column on a phone; three side by side only on a wide screen, so a card never gets squeezed. */}
            <div className="mt-4 grid gap-8 lg:grid-cols-3 lg:gap-4">
              {SEGMENTS.map((segment) => (
                <div key={segment}>
                  <h3 className="text-xl font-bold">{SHOE_BRAND_TEXT.segmentHeading[segment]}</h3>
                  <p className="text-sm text-lijngrijs">Prijssegment {segmentRange(segment, ladder.group)}</p>
                  {ladder.segments[segment].length === 0 ? (
                    <p className="mt-3 text-sm text-inkt/80">{SHOE_BRAND_TEXT.emptySegment}</p>
                  ) : (
                    <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                      {ladder.segments[segment].map((entry) => (
                        <li key={entry.line.key}>
                          <ShoeLineCard entry={entry} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            {ladder.unpriced.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-bold">{SHOE_BRAND_TEXT.unpricedHeading}</h3>
                <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {ladder.unpriced.map((entry) => (
                    <li key={entry.line.key}>
                      <ShoeLineCard entry={entry} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))}

        <p className="mt-10 max-w-3xl text-inkt/80">{SHOE_BRAND_TEXT.explanation}</p>
        <p className="mt-3 text-xs text-lijngrijs">
          <Link href={PARTNER_LINK_URL} className="underline hover:text-veld">
            {PARTNER_LINK_LABEL}
          </Link>
          , de winkel is de verkoper
        </p>
        <p className="mt-6">
          <Link href={SHOES_PATH} className="inline-flex min-h-11 items-center font-semibold text-veld hover:underline">
            {SHOE_BRAND_TEXT.backToAll} →
          </Link>
        </p>
      </PageBody>
    </>
  );
}
