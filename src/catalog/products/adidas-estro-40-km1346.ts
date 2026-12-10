import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website could not be read on 2026-12-10, so no brand claims; the bol.com link is matched on EAN.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/adidas-estro-40-km1346';

export const adidasEstro40Km1346: Product = {
  slug: 'adidas-estro-40-km1346',
  brand: 'adidas',
  name: 'adidas Estro .40',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  // Same EAN (5056494461143) as in the PassaHockey feed, found through the bol.com API on 2026-12-10.
  bolProductUrl:
    'https://www.bol.com/nl/nl/p/adidas-estro-40-26-27-hockey-hockeysticks-sticks-senior-kunst-veld/9300000306901318/',
  imageAlt: 'adidas Estro .40 hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/0/402694_1.jpg',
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
      'Eigen inschatting op basis van het carbonpercentage (40%) en de prijs.',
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
    value: 40,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 40%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5, 37.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 94.95,
    source: 'partner-shop',
    sourceLabel:
      'Laagste verkoopprijs bij PassaHockey volgens de productfeed op de controledatum. Geen adviesprijs van het merk.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel:
      'Voorraad volgens de productfeed van PassaHockey op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Veldstick van adidas met pro bow en 40% carbon, bij PassaHockey in 36,5 en 37,5 inch. Kan passen bij gevorderde spelers die veel willen passen en een balans zoeken tussen balgevoel en slagkracht.',
  strengths: {
    value: ['Pro bow: de kromming zit hoger in de stick, wat kan passen bij wie veel wil passen', 'Gemiddeld carbonpercentage (40%): een balans tussen balgevoel en slagkracht'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Twee lengtes bij PassaHockey; buiten 36,5 en 37,5 inch is er geen maat', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
