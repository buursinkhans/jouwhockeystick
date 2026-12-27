import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-23, for specs, price and stock.
// Carbon from the feed: "Midbow 4" is 20% in Grays' numbering (docs/catalogus-aanvuller.md §4).
// The Grays site could not be read on 2026-12-24; bow follows the Midbow name. Editorial text is
// our own assessment. Checked 2026-12-24.
// Feed read on FEED_READ; prices (and lengths) confirmed by the feed import on CHECKED.
const FEED_READ = '2026-12-23';
const CHECKED = '2026-12-24';
const PASSA_URL = 'https://www.passasports.nl/grays-midbow-4-23279';

export const graysMidbow423279: Product = {
  slug: 'grays-midbow-4-23279',
  brand: 'Grays',
  name: 'Grays Midbow 4',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Grays Midbow 4 hockeystick',
  imageUrl: 'https://cdn.passasports.com/images/product/product600/209468_1.jpg',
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
      'PassaHockey noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (20%).',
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
    sourceLabel: 'Kromming afgeleid uit de modelnaam (Midbow) bij PassaHockey; niet op de site van Grays gecontroleerd.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  carbonPercentage: {
    value: 20,
    source: 'partner-shop',
    sourceLabel:
      "PassaHockey (PassaSports) vermeldt 'Carbonpercentage: 20%'; Grays noemt zelf geen percentage.",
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
    value: 62.95,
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
    'Veldstick van Grays met mid bow en 20% carbon. Kan passen bij spelers die een rustige, allround stick zoeken. Bij PassaHockey leverbaar in 37,5 inch.',
  strengths: {
    value: [
      'Kromming in het midden: een allround keuze die bij veel spelers en posities kan passen',
      'Weinig carbon (20%): vergevingsgezind bij het aannemen van de bal',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Gegevens komen uit de PassaHockey-feed; niet met de website van Grays vergeleken',
      'Bij PassaHockey in één lengte leverbaar',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
};
