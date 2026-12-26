import { partnerText } from '@/content/partnerLinks';
import type { ComparePageData } from '@/catalog/comparePage';
import { nlDate } from '../lib/dates';

/**
 * The text of /prijsvergelijker ("Zo vergelijken we hockeysticks", decision log 2026-12-01, phase 2), as the
 * owner wrote it, with the fields filled from data (ComparePageData, never typed in). Only where the
 * text and what the site really does differ is it changed; each change is marked below with "Changed:"
 * and listed in the decision log. Content lives here, not in the page component.
 */
export const VERGELIJKEN = {
  path: '/prijsvergelijker',
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-12-01',
  /** The title leads with the question; the site suffix is added by pageMetadata (and dropped when the title would be too long). */
  metaTitle: 'Hockeystick Prijzen Vergelijken bij Partnerwinkels',
  h1: 'Hockeystick prijsvergelijker',
  breadcrumb: 'Zo vergelijken we',
} as const;

/** "bol.com, Daka en Jumbo Sports" */
export function listNames(names: readonly string[]): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} en ${names[names.length - 1]}`;
}

export const vergelijkenMetaDescription = (shopCount: number) =>
  `Bekijk in één overzicht wat jouw favoriete hockeystick kost. Vergelijk prijzen en verzendkosten van ${shopCount} partnerwinkels, ${partnerText('zonder invloed van vergoedingen.', 'zonder vergoeding van winkels.')}`;

/** 2026-12-01 → "01-12-2026" */
export const longDate = nlDate;

export type TextPart = string | { link: string; label: string };
export type Section = {
  id: string;
  /** A question, so the heading says what the paragraph answers. */
  heading: string;
  paragraphs?: TextPart[][];
  /** A numbered list of steps, each with a bold lead. */
  steps?: { lead: string; text: TextPart[] }[];
  list?: string[];
};

export const INTRO =
  'Eerst zoek je de stick die bij je past. Daarna laten we zien welke partnerwinkels hem hebben en wat hij daar kost, inclusief verzending. Alleen waar meerdere winkels dezelfde stick hebben valt er iets te vergelijken. Waar dat niet zo is, zeggen we dat erbij.';

/** Every section before the shop cards. */
export function sectionsBeforeShops(data: ComparePageData): Section[] {
  return [
    {
      id: 'zo-werkt-het',
      // Changed: the headings are questions (SEO: headings in question form); the words are the owner's.
      heading: 'Hoe werkt het?',
      steps: [
        {
          lead: 'Jij kiest de stick.',
          text: [' Via de ', { link: '/stickwijzer', label: 'stickwijzer' }, ' of het ', { link: '/sticks', label: 'overzicht' }, '. Het advies hangt niet af van welke winkel hem verkoopt.'],
        },
        {
          lead: 'Wij zoeken wie hem heeft.',
          // Changed: "in jouw lengte" is true where a feed names lengths; some feeds do not, and then the row says "maat kiezen bij de winkel".
          text: [` We kijken bij ${data.shopCount} partnerwinkels of precies deze stick er ligt, in jouw lengte voor zover de feed die noemt.`],
        },
        { lead: 'We zetten de prijzen naast elkaar.', text: [' Prijs plus verzending is het totaal dat we vergelijken.'] },
        {
          lead: 'Jij kiest de winkel.',
          text: [' Je gaat naar de productpagina van de winkel. Daar zie je de actuele prijs en voorraad en reken je af. Wij verkopen niets.'],
        },
      ],
    },
    {
      id: 'sorteren',
      heading: 'Waarop sorteren we?',
      paragraphs: [
        [
          // Changed: a tie is not ordered alphabetically first; the code puts the price read most recently first (sortOffers).
          'Op totaalprijs: stickprijs plus verzending. Bij gelijke totaalprijs staat de winkel waarvan we de prijs het laatst lazen bovenaan, daarna staan winkels alfabetisch. ' + partnerText('De vergoeding die een winkel ons betaalt speelt geen rol in de volgorde, de aanbeveling of de tekst. We tonen die vergoeding nergens.', 'We krijgen van geen enkele winkel een vergoeding.'),
        ],
      ],
    },
    {
      id: 'prijzen',
      heading: 'Waar komen de prijzen vandaan?',
      paragraphs: [
        [
          'Van de productfeeds van de winkels. We lezen ze wekelijks in en tonen bij elke vergelijking de datum. Een prijs die ouder is dan 14 dagen laten we weg en vervangen we door een richtprijs, die we zo noemen. Winkels passen prijzen tussendoor aan, dus de prijs bij de winkel is leidend.',
        ],
      ],
    },
    {
      id: 'verzending',
      heading: 'Hoe nemen we verzending mee?',
      paragraphs: [
        [
          'We nemen de goedkoopste standaardoptie uit de openbare voorwaarden van de winkel, met de datum waarop we die nakeken. Is de verzending niet bekend, dan staat dat erbij en rekenen we die voor de volgorde als €0. Een winkel met ledenvoordeel rekent voor ons met het gewone tarief, zodat een totaal niet te laag uitvalt.',
        ],
      ],
    },
    {
      id: 'koppelen',
      heading: 'Hoe koppelen we sticks aan elkaar?',
      paragraphs: [
        [
          // Changed: "of na handmatige controle" (hand-confirmed links exist) is added.
          'Een stick komt alleen bij een winkel te staan als we zeker weten dat het dezelfde stick is: op EAN-code, op merk, model en modeljaar, of na handmatige controle. Bij twijfel krijgt de winkel geen knop. Soms ontbreekt in een feed het modeljaar of de lengte. Dan gokken we niet, maar tonen we het als onbekend of laten we de winkel weg.',
        ],
        // Changed: one sentence added, from data: Daka's links without a model year (owner's decision 2026-11-04) are an exception to "we gokken niet".
        ...(data.yearlessLinks > 0
          ? [[`Eén uitzondering: bij Daka koppelen we ook op merk en model als het modeljaar in de feed ontbreekt en er maar één kandidaat is. Dat geldt nu voor ${data.yearlessLinks} ${data.yearlessLinks === 1 ? 'stick' : 'sticks'}.`]]
          : []),
      ],
    },
  ];
}

export const shopsHeading = (shopCount: number) => `Welke ${shopCount} partnerwinkels vergelijken we?`;

/** The sections after the shop cards. "niet" is the list of what we do not do: it names the words the claim test blocks elsewhere. */
export function sectionsAfterShops(data: ComparePageData): Section[] {
  return [
    {
      id: 'niet',
      heading: 'Wat doen we niet?',
      list: [
        'Geen "beste prijs"-claims en geen kortingsbedragen of doorgestreepte prijzen.',
        'Geen schaarste of tijdsdruk.',
        'Geen winkel hoger zetten omdat die meer betaalt.',
        'Geen betaling of bestelling via onze site.',
      ],
    },
    {
      id: 'selectie',
      heading: 'Vergelijken we de hele markt?',
      paragraphs: [
        [
          `We vergelijken ${data.shopCount} partnerwinkels, niet elke winkel in Nederland. Een stick kan elders goedkoper zijn. Bij ${data.comparable} van de ${data.total} sticks staat een vergelijking van twee of meer winkels. Bij de rest zie je één winkel of een richtprijs.`,
        ],
      ],
    },
    {
      id: 'verdienen',
      heading: partnerText('Hoe verdienen we?', 'Verdienen we hieraan?'),
      paragraphs: [
        [
          partnerText('Koop je na een klik bij een van onze partnerwinkels, dan krijgen wij een vergoeding. Jij betaalt niet meer. Zulke links zijn gemarkeerd als "Partnerlink". De winkel is de verkoper.', 'Koop je na een klik bij een winkel, dan krijgen wij daar geen vergoeding voor. De knoppen zijn gewone links naar de pagina van de winkel. De winkel is de verkoper.'),
        ],
      ],
    },
  ];
}

/** "Fout gezien?": where to report a wrong price or link. */
export function reportSection(email: string): Section {
  return {
    id: 'fout',
    heading: 'Fout gezien?',
    paragraphs: [
      [
        'Een prijs of koppeling die niet klopt: laat het ons weten via ',
        { link: '/interesse', label: 'het contactformulier' },
        ' of ',
        { link: `mailto:${email}`, label: email },
        '. We corrigeren het zo snel mogelijk.',
      ],
    ],
  };
}

export const updatedLine = (updatedOn: string) => `Laatste update: ${longDate(updatedOn)}.`;
