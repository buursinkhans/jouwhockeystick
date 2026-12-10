import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website could not be read on 2026-12-10, so no brand claims; the bol.com link is matched on EAN.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/brabo-pure-20-indoor-31566260000';

export const braboPure20Indoor31566260000: Product = {
  slug: 'brabo-pure-20-indoor-31566260000',
  brand: 'Brabo',
  name: 'Brabo Pure 20 Indoor',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  // Same EAN (8717264884704) as in the PassaHockey feed, found through the bol.com API on 2026-12-10.
  bolProductUrl:
    'https://www.bol.com/nl/nl/p/brabo-brabo-it-pure-20-tie-dye-unisex-hockeystick-tie-dye/9300000331905564/',
  imageAlt: 'Brabo Pure 20 Indoor hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/0/408706_1.jpg',
  imageSourceUrl: PASSA_URL,
  discipline: {
    value: 'zaal',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey plaatst deze stick bij zaalhockey.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'beginner',
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van het lage carbonpercentage (20%) en de prijs.',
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
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: ProBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 20,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 20%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5, 37.5],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 35.95,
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
    'Zaalstick van Brabo met pro bow en 20% carbon, bij PassaHockey in 36,5 en 37,5 inch. Een instapstick om zaalhockey mee te verkennen.',
  strengths: {
    value: ['Weinig of geen carbon (20%): vergevingsgezind bij het aannemen van de bal', 'Pro bow: de kromming zit hoger, wat kan passen bij wie veel wil passen'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Pro bow kan even wennen voor wie net begint, dus vergelijk de kromming met wat je nu speelt', 'Twee lengtes bij PassaHockey', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
