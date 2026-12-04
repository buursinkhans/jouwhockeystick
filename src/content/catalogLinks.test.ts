import { describe, expect, it } from 'vitest';
import { getFieldProducts } from '@/catalog';
import { productPath } from '@/catalog/paths';
import { stickListItem } from './catalogLinks';

describe('stickListItem', () => {
  it('writes a closed link to the product page, followed by price and lengths', () => {
    const product = getFieldProducts()[0]!;
    expect(stickListItem(product)).toContain(`[${product.name}](${productPath(product)}): richtprijs €`);
  });
});
