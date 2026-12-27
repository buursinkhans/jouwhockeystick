import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-23, for specs, price and stock.
// The adidas product page could not be confirmed on 2026-12-24, so bow and carbon are partner-shop
// data. Editorial text is our own assessment. Checked 2026-12-24.
// Feed read on FEED_READ; prices (and lengths) confirmed by the feed import on CHECKED.
const FEED_READ = '2026-12-23';
const CHECKED = '2026-12-24';
const PASSA_URL = 'https://www.passasports.nl/adidas-chaosfury-40-km1342';

export const adidasChaosfury40Km1342: Product = {
  slug: 'adidas-chaosfury-40-km1342',
  brand: 'adidas',
  name: 'adidas Chaosfury .40',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'adidas Chaosfury .40 hockeystick',
  imageUrl: 'https://cdn.passasports.com/images/product/product600/402701_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel: 'PassaHockey plaatst deze stick bij de veldhockeysticks.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  experienceLevel: {
    value: 'gevorderd',
    source: 'editorial-estimate',
    sourceLabel:
      'PassaHockey noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (40%) en de extreme low bow.',
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel:
      'PassaHockey noemt geen positie. Eigen inschatting op basis van de kromming; positie is nooit de enige factor.',
    lastVerifiedAt: CHECKED,
  },
  bowProfile: {
    value: 'extreme_lowbow',
    source: 'partner-shop',
    sourceLabel: 'PassaHockey vermeldt "Type kromming: Extreme LowBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  carbonPercentage: {
    value: 40,
    source: 'partner-shop',
    sourceLabel: 'PassaHockey vermeldt een carbonpercentage van 40%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  lengthsInches: {
    value: [37.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengte die volgens de productfeed van PassaHockey leverbaar was op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 84.95,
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
    'Veldstick van adidas met extreme low bow en 40% carbon. Kan passen bij technische spelers die veel liften, slepen en sleeppushen. Bij PassaHockey leverbaar in 37,5 inch.',
  strengths: {
    value: [
      'Extra lage kromming: een logische richting voor technische spelers die veel liften, slepen en sleeppushen',
      'Gemiddeld carbonpercentage (40%): een balans tussen balgevoel en slagkracht',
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
