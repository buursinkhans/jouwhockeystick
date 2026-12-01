import type { Product } from '../types';

// Source: Balling Hockey EU (ballinghockey.com, Evo 40 Lowbow Frost Blue), product page seen by the owner
// on 2026-12-01; lengths, stock and photo from Jumbo Sports (feed and product page of the same day).
// The page text says "Evo 40 Lowbow Blush" under the title "Evo 40 Lowbow Frost": the facts below are
// the same for both and come from the text.
const CHECKED = '2026-12-01';
const BRAND_URL = 'https://www.ballinghockey.com/products/evo-40-lowbow-frost-blue';
const JUMBO_URL = 'https://www.jumbosports.com/balling-evo-40-lowbow-3453367019';

export const ballingEvo40Lowbow: Product = {
  slug: 'balling-evo-40-lowbow',
  brand: 'Balling',
  name: 'Balling Evo 40 Lowbow',
  dataStatus: 'verified',
  imageAlt: 'Balling Evo 40 Lowbow hockeystick',
  imageUrl: 'https://www.jumbosports.com/media/catalog/product/3/4/3453367019_1_3.png',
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
      'Balling noemt spelers die zich ontwikkelen ("developing players"). Eigen inschatting op basis van het carbonpercentage (40%).',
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
    value: 'lowbow',
    source: 'brand-website',
    sourceLabel: 'Balling noemt dit model een Lowbow ("The lower curve position helps make lifting, carrying and basic skill execution feel more natural").',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  carbonPercentage: {
    value: 40,
    source: 'brand-website',
    sourceLabel: 'Het getal in de modelnaam van Balling is het carbonpercentage (Evo 40 is 40%); de pagina plaatst de stick ook in de categorie "40% Carbon".',
    sourceUrl: BRAND_URL,
    lastVerifiedAt: CHECKED,
  },
  lengthsInches: {
    value: [36.5],
    source: 'partner-shop',
    sourceLabel: 'Lengte die Jumbo Sports op 2026-12-01 op voorraad had, volgens de productpagina en de productfeed. Op de Balling-website staan ook kortere lengtes, zoals 34 inch.',
    sourceUrl: JUMBO_URL,
    lastVerifiedAt: CHECKED,
  },
  priceIndicativeEur: {
    value: 125,
    source: 'brand-website',
    sourceLabel: 'Prijs zoals vermeld op de officiële Balling-website (Evo 40 Lowbow Frost).',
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
    'Een zachtere stick met lowbow en 40% carbon, voor spelers die zich technisch ontwikkelen. Een logische richting als je meer wilt dan een instapstick zonder een veeleisende stick te kopen.',
  strengths: {
    value: [
      'Lowbow: kan passen bij wie liften, dragen en basisvaardigheden natuurlijker wil laten voelen',
      'Met 40% carbon een gemiddelde stijfheid: een balans tussen balgevoel en slagkracht',
      'Balling noemt de zachtere constructie gecontroleerd en toegankelijk voor spelers in ontwikkeling',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
  pointsOfAttention: {
    value: [
      'De kromming in millimeters noemt Balling bij dit model niet',
      'Bij Jumbo Sports nu in één lengte (36,5 inch) op voorraad; controleer de maat bij de winkel',
    ],
    source: 'editorial-estimate',
    sourceLabel: 'Eigen inschatting op basis van de door Balling vermelde specificaties.',
    lastVerifiedAt: CHECKED,
  },
};
