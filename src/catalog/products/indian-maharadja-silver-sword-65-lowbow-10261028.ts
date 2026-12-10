import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website could not be read on 2026-12-10, so no brand claims; the bol.com link is matched on EAN.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/indian-maharadja-silver-sword-65-lowbow-10261028';

export const indianMaharadjaSilverSword65Lowbow10261028: Product = {
  slug: 'indian-maharadja-silver-sword-65-lowbow-10261028',
  brand: 'The Indian Maharadja',
  name: 'Indian Maharadja Silver Sword 65 LowBow',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  // Same EAN (8721399040447) as in the PassaHockey feed, found through the bol.com API on 2026-12-10.
  bolProductUrl:
    'https://www.bol.com/nl/nl/p/the-indian-maharadja-silver-sword-65-lowbow-hockeystick/9300000301859880/',
  imageAlt: 'Indian Maharadja Silver Sword 65 LowBow hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/0/402810_1.jpg',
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
    value: 'gevorderd',
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van het hoge carbonpercentage (65%) en de prijs.',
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
    value: 'lowbow',
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt "Type kromming: LowBow".',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 65,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 65%.',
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
    value: 117.95,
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
    'Veldstick van The Indian Maharadja met low bow en 65% carbon, bij PassaHockey in 36,5 en 37,5 inch. Kan passen bij gevorderde spelers die de bal willen liften en slepen.',
  strengths: {
    value: ['Lage kromming: kan passen bij spelers die de bal willen liften en slepen', 'Veel carbon (65%): een stijve stick die veel slagkracht kan geven'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Hoog carbonpercentage: minder balgevoel dan bij sticks met weinig carbon', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
