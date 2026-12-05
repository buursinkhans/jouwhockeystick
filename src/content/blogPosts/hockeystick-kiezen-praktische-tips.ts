import { SOFT_MAX_CARBON } from '@/advice-engine/carbon';
import type { Article } from '../types';

/**
 * Kept at its original URL (stable URLs), but narrowed to common mistakes so
 * it does not compete with the main page for "welke hockeystick kopen",
 * /kennis/hoe-kies-je-de-juiste-hockeystick (since 2026-11-14).
 */
export const hockeystickKiezenPraktischeTips: Article = {
  slug: 'hockeystick-kiezen-praktische-tips',
  title: 'Zes veelgemaakte fouten bij het kiezen van een hockeystick',
  intro:
    'Iedereen die een stick koopt, trapt er weleens in: kiezen op merk of kleur, een kinderstick op de groei kopen, denken dat meer carbon altijd beter is, een low bow nemen omdat de profs die hebben, alleen op positie kiezen, of een ontbrekend gegeven lezen als "nul". Herkenbaar? Geen zorgen. Per fout lees je hieronder wat er misgaat en hoe het slimmer kan.',
  sections: [
    {
      heading: '1. Kiezen op merk of uiterlijk',
      level: 2,
      body: [
        'Die ene stick in je favoriete kleur, van het merk dat je teamgenoot ook heeft: we snappen het helemaal. Maar een merk zegt weinig over of een model bij jouw lengte, niveau en spel past. Zelfs binnen één merk verschillen sticks enorm.',
        '**Slimmer:** begin bij jezelf. Hoe lang ben je, hoeveel ervaring heb je, en wat wil je vooral kunnen: aannemen en passen, dribbelen of een flinke slag? Laat het uiterlijk pas meebeslissen als maat, gevoel en budget kloppen.',
      ],
    },
    {
      heading: '2. Een kinderstick op de groei kopen',
      level: 2,
      body: [
        'Een maat groter, dan doet je dochter of zoon er langer mee. Klinkt zuinig, maar met een te lange stick worden balcontrole en techniek een stuk lastiger. En dan is het plezier snel weg.',
        '**Slimmer:** kies de maat die nu past. Is die er niet, dan is één maatje korter prima. Per lichaamslengte zie je de juiste maat in de [hockeystick lengte tabel](/kennis/hockeystick-lengte-tabel). Meer over een eerste stick lees je in [hockeystick voor kinderen en beginners](/kennis/hockeystick-kinderen-en-beginners).',
      ],
    },
    {
      heading: '3. Denken dat meer carbon altijd beter is',
      level: 2,
      body: [
        'Meer carbon maakt een stick stijver en directer, maar ook minder vergevingsgezind als je de bal net niet goed raakt. Veel carbon is pas een voordeel als je spel erom vraagt.',
        '**Slimmer:** vraag je eerst af of je de bal fijn kunt aannemen en rustig kunt doorspelen. Voor de meeste beginners en veel gevorderde spelers voelt een gemiddeld carbonpercentage prettiger.',
        {
          type: 'productLinks',
          links: [
            { label: `Veldsticks tot ${SOFT_MAX_CARBON}% carbon`, to: { category: 'veld', filters: { carbon: 'tot-30' } } },
          ],
        },
      ],
    },
    {
      heading: '4. Een low bow kiezen omdat de profs die hebben',
      level: 2,
      body: [
        'Een lage kromming helpt bij liften en 3D-acties, maar vraagt meer techniek bij de aanname en vlakke passes. Wat bij een international past, past niet vanzelf bij jou.',
        '**Slimmer:** kies op de acties die jij het meest maakt. Het verschil lees je in [low bow of mid bow](/kennis/low-bow-vs-mid-bow).',
        {
          type: 'productLinks',
          links: [
            { label: 'Veldsticks met mid bow', to: { category: 'veld', filters: { bow: 'midbow' } } },
          ],
        },
      ],
    },
    {
      heading: '5. Alleen op positie kiezen',
      level: 2,
      body: [
        'Twee verdedigers kunnen heel verschillend spelen: de één verdeelt met korte passes, de ander jaagt de bal met lange slagen naar voren. Je positie geeft een richting, maar ervaring, speelstijl en comfort wegen minstens zo zwaar.',
        '**Slimmer:** kijk naar wat je in een wedstrijd echt doet. Daarom vraagt de [stickwijzer](/stickwijzer) naar je spelacties, en niet alleen naar je positie.',
      ],
    },
    {
      heading: '6. Een ontbrekend gegeven lezen als "nul"',
      level: 2,
      body: [
        'Niet elk merk vermeldt het carbonpercentage of het gewicht van elk model. Staat het er niet bij, dan weet je het gewoon niet. Het betekent niet dat het nul is.',
        '**Slimmer:** vraag het na bij de winkel of het merk, en vergelijk pas daarna. Bij ons zie je bij een ontbrekend gegeven altijd "niet vermeld", nooit een gok.',
      ],
    },
    {
      heading: 'Kort samengevat',
      level: 2,
      body: [
        'Kijk eerst naar je ervaring en wat je op het veld belangrijk vindt, dan naar carbon en kromming, en controleer als laatste je lengte. Hoe je in drie stappen kiest, lees je in [welke hockeystick kopen?](/kennis/hoe-kies-je-de-juiste-hockeystick) Liever meteen een persoonlijk advies? Doe de [stickwijzer](/stickwijzer).',
      ],
    },
  ],
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-09-27',
  updatedAt: '2026-12-05',
  sources: [
    { label: 'FIH Rules of Hockey (technische grenzen aan lengte en gewicht)' },
    {
      label:
        'Redactionele inschatting jouwhockeystick.nl (geen medisch of prestatie-advies)',
    },
  ],
  metaDescription:
    'Zes veelgemaakte fouten bij het kiezen van een hockeystick, van op de groei kopen tot blind kiezen voor veel carbon of een low bow, en hoe het slimmer kan.',
};
