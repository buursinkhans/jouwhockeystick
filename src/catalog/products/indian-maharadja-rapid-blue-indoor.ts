import type { Product } from '../types';

// Specs from a bol.com listing (seller: LiWell B.V. as manufacturer), not from
// the brand's own site. Values are copied as printed on the listing; package
// weight and the "was" price are left out. The listing text says a 22 mm
// curve while the spec table says 24 mm, so no curve height is used.
const SOURCE =
  'https://www.bol.com/nl/nl/p/indian-maharadja-rapid-blue-indoor-hockeystick/9300000399902891/';
const CHECKED = '2026-12-01';

export const indianMaharadjaRapidBlueIndoor: Product = {
  slug: 'indian-maharadja-rapid-blue-indoor',
  brand: 'The Indian Maharadja',
  name: 'The Indian Maharadja Rapid Blue Zaalhockeystick',
  dataStatus: 'verified',
  bolProductUrl: SOURCE,
  passaSportsProductUrl:
    'https://www.passasports.nl/indian-maharadja-rapid-blue-hout-indoor-10261062',
  imageAlt: 'The Indian Maharadja Rapid Blue Zaalhockeystick',
  imageUrl: 'https://media.s-bol.com/vG5PmN8EpDXm/281RMkM/265x840.jpg',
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
      'De listing vermeldt "Niveau: Beginner" en omschrijft de stick als geschikt voor beginnende spelers.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  recommendedPositions: {
    value: ['verdediger', 'middenvelder', 'aanvaller'],
    source: 'editorial-estimate',
    sourceLabel: 'De listing noemt geen specifieke positie.',
    lastVerifiedAt: CHECKED,
  },
  bowProfile: {
    value: 'midbow',
    source: 'partner-shop',
    sourceLabel: 'De listing vermeldt "Type kromming: Mid bow".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 0,
    source: 'partner-shop',
    sourceLabel:
      'De listing vermeldt "Percentage carbon: 0 %" en "Materiaal: Hout".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5],
    source: 'partner-shop',
    sourceLabel: 'De listing toont 36,5 inch.',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 41.95,
    source: 'partner-shop',
    sourceLabel:
      'Verkoopprijs op bol.com op de controledatum (geen adviesprijs van het merk).',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  stock: {
    value: 'available',
    source: 'partner-shop',
    sourceLabel:
      'Bol.com toonde op de controledatum "Op voorraad. Voor 15:00 uur besteld, vrijdag in huis".',
    sourceUrl: SOURCE,
    lastVerifiedAt: CHECKED,
  },
  summary:
    'Een houten zaalstick van The Indian Maharadja met mid bow en Mulberry-hout, op bol.com in 36,5 inch. Kan passen bij beginnende zaalspelers.',
  strengths: {
    value: [
      'Houten stick zonder carbon, een instapkeuze voor de zaal',
      'Mid bow met een gebruiksvriendelijk profiel',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de op bol.com vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'Alleen 36,5 inch gevonden; de listing noemt "Kinderen" als doelgroep, wat niet bij deze lengte past',
      'De listing is op onderdelen tegenstrijdig (kromming 22 of 24 mm), dus controleer de details bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel:
      'Eigen inschatting op basis van de op bol.com vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
