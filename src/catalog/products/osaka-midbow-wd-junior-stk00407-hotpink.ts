import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website could not be read on 2026-12-10, so no brand claims; the bol.com link was confirmed by the owner.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/osaka-midbow-wd-junior-stk00407-hotpink';

export const osakaMidbowWdJuniorStk00407Hotpink: Product = {
  slug: 'osaka-midbow-wd-junior-stk00407-hotpink',
  brand: 'Osaka',
  name: 'Osaka Midbow WD Junior',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  // Same stick confirmed by the owner on 2026-12-10 (bol.com lists another EAN).
  bolProductUrl:
    'https://www.bol.com/nl/nl/p/osaka-mid-bow-wd-junior/9300000353389675/',
  imageAlt: 'Osaka Midbow WD Junior hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/3/9/397697_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'veld',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey plaatst deze stick bij de veldhockeysticks.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'beginner',
    source: 'editorial-estimate',
    sourceLabel:
      'Junior met weinig carbon (10%) en een lage prijs. Eigen inschatting.',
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
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: MidBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 10,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 10%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [25, 26, 29],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 30.95,
    source: 'partner-shop',
    sourceLabel:
      'Laagste verkoopprijs bij PassaHockey volgens de productfeed op de controledatum. Geen adviesprijs van het merk.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel:
      'Voorraad volgens de productfeed van PassaHockey op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Juniorstick van Osaka met mid bow en 10% carbon, bij PassaHockey in drie lengtes van 25 tot 29 inch. Een lichte instap voor jonge beginners.',
  strengths: {
    value: ['Mid bow: een allround kromming die bij veel posities kan passen', 'Weinig carbon (10%): vergevingsgezind bij het aannemen van de bal'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Lengte is bij jonge spelers bepalend: meet vooraf na', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
