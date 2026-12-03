import type { BrandFacts } from '@/catalog/shoes/brands';
import type { ShoeCategory } from '@/catalog/shoes/types';
import { SEGMENT_LIMITS, type ShoeGroup, type ShoeSegment } from '@/catalog/shoes/segments';
import { RETAILERS } from '@/lib/retailers';
import { nlDate } from '@/lib/dates';
import { euro } from './offers';
import { listNames } from './vergelijken';

/**
 * Copy of the brand pages and brand cards of /hockeyschoenen (decision log 2026-12-04). Facts only: no
 * fit claims, no brand character, no "best". Numbers come from the catalog, never from this file.
 */
export const SHOE_BRAND_TEXT = {
  gridHeading: 'Per merk',
  gridIntro: 'Kies een merk en je ziet de modellijnen per prijssegment. Heren, dames, junior en kleuren van één model staan samen.',
  gridNone: 'Geen modellijnen met dit filter.',
  cardLink: (brand: string) => `Bekijk ${brand}`,
  checkedBadge: 'Gecontroleerd',
  categoryLabel: { veld: 'Veld', zaal: 'Zaal', onbekend: 'Veld of zaal nog niet bekend' } satisfies Record<ShoeCategory | 'onbekend', string>,
  versions: 'Versies',
  shops: (count: number) => (count === 1 ? 'Bij 1 winkel' : `Bij ${count} winkels`),
  noCurrentPrice: 'Geen actuele winkelprijs',
  segmentHeading: { instap: 'Instap', midden: 'Midden', top: 'Top' } satisfies Record<ShoeSegment, string>,
  emptySegment: 'Geen modellen in dit prijssegment.',
  unpricedHeading: 'Nog zonder prijssegment',
  groupHeading: { senior: 'Senioren', junior: 'Junioren' } satisfies Record<ShoeGroup, string>,
  noLines: 'Geen modellen met dit filter.',
  /** Two sentences under the ladder (owner, 2026-12-04). */
  explanation:
    'Het prijssegment is een indeling op basis van de winkelprijzen van de laatste weken; het zegt niets over de kwaliteit. Welke schoen goed zit, merk je pas als je hem past, met de sokken die je tijdens het hockey draagt.',
  backToAll: 'Alle hockeyschoenen',
  moreOfBrand: (brand: string) => `Meer ${brand}-schoenen`,
} as const;

/** "tot €55" · "€55 tot €85" · "vanaf €85" */
export function segmentRange(segment: ShoeSegment, group: ShoeGroup): string {
  const { midFromEur, topFromEur } = SEGMENT_LIMITS[group];
  const whole = (n: number) => `€${n}`;
  return segment === 'instap' ? `tot ${whole(midFromEur)}` : segment === 'midden' ? `${whole(midFromEur)} tot ${whole(topFromEur)}` : `vanaf ${whole(topFromEur)}`;
}

export const priceRangeText = (range: { min: number; max: number }) => (range.min === range.max ? euro(range.min) : `${euro(range.min)} tot ${euro(range.max)}`);

const shoeSize = (n: number) => String(n).replace('.', ',');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const brandPageTitle = (brand: string) => `${brand} hockeyschoenen: instap, midden en top`;
export const brandPageHeading = (brand: string) => `${brand} hockeyschoenen`;

export function brandMetaDescription(brand: string, facts: BrandFacts): string {
  return `${plural(facts.lines, 'modellijn', 'modellijnen')} van ${brand}: veld ${facts.veld}, zaal ${facts.zaal}, junior ${facts.junior}. Per prijssegment met winkelprijzen van onze partnerwinkels.`;
}

/** The intro: only counts, sizes, shops and the read date from the catalog. */
export function brandIntroText(brand: string, facts: BrandFacts): string {
  const kinds = [`${facts.veld} voor het veld`, `${facts.zaal} voor de zaal`, ...(facts.unknown ? [`${facts.unknown} waarvan veld of zaal nog niet bekend is`] : [])];
  return [
    `Van ${brand} staan ${plural(facts.lines, 'modellijn', 'modellijnen')} in onze catalogus: ${listNames(kinds)}.`,
    `${plural(facts.junior, 'lijn heeft', 'lijnen hebben')} een juniorversie.`,
    ...(facts.sizes ? [`De winkels noemen maten ${shoeSize(facts.sizes.min)} tot en met ${shoeSize(facts.sizes.max)}.`] : []),
    ...(facts.shops.length ? [`Ze staan bij ${listNames(facts.shops.map((s) => RETAILERS[s].label).sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' })))}.`] : []),
  ].join(' ');
}

export const brandUpdatedLine = (facts: BrandFacts) => (facts.updatedOn ? `Bijgewerkt op ${nlDate(facts.updatedOn)}` : null);
