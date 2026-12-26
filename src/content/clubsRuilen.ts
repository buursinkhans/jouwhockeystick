import { partnerText } from '@/content/partnerLinks';

/**
 * Content for /clubs/ruilen: a free swap kit for hockey clubs and a guide for
 * parents of growing children who consider second-hand sticks, shoes and
 * clothing. jouwhockeystick.nl runs no marketplace and stores no personal
 * data here (decision log 2026-12-24).
 * Platforms are named neutrally, without partner links.
 */
export const CLUBS_RUILEN = {
  path: '/clubs/ruilen',
  title: 'Tweedehands hockeymateriaal ruilen op je club',
  metaDescription:
    'Kinderen groeien snel uit sticks en schoenen. Gratis draaiboek voor een ruildag op je club, plus waar ouders op letten bij tweedehands hockeyspullen.',
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  intro: [
    'Een kind van acht heeft vaak binnen een jaar een andere sticklengte en een grotere schoenmaat nodig. Een ruildag op de club laat die spullen een tweede seizoen meegaan, kost ouders minder en scheelt afval. Op deze pagina staat een draaiboek dat een jeugdcommissie in een middag kan opzetten, met labels om uit te printen. Kinderen groeien ook in de zaalperiode uit sticks en schoenen, dus een ruildag kan voor het zaalseizoen net zo goed.',
    'We verkopen zelf niets en bewaren geen gegevens van clubs, ouders of kinderen. Alles wat je hier vindt regel je op je eigen club.',
  ],
  parentsHeading: 'Voor ouders',
  parentsText:
    'Wat ouders kunnen controleren bij een gebruikte stick of schoen, staat in een eigen artikel. Handig om door te sturen in de ouder-app.',
  parentsLinkLabel: 'Tweedehands hockeystick en schoenen voor je kind: waar let je op?',
  parentsLinkHref: '/kennis/tweedehands-hockeymateriaal-kinderen',
  kitHeading: 'Draaiboek voor een ruildag',
  kitIntro:
    'Dit kost een jeugdcommissie ongeveer een middag voorbereiding. Je hebt tafels, stiften en het labelblad onderaan nodig.',
  steps: [
    'Plan de ruildag vlak voor een nieuw seizoen of voor de zaalperiode, en kondig hem twee weken eerder aan in de nieuwsbrief of ouder-app.',
    'Laat ouders spullen inleveren in een vaste kist of bij een tafel. Alles wat gebruikt is en nog heel is, mag erin.',
    'Een vrijwilliger zet op elk item een label met soort, maat of lengte en veld of zaal. Zet geen naam van een kind op het label.',
    'Spullen die niet ruil- of gebruikbaar zijn (kapotte sticks, versleten schoenen) gaan in een aparte kist voor recycling.',
    'Stel vooraf een regel in: gratis meenemen, ruilen tegen iets passends, of een klein bedrag voor de clubkas. Schrijf die regel op een bord.',
    'Wat na de dag blijft liggen, gaat naar de volgende ruildag of naar een inzamelpunt voor recycling.',
  ],
  labelsHeading: 'Labelblad om uit te printen',
  labelsIntro:
    'Print deze pagina en knip de labels uit. Vul per item de gegevens in met stift.',
  labelFields: [
    'Soort: stick, schoen of kleding',
    'Maat of lengte',
    'Veld of zaal',
    'Staat: heel, gebruikt of aan vervanging toe',
  ],
  platformsHeading: 'Liever digitaal of een vaste inzameling?',
  platformsIntro:
    'Een ruildag is de kleinste opzet. Clubs die verder willen, kunnen kijken naar bestaande diensten. We hebben niet getest hoe ze werken, dus lees zelf hun voorwaarden en privacyverklaring.',
  platformsChecked: 'Gelezen op 24 december 2026 op de openbare sites van de diensten en van HC Haarlem.',
  platforms: [
    {
      name: 'SWOP ON',
      url: 'https://www.swop-on.com/',
      text: 'Een platform voor tweedehands sport- en clubkleding waar leden kopen, verkopen en swappen. Er staan hockeyartikelen op en HC Haarlem verwijst er op haar site naar voor tweedehands tenue. Kosten voor clubs en de privacyvoorwaarden vind je bij SWOP ON zelf.',
      sourceLabel: 'HC Haarlem: ons tenue',
      sourceUrl: 'https://www.hchaarlem.nl/ons-tenue',
    },
    {
      name: 'ClubHub',
      url: 'https://www.rabobank.nl/over-ons/impact/article/011541944/rabobank-en-clubhub-geven-sportkleding-een-tweede-leven',
      text: 'Volgens Rabobank kunnen verenigingen zich gratis aanmelden en krijgen ze een inzamelpunt in het clubhuis. De spullen worden gesorteerd, waar mogelijk hergebruikt, en de rest gaat naar recycling. Het past bij spullen die niet meer te ruilen zijn.',
      sourceLabel: 'Rabobank over ClubHub',
      sourceUrl: 'https://www.rabobank.nl/over-ons/impact/article/011541944/rabobank-en-clubhub-geven-sportkleding-een-tweede-leven',
    },
  ],
  nextHeading: 'Kind groeit of past niets meer?',
  nextText:
    'Is er op de ruildag niets dat past, of heeft je kind een nieuwe stick nodig, dan helpt de stickwijzer je met een lengte en een richting. De winkels waar je een nieuwe koopt staan bij elk advies, met de prijs van dat moment.',
  honesty:
    'Koop je een nieuwe stick via de links op deze site, ' + partnerText('dan kan de winkel ons een vergoeding geven. Die vergoeding speelt geen rol in het advies.', 'dan krijgen wij daar geen vergoeding voor.'),
} as const;
