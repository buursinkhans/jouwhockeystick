import type { AttributeEntry } from './attributeFeed';
import { COLOUR_FAMILIES, type ColourFamily } from './colours';
import type { Shoe, ShoeListing } from './types';

export type ShoeAttributes = {
  colours: ColourFamily[];
  /** The highest regular price any shop gives for this model (owner, 2026-12-04); null when no shop gives one. */
  listPriceEur: number | null;
  /** Set when the shops' list prices differ more than 25%: for the report, never on the site. */
  listPriceSpread: string | null;
};

/** Colour and list price of one model, from its EANs and its listing pages (decision log 2026-12-04). */
export function shoeAttributes(
  shoe: Pick<Shoe, 'eans'>,
  listings: readonly Pick<ShoeListing, 'url'>[],
  table: Readonly<Record<string, readonly AttributeEntry[]>>,
): ShoeAttributes {
  const entries = [...shoe.eans, ...listings.map((l) => l.url)].flatMap((key) => table[key] ?? []);
  const colours = [...new Set(entries.flatMap((e) => e.colours ?? []))].sort((a, b) => COLOUR_FAMILIES.indexOf(a) - COLOUR_FAMILIES.indexOf(b));
  const byShop = new Map<string, number[]>();
  for (const e of entries) if (e.listPriceEur) byShop.set(e.shop, [...(byShop.get(e.shop) ?? []), e.listPriceEur]);
  // One price per shop: its highest regular price over the colours (a sale colour can carry a lower one).
  const perShop = [...byShop].map(([shop, prices]) => ({ shop, price: Math.max(...prices) }));
  const prices = perShop.map((p) => p.price);
  // The highest, not the median (owner, 2026-12-04): a shop that lowers its "van"-price must not move a shoe down.
  const listPriceEur = prices.length ? Math.max(...prices) : null;
  const spread = prices.length > 1 && Math.max(...prices) > Math.min(...prices) * 1.25 ? perShop.map((p) => `${p.shop} €${p.price}`).join(', ') : null;
  return { colours, listPriceEur, listPriceSpread: spread };
}
