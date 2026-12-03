// Jumbo Sports feed (decision log 2026-12-01): downloads the Daisycon product feed of Jumbo Sports,
// reads the product pages of its sticks and shoes (one a second) for the length or size of every
// variant, matches the sticks with our catalog (first on EAN through the PassaHockey feed, then on
// name) and writes a Dutch report. With --write it writes
//   src/catalog/offers/jumbo.ts            buttons and prices for sticks and shoes we already have,
//   src/catalog/imported/jumbo.ts          sticks only Jumbo Sports sells (noindex),
//   src/catalog/shoes/importedJumbo.ts     shoes only Jumbo Sports sells (noindex); shoes with the
//                                          same EAN as a model we show are linked, never on a name.
// The weekly PassaHockey sync runs it after the Decathlon step, so nothing those already show is
// imported twice. The feed URL holds no key. robots.txt of the shop allows its product pages.
// Usage: npm run jumbo:feed -- [report.md] [feed.xml] [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { getDiscipline } from '../src/catalog/discipline';
import { catalogBrand, type ImportSkip } from '../src/catalog/feedImport';
import {
  getCatalogProducts,
  getDakaImportedProducts,
  getDecathlonImportedProducts,
  getHockeyCityImportedProducts,
  getImportedProducts,
  getJumboImportedProducts,
  getPlutosportImportedProducts,
} from '../src/catalog/index';
import {
  jumboImportModel,
  jumboShoes,
  jumboStickMatches,
  jumboSticks,
  pagesToRead,
  parseJumboFeed,
  parseJumboPage,
  type JumboRow,
  type JumboStickModel,
  type JumboVariant,
} from '../src/catalog/jumboFeed';
import { getModelYear } from '../src/catalog/modelYear';
import type { JumboOffers } from '../src/catalog/offers/index';
import { JUMBO_OFFERS } from '../src/catalog/offers/jumbo';
import { JUMBO_CONFIRMED, JUMBO_REJECTED } from '../src/catalog/offers/jumboConfirmed';
import { PASSAHOCKEY_FEED_URL, isJunior, parsePassaFeed, type PassaStickModel } from '../src/catalog/passaFeed';
import { matchStick, type StickMatch } from '../src/catalog/plutosportFeed';
import { JUMBO_IMPORT, modelNameKey, toFeedProduct } from '../src/catalog/plutosportImport';
import type { ShoeModel } from '../src/catalog/shoeFeed';
import { buildShoeImport, modelKey, shoeReportLines } from '../src/catalog/shoes/feedImport';
import { IMPORTED_SHOES } from '../src/catalog/shoes/imported';
import { DAKA_SHOES } from '../src/catalog/shoes/importedDaka';
import { DECATHLON_SHOES } from '../src/catalog/shoes/importedDecathlon';
import { HOCKEYCITY_SHOES } from '../src/catalog/shoes/importedHockeyCity';
import { JUMBO_SHOES } from '../src/catalog/shoes/importedJumbo';
import { CURATED_SHOES } from '../src/catalog/shoes/products';
import type { Shoe, ShoeListing } from '../src/catalog/shoes/types';
import { isJuniorStick } from '../src/catalog/similar';
import type { Product } from '../src/catalog/types';

const FEED_URL =
  'https://daisycon.io/datafeed/?media_id=441384&standard_id=1&language_code=nl&locale_id=1&type=xml&program_id=3672&html_transform=none&rawdata=false&encoding=utf8&general=false';
/** The feed held 3.112 hockey rows on 2026-12-01; far fewer means a broken download. */
const MIN_ROWS = 1000;
const MIN_STICKS = 50;
const PAGE_DELAY_MS = 1000;
const MAX_PAGES = 800;
/** More failed pages than this share means the shop's pages changed or refuse us: nothing is written. */
const MAX_FAILED_SHARE = 0.2;
const USER_AGENT = 'jouwhockeystick.nl wekelijkse sync (+https://jouwhockeystick.nl)';
const DOUBT_LIMIT = 40;

