/**
 * Jumbo Sports product feed (Daisycon, XML; read-only), decision log 2026-12-01.
 * One feed row per variant, with price, stock, an EAN and an article number ("sku",
 * "3453367183_0003"), but without a length or shoe size. Those are on the shop's product page
 * (allowed by robots.txt, approved by the owner on 2026-12-01), which names for every article
 * number the length or size. Rows of one product page are joined into one model here. A variant
 * whose page does not say its length stays without one: never guessed from the description.
 * The shop files all hockey products in one category, so the title and the start of the
 * description say what a product is. Old prices and discounts in the feed are never read.
 * Pure functions; downloading and reporting live in scripts/jumbo-feed.ts.
 */
import { isJumboProductPage } from '@/lib/retailers';
import { euShoeSize } from './dakaFeed';
import { lengthInches } from './hockeyCityFeed';
import type { JumboStickMatch } from './offers/index';
import type { FeedStickModel, PlutoStickModel, StickMatch } from './plutosportFeed';
import { bySize, modelExclusion, shoeRule, type ShoeModel } from './shoeFeed';
import { ADULT_MIN_LENGTH_INCH } from './similar';

export type JumboRow = {
  /** Product page without query, e.g. https://www.jumbosports.com/grays-db-4-3453367183 */
  url: string;
  /** The shop's article number of this variant; the product page uses the same number. */
  sku: string;
  title: string;
  brand: string;
  ean?: string;
  priceEur: number;
  /** In stock according to the feed: its flag is true and the count is not zero. */
  inStock: boolean;
  shippingEur?: number;
  description: string;
  imageUrl?: string;
};

const HOCKEY_CATEGORY = /hockey en lacrosse/i;

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name: string) => ENTITIES[name] ?? '');

const field = (block: string, tag: string) =>
  decode((block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1] ?? '').trim());

/** The product page behind a feed link: the `dl` path without its query, and only a real product page counts. */
export function jumboPageUrl(link: string): string | null {
  try {
    const path = new URL(link).searchParams.get('dl')?.split('?')[0];
    if (!path) return null;
    const page = new URL(`https://www.jumbosports.com/${path}`);
    return isJumboProductPage(page) ? page.toString() : null;
  } catch {
    return null;
  }
}

/** The default product photo of a row, else the first one. */
function imageOf(block: string): string | undefined {
  const images = [...block.matchAll(/<image>([\s\S]*?)<\/image>/g)].map((match) => match[1] as string);
  const chosen = images.find((image) => field(image, 'tag') === 'default') ?? images[0];
  const location = chosen ? field(chosen, 'location') : '';
  return /^https:\/\//.test(location) ? location : undefined;
}

/** The Daisycon feed of Jumbo Sports (programme 3672, media 441384): public, no secret (decision log 2026-12-01). */
export const JUMBO_FEED_URL =
  'https://daisycon.io/datafeed/?media_id=441384&standard_id=1&language_code=nl&locale_id=1&type=xml&program_id=3672&html_transform=none&rawdata=false&encoding=utf8&general=false';

/** Spellings that differ from the catalog's. */
const BRAND_SPELLING: Readonly<Record<string, string>> = { naked: 'Naked' };

/** The hockey rows of the feed with a price and a product page; golf and other sports are left out. */
export function parseJumboFeed(xml: string): JumboRow[] {
  const rows: JumboRow[] = [];
  for (const match of xml.matchAll(/<product_info>([\s\S]*?)<\/product_info>/g)) {
    const block = match[1] as string;
    if (!HOCKEY_CATEGORY.test(field(block, 'category_path'))) continue;
    const url = jumboPageUrl(field(block, 'link'));
    const priceEur = Number(field(block, 'price'));
    const sku = field(block, 'sku');
    if (!url || !sku || !(priceEur > 0)) continue;
    const brand = field(block, 'brand');
    const ean = field(block, 'ean');
    const amount = field(block, 'in_stock_amount');
    const shipping = field(block, 'price_shipping');
    const image = imageOf(block);
    rows.push({
      url,
      sku,
      title: field(block, 'title').replace(/\s+/g, ' '),
      brand: BRAND_SPELLING[brand.toLowerCase()] ?? brand,
      ...(/^\d{8,14}$/.test(ean) && { ean }),
      priceEur,
      inStock: field(block, 'in_stock') === 'true' && (amount === '' || Number(amount) > 0),
      ...(shipping !== '' && Number.isFinite(Number(shipping)) && { shippingEur: Number(shipping) }),
      description: field(block, 'description'),
      ...(image && { imageUrl: image }),
    });
  }
  return rows;
}

