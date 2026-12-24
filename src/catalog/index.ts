import { getDiscipline } from './discipline';
import type { Brand, Discipline, Product } from './types';
import { PASSAHOCKEY_PRODUCTS } from './imported/passahockey';
import { PLUTOSPORT_PRODUCTS } from './imported/plutosport';
import { HOCKEYCITY_PRODUCTS } from './imported/hockeycity';
import { PASSAHOCKEY_LIVE_PRICES } from './imported/passaPrices';
import { withLivePrice } from './livePrice';
import { withDaka, withDecathlon, withHockeyCity, withJumbo, withPlutosport } from './offers';
import { HOCKEYCITY_OFFERS } from './offers/hockeyCity';
import { DAKA_OFFERS } from './offers/daka';
import { DAKA_PRODUCTS } from './imported/daka';
import { DECATHLON_OFFERS } from './offers/decathlon';
import { DECATHLON_PRODUCTS } from './imported/decathlon';
import { JUMBO_OFFERS } from './offers/jumbo';
import { JUMBO_PRODUCTS } from './imported/jumbo';
import { PLUTOSPORT_MATCHES } from './offers/matches';

export { getDiscipline };
import { graysJb6Composite } from './products/grays-jb6-composite';
import { graysJb10Composite } from './products/grays-jb10-composite';
import { braboEliteFiveWtbLb } from './products/brabo-elite-five-wtb-lb';
import { braboEliteXOneLb } from './products/brabo-elite-x-one-lb';
import { jdhX01MidBow } from './products/jdh-x01-mid-bow';
import { jdhX93ProBow } from './products/jdh-x93-pro-bow';
import { princessCompetition1StarProbow } from './products/princess-competition-1-star-probow';
import { princessPremium4k10StarSg9Lb } from './products/princess-premium-4k-10-star-sg9-lb';
import { graysAuraGtJunior } from './products/grays-aura-gt-junior';
import { jdhJuniorMidBow } from './products/jdh-junior-mid-bow';
import { jdhX60Lowbow } from './products/jdh-x60-lowbow-x60lbgn';
import { jdhX79LowbowHook } from './products/jdh-x79-lowbow-hook-x79lbhgn';
import { osakaMidbow10 } from './products/osaka-midbow-10-stk00262-retroblue-s';
import { osakaFuturelab40Probow } from './products/osaka-futurelab-40-probow-stk00239';
import { osakaFuturelab70Lowbow } from './products/osaka-futurelab-70-lowbow-stk00400-greenash';
import { braboGforceEliteXOneLbJr } from './products/brabo-gforce-elite-x-one-lb-jr';
import { princessCompetitionJr3k10Star } from './products/princess-competition-jr-3k-10-star';
import { princessPremiumJr4k10Star } from './products/princess-premium-jr-4k-10-star';
import { graysJb12PlusComposite } from './products/grays-jb12-plus-composite';
import { graysPb11PlusComposite } from './products/grays-pb11-plus-composite';
import { graysDb10PlusComposite } from './products/grays-db10-plus-composite';
import { adidasEstro4 } from './products/adidas-estro-4';
import { adidasEstro75Le } from './products/adidas-estro-75-le';
import { graysPb10xiCompositeIndoor } from './products/grays-pb10xi-composite-indoor';
import { graysJb8xiCompositeIndoor } from './products/grays-jb8xi-composite-indoor';
import { graysDb7xiCompositeIndoor } from './products/grays-db7xi-composite-indoor';
import { graysPb9iIndoor } from './products/grays-pb9i-indoor';
import { graysJb7iIndoor } from './products/grays-jb7i-indoor';
import { princessCompetitionJr10StarIndoor } from './products/princess-competition-jr-10-star-indoor';
import { grays6iDynabowIndoor } from './products/grays-6i-dynabow-indoor';
import { grays4iDynabowIndoor } from './products/grays-4i-dynabow-indoor';
import { scoopIndoorMidBow20Carbon } from './products/scoop-indoor-mid-bow-20-carbon';
import { scoopWdnJuniorIndoor } from './products/scoop-wdn-junior-indoor';
import { indianMaharadjaBlackSparkWoodIndoor } from './products/indian-maharadja-black-spark-wood-indoor';
import { indianMaharadjaGravity00Midbow } from './products/indian-maharadja-gravity-00-midbow';
import { indianMaharadjaArcticWoodIndoor } from './products/indian-maharadja-arctic-wood-indoor';
import { tk3ControlBowJuniorIndoor } from './products/tk-3-control-bow-junior-indoor';
import { adidasYoungstar102627 } from './products/adidas-youngstar-10-2627';
import { graysImpulseGtJunior } from './products/grays-impulse-gt-junior';
import { braboOgeezPinkAquaJuniorIndoor } from './products/brabo-ogeez-pink-aqua-junior-indoor';
import { braboOgeezSnowleopardJunior } from './products/brabo-ogeez-snowleopard-junior';
import { osakaProTourGf20Junior } from './products/osaka-pro-tour-gf-20-junior';
import { tkMaxiJunior } from './products/tk-maxi-junior';
import { princessCompetitionJunior3StarJbow } from './products/princess-competition-junior-3-star-jbow';
import { indianMaharadjaRedJunior } from './products/indian-maharadja-red-junior';
import { stagMagicJrBowJunior } from './products/stag-magic-jr-bow-junior';
import { adidasFabela302627 } from './products/adidas-fabela-30-2627';
import { adidasEstro602627 } from './products/adidas-estro-60-2627';
import { osakaProTour4020 } from './products/osaka-pro-tour-40-20';
import { ritualSpecialist55 } from './products/ritual-specialist-55';
import { reeceAlphaJr } from './products/reece-alpha-jr';
import { raviJuniorMidBow } from './products/ravi-junior-mid-bow';
import { raviJunior30Carbon } from './products/ravi-junior-30-carbon';
import { raviJuniorLowBow50Carbon } from './products/ravi-junior-low-bow-50-carbon';
import { osakaStick1SeriesJunior } from './products/osaka-stick-1-series-junior';
import { princessCompetitionJunior1StarJbow } from './products/princess-competition-junior-1-star-jbow';
import { indianMaharadjaPro10Junior } from './products/indian-maharadja-pro-10-junior';
import { scoopWdnJuniorVeld } from './products/scoop-wdn-junior-veld';
import { graysAftershockUltrabow } from './products/grays-aftershock-ultrabow';
import { csign20CarbonMidBow } from './products/csign-20-carbon-mid-bow';
import { csign40CarbonLowBow } from './products/csign-40-carbon-low-bow';
import { stagMatrix75Carbon } from './products/stag-matrix-75-carbon';
import { indianMaharadjaBlade10 } from './products/indian-maharadja-blade-10';
import { reeceNoxx600 } from './products/reece-noxx-600';
import { raviMidBow70Carbon } from './products/ravi-mid-bow-70-carbon';
import { raviProBow50Carbon } from './products/ravi-pro-bow-50-carbon';
import { y1LbX2 } from './products/y1-lb-x2';
import { y1Glg30 } from './products/y1-glg-30';
import { y1Glg50 } from './products/y1-glg-50';
import { scoopWdnZaalJunior } from './products/scoop-wdn-zaal-junior';
import { reeceInAlphaJr } from './products/reece-in-alpha-jr';
import { grays200iUltrabowIndoor } from './products/grays-200i-ultrabow-indoor';
import { graysDb2xiDynabowIndoor } from './products/grays-db2xi-dynabow-indoor';
import { graysJb3xiJumbowIndoor } from './products/grays-jb3xi-jumbow-indoor';
import { adidasEstro10Indoor } from './products/adidas-estro-10-indoor';
import { indianMaharadjaBlackMonoIndoor } from './products/indian-maharadja-black-mono-indoor';
import { adidasEstro10JuniorIndoor } from './products/adidas-estro-10-junior-indoor';
import { adidasEstro60Indoor } from './products/adidas-estro-60-indoor';
import { indianMaharadjaSwiftJuniorIndoor } from './products/indian-maharadja-swift-junior-indoor';
import { y1IndoorMidBowW1 } from './products/y1-indoor-mid-bow-w1';
import { y1IndoorLowBowC50 } from './products/y1-indoor-low-bow-c50';
import { malikLowbow2 } from './products/malik-lowbow-2';
import { malikLowbow4Junior } from './products/malik-lowbow-4-junior';
import { osakaMidbowHoutIndoorJunior } from './products/osaka-midbow-hout-indoor-junior';
import { osakaProbowGfIndoorJunior } from './products/osaka-probow-gf-indoor-junior';
import { graysDb5Composite } from './products/grays-db5-composite';
import { adidasYoungstar9 } from './products/adidas-youngstar-9';
import { scoopWdnSeniorVeld } from './products/scoop-wdn-senior-veld';
import { scoop48Indoor } from './products/scoop-48-indoor';
import { graysDb8Composite } from './products/grays-db8-composite';
import { graysDb6Composite } from './products/grays-db6-composite';
import { graysDb10Composite } from './products/grays-db10-composite';
import { graysJb8Composite } from './products/grays-jb8-composite';
import { graysPb8Composite } from './products/grays-pb8-composite';
import { graysMb8Composite } from './products/grays-mb8-composite';
import { graysMb7Composite } from './products/grays-mb7-composite';
import { graysAc800JumbowS } from './products/grays-ac800-jumbow-s';
import { graysAc700DynabowS } from './products/grays-ac700-dynabow-s';
import { graysAc600ProbowS } from './products/grays-ac600-probow-s';
import { graysAc500DynabowS } from './products/grays-ac500-dynabow-s';
import { indianMaharadjaYukiNeonNightHoutJunior } from './products/indian-maharadja-yuki-neon-night-hout-junior-10261053';
import { indianMaharadjaYukiTangyTwistHoutJunior } from './products/indian-maharadja-yuki-tangy-twist-hout-junior-10261052';
import { braboGForcePure40Junior3156528000 } from './products/brabo-g-force-pure-40-junior-3156528000';
import { braboTraditionalCarbon70Lowbow31561262000 } from './products/brabo-traditional-carbon-70-lowbow-31561262000';
import { braboTraditionalCarbon70Probow31561261000 } from './products/brabo-traditional-carbon-70-probow-31561261000';
import { braboPure20Probow31563461010 } from './products/brabo-pure-20-probow-31563461010';
import { braboTribute30Probow31562321020 } from './products/brabo-tribute-30-probow-31562321020';
import { graysJb6Junior27055 } from './products/grays-jb-6-junior-27055';
import { graysDynabow6Junior23274 } from './products/grays-dynabow-6-junior-23274';
import { indianMaharadjaIronBlueIndoor } from './products/indian-maharadja-iron-blue-indoor';
import { indianMaharadjaFlowJuniorIndoor } from './products/indian-maharadja-flow-junior-indoor';
import { indianMaharadjaMoveIndoor } from './products/indian-maharadja-move-indoor';
import { ballingNeo25Lowbow } from './products/balling-neo-25-lowbow';
import { ballingEvo40Lowbow } from './products/balling-evo-40-lowbow';
import { ballingPower97Probow } from './products/balling-power-97-probow';
import { ballingBalance55Probow } from './products/balling-balance-55-probow';
import { ballingControl75Lowbow } from './products/balling-control-75-lowbow';
import { braboOgeezLeopardBlackJuniorIndoor } from './products/brabo-ogeez-leopard-black-junior-indoor';
import { indianMaharadjaRapidBlueIndoor } from './products/indian-maharadja-rapid-blue-indoor';
import { indianMaharadjaAquaGlassIndoor } from './products/indian-maharadja-aqua-glass-indoor';
import { braboOgeezNavyWhiteJuniorIndoor } from './products/brabo-ogeez-navy-white-junior-indoor';
import { adidasEstro40Km1346 } from './products/adidas-estro-40-km1346';
import { adidasFabela30JuniorKm1348 } from './products/adidas-fabela-30-junior-km1348';
import { adidasIna40JuniorKm1344 } from './products/adidas-ina-40-junior-km1344';
import { adidasRuzo6Cdh029 } from './products/adidas-ruzo-6-cdh029';
import { adidasYoungstar30JuniorKm1352 } from './products/adidas-youngstar-30-junior-km1352';
import { adidasYoungstar30Km1352 } from './products/adidas-youngstar-30-km1352';
import { adidasYoungstar40JuniorKm1350 } from './products/adidas-youngstar-40-junior-km1350';
import { braboGForceTribute3031565240020 } from './products/brabo-g-force-tribute-30-31565240020';
import { braboGForceTribute5031565220000 } from './products/brabo-g-force-tribute-50-31565220000';
import { braboPure20Indoor31566260000 } from './products/brabo-pure-20-indoor-31566260000';
import { graysGt327067 } from './products/grays-gt-3-27067';
import { graysJb427058 } from './products/grays-jb-4-27058';
import { graysPb7Junior27062 } from './products/grays-pb-7-junior-27062';
import { indianMaharadjaGravity70Midbow10251006 } from './products/indian-maharadja-gravity-70-midbow-10251006';
import { indianMaharadjaSilverSword65Lowbow10261028 } from './products/indian-maharadja-silver-sword-65-lowbow-10261028';
import { jdhX1ProbowX1pbgn } from './products/jdh-x1-probow-x1pbgn';
import { osakaMidbowWdJuniorStk00407Hotpink } from './products/osaka-midbow-wd-junior-stk00407-hotpink';
import { y1Adb30StAdb3026 } from './products/y1-adb-30-st-adb-30-26';
import { y1Ah16LtdLb10StAh11026 } from './products/y1-ah16-ltd-lb-10-st-ah1-10-26';
import { y1Jlb10StJlb1026 } from './products/y1-jlb-10-st-jlb-10-26';
import { princessCompetition3StarSg9Lowbow33052042010 } from './products/princess-competition-3-star-sg9-lowbow-33052042010';
import { adidasChaosfury40Km1342 } from './products/adidas-chaosfury-40-km1342';
import { graysAc400DynabowS23247 } from './products/grays-ac400-dynabow-s-23247';
import { graysAc400DynabowSJunior23247 } from './products/grays-ac400-dynabow-s-junior-23247';
import { adidasYoungstar20Km1355 } from './products/adidas-youngstar-20-km1355';
import { adidasEstro20JuniorKm1347 } from './products/adidas-estro-20-junior-km1347';
import { graysProbow923260 } from './products/grays-probow-9-23260';
import { graysUltrabow5Junior23278 } from './products/grays-ultrabow-5-junior-23278';
import { graysMidbow423279 } from './products/grays-midbow-4-23279';
import { osakaProbow25JuniorStk00415Orangetiger } from './products/osaka-probow-25-junior-stk00415-orangetiger';

