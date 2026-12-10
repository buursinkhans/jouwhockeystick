import { SOFT_MAX_CARBON } from '@/advice-engine/carbon';
import { getFieldProducts } from '@/catalog';
import { isJuniorStick } from '@/catalog/similar';
import { visibleItems } from '../schedule';
import type { Article } from '../types';
import { byPrice, formatEuro, stickListItem } from '../catalogLinks';
import { hockeystickVervangen } from './hockeystick-vervangen';

const INTERSPORT_GUIDE =
  'https://intersport.nl/blogs/hockey/waar-moet-je-op-letten-bij-de-aanschaf-van-een-hockeystick';

/** A live page may not link to a scheduled one, so the sentence appears with the article itself. */
const replaceStickSentence =
  visibleItems([hockeystickVervangen]).length > 0
    ? ' Is je kind uit de oude stick gegroeid, lees dan [wanneer je je hockeystick vervangt](/kennis/hockeystick-vervangen).'
    : '';

const beginnerSticks = getFieldProducts().filter(
  (product) => product.experienceLevel.value === 'beginner',
);
const juniorSticks = beginnerSticks.filter(isJuniorStick).sort(byPrice);
const adultSticks = beginnerSticks
  .filter((product) => !isJuniorStick(product))
  .sort(byPrice);

const juniorPrices = juniorSticks.map((p) => p.priceIndicativeEur.value);
const juniorPriceRange =
  juniorPrices.length > 0
    ? `tussen ${formatEuro(Math.min(...juniorPrices))} en ${formatEuro(Math.max(...juniorPrices))}`
    : 'nog niet bekend';

const adultPrices = adultSticks.map((p) => p.priceIndicativeEur.value);
const adultPriceRange =
  adultPrices.length > 0
    ? `tussen ${formatEuro(Math.min(...adultPrices))} en ${formatEuro(Math.max(...adultPrices))}`
    : 'nog niet bekend';

/** Brands with at least one beginner stick in the catalog, so the list never goes stale (2026-11-11). */
const beginnerBrands = [...new Set(beginnerSticks.map((product) => product.brand))].sort((a, b) =>
  a.localeCompare(b),
);
const beginnerBrandList =
  beginnerBrands.length > 1
    ? `${beginnerBrands.slice(0, -1).join(', ')} en ${beginnerBrands.at(-1)}`
    : beginnerBrands.join('');

