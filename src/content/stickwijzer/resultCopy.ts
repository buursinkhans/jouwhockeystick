import type { AdviceRoute, Goal } from '@/advice-engine/answers';
import { feelFromCarbon } from '@/advice-engine/carbon';
import { adviceLevel } from '@/advice-engine/productRules';
import type { SizeAdvice } from '@/advice-engine/sizeAdvice';
import type {
  AdviceReason,
  AdviceResult,
  AdviceResultItem,
  CautionCode,
  ExperienceBand,
  NoAmbitiousReason,
  NoMatchReason,
  ResultRole,
  StickFeel,
} from '@/advice-engine/types';
import { BOW_LABELS } from '@/catalog/labels';
import type { ExperienceLevel, Product } from '@/catalog/types';

export function formatInch(inch: number): string {
  return `${String(inch).replace('.', ',')} inch`;
}

export const ROUTE_RESULT_COPY: Record<
  AdviceRoute,
  { title: string; summary: string }
> = {
  START: {
    title: 'Een goede start begint met een stick die makkelijk hanteert.',
    summary:
      'Voor een beginnende speler zijn passende lengte, hanteerbaarheid en controle belangrijker dan maximale slagkracht of een specialistische kromming.',
  },
  ONTWIKKEL: {
    title: 'Een stick die past bij wat de speler nu wil leren.',
    summary:
      'We hebben eerst gekeken welke sticks passen bij het niveau, de doelen, het gewenste stickgevoel en het budget, en daarna welke daarvan er in de juiste maat zijn. Zo zie je een logische volgende stap, met de afweging erbij.',
  },
  PRESTATIE: {
    title: 'Een gerichte match op acties, techniek en stickgevoel.',
    summary:
      'We kiezen eerst op de stick zelf: de acties die vaak voorkomen, het bow-profiel, het gewenste gevoel en het niveau wegen het zwaarst. Daarna kijken we welke sticks er in de juiste maat en binnen het budget zijn. Elke keuze heeft een afweging; die staat erbij.',
  },
};

/** Fixed closing line for the START route (spec §4.3). */
export const START_FOOTNOTE =
  'Een stick maakt een speler niet automatisch beter. De juiste maat en een stick waarmee aannemen, passen en dribbelen prettig voelen, geven de beste basis om te leren.';

export const ADVICE_DISCLAIMER =
  'Dit advies is een hulpmiddel. De juiste maat, techniek, speelstijl en het gevoel in de hand bepalen samen wat de beste keuze is; een stick even vasthouden of testen blijft de moeite waard.';

/** Short version of the fixed transparency text (spec addendum §11). */
export const TRANSPARENCY_NOTE =
  'We vertellen niet alleen wát we adviseren, maar ook waarop dat is gebaseerd. Per stick maken we onderscheid tussen gegevens van de fabrikant, gegevens van een winkel en onze eigen redactionele adviesregels. Eigen metingen en praktijktests hebben we nog niet; dat staat er dan ook bij.';

/**
 * "Hoe we dit advies maakten" (fase 8): the three steps the engine takes,
 * with the numbers of this advice. The wording follows the engine: hard
 * filters (size, level, budget), then the weighed fit (homepage "Zo werkt
 * het"), no fee or shop input (methodiek).
 */
export function adviceSteps(candidates: number, shown: number): string[] {
  return [
    `Eerst vallen de sticks af die niet bij de maat, het niveau of het budget passen. Er ${candidates === 1 ? 'bleef er 1' : `bleven er ${candidates}`} over.`,
    'Die wegen we op ervaring, doelen, bow-profiel en gevoel. Vergoeding, marge en winkel tellen daarbij niet mee.',
    `${shown === 1 ? 'De stick' : `De ${shown} sticks`} met de beste aansluiting zie je hierboven, met de redenen, de afweging en wat we niet weten.`,
  ];
}

/** How many sticks passed the filters, so a visitor sees the advice is a selection. */
export function candidateCountText(candidates: number, shown: number): string {
  if (candidates <= shown) {
    return `Van alle veldsticks in onze catalogus ${candidates === 1 ? 'past er 1' : `passen er ${candidates}`} bij de maat, het niveau en het budget.`;
  }
  return `Van alle veldsticks in onze catalogus passen er ${candidates} bij de maat, het niveau en het budget. Hieronder de ${shown === 1 ? 'stick' : `${shown} sticks`} die het best bij je antwoorden ${shown === 1 ? 'past' : 'passen'}.`;
}

