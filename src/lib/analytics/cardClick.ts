import type { AnalyticsEvent } from './events';

type ProductCardClick = Extract<AnalyticsEvent, { name: 'product_card_click' }>;

/**
 * What a card carries in its data attributes (ProductGrid, ShoeCard lists, ShoeResults) or what an advice
 * wrapper passes: only public product facts. `checked` is a string because it comes from `dataset`.
 */
export type CardData = {
  slug?: string;
  checked?: string;
  brand?: string;
  type?: string;
  role?: string;
};

/**
 * The `product_card_click` event for one click on a card, or null when the card has no product behind it.
 * One function for every list and for the advice results, so the properties cannot drift apart per page
 * (opdracht 04). Pure, so it can be tested without a browser.
 */
export function buildCardClick(input: {
  page: ProductCardClick['page'];
  filtered: boolean;
  /** 1-based place of the card in the list as shown, including the cards on earlier pages. */
  position: number;
  card: CardData;
}): ProductCardClick | null {
  const { card } = input;
  if (!card.slug) return null;
  const productType = card.type === 'schoen' ? 'schoen' : 'stick';
  return {
    name: 'product_card_click',
    page: input.page,
    position: input.position,
    checked: card.checked === 'true',
    filtered: input.filtered,
    productSlug: card.slug,
    productType,
    ...(card.brand && { brand: card.brand }),
    ...(card.role && { adviceRole: card.role }),
  };
}
