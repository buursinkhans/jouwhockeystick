import type { Product } from '../types';

// Source: Balling Hockey EU (ballinghockey.com, Balance 55 Probow Mauve), product page seen by the owner
// on 2026-12-01; lengths, stock and photo from Jumbo Sports (feed and product page of the same day).
const CHECKED = '2026-12-01';
const BRAND_URL = 'https://www.ballinghockey.com/products/balance-55-probow-mauve';
const JUMBO_URL = 'https://www.jumbosports.com/balling-balance-55-probow-3453367018';

export const ballingBalance55Probow: Product = {
  slug: 'balling-balance-55-probow',
  brand: 'Balling',
  name: 'Balling Balance 55 Probow',
  dataStatus: 'verified',
  imageAlt: 'Balling Balance 55 Probow hockeystick',
  imageUrl: 'https://www.jumbosports.com/media/catalog/product/3/4/3453367018_1_1.png',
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
      'Balling noemt spelers die hun techniek verstevigen ("designed for players solidifying their technique"). Eigen inschatting op basis van het carbonpercentage (55%).',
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
    value: 'probow',
    source: 'brand-website',
    sourceLabel: 'Balling noemt dit model een Probow, met een kromming van 24 mm op 250 mm ("24mm Probow curve, placed at 250mm").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 55,
    source: 'brand-website',
    sourceLabel: 'Balling vermeldt 55% carbon en veel glasvezel ("Built with 55% carbon and high fiberglass content").',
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
    value: 150,
    source: 'brand-website',
    sourceLabel: 'Prijs zoals vermeld op de officiële Balling-website (Balance 55 Probow Mauve).',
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
    'Een gebalanceerde stick met probow en 55% carbon, voor spelers die hun techniek verstevigen. Een logische richting als je een zachtere, wendbare stick zoekt om door herhaling te leren.',
  strengths: {
    value: [
      'Probow met 24 mm kromming op 250 mm: kan passen bij wie passes, flicks en balbeweging over het hele veld wil uitvoeren',
      'Met 55% carbon en veel glasvezel voelt hij doorgaans zachter en soepeler dan een stijvere stick',
      'Balling noemt hem geschikt om door herhaling te leren zonder respons te verliezen',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Met veel glasvezel minder stijf dan sticks met meer carbon; ambitieuze spelers kunnen hem sneller ontgroeien',
      'Bij Jumbo Sports nu in één lengte (36,5 inch) op voorraad; controleer de maat bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
