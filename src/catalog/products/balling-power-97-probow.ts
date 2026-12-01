import type { Product } from '../types';

// Source: Balling Hockey EU (ballinghockey.com, Power 97 Probow Aqua Green), product page seen by the owner
// on 2026-12-01. The number in a Balling model name is its carbon percentage (owner, 2026-12-01), so 97%;
// Jumbo Sports says 97% too and gives the lengths, stock and photo (feed and product page of the same day).
const CHECKED = '2026-12-01';
const BRAND_URL = 'https://www.ballinghockey.com/products/power-97-probow-aqua-green';
const JUMBO_URL = 'https://www.jumbosports.com/balling-power-97-probow-3453367008';

export const ballingPower97Probow: Product = {
  slug: 'balling-power-97-probow',
  brand: 'Balling',
  name: 'Balling Power 97 Probow',
  dataStatus: 'verified',
  imageAlt: 'Balling Power 97 Probow hockeystick',
  imageUrl: 'https://www.jumbosports.com/media/catalog/product/3/4/3453367008_1_1.png',
  imageSourceUrl: JUMBO_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel: 'Jumbo Sports omschrijft dit als hockeystick en noemt het geen zaalstick.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'ervaren',
    source: 'editorial-estimate',
    sourceLabel: 'Balling noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (97%).',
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
    sourceLabel: 'Balling noemt dit model een Probow ("The probow profile allows the ball to move naturally through every phase of play").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 97,
    source: 'brand-website',
    sourceLabel:
      'Het getal in de modelnaam van Balling is het carbonpercentage (Power 97 is 97%). Jumbo Sports vermeldt ook 97%. De Balling-pagina plaatst de stick in de categorie "100% Carbon".',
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
    value: 295,
    source: 'brand-website',
    sourceLabel: 'Reguliere prijs zoals vermeld op de officiële Balling-website (Power 97 Probow Aqua).',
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
    'Een stijve topstick met probow en 97% carbon uit de Power-lijn, voor ervaren spelers. Een logische richting als je veel slagkracht zoekt in een gebalanceerde vorm.',
  strengths: {
    value: [
      'Probow: Balling noemt een gebalanceerd gevoel met vloeiend balgevoel en betrouwbare verdeling',
      'Met 97% carbon een stijve stick die veel slagkracht kan geven',
      'Balling beschrijft de kracht als gecontroleerd ("controlled rather than forced")',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling en Jumbo Sports vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Veel carbon is minder vergevingsgezind bij het aannemen; voor beginners meestal niet de eerste keuze',
      'De tekst van de Balling-pagina noemt het carbonpercentage niet; het zit in de modelnaam',
      'Bij Jumbo Sports nu in één lengte (36,5 inch) op voorraad; controleer de maat bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling en Jumbo Sports vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
