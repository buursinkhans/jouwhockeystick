import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website and bol.com could not be read on 2026-12-10 (HTTP 429 and 403), so no brand or bol.com claims.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/y1-ah16-ltd-lb-10-st-ah1-10-26';

export const y1Ah16LtdLb10StAh11026: Product = {
  slug: 'y1-ah16-ltd-lb-10-st-ah1-10-26',
  brand: 'Y1',
  name: 'Y1 AH16 LTD LB 10',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Y1 AH16 LTD LB 10 hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/1/410878_1.jpg',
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
      'Eigen inschatting op basis van de low bow en het carbonpercentage (10%).',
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
    value: 'lowbow',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: LowBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 10,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 10%.',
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
    value: 67.95,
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
    'Veldstick van Y1 met low bow en 10% carbon, bij PassaHockey alleen in 36,5 inch en op beperkte voorraad.',
  strengths: {
    value: ['Lage kromming: kan passen bij spelers die de bal willen liften en slepen', 'Weinig carbon (10%): vergevingsgezind bij het aannemen van de bal'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Bij PassaHockey in één lengte en op beperkte voorraad', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
