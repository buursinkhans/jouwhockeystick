import type { BrandFacts, FilterKey, Who } from '@/catalog/shoes/brands';
import { COLOUR_LABEL, type ColourFamily } from '@/catalog/shoes/colours';
import type { ShoeCategory } from '@/catalog/shoes/types';
import { SEGMENT_LIMITS, type ShoeGroup, type ShoeSegment } from '@/catalog/shoes/segments';
import { RETAILERS } from '@/lib/retailers';
import { nlDate } from '@/lib/dates';
import { euro } from './offers';
import { listNames } from './vergelijken';

/**
 * Copy of the shoe finder, the brand pages and the brand cards (decision log 2026-12-04). Facts only: no
 * fit claims, no brand character, no "best". Numbers come from the catalog, never from this file.
 */
export const SHOE_BRAND_TEXT = {
  gridHeading: 'Per merk',
  gridIntro: 'Of begin bij een merk. Heren, dames, junior en kleuren van één model staan samen.',
  cardLink: (brand: string) => `Bekijk ${brand}`,
  checkedBadge: 'Gecontroleerd',
  categoryLabel: { veld: 'Veld', zaal: 'Zaal', onbekend: 'Veld (niet bevestigd)' } satisfies Record<ShoeCategory | 'onbekend', string>,
  versions: 'Versies',
  allVersions: 'Alle uitvoeringen',
  shops: (count: number) => (count === 1 ? 'bij 1 winkel' : `bij ${count} winkels`),
  noCurrentPrice: 'Geen actuele winkelprijs',
  segmentHeading: { instap: 'Instap', midden: 'Midden', top: 'Top' } satisfies Record<ShoeSegment, string>,
  emptySegment: 'Geen modellen in dit prijssegment.',
  unpricedHeading: 'Nog zonder prijssegment',
  groupHeading: { senior: 'Heren en dames', junior: 'Junior' } satisfies Record<ShoeGroup, string>,
  /** Two sentences under the ladder (owner, 2026-12-04). */
  explanation:
    'Het prijssegment volgt de adviesprijs, de gewone prijs die de winkels noemen; staat die er niet, dan de laagste winkelprijs. Het zegt niets over de kwaliteit, en of een schoen goed zit, merk je pas als je hem past met je hockeysokken.',
  backToAll: 'Alle hockeyschoenen',
  moreOfBrand: (brand: string) => `Meer ${brand}-schoenen`,
} as const;

/** The finder (decision log 2026-12-04): five steps, each with "any" as the first option. */
export const FINDER_TEXT = {
  heading: 'Vind je hockeyschoen',
  steps: {
    wie: { title: 'Voor wie?', any: 'Iedereen' },
    type: { title: 'Veld of zaal?', any: 'Allebei' },
    budget: { title: 'Welk budget?', any: 'Elk budget' },
    kleur: { title: 'Welke kleur?', any: 'Alle kleuren' },
    merk: { title: 'Welk merk?', any: 'Alle merken' },
  } satisfies Record<FilterKey, { title: string; any: string }>,
  who: { heren: 'Heren', dames: 'Dames', junior: 'Junior' } satisfies Record<Who, string>,
  type: { veld: 'Veld', zaal: 'Zaal' },
  colour: COLOUR_LABEL satisfies Record<ColourFamily, string>,
  change: 'Wijzig',
  reset: 'Opnieuw beginnen',
  step: (done: number, total: number) => `${done} van ${total} gekozen`,
  fits: (count: number) => (count === 1 ? 'schoen past' : 'schoenen passen'),
  /** When the choice is narrow enough: a calm moment, then the fit check. */
  found: (count: number) => (count === 1 ? 'Dit is jouw schoen.' : `Dit zijn jouw ${count} schoenen.`),
  foundNext: 'Pas ze met de hockeysokken die je echt draagt.',
  fitCheck: 'Zo pas je hockeyschoenen',
  none: 'Met deze keuzes vinden we geen schoen.',
  noneHint: 'Zet een keuze terug, bijvoorbeeld de kleur of het merk.',
  /** Shown with a colour choice: not every shop names a colour. */
  colourNote: 'Niet elke winkel noemt een kleur; schoenen zonder bekende kleur staan er dan niet bij.',
  juniorBudget: 'Voor een kind is instap vaak genoeg; de maat telt meer dan het model.',
  results: (count: number) => (count === 1 ? '1 schoen' : `${count} schoenen`),
} as const;

