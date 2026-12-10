import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website and bol.com could not be read on 2026-12-10 (HTTP 429 and 403), so no brand or bol.com claims.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/y1-adb-30-st-adb-30-26';

export const y1Adb30StAdb3026: Product = {
  slug: 'y1-adb-30-st-adb-30-26',
  brand: 'Y1',
  name: 'Y1 ADB 30',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Y1 ADB 30 hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/1/410855_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey plaatst deze stick bij de veldhockeysticks.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'gevorderd',
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van het carbonpercentage (30%) en de prijs.',
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['verdediger', 'middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel:
      'PassaHockey noemt geen positie. Eigen inschatting op basis van de kromming; positie is nooit de enige factor.',
    lastVerifiedAt: CHECKED,
  },
  bowProfile: {
    value: 'probow',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: ProBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 30,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 30%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 79.95,
    source: 'partner-shop',
    sourceLabel:
      'Laagste verkoopprijs bij PassaHockey volgens de productfeed op de controledatum. Geen adviesprijs van het merk.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'limited',
    source: 'partner-shop',
    sourceLabel:
      'Voorraad volgens de productfeed van PassaHockey op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Veldstick van Y1 met pro bow en 30% carbon, bij PassaHockey alleen in 36,5 inch en op beperkte voorraad.',
  strengths: {
    value: ['Pro bow: de kromming zit hoger, wat kan passen bij wie veel wil passen', 'Gemiddeld carbonpercentage (30%): een balans tussen balgevoel en slagkracht'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Bij PassaHockey in één lengte en op beperkte voorraad', 'Kromming volgens PassaHockey; de merksite is niet gecontroleerd'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