const OFFERS_PATH = 'src/catalog/offers/jumbo.ts';
const STICKS_PATH = 'src/catalog/imported/jumbo.ts';
const SHOES_PATH = 'src/catalog/shoes/importedJumbo.ts';

async function readFeed(localPath: string | undefined): Promise<string> {
  if (localPath) return readFileSync(localPath, 'utf8');
  const response = await fetch(FEED_URL, { signal: AbortSignal.timeout(600_000) });
  if (!response.ok) throw new Error(`Jumbo Sports-feed niet opgehaald (HTTP ${response.status}).`);
  return response.text();
}

/** The PassaHockey feed gives our curated sticks their EANs; without it only names are compared. */
async function readPassa(): Promise<PassaStickModel[] | null> {
  try {
    const response = await fetch(PASSAHOCKEY_FEED_URL, { signal: AbortSignal.timeout(300_000) });
    if (!response.ok) return null;
    const models = parsePassaFeed(await response.text());
    return models.length ? models : null;
  } catch {
    return null;
  }
}

type PageRun = { pages: Map<string, ReadonlyMap<string, JumboVariant>>; asked: number; failed: number };

/** Reads the product pages one by one. A page without a readable configuration counts as failed. */
async function readPages(urls: readonly string[]): Promise<PageRun> {
  const run: PageRun = { pages: new Map(), asked: 0, failed: 0 };
  for (const url of urls.slice(0, MAX_PAGES)) {
    if (run.asked > 0) await new Promise((resolve) => setTimeout(resolve, PAGE_DELAY_MS));
    run.asked++;
    let variants: ReadonlyMap<string, JumboVariant> | null = null;
    try {
      const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(30_000) });
      if (response.ok) variants = parseJumboPage(await response.text());
    } catch {
      variants = null;
    }
    if (variants) run.pages.set(url, variants);
    else run.failed++;
  }
  return run;
}

type ProductMatch = { product: Product; match: StickMatch<JumboStickModel>; junior: boolean };

function matchAll(products: readonly Product[], sticks: readonly JumboStickModel[], passaByUrl: ReadonlyMap<string, PassaStickModel>): ProductMatch[] {
  return products.map((product) => {
    const junior = isJunior(product.name) || isJuniorStick(product);
    const passa = product.passaSportsProductUrl ? passaByUrl.get(product.passaSportsProductUrl.split('?')[0] ?? '') : undefined;
    const bow = product.bowProfile?.value;
    const modelYear = getModelYear(product);
    return {
      product,
      junior,
      match: matchStick(
        {
          slug: product.slug,
          brand: product.brand,
          name: product.name,
          discipline: getDiscipline(product),
          ...(bow && { bow }),
          ...(modelYear && { modelYear }),
          eans: passa?.eans ?? [],
          junior,
        },
        sticks,
        'Jumbo Sports',
        // Jumbo Sports puts junior and senior lengths on one page (owner, 2026-12-01).
        { eanIsEnough: true },
      ),
    };
  });
}

/**
 * The sticks only Jumbo Sports sells: with a length in stock (so the product page must name it),
 * matched to nothing we have (not 'zeker', not 'twijfel', not an older collection of ours), one per
 * model name, the page with the most lengths.
 */
function importSticks(
  sticks: readonly JumboStickModel[],
  matches: readonly ProductMatch[],
  date: string,
  taken: Set<string>,
): { products: Product[]; skips: ImportSkip[] } {
  const matchedKeys = new Set(
    matches.flatMap(({ match }) => [...(match.model && match.level !== 'geen' ? [match.model.key] : []), ...(match.olderCollectionKeys ?? [])]),
  );
  const asModel = (stick: JumboStickModel) => jumboImportModel(stick);
  const matchedNames = new Set(sticks.filter((s) => matchedKeys.has(s.key)).map((s) => modelNameKey(asModel(s))));
  const byName = new Map<string, JumboStickModel>();
  for (const stick of sticks) {
    const name = modelNameKey(asModel(stick));
    if (!stick.inStock || matchedKeys.has(stick.key) || matchedNames.has(name)) continue;
    const best = byName.get(name);
    if (!best || stick.lengths.length > best.lengths.length) byName.set(name, stick);
  }
  const products: Product[] = [];
  const skips: ImportSkip[] = [];
  for (const stick of [...byName.values()].sort((a, b) => a.url.localeCompare(b.url))) {
    const result = toFeedProduct(asModel(stick), date, JUMBO_IMPORT);
    if ('skip' in result) skips.push(result.skip);
    else if (taken.has(result.product.slug)) skips.push({ url: stick.url, name: stick.name, reason: 'slug bestaat al' });
    else {
      taken.add(result.product.slug);
      products.push(result.product);
    }
  }
  return { products: products.sort((a, b) => a.slug.localeCompare(b.slug)), skips };
}

