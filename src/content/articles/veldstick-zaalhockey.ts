import { partnerText } from '@/content/partnerLinks';
import { getFieldProducts, getIndoorProducts } from '@/catalog';
import { disciplineDifferences, disciplineTable } from '../disciplineCompare';
import type { Article } from '../types';
import { ZAAL_SOURCES } from '../zaal';
import { byPrice, stickListItem } from '../catalogLinks';

const buyableIndoor = getIndoorProducts()
  .filter((p) => !p.bolNotSold)
  .sort(byPrice);
const cheapest = buyableIndoor[0];

// Computed from the hand-checked sticks only: feed values are not checked by hand.
const differences = disciplineDifferences(
  getFieldProducts(),
  getIndoorProducts(),
);

const table = disciplineTable(getFieldProducts(), getIndoorProducts());

const priceSentence = cheapest
  ? `Een zaalstick met een lage richtprijs uit onze catalogus die bij bol.com te koop is: ${stickListItem(cheapest)}. Controleer de actuele prijs en de leverbare maat bij de winkel.`
  : 'We hebben op dit moment geen zaalsticks in onze catalogus die bij bol.com te koop zijn.';

export const veldstickZaalhockey: Article = {
  slug: 'veldstick-zaalhockey',
  title: 'Kun je met een veldstick zaalhockeyen?',
  seoTitle: 'Veldstick of zaalstick: wat is het verschil?',
  intro:
    'Ja, dat kan. Het verschil tussen een veld- en zaalstick zit niet in de spelregels: volgens de FIH gelden voor beide dezelfde maximale eisen, dus een aparte zaalstick is niet verplicht. Het verschil zit in het spel: in de zaal mag je de bal niet slaan en blijft hij laag. Voor je stick betekent dat: je veldstick is een prima start, en een zaalstick is vooral iets voor wie vaker de zaal in gaat.',
  sections: [
    {
      heading: 'Wat is het verschil tussen een veld- en zaalstick?',
      level: 2,
      body: [
        'Kort gezegd: de spelregels zijn gelijk, het spel is anders, en de sticks verschillen vooral in ontwerp. Hieronder de drie punten op een rij.',
      ],
    },
    {
      heading: 'De spelregels: dezelfde eisen',
      level: 3,
      body: [
        'Ja. Voor de zaal en het veld gelden dezelfde maximale eisen: een stick moet door een ring van 51 mm passen, de kromming mag maximaal 25 mm zijn, en de stick mag niet zwaarder zijn dan 737 gram en niet langer dan 105 cm.',
        'Een zaalstick is dus geen spelregel. Of je club of competitie nog eigen afspraken heeft, kunnen wij niet voor je checken. Vraag het gewoon even bij je club of trainer.',
      ],
    },
    {
      heading: 'Het gebruik: push en flick, geen slag',
      level: 3,
      body: [
        'In de zaal sla je de bal niet: je speelt hem met een push of een flick. En de bal blijft laag. Alleen bij een schot op doel mag hij bewust omhoog. Het spel draait dus om aannemen, pushen en snelle acties in een kleine ruimte.',
        'Dat verandert niet wat je met je stick *mag*, maar wel wat je ermee *doet*. Je veldstick kan dus gewoon mee; je speelstijl past zich aan. Meer over de verschillen lees je in [zaalhockeystick kiezen](/zaalsticks).',
      ],
    },
    {
      heading: 'De sticks: wat onze catalogus laat zien',
      level: 3,
      body: differences.length
        ? [
            'We vergelijken hier alleen de sticks die we met de hand hebben gecontroleerd. De getallen worden uit onze catalogus berekend en veranderen mee als die verandert.',
            // The same numbers as a table (wave 1, 2026-11-22); the list stays as the fallback.
            ...(table
              ? [{ type: 'table' as const, columns: table.columns, rows: table.rows }]
              : [{ type: 'list' as const, items: differences }]),
            'Onze lezing: omdat de spelregels voor beide gelijk zijn, komt een verschil in de catalogus voort uit de keuzes van merken, niet uit de regels. Grays beschrijft zijn zaalsticks bijvoorbeeld met een kleinere kop voor snelle acties in een kleine ruimte (zie de bronnen onderaan).',
          ]
        : [
            'Onze lezing: omdat de spelregels voor beide gelijk zijn, is een verschil tussen sticks een keuze van het merk, niet een eis van de regels. Grays beschrijft zijn zaalsticks bijvoorbeeld met een kleinere kop voor snelle acties in een kleine ruimte (zie de bronnen onderaan).',
          ],
    },
    {
      heading: 'Prijscheck: wat kosten ze nu?',
      level: 3,
      body: [
        'Een veldstick en een zaalstick uit onze catalogus, met de prijs die partnerwinkels nu noemen. Het zijn voorbeelden en geen advies: bekijk bij de stick zelf alle winkels, de maten en wat er op voorraad is.',
        { type: 'stickPrices' },
        'De prijs is het laagste totaal inclusief verzending bij onze partnerwinkels, met de datum waarop we hem lazen. De winkel is de verkoper. ' + partnerText('Wij krijgen een vergoeding als je via een link koopt; dat verandert niets aan de volgorde of aan wat we zeggen.', 'Wij krijgen geen vergoeding als je via een link koopt.'),
      ],
    },
    {
      heading: 'Wanneer is je veldstick genoeg?',
      level: 2,
      body: [
        'Onze ervaring vertaald naar een paar vuistregels:',
        {
          type: 'list',
          items: [
            '**Je gaat voor het eerst de zaal in.** Een seizoen met je veldstick is een prima manier om te ontdekken of zaalhockey bij je past.',
            '**Je speelt maar een paar keer in de zaal.** Het zaalseizoen is kort, en een tweede stick kost dan veel voor weinig speeltijd.',
            '**Je veldstick heeft al een rustig profiel.** Met een mid bow gaan vlak pushen en aannemen vanzelfsprekend. Het verschil met een low bow lees je in [low bow of mid bow](/kennis/low-bow-vs-mid-bow).',
          ],
        },
      ],
    },
    {
      heading: 'Wanneer is een zaalstick een logische stap?',
      level: 2,
      body: [
        'Merken ontwerpen zaalsticks speciaal voor het spel binnen. [Grays](/merken/grays) geeft zijn zaalsticks bijvoorbeeld een kleinere kop, gemaakt voor snelle acties in een kleine ruimte.',
        'Zaalsticks van één merk op een rij, met de prijs per stick, zie je bij [Grays zaalsticks naast elkaar](/vergelijk/grays-zaalsticks).',
        'Speel je vaak in de zaal, of neem je het zaalspel serieus? Dan kan een zaalstick een mooie stap zijn. Het blijft een voorkeur, geen must. Wij testen sticks niet zelf, dus wat een zaalstick in jouw spel oplevert, kunnen we niet voor je meten.',
      ],
    },
    {
      heading: 'Waar let je op als je toch een zaalstick koopt?',
      level: 2,
      body: [
        'Gebruik hetzelfde lengteadvies als voor een veldstick. In de [hockeystick lengte tabel](/kennis/hockeystick-lengte-tabel) zie je per lichaamslengte welke maat een goed startpunt is. En koop voor een kind niet extra groot ‘op de groei’.',
        'Omdat je in de zaal niet slaat, telt balcontrole meestal meer dan slagkracht. Zoek je voor je dochter of zoon? Dan staat alles op een rij in [zaalstick voor kinderen](/kennis/zaalstick-voor-kinderen). Voor de zaal horen ook andere schoenen, zie [zaalhockeyschoenen of gewone indoorschoenen](/kennis/zaalhockeyschoenen-of-indoorschoenen).',
        priceSentence,
        {
          type: 'productLinks',
          links: [
            { label: 'Zaalsticks in 36,5 inch', to: { category: 'zaal', filters: { lengte: 36.5 } } },
            { label: 'Junior zaalsticks', to: { category: 'zaal', filters: { groep: 'junior' } } },
          ],
        },
      ],
    },
    {
      heading: 'Hulp bij je keuze',
      level: 2,
      body: [
        'Bij de [zaalsticks](/zaalsticks) filter je op niveau, lengte en budget voor een eerste selectie. Voor een advies over een veldstick gebruik je de [stickwijzer](/stickwijzer). Ga je na het zaalseizoen terug naar het veld? Loop dan je spullen langs met de [van zaal naar veld: checklist voor je hockeyspullen](/kennis/van-zaal-naar-veld).',
      ],
    },
  ],
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-10-11',
  updatedAt: '2026-12-24',
  sources: [
    {
      label: ZAAL_SOURCES.indoorRules.label,
      url: ZAAL_SOURCES.indoorRules.url,
    },
    { label: ZAAL_SOURCES.fieldRules.label, url: ZAAL_SOURCES.fieldRules.url },
    {
      label: ZAAL_SOURCES.graysIndoor.label,
      url: ZAAL_SOURCES.graysIndoor.url,
    },
    {
      label:
        'Productgegevens en richtprijzen: de productpagina’s op deze site, met bron per gegeven',
    },
    {
      label:
        'Redactionele uitgangspunten jouwhockeystick.nl (geen eigen testresultaten of prestatiegaranties)',
    },
  ],
  metaDescription:
    'Ja, met een veldstick kun je zaalhockeyen: de spelregels zijn gelijk, het spel en het ontwerp verschillen. Zie de tabel en wanneer een zaalstick past.',
};
