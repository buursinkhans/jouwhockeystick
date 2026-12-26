import { AFFILIATE_LINKS_ENABLED } from '@/lib/affiliateSwitch';

/**
 * A text about the fee: the first while affiliate links are on, the second while they are off
 * (affiliateSwitch.ts). Every sentence on the site that says whether we earn something goes through here.
 */
export function partnerText(on: string, off: string): string {
  return AFFILIATE_LINKS_ENABLED ? on : off;
}

/**
 * Partner-link disclosure, in two sizes: a short label at every shop button
 * and one sentence per advice result and product page. The full
 * explanation lives on /methodiek#partnerlinks.
 */
export const PARTNER_LINK_LABEL = partnerText('Partnerlink', 'Link zonder vergoeding');

export const PARTNER_LINK_NOTE = partnerText(
  'Links naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports zijn partnerlinks: we kunnen een vergoeding krijgen als je via zo’n link koopt.',
  'Links naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports zijn gewone links: we krijgen geen vergoeding als je via zo’n link koopt.',
);

/** The fixed sentence in social captions; marketing/sites/jouwhockeystick.json and docs/instagram.md hold the same one (partnerMention.test.ts). */
export const SOCIAL_SHOP_LINK_NOTE = partnerText(
  "Op de site staan partnerlinks naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Koop je via zo'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies.",
  'Op de site staan links naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Wij krijgen geen vergoeding als je daar iets koopt.',
);

export const PARTNER_LINK_URL = '/methodiek#partnerlinks';

/** How the disclosure names each shop other than bol.com. */
export const SHOP_SELLER_NAMES = {
  passasports: 'PassaHockey (PassaSports)',
  plutosport: 'Plutosport',
  hockeycity: 'HockeyCity',
  daka: 'Daka',
  decathlon: 'Decathlon',
  jumbosports: 'Jumbo Sports',
} as const;

const joinShops = (shops: readonly string[]) =>
  shops.length <= 1
    ? (shops[0] ?? '')
    : `${shops.slice(0, -1).join(', ')} en ${shops[shops.length - 1]}`;

const seller = (shops: readonly string[]) =>
  shops.length === 1
    ? `${shops[0]} is dan de verkoper.`
    : 'De winkel waar je koopt, is dan de verkoper.';

/** For sticks that bol.com does not sell, but other partner shops do. */
export function notAtBolNote(shops: readonly string[]): string {
  return `Niet te koop bij bol.com, wel bij ${joinShops(shops)}. ${seller(shops)}`;
}

/** For feed-imported sticks: we have not checked bol.com, so we say nothing about it. */
export function sellerNote(shops: readonly string[]): string {
  return shops.length === 1
    ? `${shops[0]} is de verkoper.`
    : 'De winkel waar je koopt, is de verkoper.';
}
