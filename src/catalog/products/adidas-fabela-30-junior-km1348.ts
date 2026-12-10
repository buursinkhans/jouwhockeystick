import type { Product } from '../types';

// Sources: PassaHockey (PassaSports) product feed, read 2026-12-09, for specs, price and stock;
// Brand website and bol.com could not be read on 2026-12-10 (HTTP 429 and 403), so no brand or bol.com claims.
// Editorial text is our own assessment. Checked 2026-12-10.
const CHECKED = '2026-12-10';
const PASSA_URL =
  'https://www.passasports.nl/adidas-fabela-30-junior-km1348';

export const adidasFabela30JuniorKm1348: Product = {
  slug: 'adidas-fabela-30-junior-km1348',
  brand: 'adidas',
  name: 'adidas Fabela .30 Junior',
  dataStatus: 'verified',
  passaSportsProductUrl: PASSA_URL,
  imageAlt: 'adidas Fabela .30 Junior hockeystick',
  imageUrl: 'https://cdn.sportshop.com/catalog/product/600/600/4/0/402727_1.jpg',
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
      'Junior: geen ervaren-niveau. Eigen inschatting op basis van de pro bow en het carbonpercentage (30%).',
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
    value: 30,
    source: 'partner-shop',
    sourceLabel:
      'PassaHockey vermeldt een carbonpercentage van 30%.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [32, 33, 35],
    source: 'partner-shop',
    sourceLabel:
      'Lengtes die volgens de productfeed van PassaHockey leverbaar waren op de controledatum.',
    sourceUrl: PASSA_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 73.95,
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
    'Juniorstick van adidas met pro bow en 30% carbon, bij PassaHockey in 32, 33 en 35 inch. Kan passen bij jonge spelers die al met een hogere kromming willen werken.',
  strengths: {
    value: ['Pro bow: de kromming zit hoger in de stick, wat kan passen bij wie veel wil passen', 'Gemiddeld carbonpercentage (30%): een balans tussen balgevoel en slagkracht'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: ['Pro bow vraagt even wennen voor wie nog weinig met de bal heeft gewerkt', 'Gegevens uit de productomschrijving van PassaHockey; nog niet met de website van het merk vergeleken'],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de gegevens in de productfeed van PassaHockey en wat de bron niet vermeldt.',
    lastVerifiedAt: CHECKED,
  },
};
