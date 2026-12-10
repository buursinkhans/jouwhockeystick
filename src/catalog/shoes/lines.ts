import type { Shoe, ShoeListing } from './types';

/**
 * Model lines (decision log 2026-12-03, "hockeyschoenen als merkladder"): the versions of one shoe model
 * (heren, dames, junior, colours, editions, closures) shown together. Display only: shops are still
 * linked on EAN alone, and a line never moves a price or a claim from one version to another.
 * Successors and other generations stay separate lines ("Gel-Peake 3" is not "Gel-Peake").
 */

const GENDER: Record<string, 'Heren' | 'Dames'> = {
  heren: 'Heren', men: 'Heren', mens: 'Heren', man: 'Heren',
  dames: 'Dames', women: 'Dames', womens: 'Dames', vrouwen: 'Dames', wmns: 'Dames',
};
const AGE = new Set(['junior', 'jr', 'kids', 'kid', 'kinder', 'kinderen', 'kind', 'gs', 'ps', 'youth', 'jongens', 'meisjes']);
/** Words that say nothing about the model: adult size, unisex, shop words. */
const NEUTRAL = new Set(['senior', 'sr', 'unisex', 'hockey', 'shoe', 'shoes', 'hockeyschoenen', 'hockeyschoen', 'hockeyshoes', 'schoenen', 'schoen', 'indoorschoenen', 'zaalhockeyschoenen',
  // Shop words of other indoor sports in Decathlon's and Plutosport's names (2026-12-04).
  'volleybalschoenen', 'handbalschoenen', 'badmintonschoenen', 'basketbalschoenen', 'squashschoenen', 'zaalvoetbalschoenen', 'zaalschoenen',
  'indoorsportschoenen', 'zaalsportschoenen', 'sportschoenen', 'voor', 'volwassenen', 'uniseks', 'en', 'met', 'veters', 'vetersluiting', 'lage', 'hoge',
]);
const COLOURS = new Set([
  'zwart', 'wit', 'blauw', 'rood', 'roze', 'geel', 'groen', 'oranje', 'paars', 'grijs', 'zilver', 'goud', 'bruin', 'beige', 'lichtblauw', 'donkerblauw',
  'black', 'white', 'blue', 'red', 'pink', 'yellow', 'green', 'orange', 'purple', 'grey', 'gray', 'silver', 'gold', 'brown', 'navy', 'teal', 'lime',
  'coral', 'mint', 'turquoise', 'fuchsia', 'neon', 'multicolor', 'multicolour', 'multi', 'core', 'cloud', 'midnight', 'raspberry', 'aqua',
  'marineblauw', 'neongeel', 'neongroen', 'neonpaars', 'neonroze', 'koraalroze', 'koraal', 'fluo', 'fluogeel', 'antraciet', 'lavendel', 'grijsbeige', 'korenblauw', 'zilvergrijs',
  // Words shops put in front of a colour ("Fluorescent-Lime", "Transformative Teal"; SEO check 2026-12-10).
  'fluorescent', 'transformative',
]);
/** A colour, also two joined by a hyphen ("White-Raspberry"). "Gel-Peake" is not one: every part must be a colour. */
const isColour = (word: string) => word.split('-').every((part) => COLOURS.has(part));
/** Editions and closures that are the same model (owner, 2026-12-03). */
const EDITION_AND_CLOSURE = new Set(['limited', 'edition', 'velcro', 'klittenband', 'hook', 'loop', 'strap']);

type Token = { raw: string; word: string };

const tokens = (text: string): Token[] =>
  text
    // "Ff4" and "FF 4" are the same generation.
    .replace(/\bff\s?(\d)\b/gi, 'FF $1')
    .split(/[\s/–—-]*[\s/–—]+[\s/–—-]*/)
    .filter(Boolean)
    // "+Slide" and "+ Slide" are the same word.
    .map((raw) => ({ raw: raw.replace(/^\+/, ''), word: raw.toLowerCase().replace(/[^a-z0-9.-]/g, '') }))
    .filter((t) => t.word.length > 0);

/** What a model name says beyond the line: gender, age, colour, edition, closure. */
type Parts = { core: Token[]; gender: 'Heren' | 'Dames' | null; junior: boolean };

function parts(model: string): Parts {
  const core: Token[] = [];
  let gender: Parts['gender'] = null;
  let junior = false;
  for (const t of tokens(model)) {
    if (GENDER[t.word]) gender = GENDER[t.word] ?? gender;
    else if (AGE.has(t.word)) junior = true;
    else if (isColour(t.word) || EDITION_AND_CLOSURE.has(t.word) || NEUTRAL.has(t.word)) continue;
    else core.push(t);
  }
  return { core, gender, junior };
}