export const SELLER_NOTE =
  'jouwhockeystick.nl verkoopt zelf geen sticks. Je koopt bij de winkel waar je naartoe klikt; die winkel is de verkoper. De winkelprijzen komen uit hun productfeeds, met de datum erbij. Zonder actuele winkelprijs zie je een richtprijs.';

export const GROWTH_WARNING =
  'Koop niet extra groot ‘op de groei’; een te lange stick kan balcontrole en houding bemoeilijken.';

export const ROLE_LABELS: Record<ResultRole, string> = {
  best_match: 'Onze keuze',
  safe_choice: 'Veilige keuze',
  ambitious_choice: 'Ambitieuze keuze',
  closest_option: 'Dichtstbijzijnde optie',
  other_size: 'Alternatief in een andere maat',
  other_brand: 'Kijk ook eens naar',
  same_brand: 'Eerste keuze: jouw merk',
};

const START_ROLE_LABELS: Partial<Record<ResultRole, string>> = {
  best_match: 'Beste start',
  ambitious_choice: 'Iets ambitieuzer',
};

/**
 * One sentence above the card of the `best_match` role, and above no other:
 * `closest_option` did not reach the threshold and gets no such lead.
 */
export const BEST_MATCH_LEAD = 'Op basis van jouw antwoorden zouden wij kiezen voor deze stick.';

export function roleLead(role: ResultRole): string | null {
  return role === 'best_match' ? BEST_MATCH_LEAD : null;
}

export function roleLabel(role: ResultRole, route: AdviceRoute): string {
  return (
    (route === 'START' ? START_ROLE_LABELS[role] : undefined) ??
    ROLE_LABELS[role]
  );
}

const ROLE_INTRO: Record<
  Exclude<ResultRole, 'same_brand' | 'other_brand'>,
  string
> = {
  best_match: 'Een sterke match voor deze antwoorden.',
  safe_choice:
    'Een rustiger of gelijkwaardig alternatief dat niet lastiger speelt dan de beste match.',
  ambitious_choice:
    'Eén stap vooruit: passend als de basis er staat, maar niet noodzakelijk.',
  closest_option:
    'Geen duidelijke match: dit komt het dichtst in de buurt, maar past op meerdere punten minder goed.',
  other_size:
    'Niet in de geadviseerde maat beschikbaar; dit is één maat korter.',
};

/** The line under the role label; personal for the brand roles. */
export function roleIntro(item: AdviceResultItem): string {
  const { brand, name } = item.product;
  if (item.role === 'same_brand') {
    // 70 = BEST_MATCH_MIN_SCORE in the engine (not imported: client bundle).
    const fit =
      item.score < 70
        ? ' Op een paar punten past hij minder goed bij je antwoorden; dat zie je bij de aandachtspunten.'
        : '';
    return `Je wilt bij ${brand} blijven. Daarom adviseren we de ${name}.${fit}`;
  }
  if (item.role === 'other_brand') {
    return `Het alternatief van ${brand}: van alle andere merken past deze stick het best bij je antwoorden.`;
  }
  // The closest option because no fitting stick exists in the advised size (owner, 2026-11-15).
  const otherSize = item.reasons.find((reason) => reason.code === 'SIZE_ALTERNATIVE');
  if (item.role === 'closest_option' && otherSize) {
    return `In de geadviseerde maat vonden we geen passende stick. Deze is er in ${formatInch(otherSize.inch ?? item.sizeInch)}, de andere maat uit het lengteadvies. Pas hem als het kan eerst in de hand.`;
  }
  return ROLE_INTRO[item.role];
}

export const GOAL_LABELS: Record<Goal, string> = {
  first_touch: 'aannemen en controleren',
  passing: 'passen en flats',
  hit: 'de harde slag',
  dribble_3d: 'dribbelen en 3D',
  backhand: 'de backhand',
  aerial: 'aerial/scoopen',
  dragflick: 'de sleeppush',
  allround: 'allround spel',
};

const FEEL_LABELS: Record<StickFeel, string> = {
  soft: 'zacht en controlegericht',
  balanced: 'in balans',
  direct: 'direct en krachtig',
};

