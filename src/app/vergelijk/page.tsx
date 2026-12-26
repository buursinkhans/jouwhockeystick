import { productPath } from '@/catalog/paths';
import { PageBody, PageHeader } from '@/components/ui/PageHeader';

import { pageMetadata } from '@/lib/site';
import Link from '@/components/ui/Link';
import { getAllProducts, getCatalogProducts, isFeedImport } from '@/catalog';
import { toStickOption } from '@/catalog/compareOptions';
import { buildCompareTable } from '@/catalog/compare';
import { getSimilarSticks } from '@/catalog/similar';
import { indexableSeries, seriesPath } from '@/catalog/series';
import { seriesTitle } from '@/content/series';
import type { Product } from '@/catalog/types';
import { ProductImage } from '@/components/catalog/ProductImage';
import { OfferSummary } from '@/components/offers/OfferSummary';
import { CompareForm } from '@/components/compare/CompareForm';

export const metadata = pageMetadata({
  title: 'Vergelijk hockeysticks',
  description:
    'Zet twee hockeysticks naast elkaar en vergelijk specificaties zoals carbonpercentage, gewicht, lengte en adviesprijs.',
  path: '/vergelijk',
});

const compareHref = (a: Product, b: Product) => `/vergelijk?a=${a.slug}&b=${b.slug}`;

