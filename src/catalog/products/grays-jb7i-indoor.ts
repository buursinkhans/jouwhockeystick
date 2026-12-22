import type { Product } from '../types';

// Specs from Grays' own product page; the bol.com listing (EAN 5039044463064)
// supplies the shop link only. Grays states no carbon percentage and no level.
const SOURCE =
  'https://www.grays-hockey.eu/collections/indoor-hockey-sticks/products/jumbow-7i-indoor-hockey-stick';
const BOL =
  'https://www.bol.com/nl/nl/p/grays-7i-jumbow-indoor-senior-zaalhockeystick-blauw-zilver/9300000365346423/';
const CHECKED = '2026-12-22';

export const graysJb7iIndoor: Product = {
  slug: 'grays-jb7i-indoor',
  brand: 'Grays',
  name: 'Grays JB7i Indoor Hockey Stick',
  dataStatus: 'verified',
  bolProductUrl: BOL,
  imageAlt: 'Grays JB7i zaalhockeystick',
  imageUrl:
    'https://www.grays-hockey.eu/cdn/shop/files/HBAN25WoodenSticksJB7iJumbowWoodHybridIndoorHockeyStickBlue_Silver.jpg',
  imageSourceUrl: SOURCE,
  discipline: {
    value: 'zaal',
    source: 'brand-website',
    sourceLabel:
      'Grays voert dit model in de collectie "Indoor Hockey Sticks".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'gevorderd',
    source: 'editorial-estimate',
    sourceLabel:
      'Grays noemt geen niveau. Ingeschat als gevorderd: een Jumbow-blad voor drag flicks en een adviesprijs van €150.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['verdediger', 'middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel: 'Grays noemt geen specifieke positie voor dit zaalmodel.',
    lastVerifiedAt: CHECKED,
  },
  // No bowProfile: Grays calls it a Jumbow blade, which is not one of our bow profiles.
  lengthsInches: {
    value: [36.5, 37.5],
    source: 'brand-website',
    sourceLabel: 'Maten die Grays op de productpagina aanbiedt.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 150,
    source: 'brand-website',
    sourceLabel:
      'Adviesprijs van Grays op de controledatum; bij bol.com kan de prijs afwijken.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'editorial-estimate',
    sourceLabel: 'Geen live voorraadkoppeling, weergegeven als indicatie.',
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Een zaalstick van Grays met een Jumbow-blad en een houtcomposiet-hybride opbouw, in 36,5" en 37,5".',
  strengths: {
    value: [
      'Jumbow-blad dat Grays koppelt aan drag flicks',
      'Houtcomposiet met aramide en glasvezel, volgens Grays voor gevoel en duurzaamheid',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de door Grays vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Carbonpercentage, gewicht en niveau worden door Grays niet vermeld',
      'Alleen in 36,5" en 37,5" verkrijgbaar',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de door Grays vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
