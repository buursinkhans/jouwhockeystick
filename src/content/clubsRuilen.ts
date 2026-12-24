/**
 * Content for /clubs/ruilen: a free swap kit for hockey clubs and a guide for
 * parents of growing children who consider second-hand sticks, shoes and
 * clothing. jouwhockeystick.nl runs no marketplace and stores no personal
 * data here (decision thread 2026-12-24, research in onderzoek/tweedehands-hockey-per-club).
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
  platforms: [
    {
      name: 'SWOP ON',
      url: 'https://www.swop-on.com/',
      text: 'Een platform voor tweedehands sport- en clubkleding met een filter per club. Hockeyclubs als HC Haarlem en BVC Bloemendaal staan erop. Wat het voor een club kost en hoe het met privacy zit, is op hun site niet makkelijk te vinden.',
    },
    {
      name: 'ClubHub',
      url: 'https://www.rabobank.nl/over-ons/impact/article/011541944/rabobank-en-clubhub-geven-sportkleding-een-tweede-leven',
      text: 'Een gratis inzamelpunt in het clubhuis voor versleten sportspullen, dat wordt gesorteerd, hergebruikt of gerecycled. Het past bij spullen die niet meer te ruilen zijn.',
    },
  ],
  nextHeading: 'Kind groeit of past niets meer?',
  nextText:
    'Is er op de ruildag niets dat past, of heeft je kind een nieuwe stick nodig, dan helpt de stickwijzer je met een lengte en een richting. De winkels waar je een nieuwe koopt staan bij elk advies, met de prijs van dat moment.',
  honesty:
    'Kopen via de links op deze site kan ons een vergoeding opleveren, ook als je daarna een tweedehands stick naast een nieuwe zet. Die vergoeding speelt geen rol in het advies.',
} as const;
