/**
 * Copy for the /zaalsticks page. Same layout as /sticks since 2026-12-04. Rule statements cite the FIH rule books;
 * product-specific statements stay on the product records with their own
 * sources. Everything else is labelled as our editorial reading.
 */
import type { ExperienceLevel } from '@/catalog/types';

export const ZAAL_SOURCES = {
  indoorRules: {
    label: 'FIH, Rules of Indoor Hockey, geldig vanaf 01-12-2023',
    url: 'https://www.fih.hockey/static-assets/pdf/fih-rules-of-indoor-hockey-2023.pdf',
  },
  fieldRules: {
    label: 'FIH, Rules of Hockey, geldig vanaf maart 2026',
    url: 'https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf',
  },
  graysIndoor: {
    label:
      'Grays, collectie Indoor Hockey Sticks (productpagina’s, geraadpleegd 05-10-2026)',
    url: 'https://www.grays-hockey.eu/collections/indoor-hockey-sticks',
  },
  bolListings: {
    label:
      'bol.com, productlistings van de zaalsticks van Grays (4i, 6i), Scoop, The Indian Maharadja en TK (geraadpleegd 05-10-2026)',
    url: 'https://www.bol.com/nl/nl/s/?searchtext=zaalhockeystick',
  },
} as const;

export const ZAAL = {
  title: 'Zaalhockeysticks vergelijken',
  /** Search-result title (<title>), aimed at the queries in Search Console; the H1 stays `title`. */
  seoTitle: 'Zaalhockeystick kiezen en kopen: zaalsticks vergeleken',
  navLabel: 'Zaalsticks',
  /** A quiet pointer to the shoe section (#100, decision log 2026-11-01). */
  shoesNote:
    'Ook zaalhockeyschoenen nodig? Bij de [hockeyschoenen](/hockeyschoenen?type=zaal) zie je per model of de zool non-marking is.',
  /**
   * "Wekelijks bijgewerkte winkelprijzen": the shop prices come from the
   * feeds through the weekly sync and disappear after 14 days, so "actueel"
   * would claim too much (decision log 2026-10-29).
   */
  metaDescription:
    'Zaalhockeystick kiezen of kopen? Kies op lengte, bow en budget, voor kind of volwassene, en vergelijk alle zaalsticks met wekelijks bijgewerkte winkelprijzen.',
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-10-05',
  updatedAt: '2026-12-04',
  /** Answers the main question within the first 80 words. */
  intro:
    'Alle zaalhockeysticks uit onze catalogus, voor junioren en senioren. Je vergelijkt ze op lengte, kromming (bow), niveau en prijs. Met de filters zie je alleen zaalsticks in jouw maat en budget. Winkelprijzen komen van onze partnerwinkels en kunnen veranderen; de knoppen zijn partnerlinks. Twijfel je of je een aparte stick nodig hebt? Lees [kun je met een veldstick zaalhockeyen?](/kennis/veldstick-zaalhockey)',
  /** Under the filters. The counts come from the catalog on the page. */
  filterNotes: {
    level: (estimated: number, total: number) =>
      `Het niveau komt van het merk of een winkel, of is onze inschatting. Bij ${estimated} van de ${total} zaalsticks is het onze inschatting.`,
    bow: (missing: number) =>
      `Bij ${missing} zaalsticks is geen bow-profiel bekend. Die vallen weg als je op kromming filtert.`,
  },
  /** The folded helper under the filters: height in, advised stick length out (the stickwijzer's method). */
  sizeHelp: {
    summary: 'Weet je je maat niet?',
    heightLabel: 'Lichaamslengte',
    heightUnit: 'cm, zonder schoenen',
    help: 'We gebruiken dezelfde lengtetabel als de stickwijzer. Je lichaamslengte blijft in je browser.',
    invalid: (min: number, max: number) => `Vul een hele lengte in tussen ${min} en ${max} cm.`,
    advice: 'Lengteadvies',
    show: (size: string) => `Bekijk zaalsticks in ${size}`,
    none: (size: string) => `In ${size} hebben we op dit moment geen zaalstick.`,
    shorter: (size: string) =>
      `Bekijk één maat korter: ${size}. Pas die stick bij voorkeur eerst in de hand. Een langere stick raden we niet aan.`,
    table: 'Bekijk de lengtetabel',
  },
  levels: {
    heading: 'Zaalsticks per niveau',
    intro:
      'Per niveau een paar zaalsticks om mee te beginnen, van verschillende merken. We kiezen ze uit de met de hand nagekeken sticks. Het niveau komt van het merk of een winkel, of is onze inschatting; op de pagina van elke stick zie je welke van de drie.',
    groups: [
      { level: 'beginner', heading: 'Voor beginners' },
      { level: 'gevorderd', heading: 'Voor gevorderde spelers' },
      { level: 'ervaren', heading: 'Voor ervaren spelers' },
    ] satisfies readonly { level: ExperienceLevel; heading: string }[],
    allLink: 'Bekijk alle zaalsticks',
  },
  list: {
    heading: 'Alle zaalhockeysticks in onze catalogus',
    all: 'Alle zaalsticks',
    filtered: (count: number) => (count === 1 ? '1 zaalstick past bij je filters' : `${count} zaalsticks passen bij je filters`),
    sortNote: (shops: number) =>
      `Van laag naar hoog in prijs, met winkelprijzen van ${shops} partnerwinkels. Dit is een selectie, geen persoonlijk advies.`,
    none: 'Geen zaalstick past bij al deze filters tegelijk. Kies een ruimer budget of een andere lengte, of',
    personalAdvice: 'vraag persoonlijk advies',
  },
  differences: {
    heading: 'Wat is er anders in de zaal?',
    items: [
      {
        title: 'Niet slaan, alleen pushen en flicken',
        body: 'Slaan is in de zaal niet toegestaan, ook niet als "slap": de bal speel je met een push langs de grond of met een flick.',
        source: 'FIH Rules of Indoor Hockey, regel 9.5 en definities',
      },
      {
        title: 'De bal blijft laag',
        body: 'Je mag de bal niet van de grond spelen, behalve bij een schot op doel. Onbedoeld minder dan 10 cm omhoog is geen overtreding, tenzij er een tegenstander dichtbij is.',
        source: 'FIH Rules of Indoor Hockey, regel 9.9',
      },
      {
        title: 'Zes spelers en boarding',
        body: 'Een team staat met maximaal zes spelers in het veld. Langs de zijkant staat boarding; gaat de bal daaroverheen, dan volgt een vrije push.',
        source: 'FIH Rules of Indoor Hockey, terminologie en regel 7',
      },
    ],
  },
  stickRules: {
    heading: 'Gelden er andere eisen voor de stick?',
    paragraphs: [
      'Nee, de maximale eisen zijn gelijk. In beide spelregelboeken moet de stick door een ring van 51 mm passen, mag de kromming (bow) maximaal 25 mm zijn, mag de stick niet zwaarder zijn dan 737 gram en niet langer dan 105 cm.',
      'Een zaalstick is dus geen spelregeleis, maar een keuze voor een stick die is ontworpen voor het zaalspel. Grays beschrijft zijn zaalmodellen bijvoorbeeld met een "Micro headshape for tight indoor spaces and quick skills".',
    ],
  },
  choosing: {
    heading: 'Waar let je op bij een zaalstick?',
    note: 'Dit is onze redactionele vertaling van de spelregels naar een keuze, geen meting.',
    items: [
      {
        title: 'Lengte',
        body: 'Gebruik hetzelfde lengteadvies als voor een veldstick. Koop niet extra groot ‘op de groei’.',
      },
      {
        title: 'Controle boven slagkracht',
        body: 'Omdat je in de zaal niet slaat, weegt balcontrole bij het aannemen en pushen doorgaans zwaarder dan maximale power.',
      },
      {
        title: 'Bow-profiel',
        body: 'Een lage kromming is gericht op flicks, liften en 3D; een rustiger profiel maakt strak vlak pushen vaak makkelijker. Kies naar het spel dat de speler in de zaal speelt.',
      },
      {
        title: 'Budget',
        body: 'De zaal is een kort seizoen. Speel je ook veldhockey, dan is het een logische afweging hoeveel je aan een tweede stick uitgeeft.',
      },
    ],
  },
  /** Who makes this page and where the data comes from (2026-11-09). */
  howWeWork: {
    heading: 'Zo maken we deze pagina',
    items: [
      'De redactie van jouwhockeystick.nl schrijft het advies. Wie dat zijn, lees je op [over ons](/over-ons); hoe we tot een advies komen in [zo werkt ons advies](/methodiek).',
      'Productgegevens komen van de website van het merk, of van een winkel als het merk ze niet noemt. Op de pagina van elke stick staat per gegeven de bron en de datum. Sticks uit de winkelfeeds zijn nog niet met de hand gecontroleerd; zonder filter laad je ze met de knop onder de lijst.',
      'Prijzen komen uit de productfeeds van onze partnerwinkels, worden wekelijks bijgewerkt en zijn hooguit 14 dagen oud, inclusief verzendkosten voor zover bekend.',
      'We krijgen een vergoeding als je via een link koopt. Dat verandert de volgorde niet: de lijst staat op prijs, en de winkel is de verkoper. Hoe de winkels verschillen lees je in [waar koop je een hockeystick?](/kennis/waar-koop-je-een-hockeystick)',
    ],
  },
  /** Short answers to the questions people search for; details live in the linked articles. */
  faq: {
    heading: 'Veelgestelde vragen over de zaalhockeystick',
    items: [
      {
        question:
          'Wat is het verschil tussen een zaalhockeystick en een veldhockeystick?',
        answer:
          'Volgens de spelregels geen: voor beide gelden dezelfde maximale eisen voor dikte, kromming, gewicht en lengte. Het verschil zit in het ontwerp. Merken maken zaalsticks voor pushen, balcontrole en snelle acties in een kleine ruimte, bijvoorbeeld met een kleinere krul. Meer over het [verschil tussen een veld- en zaalstick](/kennis/veldstick-zaalhockey).',
      },
      {
        question: 'Welke lengte zaalhockeystick heb je nodig?',
        answer:
          'Dezelfde lengte als je veldstick. Weet je die niet, gebruik dan de [lengtetabel](/kennis/hockeystick-lengte-tabel) of open ‘Weet je je maat niet?’ onder de filters en vul je lichaamslengte in. Koop een kinderstick niet extra groot ‘op de groei’.',
      },
      {
        question: 'Kun je met je veldstick zaalhockeyen?',
        answer:
          'Ja, dat mag volgens de spelregels. Een aparte zaalstick is een keuze, geen verplichting. Wat je wint en wat je inlevert lees je in [kun je met een veldstick zaalhockeyen?](/kennis/veldstick-zaalhockey).',
      },
      {
        question: 'Welke zaalhockeystick past bij een kind of beginner?',
        answer:
          'Er is geen beste zaalstick voor iedereen. Kies eerst de lengte uit de [lengtetabel](/kennis/hockeystick-lengte-tabel), dezelfde maat als op het veld. Daarna is een lichte stick met weinig of geen carbon en een rustig bow-profiel een logische richting, omdat balcontrole in de zaal zwaarder weegt dan slagkracht. Meer lees je in [zaalstick voor kinderen](/kennis/zaalstick-voor-kinderen).',
      },
      {
        question: 'Hoeveel carbon heeft een zaalstick nodig?',
        answer:
          'Daar is geen vast antwoord op. Meer carbon maakt een stick stijver en directer. Dat kan passen bij een ervaren speler die hard en precies wil pushen; een kind of beginner merkt vooral dat zo’n stick minder vergeeft. Niet elk merk noemt het percentage: op de pagina van elke stick zie je of het van het merk komt of van een winkel. Meer in [is meer carbon altijd beter?](/kennis/meer-carbon-hockeystick-beter).',
      },
      {
        question: 'Waar kun je een zaalhockeystick kopen?',
        answer:
          'Waar je wilt: in een hockeywinkel, de clubshop of online. Wil je de stick eerst in je handen hebben, dan is een winkel in de buurt handig. Bestel je online, neem dan de modelnaam en de lengte mee, zodat je precies dezelfde stick krijgt. Op de pagina van elke stick zie je welke van onze partnerwinkels hem verkopen; dat zijn partnerlinks en de winkel is de verkoper. Hoe de winkels verschillen in verzendkosten, retourneren en bezorging, lees je in [waar koop je een hockeystick?](/kennis/waar-koop-je-een-hockeystick).',
      },
    ],
    /** Built from the catalog on the page, so the numbers never go stale. */
    price: {
      question: 'Wat kost een zaalhockeystick?',
      answer: (count: number, min: string, max: string) =>
        `In onze catalogus staan ${count} zaalhockeysticks met een richtprijs van ${min} tot ${max}. Op de pagina van elke stick zie je bij welke partnerwinkels hij te koop is en voor welke prijs, inclusief verzendkosten voor zover die bekend zijn; die prijzen werken we wekelijks bij. Waar het verschil in zit en wat je voor je budget kunt verwachten, lees je in [wat krijg je voor een klein of ruim budget?](/kennis/zaalstick-budget).`,
    },
  },
  stickwijzerNote:
    'De stickwijzer geeft op dit moment alleen advies voor veldsticks. Voor zaalsticks kies je hier zelf, met de filters. Speel je ook veldhockey? Dan helpt de [stickwijzer](/stickwijzer) je aan een advies voor een veldstick.',
} as const;
