import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website could not be read on 2026-12-10, so no brand claims; the bol.com link was confirmed by the owner.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/grays-gt-3-27067';

export const graysGt327067: Product = {
  slug: 'grays-gt-3-27067',
  brand: 'Grays',
  name: 'Grays GT 3',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  // Same stick confirmed by the owner on 2026-12-10 (bol.com lists another EAN).
  bolProductUrl:
    'https://www.bol.com/nl/nl/p/grays-gt-3-hockeystick-paars/9300000304766197/',
  imageAlt: 'Grays GT 3 hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/0/402984_1.jpg',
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
    value: 'beginner',
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de mid bow en de prijs.',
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
  lengthsInches: {
    value: [36.5, 37.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 63.95,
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
    'Veldstick van Grays met mid bow, bij PassaHockey in 36,5 en 37,5 inch. Kan passen bij spelers die een allroundkromming zoeken en nog aan de bal wennen.',
  strengths: {
    value: ['Mid bow: een allround kromming die bij veel posities kan passen', 'Twee lengtes beschikbaar bij PassaHockey'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Carbonpercentage niet getoond: PassaHockey noemt 15%, maar dat past niet bij de nummering van Grays', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