/** The line a shoe belongs to: brand plus the model words without gender, age, colour, edition and closure. */
export function lineKey(shoe: Pick<Shoe, 'brand' | 'model'>): string {
  return `${shoe.brand.toLowerCase()}|${parts(shoe.model).core.map((t) => t.word).join(' ')}`;
}

export type ShoeLineVersion = { label: 'Heren' | 'Dames' | 'Junior' | 'Algemeen'; slugs: string[] };

export type ShoeLine = {
  key: string;
  brand: string;
  /** The model name without gender, age, colour, edition and closure ("Fabela Rise"). */
  name: string;
  versions: ShoeLineVersion[];
  slugs: string[];
  /** Lowest and highest shop price over all versions and shops; null without a listing. */
  priceMinEur: number | null;
  priceMaxEur: number | null;
  shops: ShoeListing['shop'][];
  /** Field or indoor of the versions that say so; two different answers make it unknown. */
  category: 'veld' | 'zaal' | 'onbekend';
  categoryConflict: boolean;
};

export type ShoeLinesResult = {
  lines: ShoeLine[];
  /** Lines one version-number apart ("Gel-Peake" and "Gel-Peake 3"): kept apart, for a check by hand. */
  doubts: { keys: [string, string]; names: [string, string] }[];
  /** Lines whose versions disagree on field or indoor: unknown. */
  conflicts: string[];
};

function versionLabel(shoe: Shoe, p: Parts): ShoeLineVersion['label'] {
  if (p.junior || shoe.ageGroup === 'junior') return 'Junior';
  return p.gender ?? 'Algemeen';
}

const LABEL_ORDER: ShoeLineVersion['label'][] = ['Heren', 'Dames', 'Algemeen', 'Junior'];

/** Builds the lines from shoes and their shop listings. Pure: no catalog import. */
export function buildShoeLines(shoes: readonly Shoe[], listingsOf: (slug: string) => readonly ShoeListing[]): ShoeLinesResult {
  const byKey = new Map<string, Shoe[]>();
  for (const shoe of shoes) byKey.set(lineKey(shoe), [...(byKey.get(lineKey(shoe)) ?? []), shoe]);

  const conflicts: string[] = [];
  const lines: ShoeLine[] = [...byKey].map(([key, members]) => {
    const sorted = [...members].sort((a, b) => a.slug.localeCompare(b.slug));
    const versions = new Map<ShoeLineVersion['label'], string[]>();
    for (const shoe of sorted) {
      const label = versionLabel(shoe, parts(shoe.model));
      versions.set(label, [...(versions.get(label) ?? []), shoe.slug]);
    }
    const listings = sorted.flatMap((shoe) => listingsOf(shoe.slug));
    const prices = listings.map((l) => l.priceEur);
    const known = [...new Set(sorted.map((s) => s.category.value).filter((v): v is 'veld' | 'zaal' => v !== 'onbekend'))];
    const conflict = known.length > 1;
    const shortest = [...sorted].sort((a, b) => parts(a.model).core.length - parts(b.model).core.length || a.model.length - b.model.length)[0]!;
    const name = parts(shortest.model).core.map((t) => t.raw).join(' ') || shortest.model;
    if (conflict) conflicts.push(`${shortest.brand} ${name}`);
    return {
      key,
      brand: shortest.brand,
      name,
      versions: LABEL_ORDER.filter((label) => versions.has(label)).map((label) => ({ label, slugs: versions.get(label)! })),
      slugs: sorted.map((s) => s.slug),
      priceMinEur: prices.length ? Math.min(...prices) : null,
      priceMaxEur: prices.length ? Math.max(...prices) : null,
      shops: [...new Set(listings.map((l) => l.shop))].sort(),
      category: conflict ? 'onbekend' : (known[0] ?? 'onbekend'),
      categoryConflict: conflict,
    };
  });

  // Doubt: two lines whose words differ by one number only (a generation), kept apart.
  const doubts: ShoeLinesResult['doubts'] = [];
  const withoutNumbers = (key: string) => key.split(' ').filter((w) => !/^\d+(\.\d+)?$/.test(w)).join(' ');
  const sortedLines = [...lines].sort((a, b) => a.key.localeCompare(b.key));
  for (const [i, a] of sortedLines.entries()) {
    for (const b of sortedLines.slice(i + 1)) {
      if (a.key !== b.key && withoutNumbers(a.key) === withoutNumbers(b.key)) {
        doubts.push({ keys: [a.key, b.key], names: [`${a.brand} ${a.name}`, `${b.brand} ${b.name}`] });
      }
    }
  }

  return { lines: lines.sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name)), doubts, conflicts: conflicts.sort() };
}
