import type { Product } from '../types';

// Specs from a bol.com listing (manufacturer: Kubus Sports), not from the
// brand's own site. Values are copied as printed on the listing; package
// weight is left out because it is not the weight of the stick.
const SOURCE =
  'https://www.bol.com/nl/nl/p/brabo-brabo-it-o-geez-navy-white-unisex-hockeystick-navy-white/9300000331905559/';
const CHECKED = '2026-12-08';

export const braboOgeezNavyWhiteJuniorIndoor: Product = {
  slug: 'brabo-ogeez-navy-white-junior-indoor',
  brand: 'Brabo',
  name: "Brabo IT O'GEEZ Navy/White Junior Indoor Hockeystick",
  dataStatus: 'verified',
  bolProductUrl: SOURCE,
  imageAlt: "Brabo IT O'GEEZ Navy/White Junior Indoor hockeystick",
  imageUrl: 'https://media.s-bol.com/Y3jl4NlNm2rM/79xrAVO/550x510.jpg',
  imageSourceUrl: SOURCE,
  discipline: {
    value: 'zaal',
    source: 'partner-shop',
    sourceLabel:
      'De bol.com-listing vermeldt "Geschikt voor type hockey: Zaalhockey".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  experienceLevel: {
    value: 'beginner',
    source: 'partner-shop',
    sourceLabel:
      'De listing vermeldt "Niveau: Beginner" en "Doelgroep: Kinderen".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['verdediger', 'middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel: 'De listing noemt geen specifieke positie.',
    lastVerifiedAt: CHECKED,
  },
  // No bowProfile: de listing vermeldt "Straight bow" met een kromming van 24 mm; die twee gegevens passen niet eenduidig op onze bow-indeling, daarom niet ingevuld.
  carbonPercentage: {
    value: 0,
    source: 'partner-shop',
    sourceLabel:
      'De listing vermeldt "Percentage carbon: 0 %" met materiaal glasvezel en hout.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [35],
    source: 'partner-shop',
    sourceLabel: 'De listing toont alleen 35 inch.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 43.95,
    source: 'partner-shop',
    sourceLabel:
      'Verkoopprijs zoals op bol.com getoond op de controledatum (geen adviesprijs van het merk).',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel:
      'Bol.com toonde op de controledatum "Op voorraad. Voor 22:00 uur besteld, morgen in huis".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  summary:
    "Een junior-zaalstick van Brabo (O'Geez-lijn) zonder carbon, bedoeld voor beginnende zaalspelers.",
  strengths: {
    value: [
      'Zaalstick zonder carbon, een logische eerste zaalstick voor jeugdspelers',
      'Volgens de omschrijving licht en wendbaar in kleine ruimtes',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de op bol.com vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Gegevens komen van een winkel-listing op bol.com, niet van Brabo zelf; geen modeljaar vermeld',
      'Alleen in 35 inch gevonden; controleer de lengte bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de op bol.com vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