const EXPERIENCE_REASON: Record<ExperienceLevel, string> = {
  beginner:
    'Deze stick is bedoeld voor beginnende spelers; dat sluit aan bij de opgegeven ervaring.',
  gevorderd:
    'Deze stick is bedoeld voor spelers die de basis beheersen en zich verder ontwikkelen.',
  ervaren:
    'Deze stick is bedoeld voor ervaren spelers; dat sluit aan bij de opgegeven ervaring.',
};

function listGoals(goals: Goal[]): string {
  const labels = goals.map((goal) => GOAL_LABELS[goal]);
  return labels.length <= 1
    ? labels.join('')
    : `${labels.slice(0, -1).join(', ')} en ${labels.at(-1)}`;
}

/** Nuanced, Dutch reason text. Product facts are read from the catalog, never typed here. */
export function reasonText(
  reason: AdviceReason,
  product: Product,
  route: AdviceRoute,
): string {
  const bow = product.bowProfile
    ? BOW_LABELS[product.bowProfile.value]
    : 'bow-profiel';
  const carbon = product.carbonPercentage?.value;

  switch (reason.code) {
    case 'SIZE_AVAILABLE':
      return `Beschikbaar in de geadviseerde maat (${formatInch(reason.inch ?? 0)}).`;
    case 'SIZE_ALTERNATIVE':
      return `Beschikbaar in ${formatInch(reason.inch ?? 0)}, de tweede maat uit het lengteadvies.`;
    case 'EXPERIENCE_FIT':
      // The level the advice was made with (adviceLevel), not a price-based estimate.
      return EXPERIENCE_REASON[adviceLevel(product) ?? product.experienceLevel.value];
    case 'CONTROL_FOCUS':
      return `Met ${carbon}% carbon is dit een relatief zachte, controlegerichte opbouw; dat past meestal beter bij het leren aannemen en passen.`;
    case 'GOAL_FIT':
      return `Het profiel ${bow} is een logische richting voor ${listGoals(reason.goals ?? [])}.`;
    case 'BOW_FIT':
      return route === 'START'
        ? `Het profiel ${bow} is rustig en minder specialistisch dan een (extreme) low bow.`
        : `Het profiel ${bow} sluit aan bij deze route en de opgegeven voorkeuren.`;
    case 'FEEL_FIT': {
      const feel = feelFromCarbon(carbon);
      return feel === null
        ? 'De stijfheid sluit aan bij het gezochte gevoel.'
        : `Met ${carbon}% carbon sluit de stijfheid aan bij het gezochte gevoel (${FEEL_LABELS[feel]}).`;
    }
    case 'BUDGET_FIT':
      return 'De richtprijs valt binnen het opgegeven budget.';
    case 'BUDGET_BELOW':
      return 'De richtprijs blijft onder het opgegeven budget.';
    case 'SPECS_VERIFIED':
      return 'De kernspecificaties van deze stick zijn bij de bron gecontroleerd.';
    case 'BRAND_PREFERENCE':
      return `Van ${product.brand}, het merk van je huidige stick waar je bij wilt blijven.`;
  }
}