/** "tot €75" · "€75 tot €125" · "vanaf €125" (list price). */
export function segmentRange(segment: ShoeSegment, group: ShoeGroup): string {
  const { midFromEur, topFromEur } = SEGMENT_LIMITS[group];
  const whole = (n: number) => `€${n}`;
  return segment === 'instap' ? `tot ${whole(midFromEur)}` : segment === 'midden' ? `${whole(midFromEur)} tot ${whole(topFromEur)}` : `vanaf ${whole(topFromEur)}`;
}

/** The budget option for the finder: name plus the list price range of the group asked for (junior or adults). */
export const budgetOptionLabel = (segment: ShoeSegment, group: ShoeGroup) => `${SHOE_BRAND_TEXT.segmentHeading[segment]} · ${segmentRange(segment, group)}`;

export const priceRangeText = (range: { min: number; max: number }) => (range.min === range.max ? euro(range.min) : `${euro(range.min)} tot ${euro(range.max)}`);
const whole = (range: { min: number; max: number }) => `€${Math.floor(range.min)} tot €${Math.ceil(range.max)}`;

const shoeSize = (n: number) => String(n).replace('.', ',');

export const brandPageTitle = (brand: string) => `${brand} hockeyschoenen: instap, midden en top`;
export const brandPageHeading = (brand: string) => `${brand} hockeyschoenen`;

export function brandMetaDescription(brand: string, facts: BrandFacts): string {
  return `${facts.lines} ${facts.lines === 1 ? 'model' : 'modellen'} van ${brand}: veld ${facts.veld}, zaal ${facts.zaal}, junior ${facts.junior}. Kies op voor wie, veld of zaal, budget en kleur, met winkelprijzen van onze partnerwinkels.`;
}

/** The answer under the H1 (the first 80 words): what the page shows, in one sentence. */
export const brandLead = (brand: string) =>
  `Alle ${brand}-hockeyschoenen uit onze catalogus, ingedeeld in instap, midden en top op adviesprijs, met de actuele prijs bij onze partnerwinkels.`;

/** The tiles under the H1: counts from the catalog. */
export function brandTiles(facts: BrandFacts): { value: string; label: string }[] {
  return [
    { value: String(facts.lines), label: facts.lines === 1 ? 'model' : 'modellen' },
    // Field includes the lines assumed field; the label says how many are not confirmed (owner, 2026-12-04).
    { value: String(facts.veld), label: facts.unknown ? `veld, ${facts.unknown} niet bevestigd` : 'veld' },
    { value: String(facts.zaal), label: 'zaal' },
    { value: String(facts.junior), label: 'junior' },
  ];
}

/** "€25 tot €170 · maten 28 tot en met 50 · bij Daka, … · bijgewerkt op 03-12-2026" */
export function brandMetaLine(facts: BrandFacts): string {
  const shops = facts.shops.map((s) => RETAILERS[s].label).sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' }));
  return [
    ...(facts.priceRange ? [whole(facts.priceRange)] : []),
    ...(facts.sizes ? [`maten ${shoeSize(facts.sizes.min)} tot en met ${shoeSize(facts.sizes.max)}`] : []),
    ...(shops.length ? [`bij ${listNames(shops)}`] : []),
    ...(facts.updatedOn ? [`bijgewerkt op ${nlDate(facts.updatedOn)}`] : []),
  ].join(' · ');
}