export const hockeystickKinderenEnBeginners: Article = {
  slug: 'hockeystick-kinderen-en-beginners',
  title: 'Hockeystick voor kinderen en beginners: waar let je op?',
  intro:
    'Een eerste stick hoeft niet ingewikkeld te zijn. Voor een kind of beginner werkt een eenvoudige stick meestal het best: de juiste lengte, een rustig profiel zoals een standaard- of mid bow, weinig of geen carbon, en een prijs waarbij overstappen later geen drama is. Sticks met veel carbon en een lage kromming zijn gemaakt voor spelers die de basis al onder de knie hebben. Hieronder lees je waar je op let, met een overzicht van sticks.',
  sections: [
    {
      heading: 'Wat een eerste stick nodig heeft',
      level: 2,
      body: [
        {
          type: 'list',
          items: [
            '**Een stick die nu past.** Niet op de groei: met een te lange stick wordt het leren van de techniek een stuk lastiger.',
            '**Een rustig profiel.** Met een standaard- of mid bow gaan aannemen en vlak passen vanzelfsprekender.',
            '**Weinig of geen carbon.** Een soepele stick vergeeft het als je de bal net niet goed raakt.',
            '**Een vriendelijke prijs.** Na een seizoen weet je veel beter wat je fijn vindt. Dan is een volgende stick een leuke stap.',
          ],
        },
      ],
    },
    {
      heading: 'Welke maat hockeystick heeft je kind nodig?',
      level: 2,
      body: [
        'Bij kinderen is de lengte het allerbelangrijkst. In de [hockeystick lengte tabel](/kennis/hockeystick-lengte-tabel) zie je per lichaamslengte welke maat een goed startpunt is. Laat je dochter of zoon de stick daarna even vasthouden in een normale hockeyhouding: lukt dribbelen ontspannen, en blijft de stick dicht bij het lichaam? Top.',
        'Weet je de lengte al? Het [snelle advies](/stickwijzer?snel) vraagt alleen naar leeftijd, lengte, ervaring en budget en toont daarna sticks in de juiste maat. Zoek je een eerste indicatie op leeftijd? Die staat in de [lengtetabel](/kennis/hockeystick-lengte-tabel#leeftijd), met de lichaamslengte als uitgangspunt.',
        `Is de juiste maat niet te krijgen, dan is één maatje korter prima. Een maat langer raden we af. Kan je kind in de winkel testen, kijk dan hoe je [een hockeystick uitprobeert](/blog/hockeystick-kopen). Op [alle veldsticks](/sticks) kies je in de filters de lengte van je kind. Geef je de stick cadeau en is je kind er niet bij, lees dan [hockeystick als cadeau](/kennis/hockeystick-cadeau).${replaceStickSentence}`,
      ],
    },
    {
      heading: 'Waarom weinig carbon en een rustige kromming?',
      level: 2,
      body: [
        'Carbon maakt een stick stijver. Dat voelt directer, maar de bal springt ook sneller weg als je hem niet helemaal zuiver aanneemt. Juist voor beginners en voor controle is een soepele stick daarom zo fijn.',
        'Een lage kromming (low bow) helpt bij liften en 3D-acties, maar vraagt meer techniek bij het aannemen en vlak passen. Voor een beginner is dat zelden het eerste waar je aan werkt. Het verschil lees je in [low bow of mid bow](/kennis/low-bow-vs-mid-bow).',
        {
          type: 'productLinks',
          links: [
            { label: `Juniorsticks tot ${SOFT_MAX_CARBON}% carbon`, to: { category: 'veld', filters: { groep: 'junior', carbon: 'tot-30' } } },
            { label: 'Juniorsticks met mid bow', to: { category: 'veld', filters: { groep: 'junior', bow: 'midbow' } } },
          ],
        },
      ],
    },
    {
      heading: 'Welke merken hebben sticks voor beginners?',
      level: 2,
      body: [
        `In onze catalogus hebben ${beginnerBrands.length} merken een stick voor beginners: ${beginnerBrandList}. Een merk zegt weinig over of een stick bij je dochter of zoon past. Kijk eerst naar de lengte, een rustig profiel en weinig carbon, en pas daarna naar het merk. Wat elk merk maakt, lees je bij [merken](/merken).`,
      ],
    },
    {
      heading: 'Wat kost een eerste stick?',
      level: 2,
      body: [
        `In onze catalogus liggen de richtprijzen van juniorsticks voor beginners ${juniorPriceRange}. Duurder is voor een kind niet vanzelf beter. Geef pas meer uit als je weet wat je daarvoor terugkrijgt. Wat sticks voor andere niveaus kosten, zie je in [wat kost een hockeystick?](/kennis/wat-kost-een-hockeystick).`,
      ],
    },
    {
      heading: 'Juniorsticks voor beginners in onze catalogus',
      level: 2,
      body: [
        'Op volgorde van richtprijs. Kijk bij de partnerwinkel even naar de actuele prijs en de maten die leverbaar zijn.',
        { type: 'list', items: juniorSticks.map(stickListItem) },
      ],
    },
    {
      heading: 'Begin je als volwassene?',
      level: 2,
      body: [
        `Ook als volwassene start je het makkelijkst met een rustige, soepele stick in 36,5 inch. In onze catalogus liggen de richtprijzen van beginnerssticks voor volwassenen ${adultPriceRange}. Deze sticks zijn gemaakt voor beginners:`,
        { type: 'list', items: adultSticks.map(stickListItem) },
        {
          type: 'productLinks',
          links: [
            { label: `Sticks in 36,5 inch tot ${SOFT_MAX_CARBON}% carbon`, to: { category: 'veld', filters: { groep: 'volwassen', lengte: 36.5, carbon: 'tot-30' } } },
          ],
        },
      ],
    },
    {
      heading: 'Zaalhockey',
      level: 3,
      body: [
        'Gaat je dochter of zoon ook de zaal in? Een aparte zaalstick is volgens de spelregels niet verplicht. Wil je er toch een, dan lees je waar je op let in [zaalstick voor kinderen](/kennis/zaalstick-voor-kinderen). Bij de [zaalsticks](/zaalsticks) filter je op lengte en budget voor een eerste selectie.',
        {
          type: 'productLinks',
          links: [
            { label: 'Junior zaalsticks', to: { category: 'zaal', filters: { groep: 'junior' } } },
          ],
        },
      ],
    },
    {
      heading: 'Een eerste stick kiezen in een paar minuten',
      level: 2,
      body: [
        'Het [snelle advies](/stickwijzer?snel) is gemaakt voor ouders en beginners: leeftijd, lengte, ervaring en budget, en je krijgt sticks in de juiste maat, met de redenen erbij. Wil je meer wensen meegeven, dan heeft de [stickwijzer](/stickwijzer) ook een uitgebreide route voor een eerste stick. Hoe je in drie stappen kiest, lees je in [welke hockeystick kopen?](/kennis/hoe-kies-je-de-juiste-hockeystick)',
      ],
    },
  ],
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-10-08',
  updatedAt: '2026-12-10',
  sources: [
    {
      label:
        'Intersport: Waar moet je op letten bij de aanschaf van een hockeystick',
      url: INTERSPORT_GUIDE,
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
    'Hockeystick voor een kind of beginner? Let op lengte, een rustig profiel, weinig carbon en prijs. Met welke merken beginnerssticks hebben en een overzicht.',
};
