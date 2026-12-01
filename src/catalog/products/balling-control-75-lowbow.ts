import type { Product } from '../types';

// Source: Balling Hockey EU (ballinghockey.com, Control 75 Lowbow Frost), product page seen by the owner
// on 2026-12-01; lengths, stock and photo from Jumbo Sports (feed and product page of the same day).
// The number in a Balling model name is its carbon percentage (owner, 2026-12-01), so 75%; the page also
// files the stick under "75% Carbon", and Jumbo Sports states 75% too.
const CHECKED = '2026-12-01';
const BRAND_URL = 'https://www.ballinghockey.com/products/control-75-lowbow-frost-blue';
const JUMBO_URL = 'https://www.jumbosports.com/balling-control-75-lowbow-3453367011';

export const ballingControl75Lowbow: Product = {
  slug: 'balling-control-75-lowbow',
  brand: 'Balling',
  name: 'Balling Control 75 Lowbow',
  dataStatus: 'verified',
  imageAlt: 'Balling Control 75 Lowbow hockeystick',
  imageUrl: 'https://www.jumbosports.com/media/catalog/product/3/4/3453367011_1_1.png',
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
    sourceLabel: 'Balling noemt geen niveau. Eigen inschatting op basis van het carbonpercentage (75%).',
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
    sourceLabel: 'Balling noemt dit model een Lowbow ("The lowbow profile still keeps the stick capable in skill situations").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 75,
    source: 'brand-website',
    sourceLabel:
      'Het getal in de modelnaam van Balling is het carbonpercentage (Control 75 is 75%). De Balling-pagina plaatst de stick ook in de categorie "75% Carbon", en Jumbo Sports vermeldt ook 75%.',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5],
    source: 'partner-shop',
    sourceLabel: 'Lengte die Jumbo Sports op 2026-12-01 op voorraad had, volgens de productpagina en de productfeed. Op de Balling-website staat ook 37,5 inch.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 210,
    source: 'brand-website',
    sourceLabel: 'Reguliere prijs zoals vermeld op de officiële Balling-website (Control 75 Lowbow Frost).',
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
    'Een stick voor aanname en controle, met lowbow en 75% carbon. Een logische richting voor ervaren spelers die een zachter, meer geabsorbeerd contact willen met toch een lowbow voor vaardigheden.',
  strengths: {
    value: [
      'Balling richt dit model op touch en controle: zachter contact, minder terugkaatsing en een rustige aanname',
      'Lowbow: kan passen bij wie liften en vaardigheden wil uitvoeren',
      'Met 75% carbon een stevige stick met behoud van gevoel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling en Jumbo Sports vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Veel carbon is minder vergevingsgezind bij het aannemen; voor beginners meestal niet de eerste keuze',
      'De kromming in millimeters noemt Balling bij dit model niet',
      'Bij Jumbo Sports nu in één lengte (36,5 inch) op voorraad; controleer de maat bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling en Jumbo Sports vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
