/**
 * Main colours of a shoe, from the colour text a shop puts in its feed ("Wit/Oranje", "Core Black",
 * "Blauw/Wit"). Only for the colour filter on the shoe pages (decision log 2026-12-04); a colour we do
 * not recognise is left out, never guessed.
 */
export const COLOUR_FAMILIES = ['wit', 'zwart', 'grijs', 'blauw', 'groen', 'geel', 'oranje', 'rood', 'roze', 'paars', 'bruin', 'multicolor'] as const;
export type ColourFamily = (typeof COLOUR_FAMILIES)[number];

const WORDS: Record<string, ColourFamily> = {
  wit: 'wit', white: 'wit', ivory: 'wit', ecru: 'wit', offwhite: 'wit', cream: 'wit', creme: 'wit',
  zwart: 'zwart', black: 'zwart', schwarz: 'zwart',
  grijs: 'grijs', grey: 'grijs', gray: 'grijs', zilver: 'grijs', silver: 'grijs', antraciet: 'grijs', anthracite: 'grijs', charcoal: 'grijs',
  blauw: 'blauw', blue: 'blauw', navy: 'blauw', marine: 'blauw', kobalt: 'blauw', cobalt: 'blauw', royal: 'blauw', turquoise: 'blauw', turkoois: 'blauw', aqua: 'blauw', teal: 'blauw',
  groen: 'groen', green: 'groen', lime: 'groen', mint: 'groen', olijf: 'groen', olive: 'groen',
  geel: 'geel', yellow: 'geel', goud: 'geel', gold: 'geel',
  oranje: 'oranje', orange: 'oranje', coral: 'oranje', koraal: 'oranje',
  rood: 'rood', red: 'rood', bordeaux: 'rood', burgundy: 'rood',
  roze: 'roze', pink: 'roze', fuchsia: 'roze', magenta: 'roze', rose: 'roze',
  paars: 'paars', purple: 'paars', lila: 'paars', lilac: 'paars', violet: 'paars',
  bruin: 'bruin', brown: 'bruin', beige: 'bruin', camel: 'bruin',
  multicolor: 'multicolor', multicolour: 'multicolor', multi: 'multicolor',
};

/** "Wit/Oranje" → ['wit', 'oranje']; unknown words are dropped. */
export function colourFamilies(text: string | undefined): ColourFamily[] {
  if (!text) return [];
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean);
  return [...new Set(words.flatMap((w) => (WORDS[w] ? [WORDS[w]] : [])))].sort(
    (a, b) => COLOUR_FAMILIES.indexOf(a) - COLOUR_FAMILIES.indexOf(b),
  );
}

export const COLOUR_LABEL: Record<ColourFamily, string> = {
  wit: 'Wit', zwart: 'Zwart', grijs: 'Grijs', blauw: 'Blauw', groen: 'Groen', geel: 'Geel', oranje: 'Oranje',
  rood: 'Rood', roze: 'Roze', paars: 'Paars', bruin: 'Bruin', multicolor: 'Meerkleurig',
};
