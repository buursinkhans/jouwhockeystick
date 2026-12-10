import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getShoes } from '@/catalog/shoes';
import { getShoeOffers } from '@/catalog/shoes/offers';
import type { Shoe } from '@/catalog/shoes/types';
import { RETAILERS } from '@/lib/retailers';
import { ShoeOfferSummary, ShoeWhereToBuy } from './ShoeWhereToBuy';

// A shoe is linked between shops on EAN alone, so one shop never shows that no other shop sells it.
const shoes = getShoes({ includeImported: true });
const withOffers = (test: (count: number) => boolean) => shoes.find((s) => test(getShoeOffers(s).length));
const text = (html: string) => html.replaceAll('<!-- -->', '');
const block = (shoe: Shoe) => text(renderToStaticMarkup(createElement(ShoeWhereToBuy, { shoe })));
const card = (shoe: Shoe) => text(renderToStaticMarkup(createElement(ShoeOfferSummary, { shoe })));

describe('shop text of a shoe (owner, 2026-12-10)', () => {
  it('with one shop: the page and the card say where this version was found, not that only that shop has it', () => {
    const shoe = withOffers((n) => n === 1)!;
    const shop = RETAILERS[getShoeOffers(shoe)[0]!.retailer].label;
    for (const html of [block(shoe), card(shoe)]) {
      expect(html).toContain(`Deze uitvoering gevonden bij ${shop}`);
      expect(html).not.toContain('Alleen bij');
    }
  });

  it('with more shops: no such sentence and no claim', () => {
    const shoe = withOffers((n) => n > 1)!;
    for (const html of [block(shoe), card(shoe)]) {
      expect(html).not.toContain('Deze uitvoering gevonden bij');
      expect(html).not.toContain('Alleen bij');
    }
  });
});
