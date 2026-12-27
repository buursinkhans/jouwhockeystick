import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-23, for specs, price and stock.
// The Osaka brand site could not be confirmed on 2026-12-24, so bow and carbon are partner-shop
// data. Editorial text is our own assessment. Checked 2026-12-24.
// Feed read on FEED_READ; prices (and lengths) confirmed by the feed import on CHECKED.
const FEED_READ = '2026-12-23';
const CHECKED = '2026-12-24';
const PASSA_URL =
  'https://www.passasports.nl/osaka-probow-25-junior-stk00415-orangetiger';

export const osakaProbow25JuniorStk00415Orangetiger: Product = {
  slug: 'osaka-probow-25-junior-stk00415-orangetiger',
  brand: 'Osaka',
  name: 'Osaka Probow 25 Junior',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Osaka Probow 25 Junior hockeystick',
  imageUrl: 'https://cdn.passasports.com/images/product/product600/397714_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel: 'PassaHockey plaatst deze stick bij de veldhockeysticks.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  experienceLevel: {
    value: 'beginner',
    source: 'editorial-estimate',
    sourceLabel:
      'PassaHockey noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (25%); een juniorstick schatten we nooit als "ervaren" in.',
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
    sourceLabel: 'PassaHockey vermeldt "Type kromming: ProBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  carbonPercentage: {
    value: 25,
    source: 'partner-shop',
    sourceLabel: 'PassaHockey vermeldt een carbonpercentage van 25%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  lengthsInches: {
    value: [35],
    source: 'partner-shop',
    sourceLabel:
      'Lengte die volgens de productfeed van PassaHockey leverbaar was op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 88.95,
    source: 'partner-shop',
    sourceLabel:
      'Laagste verkoopprijs bij PassaHockey volgens de productfeed op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'limited',
    source: 'partner-shop',
    sourceLabel:
      'Voorraad volgens de productfeed van PassaHockey op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  summary:
    'Veldstick van Osaka voor jeugdspelers, met pro bow en 25% carbon. Bij PassaHockey leverbaar in 35 inch.',
  strengths: {
    value: [
      'Kromming hoger in de stick: kan passen bij wie veel wil passen en de bal rustig wil aannemen',
      'Weinig carbon (25%): vergevingsgezind bij het aannemen van de bal',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Gegevens komen uit de PassaHockey-feed; niet met de website van het merk vergeleken',
      'Bij PassaHockey in één lengte leverbaar',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
};