/** The shoe key of a model we show: its brand and model name, as the shoe import compares names. */
const shoeKey = (shoe: Shoe) => modelKey({ name: `${shoe.brand} ${shoe.model}`, brand: shoe.brand });

const euro = (n: number) => `€${n.toFixed(2).replace('.', ',')}`;
const json = (value: unknown) => JSON.stringify(value);

type Run = {
  data: JumboOffers;
  products: Product[];
  skips: ImportSkip[];
  shoes: Shoe[];
  nameOnlyShoes: { name: string; url: string }[];
  usedEan: boolean;
  pageRun: PageRun;
};

function report(
  run: Run,
  rows: readonly JumboRow[],
  sticks: readonly JumboStickModel[],
  matches: readonly ProductMatch[],
  shoeModels: readonly ShoeModel[],
): string {
  const { data } = run;
  const slugs = Object.keys(data.sticks);
  const method = (name: string) => slugs.filter((s) => data.sticks[s]?.method === name).length;
  const added = slugs.filter((slug) => !JUMBO_OFFERS.sticks[slug]);
  const removed = Object.keys(JUMBO_OFFERS.sticks).filter((slug) => !data.sticks[slug]);
  const lostConfirmed = Object.keys(JUMBO_CONFIRMED).filter((slug) => !data.sticks[slug]);
  const doubts = matches.filter(
    ({ product, match }) => match.level === 'twijfel' && match.model?.inStock && !JUMBO_CONFIRMED[product.slug] && !JUMBO_REJECTED.has(product.slug),
  );
  const before = new Set(getJumboImportedProducts().map((p) => p.slug));
  const newSticks = run.products.filter((p) => !before.has(p.slug));
  const goneSticks = [...before].filter((slug) => !run.products.some((p) => p.slug === slug));
  const shoesBefore = new Set(JUMBO_SHOES.map((shoe) => shoe.slug));
  const linkedShoes = Object.keys(data.shoes).length - run.shoes.length;
  const reasons = new Map<string, number>();
  for (const s of run.skips) {
    const reason = s.reason.replace(/"[^"]*"/, '"…"');
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  const missing = new Map<string, number>();
  for (const stick of sticks) if (!catalogBrand(stick.brand)) missing.set(stick.brand, (missing.get(stick.brand) ?? 0) + 1);
  const missingBrands = [...missing.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const slugList = (list: readonly string[]) => (list.length ? list.map((s) => `\`${s}\``).join(', ') : 'geen');
  return [
    '## Jumbo Sports',
    '',
    `${rows.length} hockeyregels in de feed (één per variant), waarvan ${sticks.length} stickpagina's (${sticks.filter((s) => s.inStock).length} op voorraad) en ${shoeModels.length} schoenpagina's.`,
    `Productpagina's gelezen voor lengtes en maten: ${run.pageRun.asked}, waarvan ${run.pageRun.failed} zonder leesbare maten. Stickpagina's zonder lengte (op voorraad): ${sticks.filter((s) => s.inStock && !s.lengths.length).length}.`,
    run.usedEan ? '' : '**De PassaHockey-feed was niet bereikbaar: deze keer alleen op naam gekoppeld, zonder EAN.**',
    '',
    '### Knoppen bij sticks die we al hadden',
    '',
    `- **Sticks met een Jumbo Sports-knop:** ${slugs.length} (${method('ean')} op EAN, ${method('naam')} op naam, ${method('handmatig')} met de hand bevestigd).`,
    `- **Nieuw:** ${slugList(added)}`,
    `- **Vervallen** (niet meer zeker of niet meer leverbaar): ${slugList(removed)}`,
    ...(lostConfirmed.length ? [`- **Bevestigd, maar nu niet leverbaar of niet meer in de feed:** ${slugList(lostConfirmed)}`] : []),
    '',
    '### Alleen bij Jumbo Sports (noindex)',
    '',
    `- **Sticks:** ${run.products.length} (nieuw: ${newSticks.length ? newSticks.map((p) => `${p.name} (\`${p.slug}\`)`).join(', ') : 'geen'}; verdwenen: ${slugList(goneSticks)})`,
    `- **Overgeslagen sticks:** ${reasons.size ? [...reasons.entries()].map(([reason, count]) => `${reason}: ${count}`).join(', ') : 'geen'}`,
    `- **Merken van sticks die niet in onze catalogus staan (stickpagina's):** ${missingBrands.length ? missingBrands.map(([brand, count]) => `${brand} (${count})`).join(', ') : 'geen'}`,
    '',
    '### Schoenen',
    '',
    `- **Knoppen bij schoenen die we al hadden (zelfde EAN):** ${linkedShoes}. **Alleen bij Jumbo Sports (noindex):** ${run.shoes.length} (nieuw: ${slugList(run.shoes.filter((s) => !shoesBefore.has(s.slug)).map((s) => s.slug))}).`,
    `- **Zelfde naam als een model dat we al tonen, zonder gedeelde EAN (niet geïmporteerd):** ${run.nameOnlyShoes.length ? [...new Set(run.nameOnlyShoes.map((s) => s.name))].join(', ') : 'geen'}`,
    '',
    '### Twijfel: met de hand bevestigen',
    '',
    doubts.length
      ? 'Deze sticks krijgen géén Jumbo Sports-knop en worden ook niet apart geïmporteerd. Bevestig een koppeling in `src/catalog/offers/jumboConfirmed.ts` (slug → productpagina), of wijs hem af in dezelfde lijst.'
      : 'Geen.',
    '',
    ...doubts
      .slice(0, DOUBT_LIMIT)
      .map(
        ({ product, match }) =>
          `- \`${product.slug}\` (${product.name}) → **${match.model?.name ?? '?'}** (${euro(match.model?.inStockPriceMin ?? match.model?.priceMin ?? 0)}) — ${match.model?.url ?? ''}\n  - ${match.note}`,
      ),
    ...(doubts.length > DOUBT_LIMIT ? [`- … en nog ${doubts.length - DOUBT_LIMIT}.`] : []),
    '',
  ].join('\n');
}

const HEADER = '// GENERATED by `npm run jumbo:feed -- --write` from the Jumbo Sports product feed (Daisycon) and product pages.';

function offersFile(data: JumboOffers): string {
  return [
    HEADER,
    "// Sticks: 'zeker' matches (same EAN, or brand, model, bow and year) and hand-confirmed ones; shoes: same EAN, and the shoes only Jumbo Sports sells.",
    "import type { JumboOffers } from './index';",
    '',
    `export const JUMBO_OFFERS: JumboOffers = ${json(data)};`,
    '',
  ].join('\n');
}

function sticksFile(date: string, products: readonly Product[]): string {
  return [
    HEADER,
    '// Do not edit by hand: the weekly sync overwrites this file. To curate a stick, copy it',
    '// to src/catalog/products/, remove `feedImport` and register it in src/catalog/index.ts.',
    "import type { Product } from '../types';",
    '',
    `export const JUMBO_IMPORT_DATE = '${date}';`,
    '',
    'export const JUMBO_PRODUCTS: readonly Product[] = [',
    ...products.map((p) => `  ${json(p)},`),
    '];',
    '',
  ].join('\n');
}

function shoesFile(date: string, shoes: readonly Shoe[]): string {
  return [
    HEADER,
    '// Shoe models only Jumbo Sports sells; their listings are in src/catalog/offers/jumbo.ts.',
    "import type { Shoe } from './types';",
    '',
    `export const JUMBO_SHOE_IMPORT_DATE = '${date}';`,
    '',
    'export const JUMBO_SHOES: Shoe[] = [',
    ...shoes.map((s) => `  ${json(s)},`),
    '];',
    '',
  ].join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const write = args.includes('--write');
  const [mdPath = 'jumbosports.md', feedPath] = args.filter((arg) => !arg.startsWith('--'));
  const [feed, passaModels] = await Promise.all([readFeed(feedPath), readPassa()]);
  const rows = parseJumboFeed(feed);
  // Checked before the pages are read, so a broken feed costs the shop no page requests.
  const stickPages = jumboSticks(rows, new Map()).length;
  if (rows.length < MIN_ROWS || stickPages < MIN_STICKS) {
    throw new Error(`Maar ${rows.length} hockeyregels en ${stickPages} stickpagina's in de Jumbo Sports-feed; niets bijgewerkt.`);
  }

  const pageRun = await readPages(pagesToRead(rows));
  if (pageRun.asked > 0 && pageRun.failed / pageRun.asked > MAX_FAILED_SHARE) {
    throw new Error(`${pageRun.failed} van ${pageRun.asked} productpagina's van Jumbo Sports niet leesbaar; niets bijgewerkt.`);
  }
  const sticks = jumboSticks(rows, pageRun.pages);

  const date = new Date().toISOString().slice(0, 10);
  // Our own Jumbo Sports imports are left out: they would match their own page.
  const products = [
    ...getCatalogProducts(),
    ...getImportedProducts(),
    ...getPlutosportImportedProducts(),
    ...getHockeyCityImportedProducts(),
    ...getDakaImportedProducts(),
    ...getDecathlonImportedProducts(),
  ];
  const passaByUrl = new Map((passaModels ?? []).map((m) => [m.url, m]));
  const matches = matchAll(products, sticks, passaByUrl);
  const stickOffers = jumboStickMatches(
    matches.map(({ product, match, junior }) => ({ slug: product.slug, match, junior })),
    sticks,
    JUMBO_CONFIRMED,
    JUMBO_REJECTED,
  );
  const taken = new Set(products.map((p) => p.slug));
  const imported = importSticks(sticks, matches, date, taken);

  // Shoes: linked on EAN to what we show; the rest imported unless a model we show has the same name.
  const shoeModels = jumboShoes(rows, pageRun.pages);
  const known = [...CURATED_SHOES, ...IMPORTED_SHOES, ...HOCKEYCITY_SHOES, ...DAKA_SHOES, ...DECATHLON_SHOES];
  const shoeResult = buildShoeImport({ passa: [], pluto: [], jumbo: shoeModels }, known, date, new Set(known.map(shoeKey)));
  const shoeListings: Record<string, ShoeListing> = {};
  for (const [slug, listings] of Object.entries(shoeResult.listings).sort(([a], [b]) => a.localeCompare(b))) {
    const listing = listings.find((l) => l.shop === 'jumbosports');
    if (listing) shoeListings[slug] = listing;
  }

  const run: Run = {
    data: { date, sticks: stickOffers, shoes: shoeListings },
    products: imported.products,
    skips: imported.skips,
    shoes: shoeResult.shoes,
    nameOnlyShoes: shoeResult.jumboNameOnly,
    usedEan: passaModels !== null,
    pageRun,
  };
  if (write) {
    writeFileSync(OFFERS_PATH, offersFile(run.data));
    writeFileSync(STICKS_PATH, sticksFile(date, run.products));
    writeFileSync(SHOES_PATH, shoesFile(date, run.shoes));
  }
  // Exclusions and the rule per shoe model (decision log 2026-12-03).
  writeFileSync(mdPath, [report(run, rows, sticks, matches, shoeModels), '', ...shoeReportLines(shoeResult)].join('\n'));
  console.log(
    `${rows.length} hockeyregels; knoppen: ${Object.keys(stickOffers).length} sticks en ${Object.keys(shoeListings).length - run.shoes.length} schoenen; alleen bij Jumbo Sports: ${run.products.length} sticks en ${run.shoes.length} schoenen.`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
