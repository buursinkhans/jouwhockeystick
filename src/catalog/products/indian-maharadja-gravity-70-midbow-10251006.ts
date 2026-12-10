import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website and bol.com could not be read on 2026-12-10 (HTTP 429 and 403), so no brand or bol.com claims.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/indian-maharadja-gravity-70-midbow-10251006';

export const indianMaharadjaGravity70Midbow10251006: Product = {
  slug: 'indian-maharadja-gravity-70-midbow-10251006',
  brand: 'The Indian Maharadja',
  name: 'Indian Maharadja Gravity 70 MidBow',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Indian Maharadja Gravity 70 MidBow hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/2/1/214440_1.jpg',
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
    value: 'ervaren',
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van het hoge carbonpercentage (70%) en de prijs.',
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
    value: 'midbow',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: MidBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 70,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 70%.',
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
    value: 113.95,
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
    'Veldstick van The Indian Maharadja met mid bow en 70% carbon, bij PassaHockey in 36,5 en 37,5 inch. Een stijve stick voor ervaren spelers die veel carbon willen.',
  strengths: {
    value: ['Mid bow: een allround kromming die bij veel posities kan passen', 'Veel carbon (70%): een stijve stick die veel slagkracht kan geven'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Hoog carbonpercentage: minder balgevoel dan bij sticks met weinig carbon', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