const ALL_PRODUCTS: Product[] = [
  graysJb6Composite,
  graysJb10Composite,
  braboEliteFiveWtbLb,
  braboEliteXOneLb,
  jdhX01MidBow,
  jdhX93ProBow,
  princessCompetition1StarProbow,
  princessPremium4k10StarSg9Lb,
  graysAuraGtJunior,
  jdhJuniorMidBow,
  braboGforceEliteXOneLbJr,
  princessCompetitionJr3k10Star,
  princessPremiumJr4k10Star,
  graysJb12PlusComposite,
  graysPb11PlusComposite,
  graysDb10PlusComposite,
  adidasEstro4,
  adidasEstro75Le,
  graysPb10xiCompositeIndoor,
  graysJb8xiCompositeIndoor,
  graysDb7xiCompositeIndoor,
  graysPb9iIndoor,
  princessCompetitionJr10StarIndoor,
  grays6iDynabowIndoor,
  grays4iDynabowIndoor,
  scoopIndoorMidBow20Carbon,
  scoopWdnJuniorIndoor,
  indianMaharadjaArcticWoodIndoor,
  tk3ControlBowJuniorIndoor,
  adidasYoungstar102627,
  graysImpulseGtJunior,
  braboOgeezSnowleopardJunior,
  osakaProTourGf20Junior,
  tkMaxiJunior,
  princessCompetitionJunior3StarJbow,
  indianMaharadjaRedJunior,
  stagMagicJrBowJunior,
  adidasFabela302627,
  adidasEstro602627,
  osakaProTour4020,
  ritualSpecialist55,
  reeceAlphaJr,
  raviJuniorMidBow,
  raviJunior30Carbon,
  raviJuniorLowBow50Carbon,
  osakaStick1SeriesJunior,
  princessCompetitionJunior1StarJbow,
  indianMaharadjaPro10Junior,
  scoopWdnJuniorVeld,
  graysAftershockUltrabow,
  csign20CarbonMidBow,
  csign40CarbonLowBow,
  stagMatrix75Carbon,
  indianMaharadjaBlade10,
  reeceNoxx600,
  raviMidBow70Carbon,
  raviProBow50Carbon,
  y1LbX2,
  y1Glg30,
  y1Glg50,
  scoopWdnZaalJunior,
  reeceInAlphaJr,
  grays200iUltrabowIndoor,
  graysDb2xiDynabowIndoor,
  graysJb3xiJumbowIndoor,
  adidasEstro10JuniorIndoor,
  adidasEstro10Indoor,
  indianMaharadjaBlackMonoIndoor,
  indianMaharadjaSwiftJuniorIndoor,
  y1IndoorMidBowW1,
  y1IndoorLowBowC50,
  malikLowbow2,
  malikLowbow4Junior,
  osakaMidbowHoutIndoorJunior,
  osakaProbowGfIndoorJunior,
  graysDb5Composite,
  adidasYoungstar9,
  scoopWdnSeniorVeld,
  graysDb8Composite,
  graysDb6Composite,
  graysDb10Composite,
  graysJb8Composite,
  graysPb8Composite,
  graysMb8Composite,
  graysMb7Composite,
  graysAc800JumbowS,
  graysAc700DynabowS,
  graysAc600ProbowS,
  graysAc500DynabowS,
  scoop48Indoor,
  indianMaharadjaYukiNeonNightHoutJunior,
  indianMaharadjaYukiTangyTwistHoutJunior,
  braboGForcePure40Junior3156528000,
  braboTraditionalCarbon70Lowbow31561262000,
  braboTraditionalCarbon70Probow31561261000,
  braboPure20Probow31563461010,
  braboTribute30Probow31562321020,
  graysJb6Junior27055,
  graysDynabow6Junior23274,
  indianMaharadjaMoveIndoor,
  braboOgeezPinkAquaJuniorIndoor,
  indianMaharadjaBlackSparkWoodIndoor,
  indianMaharadjaGravity00Midbow,
  adidasEstro60Indoor,
  indianMaharadjaIronBlueIndoor,
  indianMaharadjaFlowJuniorIndoor,
  jdhX60Lowbow,
  jdhX79LowbowHook,
  osakaMidbow10,
  osakaFuturelab40Probow,
  osakaFuturelab70Lowbow,
  ballingNeo25Lowbow,
  ballingEvo40Lowbow,
  ballingPower97Probow,
  ballingBalance55Probow,
  ballingControl75Lowbow,
  braboOgeezLeopardBlackJuniorIndoor,
  indianMaharadjaRapidBlueIndoor,
  indianMaharadjaAquaGlassIndoor,
  braboOgeezNavyWhiteJuniorIndoor,
  adidasEstro40Km1346,
  adidasFabela30JuniorKm1348,
  adidasIna40JuniorKm1344,
  adidasRuzo6Cdh029,
  adidasYoungstar30JuniorKm1352,
  adidasYoungstar30Km1352,
  adidasYoungstar40JuniorKm1350,
  braboGForceTribute3031565240020,
  braboGForceTribute5031565220000,
  braboPure20Indoor31566260000,
  graysGt327067,
  graysJb427058,
  graysPb7Junior27062,
  indianMaharadjaGravity70Midbow10251006,
  indianMaharadjaSilverSword65Lowbow10261028,
  jdhX1ProbowX1pbgn,
  osakaMidbowWdJuniorStk00407Hotpink,
  y1Adb30StAdb3026,
  y1Ah16LtdLb10StAh11026,
  y1Jlb10StJlb1026,
  graysJb7iIndoor,
  princessCompetition3StarSg9Lowbow33052042010,
  adidasChaosfury40Km1342,
  graysAc400DynabowS23247,
  graysAc400DynabowSJunior23247,
  adidasYoungstar20Km1355,
  adidasEstro20JuniorKm1347,
  graysProbow923260,
  graysUltrabow5Junior23278,
  graysMidbow423279,
  osakaProbow25JuniorStk00415Orangetiger,
];

