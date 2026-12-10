import { describe, expect, it } from 'vitest';
import { generateMetadata } from '@/app/hockeyschoenen/merk/[merk]/page';
import { getIndexedShoeBrands, soldForOtherSportOnly } from './brands';
import { UNKNOWN, type Shoe } from './types';

const shoe = (model: string, sourceLabel?: string) => ({
  model,
  category: sourceLabel ? ({ value: 'zaal', source: 'partner-shop', sourceLabel, lastVerifiedAt: '2026-12-09' } as Shoe['category']) : UNKNOWN,
});
const meta = (merk: string) => generateMetadata({ params: Promise.resolve({ merk }) });

describe('which shoe brand pages are offered to search engines (owner, 2026-12-10)', () => {
  it('does not count a shoe that is only sold for another sport', () => {
    expect(soldForOtherSportOnly(shoe('Badmintonschoenen Shadow Team 2 Dames'))).toBe(true);
    expect(soldForOtherSportOnly(shoe('Recopa 14 IN', 'Volgens de categorie van Plutosport (Voetbal > Schoenen > Zaalvoetbalschoenen).'))).toBe(true);
    expect(soldForOtherSportOnly(shoe('Furo Court', 'Volgens PassaHockey in de productfeed.'))).toBe(false);
    expect(soldForOtherSportOnly(shoe('Powerpitch Junior'))).toBe(false);
    // A shop that calls it a hockey shoe wins over another sport in the same text.
    expect(soldForOtherSportOnly(shoe('Gel Rocket', 'Categorie hockey en volleybal.'))).toBe(false);
  });

  it('keeps the hockey brands and leaves out a brand with only badminton shoes', () => {
    const indexed = getIndexedShoeBrands().map((b) => b.slug);
    expect(indexed).toContain('osaka');
    expect(indexed).not.toContain('babolat');
  });

  it('sets noindex on exactly the pages that are left out', async () => {
    expect((await meta('osaka')).robots).toBeUndefined();
    expect((await meta('babolat')).robots).toMatchObject({ index: false, follow: true });
  });
});
