import { describe, expect, it } from 'vitest';
import { generateMetadata } from '@/app/hockeyschoenen/merk/[merk]/page';
import { GET as llms } from '@/app/llms.txt/route';
import sitemap from '@/app/sitemap';
import { absoluteUrl } from '@/lib/site';
import { INDEXED_SHOE_BRANDS, getIndexedShoeBrands, getShoeBrands, isShoeBrandIndexed, shoeBrandPath } from './brands';

const APPROVED = ['adidas', 'asics', 'brabo', 'grays', 'mizuno', 'nike', 'osaka', 'the-indian-maharadja'];

describe('which shoe brand pages are offered to search engines (owner, 2026-12-10)', () => {
  it('is exactly the approved eight, and all of them have a page', () => {
    expect([...INDEXED_SHOE_BRANDS]).toEqual(APPROVED);
    expect(getIndexedShoeBrands().map((b) => b.slug).sort()).toEqual(APPROVED);
  });

  it('does not depend on what the feeds deliver: a brand outside the list stays out', () => {
    for (const slug of ['allsix', 'babolat', 'cruyff', 'hummel', 'kipsta', 'kuikma', 'puma', 'reece', 'yonex', 'nieuw-merk']) {
      expect(isShoeBrandIndexed({ slug }), slug).toBe(false);
    }
  });

  it('says the same in the metadata, the sitemap and llms.txt; every other brand page stays reachable', async () => {
    const urls = sitemap().map((e) => e.url);
    const text = await (await llms()).text();
    for (const brand of getShoeBrands()) {
      const url = absoluteUrl(shoeBrandPath(brand.brand));
      const indexed = APPROVED.includes(brand.slug);
      const meta = await generateMetadata({ params: Promise.resolve({ merk: brand.slug }) });
      // A title means the page exists; robots only appears on the pages kept out of Google.
      expect(meta.title, brand.slug).toBeTruthy();
      if (indexed) expect(meta.robots, brand.slug).toBeUndefined();
      else expect(meta.robots, brand.slug).toMatchObject({ index: false, follow: true });
      expect(urls.includes(url), brand.slug).toBe(indexed);
      expect(text.includes(`(${url})`), brand.slug).toBe(indexed);
    }
  });
});
