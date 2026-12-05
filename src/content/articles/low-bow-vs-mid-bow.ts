import { getFieldProducts } from '@/catalog';
import { isJuniorStick } from '@/catalog/similar';
import type { BowProfile } from '@/catalog/types';
import type { Article } from '../types';
import { byPrice, stickListItem } from '../catalogLinks';
import { ZAAL_SOURCES } from '../zaal';

const INTERSPORT_GUIDE =
  'https://intersport.nl/blogs/hockey/waar-moet-je-op-letten-bij-de-aanschaf-van-een-hockeystick';
const PASSAHOCKEY_INDOOR = 'https://www.hockeydirect.nl/zaalhockeyadvies';

function adultFieldSticksWith(bow: BowProfile): string[] {
  return getFieldProducts()
    .filter(
      (product) => product.bowProfile?.value === bow && !isJuniorStick(product),
    )
    .sort(byPrice)
    .map(stickListItem);
}

export const lowBowVsMidBow: Article = {
  slug: 'low-bow-vs-mid-bow',
  title: 'Low bow of mid bow: welke kromming past bij jou?',
  seoTitle: 'Low bow of mid bow: verschil en welke past bij jou?',
  intro:
    'Bij een mid bow zit de kromming ongeveer halverwege de stick. Rustig en voorspelbaar: fijn voor aannemen, vlak passen en pushen, en daarom een mooi startpunt voor beginners en allround spelers. Bij een low bow zit de kromming lager, dichter bij de krul. Daarmee kom je makkelijker onder de bal voor lifts, 3D-acties en aerial/scoopen, maar de aanname vraagt meer techniek. Kies dus op de acties die jij het meest maakt.',
  sections: [
    {
      heading: 'Wat is de bow van een hockeystick?',
      level: 2,
      body: [
        'De bow is de kromming van je stick. Hoe diep die mag zijn, is vastgelegd in de spelregels: maximaal 25 mm, op het veld en in de zaal.',
        'Omdat die grens voor iedereen gelijk is, zit het echte verschil tussen sticks in de **plek** van de kromming. Ligt die laag, dan kom je makkelijker onder de bal. Een rustiger profiel is juist fijn als je nog aan je basis werkt.',
        'Klik hieronder door de profielen en zie waar het diepste punt van de kromming ongeveer ligt.',
        { type: 'figure', figure: 'bow-profiles' },
      ],
    },
    {
      heading: 'Mid bow en low bow naast elkaar',
      level: 2,
      body: [
        {
          type: 'table',
          columns: ['Kenmerk', 'Mid bow', 'Low bow'],
          rows: [
            [
              'Plek van de kromming',
              'Ongeveer halverwege',
              'Lager, dichter bij de krul',
            ],
            [
              'Aannemen en vlak passen',
              'Meestal voorspelbaar',
              'Vraagt meer techniek',
            ],
            [
              'Liften, 3D en aerial/scoopen',
              'Kan, maar lastiger',
              'Makkelijker onder de bal',
            ],
            [
              'Een logische keuze voor',
              'Beginners en allround spelers',
              'Spelers die de basis beheersen',
            ],
          ],
        },
        'Zie dit als hulpje, niet als wet. Ook carbon, gewicht en balans bepalen hoe een stick in je handen ligt.',
      ],
    },
    {
      heading: 'Wanneer past een mid bow?',
      level: 2,
      body: [
        {
          type: 'list',
          items: [
            'Je begint net, of je werkt nog aan je basistechniek.',
            'Je speelt veel vlakke passes en wilt een aanname waar je op kunt bouwen.',
            'Je speelt overal een beetje en maakt af en toe een lift of 3D-actie.',
          ],
        },
        {
          type: 'productLinks',
          links: [
            { label: 'Veldsticks met mid bow', to: { category: 'veld', filters: { bow: 'midbow' } } },
          ],
        },
      ],
    },
    {
      heading: 'Wanneer past een low bow?',
      level: 2,
      body: [
        {
          type: 'list',
          items: [
            'Je beheerst de basis en wilt vaker liften of aerial/scoopen.',
            'Je maakt veel 3D-acties of dribbelt graag met de bal van de grond.',
            'Je hebt al met een rustiger profiel gespeeld en weet wat je mist.',
          ],
        },
        'Een **extreme low bow** gaat nog een stapje verder. Echt iets voor specialisten, bijvoorbeeld voor de sleeppush. Als eerste stick raden we hem niet aan.',
        {
          type: 'productLinks',
          links: [
            { label: 'Veldsticks met low bow', to: { category: 'veld', filters: { bow: 'lowbow' } } },
            { label: 'Veldsticks met extreme low bow', to: { category: 'veld', filters: { bow: 'extreme_lowbow' } } },
          ],
        },
      ],
    },
    {
      heading: 'En pro bow, dynabow of standaard?',
      level: 3,
      body: [
        'Elk merk geeft zijn profielen een eigen naam, en dat maakt het soms verwarrend. Een standaardprofiel, zoals de Ultrabow van [Grays](/merken#merk-grays), is nog rustiger dan een mid bow. Pro bow en dynabow zitten tussen mid en low bow in. Kijk dus niet alleen naar het woord op de stick, maar ook naar de omschrijving van dat ene model.',
        {
          type: 'productLinks',
          links: [
            { label: 'Veldsticks met pro bow', to: { category: 'veld', filters: { bow: 'probow' } } },
            { label: 'Veldsticks met dynabow', to: { category: 'veld', filters: { bow: 'dynabow' } } },
            { label: 'Veldsticks met Ultrabow of standaardprofiel', to: { category: 'veld', filters: { bow: 'ultrabow' } } },
          ],
        },
      ],
    },
    {
      heading: 'Overstappen van mid bow naar low bow',
      level: 2,
      body: [
        'Verander niet alles in één keer. Wie van een soepele mid bow meteen naar een stijve extreme low bow springt, merkt tien verschillen tegelijk en weet daarna niet wat er nou beviel. Een low bow met ongeveer hetzelfde carbonpercentage is een rustigere volgende stap.',
      ],
    },
    {
      heading: 'Mid bow sticks in onze catalogus',
      level: 2,
      body: [
        'Veldsticks voor volwassenen, op volgorde van richtprijs:',
        { type: 'list', items: adultFieldSticksWith('midbow') },
      ],
    },
    {
      heading: 'Low bow sticks in onze catalogus',
      level: 2,
      body: [
        'Veldsticks voor volwassenen, op volgorde van richtprijs:',
        { type: 'list', items: adultFieldSticksWith('lowbow') },
        'Wil je zien hoe één merk een reeks met low bow opbouwt? Bekijk de [Grays JB-serie naast elkaar](/vergelijk/grays-jb-serie), met de verschillen in carbon, niveau en prijs.',
        'Twijfel je nog? De [stickwijzer](/stickwijzer) vraagt naar je spelacties en ervaring en laat zien welk profiel bij je past, met de redenen erbij. Hoe je in drie stappen kiest, lees je in [welke hockeystick kopen?](/kennis/hoe-kies-je-de-juiste-hockeystick)',
      ],
    },
  ],
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-10-08',
  updatedAt: '2026-12-05',
  sources: [
    { label: ZAAL_SOURCES.fieldRules.label, url: ZAAL_SOURCES.fieldRules.url },
    { label: 'PassaHockey: Zaalhockeyadvies', url: PASSAHOCKEY_INDOOR },
    {
      label:
        'Intersport: Waar moet je op letten bij de aanschaf van een hockeystick',
      url: INTERSPORT_GUIDE,
    },
    {
      label:
        'Redactionele uitgangspunten jouwhockeystick.nl (geen eigen testresultaten of prestatiegaranties)',
    },
  ],
  metaDescription:
    'Mid bow: kromming halverwege, rustig voor aannemen en pushen. Low bow: kromming lager, makkelijker voor lifts, maar de aanname vraagt meer techniek.',
};