/** Always a possibility ("kan"), never an absolute warning or a guarantee. */
export const CAUTION_TEXT: Record<CautionCode, string> = {
  BELOW_LEVEL:
    'Deze stick is bedoeld voor een eenvoudiger niveau dan je antwoorden aangeven. Hij kan prima spelen, maar een stick op jouw niveau past beter bij wat de speler al kan.',
  LEVEL_ESTIMATED:
    'Voor welk niveau deze stick is, hebben we zelf ingeschat: het merk noemt het niet, en we hebben nog geen gegevens van het merk zelf.',
  LEVEL_MISMATCH:
    'Deze stick is bedoeld voor een ander niveau dan je antwoorden aangeven. We tonen hem omdat je bij dit merk wilt blijven en het merk in deze maat geen stick voor jouw niveau heeft.',
  ABOVE_BUDGET:
    'Deze stick is duurder dan je opgegeven budget. We tonen hem omdat je bij dit merk wilt blijven en er binnen je budget geen passende stick van is.',
  OTHER_SIZE:
    'Dit is niet de geadviseerde maat. Een maat korter kan werken, maar pas de stick bij voorkeur eerst in de hand of vraag persoonlijk advies.',
  AMBITIOUS_STEP:
    'Dit is een stap vooruit en is in de eerste maanden niet noodzakelijk. Kies deze alleen als aannemen en passen al betrouwbaar gaan.',
  HIGH_CARBON_STEP:
    'Deze stick heeft een hoger carbonpercentage. Dat kan stugger en minder vergevingsgezind aanvoelen bij het aannemen.',
  LOWBOW_TRADEOFF:
    'Een lage kromming is gericht op liften en 3D. Dat kan het aannemen en strak vlak passen iets lastiger maken dan met een rustiger profiel.',
  LESS_POWER:
    'Deze stick is minder gericht op maximale slagkracht dan een stijvere stick met veel carbon.',
  CARBON_UNKNOWN:
    'Er is geen carbonpercentage vermeld. De stijfheid is daardoor niet goed te vergelijken met andere sticks.',
  MODEL_YEAR_UNCONFIRMED:
    'Het modeljaar is niet bevestigd. Controleer bij de winkel welke uitvoering je krijgt; specificaties kunnen per seizoen verschillen.',
  BIG_BOW_CHANGE:
    'Dit profiel wijkt duidelijk af van het profiel waarmee de speler ervaring heeft. Reken op een gewenningsperiode.',
  DIRECT_FEEL_VIBRATION:
    'Een stijve, directe stick kan meer trilling doorgeven bij harde ballen.',
};

export const LESS_SUITABLE_FOR: Record<ExperienceLevel, string> = {
  beginner:
    'Minder geschikt als de speler aantoonbaar technisch verder is en een directere stick zoekt.',
  gevorderd: 'Minder geschikt als aannemen en passen nog niet stabiel gaan.',
  ervaren: 'Minder geschikt voor spelers die de basistechniek nog ontwikkelen.',
};

/** Shown when the player wants to stay with a brand but none of its sticks fit. */
const BRAND_MISS_TEXT: Record<NoMatchReason, (brand: string) => string> = {
  data: (brand) =>
    `Van ${brand} hebben we nog geen veldstick met volledige, gecontroleerde gegevens.`,
  length: (brand) =>
    `${brand} heeft in onze catalogus geen veldstick in de geadviseerde maat.`,
  experience: (brand) =>
    `De sticks van ${brand} zijn bedoeld voor een hoger niveau dan je antwoorden aangeven.`,
  safety: (brand) =>
    `De sticks van ${brand} zijn te stijf of te specialistisch voor de opgegeven techniek.`,
  budget: (brand) => `Er is geen stick van ${brand} binnen je budget.`,
  availability: (brand) =>
    `De sticks van ${brand} die passen zijn nu niet leverbaar.`,
};

export function brandNotFoundText(
  brand: string,
  reason: NoMatchReason | null,
): string {
  const why = reason
    ? BRAND_MISS_TEXT[reason](brand)
    : `We vonden geen stick van ${brand} die past bij je antwoorden.`;
  return `${why} Daarom zie je hieronder sticks van andere merken die wel passen.`;
}

/** Shown below the results when there is no ambitious choice. */
export const NO_AMBITIOUS_TEXT: Record<NoAmbitiousReason, string> = {
  no_step_up:
    'Die hebben we bewust niet gemaakt: in deze maat en dit budget is er geen stick die een verantwoorde stap verder gaat dan de beste match.',
  weak_fit:
    'Die hebben we bewust niet gemaakt: er zijn wel sticks die een stap verder gaan, maar die passen nog niet goed genoeg bij de antwoorden.',
  brand_preference:
    'Die plek hebben we gebruikt voor een stick van het huidige merk, of juist van een ander merk om mee te vergelijken.',
};

export const NO_MATCH_TEXT: Record<NoMatchReason, string> = {
  data: 'We hebben op dit moment geen sticks met volledig gecontroleerde gegevens om uit te adviseren.',
  length:
    'Er zijn wel sticks die bij de antwoorden passen, maar niet in de geadviseerde maat. We tonen geen andere maat als beste match.',
  experience:
    'We hebben op dit moment geen stick die bij de opgegeven ervaring past.',
  safety:
    'De sticks die verder passen zijn te stijf of te specialistisch voor de opgegeven techniek. We adviseren ze daarom niet.',
  budget:
    'We hebben op dit moment geen passende stick binnen het opgegeven budget.',
  availability:
    'De sticks die verder passen zijn niet als direct leverbaar gemarkeerd. We tonen daarom geen stick in een verkeerde maat.',
};