/**
 * Bump whenever product data changes. Stamped on every advice result so an
 * old result can be traced back to the catalog it was calculated from.
 */
export const CATALOG_VERSION = '2026-12-01';

const VERIFICATION_FRESHNESS_MONTHS = 12;

/**
 * A product with no valid source or an expired lastVerifiedAt (older than
 * 12 months) must not be shown as active (docs/source-policy.md §3).
 */
export function isProductActive(
  product: Product,
  now: Date = new Date(),
): boolean {
  const lastVerifiedAt = new Date(product.experienceLevel.lastVerifiedAt);
  if (Number.isNaN(lastVerifiedAt.getTime())) {
    return false;
  }
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - VERIFICATION_FRESHNESS_MONTHS);
  return lastVerifiedAt >= cutoff;
}

/**
 * Every hand-curated product in the catalog, including inactive ones. Only for
 * internal checks such as the catalog health report — never for pages. Sticks
 * imported in bulk from the PassaHockey feed are separate: getImportedProducts.
 */
export function getCatalogProducts(): readonly Product[] {
  return ALL_PRODUCTS;
}

/** Sticks imported in bulk from the PassaHockey feed (src/catalog/imported/, generated). */
export function getImportedProducts(): readonly Product[] {
  return PASSAHOCKEY_PRODUCTS;
}

