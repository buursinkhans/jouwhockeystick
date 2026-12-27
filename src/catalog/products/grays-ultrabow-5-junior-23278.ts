import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-23, for specs, price and stock.
// Carbon from the feed: "Ultrabow 5" is 30% in Grays' numbering (docs/catalogus-aanvuller.md §4).
// The Grays site could not be read on 2026-12-24; bow follows the Ultrabow name. Editorial text is
// our own assessment. Checked 2026-12-24.
// Feed read on FEED_READ; prices (and lengths) confirmed by the feed import on CHECKED.
const FEED_READ = '2026-12-23';
const CHECKED = '2026-12-24';
const PASSA_URL = 'https://www.passasports.nl/grays-ultrabow-5-junior-23278';

export const graysUltrabow5Junior23278: Product = {
  slug: 'grays-ultrabow-5-junior-23278',
  brand: 'Grays',
  name: 'Grays Ultrabow 5 Junior',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'Grays Ultrabow 5 Junior hockeystick',
  imageUrl: 'https://cdn.passasports.com/images/product/product600/209477_1.jpg',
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
      'PassaHockey noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (30%); een juniorstick schatten we nooit als "ervaren" in.',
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
    value: 'ultrabow',
    source: 'partner-shop',
    sourceLabel: 'Kromming afgeleid uit de modelnaam (Ultrabow) bij PassaHockey; niet op de site van Grays gecontroleerd.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  carbonPercentage: {
    value: 30,
    source: 'partner-shop',
    sourceLabel:
      "PassaHockey (PassaSports) vermeldt 'Carbonpercentage: 30%'; Grays noemt zelf geen percentage.",
    sourceUrl: PASSA_URL,
    lastVerifiedAt: FEED_READ,
  },
  lengthsInches: {
    value: [32, 34, 35],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 50.95,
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
    'Juniorstick van Grays met ultrabow en 30% carbon. Kan passen bij jeugdspelers die een gelijkmatige kromming zoeken. Bij PassaHockey leverbaar in 32, 34 en 35 inch.',
  strengths: {
    value: [
      'Grays Ultrabow: een gelijkmatige kromming die bij veel jonge spelers kan passen',
      'Gemiddeld carbonpercentage (30%): een balans tussen balgevoel en slagkracht',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Gegevens komen uit de PassaHockey-feed; niet met de website van Grays vergeleken',
      'Het niveau is onze inschatting; PassaHockey en Grays noemen er geen',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
};
