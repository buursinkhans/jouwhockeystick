/**
 * Colour and list price of shoe pages, read from the shop feeds (decision log 2026-12-04). The list price
 * is the shop's own regular or "van"-price: we use it only to place a model in a price segment and never
 * show it, nor a discount (EU Omnibus, CLAUDE.md). Pure functions; scripts/shoe-attributes.ts downloads
 * the feeds and writes src/catalog/shoes/attributes.ts.
 */
import { dakaPageUrl } from '../dakaFeed';
import { parseRecord } from '../passaFeed';
import { colourFamilies, type ColourFamily } from './colours';
import type { ShoeListing } from './types';

export type AttributeShop = ShoeListing['shop'];

/** One feed row: the keys it can be found under (EAN, page URL), its shop, list price and colours. */
export type AttributeRow = { keys: string[]; shop: AttributeShop; listPriceEur: number | null; colours: ColourFamily[] };

const field = (block: string, tag: string) =>
  (block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`))?.[1] ?? '').trim();

const ean = (text: string | undefined) => {
  const code = text?.trim().replace(/^0+(?=\d{13}$)/, '');
  return code && /^\d{8,14}$/.test(code) ? code : null;
};

/** The regular price: the shop's "van"-price or old price when it is at least the selling price, else the selling price. */
const listPrice = (regular: number, selling: number) => (regular >= selling && regular > 0 ? regular : selling > 0 ? selling : null);

/** TradeTracker feeds (PassaHockey, HockeyCity): "fromPrice" and "color" per row, keyed on EAN or GTIN. */
export function tradeTrackerAttributes(xml: string, shop: AttributeShop): AttributeRow[] {
  const rows: AttributeRow[] = [];
  for (const match of xml.matchAll(/<product[\s>][\s\S]*?<\/product>/g)) {
    const record = parseRecord(match[0]);
    if (!record) continue;
    const prop = (key: string) => record.properties.get(key)?.[0];
    const code = ean(prop('EAN') ?? prop('GTIN'));
    if (!code) continue;
    rows.push({ keys: [code], shop, listPriceEur: listPrice(Number(prop('fromPrice') ?? 0), record.price), colours: colourFamilies(prop('color')) });
  }
  return rows;
}

/** Daisycon feeds (Daka, Jumbo Sports): "price_old" and "color_primary" per row, keyed on EAN and, for Daka, the page. */
export function daisyconAttributes(xml: string, shop: 'daka' | 'jumbosports'): AttributeRow[] {
  const rows: AttributeRow[] = [];
  for (const match of xml.matchAll(/<product_info>([\s\S]*?)<\/product_info>/g)) {
    const block = match[1] as string;
    const code = ean(field(block, 'ean'));
    const page = shop === 'daka' ? dakaPageUrl(field(block, 'link')) : null;
    const keys = [...(code ? [code] : []), ...(page ? [page] : [])];
    if (!keys.length) continue;
    rows.push({ keys, shop, listPriceEur: listPrice(Number(field(block, 'price_old') || 0), Number(field(block, 'price') || 0)), colours: colourFamilies(field(block, 'color_primary')) });
  }
  return rows;
}

/** Per key, per shop: the list prices and colours of the rows. Compact, for the generated file. */
export type AttributeEntry = { shop: AttributeShop; listPriceEur?: number; colours?: ColourFamily[] };

/** Only the keys the shoe catalog uses (its EANs and listing pages), one entry per shop. */
export function collectAttributes(rows: readonly AttributeRow[], wanted: ReadonlySet<string>): Record<string, AttributeEntry[]> {
  const result: Record<string, AttributeEntry[]> = {};
  for (const row of rows) {
    for (const key of row.keys) {
      if (!wanted.has(key)) continue;
      const entries = (result[key] ??= []);
      const entry = entries.find((e) => e.shop === row.shop) ?? entries[entries.push({ shop: row.shop }) - 1]!;
      if (row.listPriceEur !== null) entry.listPriceEur = Math.max(entry.listPriceEur ?? 0, row.listPriceEur);
      if (row.colours.length) entry.colours = [...new Set([...(entry.colours ?? []), ...row.colours])];
    }
  }
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
}