/** Sticks imported in bulk from the Plutosport feed that PassaHockey does not sell (generated). */
export function getPlutosportImportedProducts(): readonly Product[] {
  return PLUTOSPORT_PRODUCTS;
}

/** Sticks imported from the HockeyCity feed and pages that no other shop sells (generated). */
export function getHockeyCityImportedProducts(): readonly Product[] {
  return HOCKEYCITY_PRODUCTS;
}

/** Sticks imported from the Daka feed that no other shop sells (generated). */
export function getDakaImportedProducts(): readonly Product[] {
  return DAKA_PRODUCTS;
}

/** Sticks imported from the Decathlon feed that no other shop sells (generated). */
export function getDecathlonImportedProducts(): readonly Product[] {
  return DECATHLON_PRODUCTS;
}

/** Sticks imported from the Jumbo Sports feed that no other shop sells (generated). */
export function getJumboImportedProducts(): readonly Product[] {
  return JUMBO_PRODUCTS;
}

/** True for a stick from the bulk feed import: noindex page, not in the sitemap or articles. */
export function isFeedImport(product: Product): boolean {
  return product.feedImport !== undefined;
}

export type ProductQuery = {
  /**
   * Also return the sticks imported from the PassaHockey feed. Off by default,
   * so articles, the homepage and the sitemap stay on the curated catalog; the
   * stickwijzer, catalog pages, compare page and product pages turn it on.
   */
  includeImported?: boolean;
};