/** Links that open a comparison straight away. */
function PairLinks({ title, pairs }: { title: string; pairs: ReadonlyArray<[Product, Product]> }) {
  if (pairs.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="pairs-heading">
      <h2 id="pairs-heading" className="text-lg font-bold">
        {title}
      </h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {pairs.map(([a, b]) => (
          <li key={`${a.slug}-${b.slug}`}>
            <Link
              href={compareHref(a, b)}
              rel="nofollow"
              className="flex h-full flex-col card card-link p-4"
            >
              <span className="flex items-center gap-2" aria-hidden="true">
                <ProductImage product={a} className="h-14 w-14" />
                <span className="text-sm font-semibold text-lijngrijs">vs</span>
                <ProductImage product={b} className="h-14 w-14" />
              </span>
              <span className="mt-3 text-sm font-semibold text-inkt">
                {a.name} <span className="font-normal text-lijngrijs">en</span> {b.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function VergelijkPage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string; c?: string; alle?: string }>;
}) {
  const params = await searchParams;
  const now = new Date();
  const products = getAllProducts(now, { includeImported: true });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const productA = params.a ? bySlug.get(params.a) : undefined;
  const productB = params.b ? bySlug.get(params.b) : undefined;
  const productC = params.c ? bySlug.get(params.c) : undefined;
  // Two or three sticks; the same stick twice counts once.
  const chosen = [productA, productB, productC].filter(
    (p, i, all): p is Product => p !== undefined && all.findIndex((q) => q?.slug === p.slug) === i,
  );

  // The lists hold the hand-checked sticks and the chosen ones; the browser
  // adds the rest (CompareForm). `alle=1` renders every stick on the server.
  const complete = params.alle === '1';
  const options = (complete ? products : products.filter((p) => !isFeedImport(p) || chosen.includes(p))).map(toStickOption);
  const allParams = new URLSearchParams();
  for (const key of ['a', 'b', 'c'] as const) if (params[key]) allParams.set(key, params[key]);
  allParams.set('alle', '1');

  // With one stick chosen (from a stick page or an advice): its closest
  // matches. With none: three hand-checked sticks and their closest match.
  const suggestions: Array<[Product, Product]> =
    productA && !productB
      ? getSimilarSticks(productA, products).map(({ product }) => [productA, product])
      : !productA
        ? getCatalogProducts()
            .slice(0, 3)
            .flatMap((first): Array<[Product, Product]> => {
              const [other] = getSimilarSticks(first, products, 1);
              return other ? [[first, other.product]] : [];
            })
        : [];

  return (
    <>
      <PageHeader eyebrow="Naast elkaar" title="Vergelijk hockeysticks">
        <p className="lead">
          Kies twee of drie sticks om de specificaties naast elkaar te zien. Verschillen zijn gemarkeerd.
        </p>
      </PageHeader>

      <PageBody>
        <CompareForm options={options} selected={{ a: params.a, b: params.b, c: params.c }} complete={complete} allHref={`/vergelijk?${allParams}`} />

        {chosen.length >= 2 ? (
          <div className="mt-10">
            {/*
              The sticks share their rows (subgrid), so name, price and buttons line up even when one has a
              longer name or an extra line. From sm up the first column is as wide as the label column of
              the table below, so every stick stands right above its own values. Three sticks don't fit next
              to each other on a small screen, so there they stand under each other.
            */}
            <div
              className={`grid ${
                chosen.length === 3 ? 'grid-cols-1 md:grid-cols-[25%_repeat(3,minmax(0,1fr))]' : 'grid-cols-2 gap-x-3 sm:grid-cols-[25%_repeat(2,minmax(0,1fr))] sm:gap-x-0'
              }`}
            >
              <div aria-hidden="true" className={`row-span-4 hidden ${chosen.length === 3 ? 'md:block' : 'sm:block'}`} />
              {chosen.map((product, i) => (
                <div
                  key={product.slug}
                  className={`row-span-4 grid grid-rows-subgrid justify-items-center text-center sm:px-3 ${
                    chosen.length === 3 && i > 0 ? 'max-md:mt-6 max-md:border-t max-md:border-rand max-md:pt-6' : ''
                  }`}
                >
                  <ProductImage product={product} className="h-28 w-28 sm:h-36 sm:w-36" />
                  <p className="mt-1 text-xs font-semibold tracking-wide text-veld uppercase">{product.brand}</p>
                  <p className="mt-1 font-semibold">
                    <Link href={productPath(product)} className="hover:underline">
                      {product.name}
                    </Link>
                  </p>
                  <div className="mt-3 w-full">
                    <OfferSummary product={product} placement="vergelijk" alignActions />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 overflow-x-auto">
              <table className="w-full border-collapse text-left sm:table-fixed">
                <caption className="sr-only">
                  Vergelijking van {chosen.map((p) => p.name).join(', ')}; rijen met een verschil zijn gemarkeerd
                </caption>
                <colgroup>
                  <col className="sm:w-1/4" />
                </colgroup>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Eigenschap</th>
                    {chosen.map((p) => (
                      <th key={p.slug} scope="col">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {buildCompareTable(chosen).map((row) => {
                    // The plus and minus rows are each stick's own text: always different, never highlighted.
                    const own = row.label === 'Sterk punt' || row.label === 'Let op';
                    const differs = !own && new Set(row.values).size > 1;
                    return (
                      <tr key={row.label} className={`border-b border-rand ${differs ? 'bg-krijt' : ''}`}>
                        <th scope="row" className="w-1/4 py-3 pr-4 pl-2 align-top text-sm font-semibold text-inkt/80">
                          {row.label}
                          {differs && <span className="sr-only"> (verschilt)</span>}
                        </th>
                        {row.values.map((value, i) => (
                          <td key={i} className={`py-3 pr-3 align-top sm:px-3 sm:text-center ${own ? 'text-sm' : ''} ${differs ? 'font-semibold' : ''}`}>
                            {value}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-lijngrijs">
              Bekijk de productpagina van elke stick voor de exacte bron en
              verificatiedatum per specificatie.
            </p>
          </div>
        ) : (
          <PairLinks
            title={productA ? `Vergelijk ${productA.name} met` : 'Of begin met een van deze vergelijkingen'}
            pairs={suggestions}
          />
        )}

        {/* Whole series side by side, as plain text links (wave 1, 2026-11-22); only series that pass the gate. */}
        {indexableSeries(now).length > 0 && (
          <section className="mt-12" aria-labelledby="series-heading">
            <h2 id="series-heading" className="text-lg font-bold">
              Vergelijkingen om mee te beginnen
            </h2>
            <p className="mt-1 text-sm text-inkt/80">Een hele reeks sticks naast elkaar, met de prijs bij partnerwinkels.</p>
            <ul className="mt-3 space-y-2">
              {indexableSeries(now).map((evaluation) => (
                <li key={evaluation.series.slug}>
                  <Link href={seriesPath(evaluation.series.slug)} className="font-semibold text-veld hover:underline">
                    {seriesTitle(evaluation)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </PageBody>
    </>
  );
}