const LEVEL_NAMES: Record<ExperienceBand, string> = {
  starter: 'beginnende speler',
  developing: 'gevorderde speler',
  advanced: 'ervaren speler',
};

/**
 * Three rules the advice keeps, shown above the first stick (redesign fase 4).
 * Each one is enforced in code: fees are no score input (advice-engine),
 * every reason carries its source (RecommendationCard), shop rows show the
 * read date (WhereToBuy).
 */
export const ADVICE_TRUST_POINTS = [
  'Vergoedingen van winkels tellen niet mee',
  'Bron bij elke reden',
  'Winkelprijzen met de datum waarop we ze lazen',
] as const;

/** "Beginnende speler" etc., for the profile card above the sticks. */
export function levelLabel(band: ExperienceBand): string {
  const name = LEVEL_NAMES[band];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** One line on the level the advice is made for, and why. */
export function playerLevelText(level: AdviceResult['playerLevel']): string {
  const name = LEVEL_NAMES[level.band];
  if (level.basis.base === 'first_season') {
    return `We adviseren voor een ${name}: de speler speelt nog geen volledig seizoen.`;
  }
  const why =
    level.basis.base === 'age'
      ? 'op basis van de leeftijd'
      : 'op basis van het aantal seizoenen';
  return level.basis.steppedUp
    ? `We adviseren voor een ${name}: ${why}, en een stap hoger omdat de speler 4 seizoenen of langer speelt en bij het aannemen van een harde bal "ook onder druk goed" of "heel zeker" koos.`
    : `We adviseren voor een ${name}, ${why}.`;
}

/** Model first, size second: the better stick that does not come in this size. */
export function bestModelOtherSizeText(
  item: NonNullable<AdviceResult['bestModelOtherSize']>,
  size: SizeAdvice,
): string {
  const { name, lengthsInches } = item.product;
  const lengths = lengthsInches.value.map(formatInch).join(', ');
  const why =
    item.reason === 'higher_level'
      ? 'past qua niveau beter bij de speler'
      : 'past op de meeste punten beter bij de antwoorden';
  const longerOnly = lengthsInches.value.every(
    (length) => length > size.primaryInch,
  );
  // Juniors: never a longer stick just to get this model ("op de groei").
  const warning =
    longerOnly && size.primaryInch < 36
      ? ' Kies niet een langere maat om deze stick toch te nemen.'
      : '';
  return `De ${name} ${why}, maar die is er niet in ${formatInch(size.primaryInch)} (wel in ${lengths}).${warning} Hieronder staan de best passende sticks die er wel in de juiste maat zijn.`;
}

export function sizeAdviceText(size: SizeAdvice): string[] {
  const lines: string[] = [];
  if (size.alternativeInch === undefined) {
    lines.push(
      `Op basis van de lichaamslengte is ${formatInch(size.primaryInch)} een logische maat.`,
    );
  } else if (size.basis === 'borderline') {
    lines.push(
      `De speler zit op de grens tussen twee maten: ${formatInch(size.primaryInch)} is het uitgangspunt, ${formatInch(size.alternativeInch)} kan ook passen. Pas bij twijfel beide in de hand.`,
    );
  } else if (size.basis === 'neighbour') {
    lines.push(
      `Op basis van de lichaamslengte is ${formatInch(size.primaryInch)} een logische maat. ${formatInch(size.alternativeInch)} kan ook passen: maattabellen van merken verschillen onderling.`,
    );
  } else {
    lines.push(
      `In deze lengtegroep komen twee maten voor: ${formatInch(size.primaryInch)} is het uitgangspunt, ${formatInch(size.alternativeInch)} kan ook passen.`,
    );
  }
  if (size.confidence === 'low') {
    lines.push(
      'De lengte is een schatting. Meet de speler na voordat je koopt.',
    );
  }
  if (size.differsFromCurrentInch !== undefined) {
    lines.push(
      `De huidige stick (${formatInch(size.differsFromCurrentInch)}) wijkt meer dan één maat af van dit advies. Controleer de lengte voordat je kiest.`,
    );
  }
  lines.push(GROWTH_WARNING);
  return lines;
}