/**
 * Curated sticks, with the current PassaHockey price where the shop sells
 * them, the Plutosport page where the feed match is 'zeker' and the
 * HockeyCity page where the match is 'zeker' or confirmed by hand.
 */
const CURATED_WITH_LIVE_PRICES: Product[] = ALL_PRODUCTS.map((product) =>
  withJumbo(
    withDecathlon(
      withDaka(
        withHockeyCity(
          withPlutosport(
            withLivePrice(product, PASSAHOCKEY_LIVE_PRICES),
            PLUTOSPORT_MATCHES,
          ),
          HOCKEYCITY_OFFERS,
        ),
        DAKA_OFFERS,
      ),
      DECATHLON_OFFERS,
    ),
    JUMBO_OFFERS,
  ),
);

/**
 * Imported sticks: PassaHockey's (with the Plutosport page where the feed
 * match is 'zeker'), then the Plutosport sticks that PassaHockey does not
 * sell; both with the HockeyCity page where there is one; then the
 * HockeyCity sticks that no other shop sells; all with the Daka page where
 * there is one; then the Daka sticks that no other shop sells; all with the Decathlon
 * page where there is one; then the Decathlon sticks that no other shop sells; all with the
 * Jumbo Sports page where there is one; then the Jumbo Sports sticks that no other shop sells.
 */
