import { partnerText } from '@/content/partnerLinks';
import { datesInText } from '../lib/dates';
import {
  BRAND_PREFERENCE_POINTS,
  LEVEL_ESTIMATE_DEDUCTION,
} from '@/advice-engine/scoring';
import {
  ADVICE_VERSION,
  RULE_SET_VERSION,
} from '@/advice-engine/ruleSetVersion';

/**
 * Public method page copy (implementation spec §14). The general scientific
 * paragraph from §8.2 is deliberately not included yet: it needs at least
 * one verified independent research source before it may be published.
 */
export const METHODIEK = {
  title: 'Hoe komt ons stickadvies tot stand?',
  metaDescription:
    'Zo werkt de keuzehulp van jouwhockeystick.nl: eerst de stick die bij niveau en speelwensen past, daarna of hij er in de juiste maat is. Met bronlabels en zonder commerciële rangschikking.',
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-10-01',
  updatedAt: '2026-11-11',
  /** Answers the main question within the first 80 words. */
  intro: [
    'Wij kiezen eerst de stick die past bij de speler: het niveau, de speelwensen (zoals aannemen, passen, dribbelen, 3D, backhand of sleeppush), het stickgevoel en het budget. Daarna kijken we of die stick er in de juiste maat is. De maat is dus geen punt in de score, maar een harde voorwaarde: een stick die er niet in jouw maat is, adviseren we niet.',
    'Het niveau halen we uit je antwoorden, niet uit de route die je kiest. Bij de jeugd tot en met 15 jaar is de leeftijd het uitgangspunt: onder 11 jaar adviseren we voor een beginnende speler, van 11 tot en met 15 jaar voor een gevorderde speler. Speelt iemand al 4 seizoenen of langer met een zekere aanname, dan adviseren we een niveau hoger, behalve als de speler de basis nog leert. De route die je kiest en het team waarin je speelt, verhogen het niveau niet: ze zeggen niets over hoe je met de bal omgaat. Wie nog geen seizoen speelt, krijgt altijd een advies voor beginners.',
    'Je budget is de bovengrens: elke stick binnen je budget telt even zwaar mee. Een duurdere stick is dus niet vanzelf een betere match. Het niveau van een stick halen we nooit uit de prijs. Noemt het merk of de winkel geen niveau, dan schatten we het in op basis van het carbonpercentage. Is ook dat onbekend, dan adviseren we die stick niet.',
    'Voor beginnende hockeyers adviseren we bewust eenvoudiger. Dan staan maat, hanteerbaarheid, controle en plezier voorop. Een heel stijve of extreem gekromde stick is niet automatisch beter om hockey te leren.',
    'Voor ervaren spelers wegen we meer kenmerken mee, zoals gewenste acties, voorkeur voor een zachter of directer stickgevoel en ervaring met verschillende bow-profielen.',
    'Wil je bij het merk van je huidige stick blijven? Dan zetten we de best passende stick van dat merk voorop, en het best passende alternatief van een ander merk ernaast. Een merkvoorkeur gaat nooit boven je budget, je niveau of je maat. Past er geen stick van dat merk, dan krijg je het gewone advies en zeggen we waarom je merk ontbreekt.',
  ],
  routes: [
    {
      name: 'Start',
      body: 'Voor een eerste stick. Kort en rustig, met alleen startmodellen en juniorsticks. Extreme low bows en sticks met heel veel carbon adviseren we hier nooit.',
    },
    {
      name: 'Ontwikkel',
      body: 'Voor spelers die de basis kennen en hun speelstijl ontdekken. We wegen ontwikkeldoelen, stickgevoel en de eerste aanname mee.',
    },
    {
      name: 'Prestatie',
      body: 'Voor gevorderde jeugd en senioren. We vergelijken op acties, techniek per actie, bow-profiel, stijfheid en budget. Deze route stelt meer vragen. Het niveau volgt uit je antwoorden, net als bij de andere routes.',
    },
  ],
  hardFilters: [
    'De stick is bedoeld voor een hoger niveau dan de speler.',
    'De prijs ligt boven het budget (tenzij je eerst wilt vergelijken). Verkoopt PassaHockey de stick, dan rekenen we met de prijs die PassaHockey nu vraagt; anders met de adviesprijs van het merk of de winkelprijs op de controledatum.',
    'Startroute: extreme low bow, sleeppushstick of een stick die alleen voor ervaren spelers is bedoeld.',
    'De eerste aanname is nog in ontwikkeling en de stick heeft ongeveer 85% carbon of meer.',
    'De sleeppush speelt geen rol en de stick is een uitgesproken sleeppushstick.',
    'Bow-profiel, bron of lengtes ontbreken in onze productgegevens. Een onbekend modeljaar sluit een stick niet uit; dat staat dan als aandachtspunt bij het advies.',
    'Als laatste: de stick is er niet in de geadviseerde maat. Is de stick die het best past er niet in jouw maat, dan zeggen we dat en tonen we de best passende sticks die er wel in jouw maat zijn.',
  ],
  roles: [
    {
      name: 'Onze keuze',
      body: 'De stick met de hoogste score, minimaal 70 van de 100 punten, en een stick op het niveau van de speler. Haalt de best scorende stick dat niet, dan heet hij "dichtstbijzijnde optie".',
    },
    {
      name: 'Veilige keuze',
      body: 'Het beste alternatief dat niet lastiger speelt dan de beste match.',
    },
    {
      name: 'Ambitieuze keuze',
      body: 'Eén verantwoorde stap vooruit. Die tonen we alleen als ervaring en techniek dat toelaten, en nooit om het rijtje vol te maken.',
    },
    {
      name: 'Eerste keuze: jouw merk',
      body: 'Alleen als je bij je merk wilt blijven: de best passende stick van dat merk staat dan bovenaan, binnen je budget, niveau en maat.',
    },
    {
      name: 'Kijk ook eens naar',
      body: 'Alleen als je bij je merk wilt blijven: de stick van een ander merk die het best bij je antwoorden past, om mee te vergelijken.',
    },
  ],
  sourceLabels: [
    {
      name: 'Fabrikantgegevens',
      body: 'Specificaties zoals bow-profiel, carbonpercentage, lengtes en adviesprijs, overgenomen van de officiële productpagina van het merk, met controledatum. Dit zijn gegevens van de fabrikant, geen onafhankelijk bewijs.',
    },
    {
      name: 'Redactionele adviesregel',
      body: 'Onze eigen vertaling van jouw antwoorden naar een stick, bijvoorbeeld welk bow-profiel doorgaans bij een doel past. Dat is een inschatting, geen meting.',
    },
    {
      name: 'Winkelgegevens',
      body: 'Gegevens die we alleen bij een winkel konden controleren en niet bij het merk zelf, bijvoorbeeld uit de productgegevens van PassaHockey. Die sticks tellen mee in het advies. Weten we niets van het merk zelf en is het niveau alleen onze inschatting, dan krijgt de stick een kleine aftrek en staat dat bij het advies.',
    },
    {
      name: 'Eigen meting en praktijktest',
      body: 'Die hebben we op dit moment nog niet. Bij elke stick staat daarom "niet gemeten" en "nog niet getest". Zodra we meten of testen, vermelden we datum, methode en aantal geteste exemplaren.',
    },
  ],
  partnerLinks:
    partnerText('De knoppen naar bol.com zijn partnerlinks van het bol.com Partnerprogramma. Verkoopt PassaHockey (de hockeywinkel van PassaSports) de stick ook, dan staat er een knop naar PassaHockey; dat is een partnerlink via TradeTracker. Verkoopt Plutosport hem, dan staat er een knop naar Plutosport; dat is een partnerlink via Awin. Verkoopt HockeyCity hem, dan staat er een knop naar HockeyCity; dat is een partnerlink via TradeTracker. Verkoopt Daka hem, dan staat er een knop naar Daka; dat is een partnerlink via Daisycon. Verkoopt Decathlon hem, dan staat er een knop naar Decathlon; dat is een partnerlink via Odyssey Partnerships. Verkoopt Jumbo Sports hem, dan staat er een knop naar Jumbo Sports; dat is een partnerlink via Daisycon. Alle knoppen zien er even opvallend uit, wat de vergoeding ook is. Koop je via zo’n link, dan kunnen wij een vergoeding krijgen; voor jou verandert de prijs niet. Die vergoeding speelt geen rol in het advies: de score kent geen invoer voor marge, vergoeding, winkel of sponsoring.', 'De knoppen naar bol.com, PassaHockey (de hockeywinkel van PassaSports), Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports zijn gewone links naar de pagina van de winkel. Er zit geen partnerprogramma of trackingcode in, en we krijgen geen vergoeding als je via zo’n link koopt. Alle knoppen zien er even opvallend uit. De score kent geen invoer voor marge, vergoeding, winkel of sponsoring.'),
  independence:
    'Marge, affiliatevergoeding of sponsoring is geen onderdeel van de score. Een stick in de geadviseerde maat gaat altijd voor een stick in de andere maat uit het lengteadvies, ook als die hoger scoort. Bij een gelijke score gaat de eenvoudigere stick voor en daarna de goedkopere.',
  weightsIntro: `Elke stick krijgt maximaal 100 punten, verdeeld over de kenmerken van de stick. De maat telt niet mee in de score: die controleren we apart. Bij beginners weegt het niveau en de controle zwaarder, bij gevorderden de gewenste acties. Een stick die eenvoudiger is dan het niveau van de speler sluiten we niet uit: één niveau eenvoudiger krijgt de helft van de punten voor niveau, twee niveaus eenvoudiger bijna niets, en zo'n stick heet nooit "beste match". Wil je bij je merk blijven, dan krijgen sticks van dat merk op jouw niveau ${BRAND_PREFERENCE_POINTS} punten extra. Weten we van een stick niets van het merk zelf en is het niveau alleen onze inschatting, dan gaan er ${LEVEL_ESTIMATE_DEDUCTION} punten af: gegevens van het merk zijn betrouwbaarder dan een schatting.`,
  closing: [
    'Wij vertellen niet alleen wát wij adviseren, maar ook waarop dat advies is gebaseerd. Per stick maken we onderscheid tussen gegevens van de fabrikant, onze eigen metingen, praktijktests en onafhankelijke bronnen. Zo zie je wat vaststaat, wat wij zelf hebben gemeten en waar ervaring of persoonlijke voorkeur meespeelt.',
    'Een stickadvies blijft een hulpmiddel: de juiste maat, techniek, speelstijl en het gevoel in de hand bepalen samen wat voor jou de beste keuze is.',
  ],
} as const;

/**
 * The version line under the method sentence on /methodiek. Built from the
 * same constants the advice itself uses, never typed by hand, so the page
 * cannot show a version the engine does not run.
 */
export function methodeVersionLine(): string {
  return `${ADVICE_VERSION}, regelset ${RULE_SET_VERSION}, laatst gewijzigd op ${datesInText(METHODIEK.updatedAt)}`;
}

export const WEIGHT_LABELS = {
  experience: 'Ervaring / controle',
  goal: 'Doel / acties',
  bow: 'Bow-profiel',
  feel: 'Stickgevoel',
  budget: 'Budget',
  availability: 'Beschikbaarheid',
} as const;