// ---------------------------------------------------------------------------
// The product page

export type JumboVariant = { lengthInches?: number; shoeSize?: string };

const LENGTH_ATTRIBUTE = 'dimensions_length_hockeysticks';
const SHOE_SIZE_ATTRIBUTE = 'dimensions_size_shoes';

/** The JSON object that starts at `from`, found by counting braces outside strings. */
function jsonObjectAt(text: string, from: number): string | null {
  let depth = 0;
  let inString = false;
  for (let i = from; i < text.length; i++) {
    const char = text[i];
    if (inString) {
      if (char === '\\') i++;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth++;
    else if (char === '}') {
      depth--;
      if (depth === 0) return text.slice(from, i + 1);
    }
  }
  return null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * The length or shoe size per article number, from the product configuration in the page
 * (`initConfigurableOptions('<id>', {…})`: `sku` gives the article number per variant id, and
 * `attributes` gives per length or size the variant ids). Null when the page holds no readable
 * configuration, for example a product with one variant.
 */
export function parseJumboPage(html: string): ReadonlyMap<string, JumboVariant> | null {
  for (const call of html.matchAll(/initConfigurableOptions\(\s*'\d+'\s*,\s*\{/g)) {
    const json = jsonObjectAt(html, call.index + call[0].length - 1);
    if (!json) continue;
    let config: unknown;
    try {
      config = JSON.parse(json);
    } catch {
      continue;
    }
    if (!isRecord(config) || !isRecord(config.sku) || !isRecord(config.attributes)) continue;
    const skus = config.sku;
    const variants = new Map<string, JumboVariant>();
    for (const attribute of Object.values(config.attributes)) {
      if (!isRecord(attribute) || !Array.isArray(attribute.options)) continue;
      const code = attribute.code;
      if (code !== LENGTH_ATTRIBUTE && code !== SHOE_SIZE_ATTRIBUTE) continue;
      for (const option of attribute.options) {
        if (!isRecord(option) || typeof option.label !== 'string' || !Array.isArray(option.products)) continue;
        const length = code === LENGTH_ATTRIBUTE ? lengthInches(option.label) : null;
        const size = code === SHOE_SIZE_ATTRIBUTE ? euShoeSize(option.label) : null;
        if (length === null && size === null) continue;
        for (const id of option.products) {
          const sku = skus[String(id)];
          if (typeof sku !== 'string') continue;
          variants.set(sku, { ...variants.get(sku), ...(length !== null && { lengthInches: length }), ...(size !== null && { shoeSize: size }) });
        }
      }
    }
    return variants.size ? variants : null;
  }
  return null;
}

/** Variants per product page, as read by the script. */
export type JumboPages = ReadonlyMap<string, ReadonlyMap<string, JumboVariant>>;

// ---------------------------------------------------------------------------
// Recognising sticks and shoes (calibrated on the feed of 2026-12-01)

/** Words in a title that make it something else than a player stick (bags, grips, clothing, keeper gear, toys). */
const NOT_A_PLAYER_STICK =
  /\b(keeper|goalie|gk|mini|pen|sleutelhanger|replica|stickbag|bag|backpack|rugzak|tas|grip|overgrip|ball|bal|tape|cover|handschoen|glove|sock|socks|sok|sokken|shirt|tee|top|short|shorts|skort|hoodie|hooded|pants|tights|jacket|cap|guard|mouthguard|sticker|stickers|pods)\b/i;
/** PROTOUCH makes stickers for on the stick, no sticks (owner, 2026-12-01). */
const NOT_A_STICK_BRAND = /^protouch$/i;
const NOT_A_SHOE = /\b(sock|socks|sok|sokken|veter|veters|schoenverfrisser|verfrisser|slipper|slippers|tas|bag)\b/i;
const INDOOR_STICK = /zaalhockeystick|zaalstick|indoor ?hockeystick/i;
const JUNIOR_WORD = /\b(jr|junior|kids|kinder|kinderen|gs)\b/i;

/** The rows of one page as one product, in feed order. */
export function groupByPage(rows: readonly JumboRow[]): JumboRow[][] {
  const pages = new Map<string, JumboRow[]>();
  for (const row of rows) pages.set(row.url, [...(pages.get(row.url) ?? []), row]);
  return [...pages.values()];
}

/** A player stick: the description opens with "hockeystick" or "zaalstick", and the title names nothing else. */
export function isJumboStick(rows: readonly JumboRow[]): boolean {
  const first = rows[0];
  if (!first || NOT_A_PLAYER_STICK.test(first.title) || NOT_A_STICK_BRAND.test(first.brand)) return false;
  return /hockeystick|zaalstick/i.test(first.description.slice(0, 200));
}

/** A hockey shoe: the description opens with a hockey-shoe word and the product has size variants. */
export function isJumboShoe(rows: readonly JumboRow[]): boolean {
  const first = rows[0];
  if (!first || NOT_A_SHOE.test(first.title) || !rows.some((row) => row.sku.includes('_'))) return false;
  // Since 2026-12-03 also the shoe of another indoor or court sport (owner): volleybal, handbal, badminton, squash, zaalvoetbal.
  return /(hockey|zaal|indoor|veld|volleybal|handbal|badminton|squash|zaalvoetbal|futsal|court)\s*schoen/i.test(first.description.slice(0, 300));
}

/** Pages whose lengths or sizes are worth reading: sticks and shoes with variants. */
export const pagesToRead = (rows: readonly JumboRow[]): string[] =>
  groupByPage(rows)
    .filter((page) => (isJumboStick(page) || isJumboShoe(page)) && page.some((row) => row.sku.includes('_')))
    .map((page) => (page[0] as JumboRow).url);

// ---------------------------------------------------------------------------
// Sticks

export type JumboStickModel = FeedStickModel & {
  imageUrl?: string;
  /** Lengths in inches in stock, from the product page; empty when the page does not say. */
  lengths: number[];
  /** The feed's description of the page; the import reads a carbon percentage from it. */
  description: string;
};

export function jumboSticks(rows: readonly JumboRow[], pages: JumboPages): JumboStickModel[] {
  return groupByPage(rows)
    .filter(isJumboStick)
    .map((page) => {
      const first = page[0] as JumboRow;
      const variants = pages.get(first.url);
      const inStock = page.filter((row) => row.inStock);
      const image = page.find((row) => row.imageUrl)?.imageUrl;
      const lengths = [...new Set(inStock.flatMap((row) => variants?.get(row.sku)?.lengthInches ?? []))].sort((a, b) => a - b);
      return {
        key: first.url,
        name: first.title,
        brand: first.brand,
        modelText: '',
        specText: '',
        url: first.url,
        discipline: /\b(indoor|zaal)\b/i.test(first.title) || INDOOR_STICK.test(first.description.slice(0, 200)) ? 'zaal' : 'veld',
        junior: JUNIOR_WORD.test(first.title) || (lengths.length > 0 && lengths.every((length) => length <= 32)),
        eans: [...new Set(page.flatMap((row) => (row.ean ? [row.ean] : [])))],
        inStock: inStock.length > 0,
        inStockPriceMin: inStock.length ? Math.min(...inStock.map((row) => row.priceEur)) : null,
        priceMin: Math.min(...page.map((row) => row.priceEur)),
        lengths,
        description: first.description,
        ...(image && { imageUrl: image }),
      };
    });
}

/**
 * The shop's descriptions are marketing texts that name the model's carbon share with a word in
 * between ("70% Toray carbon", "70% raw carbon") and also compare ("meer stijfheid dan een 50% carbon
 * stick", "puur 100% carbon sticks"). The carbon reader only sees "70% carbon", so it would take the
 * comparison for the stick's own figure. Writing "70% Toray carbon" as "70% carbon" makes both visible:
 * the reader finds two different figures and then says nothing, which is better than a wrong one.
 */
export const plainCarbon = (text: string) => text.replace(/(\d{1,3})\s*%\s*(?:[\p{L}-]+\s+){1,2}carbon\b/giu, '$1% carbon');

/** A Jumbo Sports stick in the shape of the shared feed import (src/catalog/plutosportImport.ts). */
export function jumboImportModel(model: JumboStickModel): PlutoStickModel {
  const sizes = model.lengths.map(String);
  return {
    key: model.key,
    name: model.name,
    brand: model.brand,
    modelText: '',
    // The import reads a stated carbon percentage from the spec text and the description.
    specText: model.name,
    url: model.url,
    awDeepLink: '',
    discipline: model.discipline,
    junior: model.junior,
    eans: model.eans,
    sizes,
    sizesInStock: sizes,
    priceMin: model.inStockPriceMin ?? model.priceMin,
    priceMax: model.inStockPriceMin ?? model.priceMin,
    inStockPriceMin: model.inStockPriceMin,
    inStock: model.inStock,
    categories: [],
    ...(model.imageUrl && { imageUrl: model.imageUrl }),
    description: plainCarbon(model.description),
  };
}

/**
 * The sticks that get a Jumbo Sports button: confirmed by hand first, then the 'zeker' matches
 * (same EAN, or the same brand, model, bow and year); only pages with stock. A confirmed slug
 * whose page is gone or sold out gets nothing, also not a match. 'twijfel' never gets a button.
 * Jumbo Sports sells junior and senior lengths on one page without saying so, so our junior and
 * senior sticks both link to it on a shared EAN (owner, 2026-12-01); when our side differs from the
 * page's, only the lengths of our side are kept (below 36,5 inch is junior, as in
 * src/catalog/similar.ts), and a stick with none of its lengths in stock gets no button.
 */
export function jumboStickMatches(
  matches: readonly { slug: string; match: StickMatch<JumboStickModel>; /** Our stick is a youth stick. */ junior?: boolean }[],
  sticks: readonly JumboStickModel[],
  confirmed: Readonly<Record<string, string>>,
  /** Rejected by the owner: no button, whatever the match (jumboConfirmed.ts). */
  rejected: ReadonlySet<string> = new Set(),
): Record<string, JumboStickMatch> {
  const byUrl = new Map(sticks.map((stick) => [stick.url, stick]));
  const result: Record<string, JumboStickMatch> = {};
  const entry = (model: JumboStickModel, method: JumboStickMatch['method'], junior?: boolean): JumboStickMatch | null => {
    if (!model.inStock || model.inStockPriceMin === null) return null;
    const otherSide = junior !== undefined && junior !== model.junior && model.lengths.length > 0;
    const lengths = otherSide ? model.lengths.filter((length) => (junior ? length < ADULT_MIN_LENGTH_INCH : length >= ADULT_MIN_LENGTH_INCH)) : model.lengths;
    if (otherSide && lengths.length === 0) return null;
    return { productUrl: model.url, method, priceEur: model.inStockPriceMin, ...(lengths.length && { lengths }) };
  };
  for (const { slug, match, junior } of [...matches].sort((a, b) => a.slug.localeCompare(b.slug))) {
    if (rejected.has(slug)) continue;
    const handPicked = confirmed[slug];
    if (handPicked) {
      const model = byUrl.get(handPicked);
      const found = model && entry(model, 'handmatig', junior);
      if (found) result[slug] = found;
      continue;
    }
    if (match.level === 'zeker' && match.model) {
      const found = entry(match.model, match.method === 'ean' ? 'ean' : 'naam', match.method === 'ean' ? junior : undefined);
      if (found) result[slug] = found;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Shoes

/** Below EU 36 every size is a children's size. */
const JUNIOR_SIZE_LIMIT = 36;

/**
 * The shoe pages as models of the shared shoe import (src/catalog/shoes/feedImport.ts). Field or
 * indoor only when the title says so: a shop description is not read for that. Sizes come from
 * the product page; stock per size from the feed.
 */
export function jumboShoes(rows: readonly JumboRow[], pages: JumboPages): ShoeModel[] {
  return groupByPage(rows)
    .filter(isJumboShoe)
    .map((page) => {
      const first = page[0] as JumboRow;
      const variants = pages.get(first.url);
      const available = page.filter((row) => row.inStock);
      const sizesOf = (list: readonly JumboRow[]) => [...new Set(list.flatMap((row) => variants?.get(row.sku)?.shoeSize ?? []))].sort(bySize);
      const sizes = sizesOf(page);
      const childSizes = sizes.length > 0 && sizes.every((size) => parseInt(size, 10) < JUNIOR_SIZE_LIMIT);
      const prices = (available.length ? available : page).map((row) => row.priceEur);
      const image = page.find((row) => row.imageUrl)?.imageUrl;
      return {
        shop: 'JumboSports' as const,
        url: first.url,
        name: first.title,
        brand: first.brand,
        // Field or indoor only from the name: "indoor", "zaal", "court" or "futsal" (decision log 2026-12-03).
        discipline: shoeRule([], first.title).discipline,
        junior: JUNIOR_WORD.test(first.title) || childSizes,
        sizes,
        sizesInStock: sizesOf(available),
        ...(image && { imageUrl: image }),
        eans: [...new Set(page.flatMap((row) => (row.ean ? [row.ean] : [])))].sort(),
        priceMin: Math.min(...prices),
        priceMax: Math.max(...prices),
        inStock: available.length > 0,
        categories: [],
        ...(modelExclusion(first.title, [], page.flatMap((row) => (row.ean ? [row.ean] : []))) && {
          excluded: modelExclusion(first.title, [], page.flatMap((row) => (row.ean ? [row.ean] : [])))!,
        }),
      };
    });
}