const IMPORTED_WITH_OFFERS: Product[] = [
  ...[
    ...PASSAHOCKEY_PRODUCTS.map((product) => withPlutosport(product, PLUTOSPORT_MATCHES)),
    ...PLUTOSPORT_PRODUCTS,
  ].map((product) => withHockeyCity(product, HOCKEYCITY_OFFERS)),
  ...HOCKEYCITY_PRODUCTS,
]
  .map((product) => withDaka(product, DAKA_OFFERS))
  .concat(DAKA_PRODUCTS)
  .map((product) => withDecathlon(product, DECATHLON_OFFERS))
  .concat(DECATHLON_PRODUCTS)
  .map((product) => withJumbo(product, JUMBO_OFFERS))
  .concat(JUMBO_PRODUCTS);

export function getAllProducts(
  now: Date = new Date(),
  { includeImported = false }: ProductQuery = {},
): Product[] {
  const products = includeImported
    ? [...CURATED_WITH_LIVE_PRICES, ...IMPORTED_WITH_OFFERS]
    : CURATED_WITH_LIVE_PRICES;
  return products.filter((product) => isProductActive(product, now));
}

export function getFieldProducts(
  now: Date = new Date(),
  query: ProductQuery = {},
): Product[] {
  return getAllProducts(now, query).filter(
    (product) => getDiscipline(product) === 'veld',
  );
}

export function getIndoorProducts(
  now: Date = new Date(),
  query: ProductQuery = {},
): Product[] {
  return getAllProducts(now, query).filter(
    (product) => getDiscipline(product) === 'zaal',
  );
}

/** Looks in the curated catalog and the feed import, so every product page resolves. */
export function getProductBySlug(
  slug: string,
  now: Date = new Date(),
): Product | undefined {
  return getAllProducts(now, { includeImported: true }).find(
    (product) => product.slug === slug,
  );
}

/** Brands that have at least one active product, optionally within one discipline. */
export function getAllBrands(
  now: Date = new Date(),
  discipline?: Discipline,
  query: ProductQuery = {},
): Brand[] {
  const products = getAllProducts(now, query).filter(
    (product) => !discipline || getDiscipline(product) === discipline,
  );
  const brands = new Set(products.map((product) => product.brand));
  return Array.from(brands).sort();
}
