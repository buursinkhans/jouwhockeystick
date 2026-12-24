import type { Article } from './types';
import { visibleItems } from './schedule';
import { hockeystickLengteTabel } from './articles/hockeystick-lengte-tabel';
import { hockeystickKinderenEnBeginners } from './articles/hockeystick-kinderen-en-beginners';
import { hockeystickCadeau } from './articles/hockeystick-cadeau';
import { lowBowVsMidBow } from './articles/low-bow-vs-mid-bow';
import { hoeKiesJeDeJuisteHockeystick } from './articles/hoe-kies-je-de-juiste-hockeystick';
import { zaalstickVoorKinderen } from './articles/zaalstick-voor-kinderen';
import { veldstickZaalhockey } from './articles/veldstick-zaalhockey';
import { zaalstickBudget } from './articles/zaalstick-budget';
import { meerCarbonHockeystickBeter } from './articles/meer-carbon-hockeystick-beter';
import { hockeystickVervangen } from './articles/hockeystick-vervangen';
import { watKostEenHockeystick } from './articles/wat-kost-een-hockeystick';
import { waarKoopJeEenHockeystick } from './articles/waar-koop-je-een-hockeystick';
import { welkeHockeyschoenenHebJeNodig } from './articles/welke-hockeyschoenen-heb-je-nodig';
import { hockeyschoenenWaterveldZandveld } from './articles/hockeyschoenen-waterveld-zandveld';
import { hockeyschoenenKinderenMaat } from './articles/hockeyschoenen-kinderen-maat';
import { hockeyschoenenVersleten } from './articles/hockeyschoenen-versleten';
import { zaalhockeyschoenenOfIndoorschoenen } from './articles/zaalhockeyschoenen-of-indoorschoenen';
import { tweedehandsHockeymateriaalKinderen } from './articles/tweedehands-hockeymateriaal-kinderen';
import { vanZaalNaarVeld } from './articles/van-zaal-naar-veld';

/** Listed on /kennis in this order. */
const ALL_ARTICLES: Article[] = [
  hockeystickLengteTabel,
  hockeystickKinderenEnBeginners,
  hockeystickCadeau,
  zaalstickVoorKinderen,
  veldstickZaalhockey,
  zaalstickBudget,
  lowBowVsMidBow,
  hoeKiesJeDeJuisteHockeystick,
  meerCarbonHockeystickBeter,
  hockeystickVervangen,
  watKostEenHockeystick,
  waarKoopJeEenHockeystick,
  welkeHockeyschoenenHebJeNodig,
  hockeyschoenenWaterveldZandveld,
  hockeyschoenenKinderenMaat,
  hockeyschoenenVersleten,
  zaalhockeyschoenenOfIndoorschoenen,
  vanZaalNaarVeld,
  tweedehandsHockeymateriaalKinderen,
];

/** Articles a visitor may see now (scheduled ones only on previews). */
export function getAllArticles(): Article[] {
  return visibleItems(ALL_ARTICLES);
}

export function getArticleBySlug(slug: string): Article | undefined {
  return getAllArticles().find((article) => article.slug === slug);
}

/** Every article, including scheduled ones. For tests and the publication workflow. */
export function getArticlesIncludingScheduled(): Article[] {
  return [...ALL_ARTICLES];
}
