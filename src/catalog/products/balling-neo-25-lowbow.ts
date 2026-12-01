import type { Product } from '../types';

// Source: Balling Hockey EU (ballinghockey.com, Neo 25 Lowbow Glacier), product page seen by the owner
// on 2026-12-01; lengths, stock and photo from Jumbo Sports (feed and product page of the same day).
const CHECKED = '2026-12-01';
const BRAND_URL = 'https://www.ballinghockey.com/products/neo-25-lowbow-glacier';
const JUMBO_URL = 'https://www.jumbosports.com/balling-neo-25-lowbow-3453367022';

export const ballingNeo25Lowbow: Product = {
  slug: 'balling-neo-25-lowbow',
  brand: 'Balling',
  name: 'Balling Neo 25 Lowbow',
  dataStatus: 'verified',
  imageAlt: 'Balling Neo 25 Lowbow hockeystick',
  imageUrl: 'https://www.jumbosports.com/media/catalog/product/3/4/3453367022_1_2.png',
  imageSourceUrl: JUMBO_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel: 'Jumbo Sports omschrijft dit als hockeystick en noemt het geen zaalstick.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'gevorderd',
    source: 'editorial-estimate',
    sourceLabel:
      'Balling noemt spelers die hun eerste stappen zetten ("designed for players taking their first steps with confidence"). Door de low bow schatten wij een stick nooit als beginnersstick in: die kromming vraagt meer techniek.',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['verdediger', 'middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel: 'Balling noemt geen veldpositie. Positie is nooit de enige factor.',
    lastVerifiedAt: CHECKED,
  },
  bowProfile: {
    value: 'lowbow',
    source: 'brand-website',
    sourceLabel: 'Balling noemt dit model een Lowbow, met een kromming van 24 mm op 200 mm ("24mm curve placed at 200mm").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 25,
    source: 'brand-website',
    sourceLabel: 'Balling vermeldt 25% carbon ("With 25% carbon and a flexible build").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5],
    source: 'partner-shop',
    sourceLabel: 'Lengte die Jumbo Sports op 2026-12-01 op voorraad had, volgens de productpagina en de productfeed. Op de Balling-website kunnen meer lengtes staan.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 115,
    source: 'brand-website',
    sourceLabel: 'Prijs zoals vermeld op de officiële Balling-website (Neo 25 Lowbow Glacier).',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel: 'Voorraad volgens de productfeed van Jumbo Sports op 2026-12-01.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Een zachte stick met lowbow en 25% carbon. Balling bedoelt hem voor spelers die hun eerste stappen zetten; door de lowbow is hij technischer dan een beginnersstick. Een logische richting als je liften, flicks en balcontrole wilt leren zonder een stijve stick.',
  strengths: {
    value: [
      'Lowbow met 24 mm kromming op 200 mm: kan passen bij wie liften en flicks wil leren',
      'Met 25% carbon voelt hij doorgaans zacht en stabiel, zonder veel druk bij het aannemen',
      'Balling bedoelt hem voor spelers die hun eerste stappen zetten en met vertrouwen willen groeien',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Weinig carbon geeft minder slagkracht dan stijvere sticks; ambitieuze spelers kunnen hem snel ontgroeien',
      'Bij Jumbo Sports nu in één lengte (36,5 inch) op voorraad; controleer de maat bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
