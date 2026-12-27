import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-23, for specs, price and stock.
// Carbon from the feed: "Probow 9" is 90% in Grays' numbering (docs/catalogus-aanvuller.md §4).
// The Grays site could not be read on 2026-12-24; bow follows the Probow name. Editorial text is
// our own assessment. Checked 2026-12-24.
// Feed read on FEED_READ; prices (and lengths) confirmed by the feed import on CHECKED.
const FEED_READ = '2026-12-23';
const CHECKED = '2026-12-24';
const PASSA_URL = 'https://www.passasports.nl/grays-probow-9-23260';

export const graysProbow923260: Product = {
  slug: 'grays-probow-9-23260',
  brand: 'Grays',
  name: 'Grays Probow 9',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Grays Probow 9 hockeystick',
  imageUrl: 'https://cdn.passasports.com/images/product/product600/209471_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel: 'PassaHockey plaatst deze stick bij de veldhockeysticks.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  experienceLevel: {
    value: 'ervaren',
    source: 'editorial-estimate',
    sourceLabel:
      'PassaHockey noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (90%).',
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
    sourceLabel: 'Kromming afgeleid uit de modelnaam (Probow) bij PassaHockey; niet op de site van Grays gecontroleerd.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  carbonPercentage: {
    value: 90,
    source: 'partner-shop',
    sourceLabel:
      "PassaHockey (PassaSports) vermeldt 'Carbonpercentage: 90%'; Grays noemt zelf geen percentage.",
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  lengthsInches: {
    value: [36.5, 37.5, 38.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 209.95,
    source: 'partner-shop',
    sourceLabel:
      'Laagste verkoopprijs bij PassaHockey volgens de productfeed op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel:
      'Voorraad volgens de productfeed van PassaHockey op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  summary:
    'Veldstick van Grays met pro bow en 90% carbon. Kan passen bij ervaren spelers die een stijve stick met veel slagkracht zoeken. Bij PassaHockey leverbaar in drie lengtes.',
  strengths: {
    value: [
      'Kromming hoger in de stick: kan passen bij wie veel wil passen en de bal rustig wil aannemen',
      'Veel carbon (90%): een stijve stick die veel slagkracht kan geven',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Gegevens komen uit de PassaHockey-feed; niet met de website van Grays vergeleken',
      'Veel carbon vraagt meer techniek en kan harder aanvoelen dan een stick met minder carbon',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
};
