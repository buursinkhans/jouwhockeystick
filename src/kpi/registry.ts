/**
 * The central KPI definitions of the Intelligence Center (opdracht 04): one id, one definition, one
 * responsible source per KPI. This is a description, not a calculation: the numbers come from the sources
 * (PostHog, Search Console, Bing, Simple Analytics, Metricool, the affiliate networks) and are never typed in
 * here or in a review. Targets and money stay out of this public file.
 *
 * Money is kept apart, never mixed: shop turnover (the order value at the shop, not ours, FIN-01), own product
 * sales (none: the site has no checkout, FIN-02), affiliate commission (what a network pays us, AFF-02), own
 * turnover (what we receive: the commission and any other income, FIN-03), direct costs (FIN-04) and the
 * operating result (FIN-05, only when both parts are reliably available). No own product sales does not mean no
 * own turnover. PostHog measures commercial intent (a click to a shop), never a proven purchase.
 * Primary management KPIs (owner, 2026-12-06): exactly the eight marked `management`; everything else is detail.
 */
export type KpiSource = 'posthog' | 'search-console' | 'bing' | 'simple-analytics' | 'metricool' | 'affiliate-netwerken' | 'eigenaar' | 'afgeleid';
export type KpiAvailability = 'beschikbaar' | 'nieuwe data nodig' | 'bron nog niet gekoppeld';

export type KpiDefinition = {
  id: string;
  name: string;
  area: 'groei' | 'seo-geo' | 'productinteresse' | 'advies' | 'content' | 'winkel' | 'conversie' | 'affiliate' | 'financieel' | 'social' | 'datakwaliteit';
  source: KpiSource;
  numerator: string;
  denominator: string;
  calculation: string;
  trafficFilter: string;
  period: string;
  /** The first day the number exists in the form defined here; earlier days are not comparable or absent. */
  since: string;
  definitionVersion: string;
  updates: 'dagelijks' | 'wekelijks' | 'tweewekelijks' | 'maandelijks' | 'op aanvraag';
  limits: string;
  tier: 'management' | 'detail';
  availability: KpiAvailability;
  /** The events behind it (PostHog KPIs), checked against src/lib/analytics/events.ts. */
  events: readonly string[];
};

const VISITOR = 'Live site, groep visitor (rapportagefilter, geen bewijs van menselijke bezoekers); dezelfde filter voor teller en noemer';
const NONE = 'niet van toepassing';
const BIWEEKLY = 'Per periode van twee weken, een maand of een kwartaal, tegen de vorige periode';

export const KPI_REGISTRY: readonly KpiDefinition[] = [
  { id: 'GRO-01', name: 'Relevante sessies', area: 'groei', source: 'posthog', numerator: 'Sessies met minstens een paginaweergave, op de Amsterdamse dag van de eerste', denominator: NONE, calculation: 'Aantal', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v3 (filter van 2026-12-06)', updates: 'dagelijks', limits: 'Het filter veranderde op 2026-11-27 en 2026-12-06; de reeks wordt elke run opnieuw gelezen, dus de dagen zijn onderling vergelijkbaar, oude gepubliceerde rapporten niet.', tier: 'management', availability: 'beschikbaar', events: ['$pageview'] },
  { id: 'GRO-02', name: 'Betrokken sessies', area: 'groei', source: 'posthog', numerator: 'Relevante sessies met minstens 2 paginaweergaven, een bewuste actie (klik, filter, wijzer, zoeken, winkelknop) of minstens 10 seconden met 25% gescrold', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aantal per dag; per eerste pagina ook organisch en organisch betrokken', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Autocapture en automatische weergave-events tellen niet. Duur en scroll komen met het verlaten van de pagina; ontbreekt dat, dan telt alleen de rest. Een korte sessie is geen bewijs van een bot.', tier: 'detail', availability: 'beschikbaar', events: ['$pageview', 'retailer_click', 'product_card_click', 'catalog_filter', 'quiz_start'] },
  { id: 'SEO-01', name: 'Organische sessies (zoekmachines)', area: 'seo-geo', source: 'posthog', numerator: 'Sessies waarvan de eerste paginaweergave uit Google, Bing of een andere zoekmachine (DuckDuckGo, Ecosia, Yahoo, Brave) kwam', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aantal en aandeel per kanaal (Q02)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Gebaseerd op de verwijzer; een zoekmachine zonder verwijzer valt onder direct/onbekend.', tier: 'management', availability: 'beschikbaar', events: ['$pageview'] },
  { id: 'SEO-03', name: 'Bing: vertoningen en klikken', area: 'seo-geo', source: 'bing', numerator: 'Klikken', denominator: 'Vertoningen', calculation: 'Zoals Bing Webmaster het geeft', trafficFilter: 'Niet van toepassing (Bing-gegevens)', period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Kleine aantallen.', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'SEO-04', name: 'AI-referralsessies', area: 'seo-geo', source: 'posthog', numerator: 'Sessies waarvan de eerste paginaweergave van een AI-assistent kwam (verwijzer of utm_source)', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aantal per assistent (Q02)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-11-26', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Alleen exacte bekende domeinen. Een AI-agent (een assistent die zelf een pagina ophaalt) is een ander kanaal en staat niet in het bezoekersfilter.', tier: 'detail', availability: 'beschikbaar', events: ['$pageview'] },
  { id: 'SEO-05', name: 'AI-agent- en onbekend verkeer', area: 'seo-geo', source: 'posthog', numerator: 'Sessies in de groepen ai_agent en direct/onbekend', denominator: 'Alle sessies op de live site', calculation: 'Aantal en aandeel per groep (Q02)', trafficFilter: 'Live site, alle groepen apart getoond', period: BIWEEKLY, since: '2026-12-06', definitionVersion: 'v1', updates: 'op aanvraag', limits: 'Alleen de browsernaam Claude is bekend als agent. Onbekend is geen bewijs van een bot.', tier: 'detail', availability: 'beschikbaar', events: ['$pageview'] },
  { id: 'PRD-01', name: 'Sessies met actieve productinteresse', area: 'productinteresse', source: 'posthog', numerator: 'Sessies met product_card_click of brand_stick_click', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aandeel; per lijst, soort en merk (Q03)', trafficFilter: VISITOR, period: BIWEEKLY, since: 'Opdracht 04 (op /zaalsticks en merkpagina\'s al eerder)', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Voor de ingangsdatum bestond de kaartklik alleen op /zaalsticks (en merkpagina\'s): niet vergelijkbaar per lijst. Een getoond adviesproduct telt niet mee.', tier: 'detail', availability: 'nieuwe data nodig', events: ['product_card_click', 'brand_stick_click'] },
  { id: 'ADV-01', name: 'Wijzer gestart en afgerond', area: 'advies', source: 'posthog', numerator: 'Sessies met quiz_complete', denominator: 'Sessies met quiz_start (per wijzer, quiz-eigenschap)', calculation: 'Aantal en afrondingsratio (Q06)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06 (schoenwijzer 2026-11-01)', definitionVersion: 'v2', updates: 'dagelijks', limits: 'advice_started en advice_completed zijn dezelfde stickbezoeken; nooit bij quiz_* optellen.', tier: 'detail', availability: 'beschikbaar', events: ['quiz_start', 'quiz_complete'] },
  { id: 'ADV-02', name: 'Adviessessies met winkelklik', area: 'advies', source: 'posthog', numerator: 'Sessies met quiz_complete en daarna retailer_click', denominator: 'Sessies met quiz_complete', calculation: 'Aandeel; direct (plek wijzer) en ondersteund (elke klik daarna) apart (F2, F3)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Alleen binnen een sessie en dag. Direct en ondersteund overlappen.', tier: 'detail', availability: 'beschikbaar', events: ['quiz_complete', 'retailer_click'] },
  { id: 'ADV-03', name: 'Adviesproduct aangeklikt', area: 'advies', source: 'posthog', numerator: 'product_card_click met page stickwijzer of schoenwijzer', denominator: 'Sessies met quiz_complete', calculation: 'Aandeel', trafficFilter: VISITOR, period: BIWEEKLY, since: 'Opdracht 04', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Gedeelde adviezen tellen mee.', tier: 'detail', availability: 'nieuwe data nodig', events: ['product_card_click'] },
  { id: 'ENG-01', name: 'Gebruik productvergelijker', area: 'productinteresse', source: 'posthog', numerator: 'Relevante sessies met een vergelijkactie (compare_select, compare_open, advice_compare_click of offer_compare_click)', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aandeel in procent, uit de totalen van de periode', trafficFilter: VISITOR, period: BIWEEKLY, since: 'COMPARISON_DEFINITION_FROM (src/kpi/definitions.ts)', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Een winkelklik, een filter, een klik in een contentblok en het bezoeken van een vergelijkpagina tellen niet. Voor de ingangsdatum telden andere acties mee: de reeks heeft op die datum een sprong.', tier: 'detail', availability: 'beschikbaar', events: ['compare_select', 'compare_open', 'advice_compare_click', 'offer_compare_click'] },
  { id: 'ENG-02', name: 'Start Stickwijzer', area: 'advies', source: 'posthog', numerator: 'Relevante sessies met de startpagina en een gestarte wijzer', denominator: 'Relevante sessies met de startpagina', calculation: 'Aandeel in procent, uit de totalen van de periode', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-11-27', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Starts van elders tellen hier niet mee.', tier: 'detail', availability: 'beschikbaar', events: ['quiz_start'] },
  { id: 'ENG-03', name: 'Voltooiing Stickwijzer', area: 'advies', source: 'posthog', numerator: 'Relevante sessies met een gestarte en afgeronde wijzer', denominator: 'Relevante sessies met een gestarte wijzer', calculation: 'Aandeel in procent, uit de totalen van de periode', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-11-27', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Alleen binnen hetzelfde bezoek; later afronden telt niet.', tier: 'detail', availability: 'beschikbaar', events: ['quiz_start', 'quiz_complete'] },
  { id: 'ENG-04', name: 'Klik vanuit het wijzerresultaat', area: 'advies', source: 'posthog', numerator: 'Relevante sessies met een winkelklik met plek stickwijzer', denominator: 'Relevante sessies met een wijzerresultaat', calculation: 'Aandeel in procent, uit de totalen van de periode', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-11-27', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Klikken na doorbladeren naar een stickpagina tellen niet.', tier: 'detail', availability: 'beschikbaar', events: ['quiz_complete', 'retailer_click'] },
  { id: 'CNT-01', name: 'Content naar product', area: 'content', source: 'posthog', numerator: 'Sessies met knowledge_to_product_click, length_table_click of length_calculator_product_click', denominator: 'Sessies met een kennisartikel of blog bekeken', calculation: 'Aandeel; per bronpagina (Q09)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-12-05', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Vanaf 2026-12-05. Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes.', tier: 'detail', availability: 'beschikbaar', events: ['knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click'] },
  { id: 'SRC-01', name: 'Interne zoekfunctie', area: 'content', source: 'posthog', numerator: 'Zoeksessies; waarvan zonder resultaat en met winkelklik', denominator: 'Zoeksessies', calculation: 'Aantallen en aandelen (Q08)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-11-24', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Nooit de zoektekst.', tier: 'detail', availability: 'beschikbaar', events: ['search', 'search_results', 'search_no_results', 'retailer_click'] },
  { id: 'WIN-01', name: 'Winkelvertoningen (viewport)', area: 'winkel', source: 'posthog', numerator: 'retailer_impression met trigger visible', denominator: NONE, calculation: 'Aantal, per winkel, plek en positie', trafficFilter: VISITOR, period: BIWEEKLY, since: 'Eerste volle dag na de livegang van opdracht 03', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Niet mengen met klikken van voor de ingangsdatum. Drempel 50% en 500 ms is voorgesteld.', tier: 'detail', availability: 'nieuwe data nodig', events: ['retailer_impression'] },
  { id: 'WIN-02', name: 'Winkelklikken', area: 'winkel', source: 'posthog', numerator: 'retailer_click', denominator: NONE, calculation: 'Aantal, per winkel, plek en positie', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06 (middenklik vanaf de eerste volle dag na de livegang van opdracht 02, zie Q10)', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Ondergrens: blokkers en het contextmenu worden niet gemeten. Geen bewezen aankoop.', tier: 'management', availability: 'beschikbaar', events: ['retailer_click'] },
  { id: 'WIN-03', name: 'Klikken per 100 viewportvertoningen', area: 'winkel', source: 'posthog', numerator: 'Klikken bij viewportvertoningen (zelfde sessie, winkel, product, plek, positie, bedrag)', denominator: 'Viewportvertoningen', calculation: '100 x teller / noemer, met niveau indicatief, voorlopig of beter onderbouwd', trafficFilter: VISITOR, period: BIWEEKLY, since: 'Eerste volle dag na de livegang van opdracht 03', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Geen percentage unieke bezoekers. Indicatief onder 100 vertoningen of 10 klikken; beter onderbouwd vanaf 500 en 30. Geen significantietoets.', tier: 'detail', availability: 'nieuwe data nodig', events: ['retailer_impression', 'retailer_click'] },
  { id: 'CON-01', name: 'Commerciële sessieconversie', area: 'conversie', source: 'posthog', numerator: 'Relevante sessies met minstens een winkelklik', denominator: 'Relevante sessies (GRO-01)', calculation: 'Aandeel; per landingspagina, kanaal en funnel (Q01, F1 tot F7)', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v2 (filter van 2026-12-06)', updates: 'dagelijks', limits: 'Commerciele intentie, geen aankoop. Geen unieke personen en geen meerdaagse attributie.', tier: 'management', availability: 'beschikbaar', events: ['$pageview', 'retailer_click'] },
  { id: 'SEO-02', name: 'Google-vertoningen', area: 'seo-geo', source: 'search-console', numerator: 'Vertoningen in Google (Search Console)', denominator: NONE, calculation: 'Zoals Search Console het geeft, per periode en per pagina', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Loopt ongeveer drie dagen achter. Alleen combineren met PostHog op geaggregeerd URL- en periodeniveau, nooit per persoon.', tier: 'management', availability: 'beschikbaar', events: [] },
  { id: 'SEO-06', name: 'Google-klikken', area: 'seo-geo', source: 'search-console', numerator: 'Klikken vanuit Google (Search Console)', denominator: NONE, calculation: 'Zoals Search Console het geeft, per periode en per pagina', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Klikken in Google zijn geen sessies op de site: lees ze naast SEO-01. Loopt ongeveer drie dagen achter.', tier: 'management', availability: 'beschikbaar', events: [] },
  { id: 'SEO-07', name: 'Google CTR', area: 'seo-geo', source: 'search-console', numerator: 'Klikken', denominator: 'Vertoningen', calculation: 'Totaal klikken gedeeld door totaal vertoningen over de periode; nooit een gemiddelde van daglijks berekende percentages', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Seizoen (veld en zaal) werkt door in vertoningen: vergelijk met dezelfde periode van een jaar eerder zodra die er is, en lees CTR en positie apart.', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'SEO-08', name: 'Google gemiddelde positie', area: 'seo-geo', source: 'search-console', numerator: 'Positie maal vertoningen, per dag opgeteld', denominator: 'Vertoningen', calculation: 'Gewogen met de vertoningen zoals Search Console het rekent; nooit een ongewogen gemiddelde van daggemiddelden. Een gemiddelde positie is geen dagelijks vastgestelde ranking', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: BIWEEKLY, since: 'Eerste Dagcijfers-run na de acceptatiecorrectie (positie per dag staat daarvoor niet in de dagcijfers)', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Loopt ongeveer drie dagen achter. Een zoekterm of pagina met weinig vertoningen heeft een onzekere positie. Oudere dagcijfers hebben geen positie: dan is de positie onbekend, nooit nul.', tier: 'detail', availability: 'nieuwe data nodig', events: [] },
  { id: 'SEO-09', name: 'Relevante zoektermen in de top 3', area: 'seo-geo', source: 'search-console', numerator: 'Zoektermen met een gemiddelde positie van 3 of beter', denominator: 'Niet van toepassing (aantal)', calculation: 'Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt één keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: 'Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel', since: 'Eerste wekelijkse analyse na invoering', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.', tier: 'detail', availability: 'nieuwe data nodig', events: [] },
  { id: 'SEO-10', name: 'Relevante zoektermen in de top 10', area: 'seo-geo', source: 'search-console', numerator: 'Zoektermen met een gemiddelde positie van 10 of beter', denominator: 'Niet van toepassing (aantal)', calculation: 'Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt één keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: 'Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel', since: 'Eerste wekelijkse analyse na invoering', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.', tier: 'detail', availability: 'nieuwe data nodig', events: [] },
  { id: 'SEO-11', name: 'Relevante zoektermen in de top 20', area: 'seo-geo', source: 'search-console', numerator: 'Zoektermen met een gemiddelde positie van 20 of beter', denominator: 'Niet van toepassing (aantal)', calculation: 'Zoektermen uit Search Console over de laatste 28 beschikbare dagen met minimaal 5 vertoningen die aantoonbaar over hockey of onze producten gaan (zoekterm-v1, src/seo/queryPositions.ts); elke term telt één keer; cumulatief (top 10 omvat top 3); het eigen merk apart; gemiddelde positie gewogen met de vertoningen', trafficFilter: 'Niet van toepassing (Google-gegevens)', period: 'Wekelijks vastgelegd over de laatste 28 beschikbare dagen; een trend vergelijkt alleen weken met dezelfde definitie en drempel', since: 'Eerste wekelijkse analyse na invoering', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Een gemiddelde positie over 28 dagen is geen dagelijkse ranking. Search Console laat geanonimiseerde zoektermen weg: de dekking staat bij het cijfer. Het cijfer hangt af van de lijst van herkende termen (merken en modellen uit de catalogus); termen die we niet herkennen staan ter beoordeling in de lijst en tellen niet mee.', tier: 'detail', availability: 'nieuwe data nodig', events: [] },
  { id: 'AFF-01', name: 'Goedgekeurde affiliateverkopen', area: 'affiliate', source: 'affiliate-netwerken', numerator: 'Verkopen met de status goedgekeurd', denominator: NONE, calculation: 'Aantal per winkel en plek (sub-ID)', trafficFilter: 'Niet van toepassing (netwerkgegevens)', period: BIWEEKLY, since: 'Nog niet vastgelegd: de huidige rapporten tellen open en goedgekeurde verkopen samen', definitionVersion: 'v2', updates: 'dagelijks', limits: 'De bestaande verkooprapporten geven open plus goedgekeurd samen (voorlopig). Alleen goedgekeurd vraagt de status per transactie te bewaren. Decathlon (Odyssey) geeft geen status per verkoop: daar is goedgekeurd onbekend, niet nul. Plek van oude klikken is niet te herleiden naar kaart en pagina.', tier: 'management', availability: 'nieuwe data nodig', events: [] },
  { id: 'AFF-02', name: 'Goedgekeurde affiliatecommissies', area: 'affiliate', source: 'affiliate-netwerken', numerator: 'Commissie van goedgekeurde verkopen (ons inkomen)', denominator: NONE, calculation: 'Som per winkel en maand', trafficFilter: 'Niet van toepassing', period: 'Per maand of kwartaal', since: 'Nog niet vastgelegd: zie AFF-01', definitionVersion: 'v2', updates: 'dagelijks', limits: 'Vertrouwelijk: alleen versleuteld of in de privé studio, nooit in de repository. Open commissie is een voorlopige stand (AFF-05). Decathlon geeft alleen aantallen.', tier: 'management', availability: 'nieuwe data nodig', events: [] },
  { id: 'AFF-05', name: 'Open en voorlopige verkopen en commissie', area: 'affiliate', source: 'affiliate-netwerken', numerator: 'Verkopen en commissie die nog niet zijn goedgekeurd (open), of de stand open plus goedgekeurd zoals de rapporten die nu geven', denominator: NONE, calculation: 'Aantal en som per winkel', trafficFilter: 'Niet van toepassing', period: BIWEEKLY, since: '2026-11-11', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Kan nog wijzigen of worden afgewezen. Nooit optellen bij goedgekeurd zonder het te zeggen.', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'FIN-01', name: 'Winkelomzet (orderwaarde)', area: 'financieel', source: 'affiliate-netwerken', numerator: 'Orderwaarde van verkopen via onze links', denominator: NONE, calculation: 'Som per winkel', trafficFilter: 'Niet van toepassing', period: 'Per maand of kwartaal', since: '2026-11-11', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Omzet van de winkel, niet van ons. Onbekend bij bol.com en bij de klikken van Daka; onbekend is geen nul.', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'FIN-02', name: 'Eigen productverkopen', area: 'financieel', source: 'afgeleid', numerator: 'Geen: de site heeft geen eigen checkout, voorraad of betaalverwerking', denominator: NONE, calculation: 'Niet van toepassing', trafficFilter: 'Niet van toepassing', period: NONE, since: NONE, definitionVersion: 'v1', updates: 'op aanvraag', limits: 'Geen eigen productverkopen betekent niet dat er geen eigen omzet is: zie FIN-03.', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'FIN-03', name: 'Eigen omzet', area: 'financieel', source: 'eigenaar', numerator: 'Wat JouwHockeystick zelf ontvangt: de affiliatecommissie (AFF-02) en andere inkomsten, als die er zijn', denominator: NONE, calculation: 'Som van de goedgekeurde commissie en andere ontvangsten, per maand', trafficFilter: 'Niet van toepassing', period: 'Per maand of kwartaal', since: NONE, definitionVersion: 'v1', updates: 'maandelijks', limits: 'Andere inkomsten dan commissie staan nergens in de repository: de eigenaar levert ze aan (boekhouding). Niet gekoppeld, dus niet beschikbaar.', tier: 'detail', availability: 'bron nog niet gekoppeld', events: [] },
  { id: 'FIN-04', name: 'Directe kosten', area: 'financieel', source: 'eigenaar', numerator: 'Kosten die rechtstreeks bij de site horen (bijvoorbeeld hosting, tools, betaalde API-gebruik, advertenties)', denominator: NONE, calculation: 'Som per maand', trafficFilter: 'Niet van toepassing', period: 'Per maand of kwartaal', since: NONE, definitionVersion: 'v1', updates: 'maandelijks', limits: 'Alleen door de eigenaar aan te leveren; nooit in de repository. Niet gekoppeld, dus niet beschikbaar.', tier: 'detail', availability: 'bron nog niet gekoppeld', events: [] },
  { id: 'FIN-05', name: 'Operationeel resultaat', area: 'financieel', source: 'afgeleid', numerator: 'Eigen omzet (FIN-03) min directe kosten (FIN-04)', denominator: NONE, calculation: 'Verschil per maand, alleen als beide betrouwbaar beschikbaar zijn', trafficFilter: 'Niet van toepassing', period: 'Per maand of kwartaal', since: NONE, definitionVersion: 'v1', updates: 'maandelijks', limits: 'Wordt niet getoond zolang FIN-03 of FIN-04 ontbreekt of onvolledig is; een ontbrekend deel is geen nul.', tier: 'detail', availability: 'bron nog niet gekoppeld', events: [] },
  { id: 'SOC-01', name: 'Social media (Metricool)', area: 'social', source: 'metricool', numerator: 'Bereik en betrokkenheid zoals Metricool ze geeft', denominator: NONE, calculation: 'Overgenomen, niet herberekend', trafficFilter: 'Niet van toepassing', period: BIWEEKLY, since: '2026-10-06', definitionVersion: 'v1', updates: 'wekelijks', limits: 'Geen tweede Metricool bouwen; koppeling met sessies alleen via utm_source in PostHog (kanaal social).', tier: 'detail', availability: 'beschikbaar', events: [] },
  { id: 'DQ-01', name: 'Verkeerskwaliteit', area: 'datakwaliteit', source: 'posthog', numerator: 'Sessies buiten de groep visitor (technical, outside, ai_agent)', denominator: 'Alle sessies op de live site', calculation: 'Aandeel per groep (bestaande trafficGroupsQuery)', trafficFilter: 'Live site, alle groepen apart getoond', period: BIWEEKLY, since: '2026-12-06', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Een sterke aanwijzing, geen bewijs.', tier: 'detail', availability: 'beschikbaar', events: ['$pageview'] },
  { id: 'DQ-02', name: 'Mogelijke meetafwijkingen', area: 'datakwaliteit', source: 'posthog', numerator: 'Dagen na de ingangsdatum met aanbodblokken maar zonder winkelvertoningen', denominator: 'Dagen na de ingangsdatum', calculation: 'Q10 en Q11', trafficFilter: VISITOR, period: BIWEEKLY, since: '2026-12-06', definitionVersion: 'v1', updates: 'dagelijks', limits: 'Een mogelijke afwijking, geen bewezen meetbreuk; een ontbrekende meting is geen nul. Paginaweergaven en aanbodblokken staan als context erbij.', tier: 'detail', availability: 'beschikbaar', events: ['$pageview', 'retailer_impression'] },
];

/**
 * Where a number may be shown as a management figure (opdracht 05, the validation gate; final review of 2026-12-07).
 * - `niet_gevalideerd`: never run against the real source, or the definition changed since it was checked: no number.
 * - `uitgevoerd`: ran, but nobody has checked the content: NO number either. The technical result is only available in
 *   the clearly separated technical validation view of the studio, which is no management view.
 * - `gevalideerd`: a person has put a control figure next to a known number: normal view; small samples stay "indicatief".
 * - `bestaand`: a source that has been in use in the studio for weeks and was accepted by the owner (KPI Performance,
 *   2026-11-27): normal view. It is only valid for the definition version it was accepted for (`voorVersie`).
 * A state only changes in a reviewed commit with the date and who checked it. A change of the definition version of a KPI
 * (src/kpi/registry.ts `definitionVersion`) demotes `gevalideerd` and `bestaand` to `niet_gevalideerd` by itself
 * (`effectiveValidation`): a KPI whose definition changed is never regarded as validated automatically.
 */
export type ValidationState = 'bestaand' | 'niet_gevalideerd' | 'uitgevoerd' | 'gevalideerd';
export type Validation = { state: ValidationState; sinds: string | null; opmerking: string; /** The definition version this state was given for. */ voorVersie: string | null };

const bestaand = (voorVersie: string, opmerking: string): Validation => ({ state: 'bestaand', sinds: '2026-11-27', opmerking, voorVersie });
const nog = (opmerking: string): Validation => ({ state: 'niet_gevalideerd', sinds: null, opmerking, voorVersie: null });

/** The states a number may be shown for. */
export const SHOWS_NUMBER: readonly ValidationState[] = ['bestaand', 'gevalideerd'];

export const KPI_VALIDATION: Record<string, Validation> = {
  // The three PostHog KPIs below were accepted in KPI Performance under the OLD definitions (v2 of the visitor filter and
  // clicks before the middle click). Their definitions changed on 2026-12-06 (visitor filter, middle click, opdracht 02), so
  // they are NOT validated for the current version until a person has checked them (docs/audits/posthog-2027-phase05-handover.md).
  // Gecontroleerd op 2026-12-07 (eigenaar akkoord, controlegetallen door een sessie met PostHog-toegang): 22 nov t/m 5 dec, Amsterdamse dagen, dezelfde bezoekersgroep. Een onafhankelijke telling (uniqIf over de pageviews) gaf 107 relevante sessies, gelijk aan de som van de dagen uit src/kpi/data.ts.
  'GRO-01': { state: 'gevalideerd', sinds: '2026-12-07', voorVersie: 'v3 (filter van 2026-12-06)', opmerking: 'Controlegetal 2026-12-07: 107 relevante sessies (22 nov t/m 5 dec), onafhankelijke telling gelijk aan de dagquery. Het verkeersfilter zelf (groep visitor) is een rapportagefilter en geen bewijs van menselijke bezoekers.' },
  'SEO-02': bestaand('v1', 'Search Console per dag, in gebruik sinds KPI Performance; definitie ongewijzigd.'),
  'SEO-06': bestaand('v1', 'Search Console per dag, in gebruik sinds KPI Performance; definitie ongewijzigd.'),
  'SEO-01': { state: 'gevalideerd', sinds: '2026-12-07', voorVersie: 'v2', opmerking: 'Controlegetal 2026-12-07 (22 nov t/m 5 dec, groep visitor): onafhankelijke telling Google 35, DuckDuckGo, Ecosia, Yahoo en Brave samen 6, Bing 0, dus 41 organische sessies; de organicQuery gaf 40 voor de toevoeging van Brave en geeft 41 erna. AI-verwijzingen (33) staan apart onder SEO-04, niet onder organisch.' },
  // Gecontroleerd door de eigenaar op 2026-12-07: PostHog-query (zelfde bezoekersfilter, tijdzone Amsterdam) naast de Studio: 22 nov t/m 5 dec 25 klikken en 8 nov t/m 21 nov 19 klikken, beide gelijk.
  'WIN-02': { state: 'gevalideerd', sinds: '2026-12-07', voorVersie: 'v2', opmerking: 'Controlegetal door de eigenaar op 2026-12-07: een PostHog-telling van retailer_click met hetzelfde bezoekersfilter gaf 25 klikken (22 nov t/m 5 dec) en 19 (8 nov t/m 21 nov), gelijk aan de Studio. Een ondergrens: blokkers en het contextmenu worden niet gemeten.' },
  'CON-01': { state: 'gevalideerd', sinds: '2026-12-07', voorVersie: 'v2 (filter van 2026-12-06)', opmerking: 'Controlegetal 2026-12-07 (22 nov t/m 5 dec): 16 van de 107 relevante sessies hebben een winkelklik (15,0%), de 25 winkelklikken in die periode zijn gelijk aan de controle van WIN-02.' },
  // The studio showed Google CTR in KPI Performance (decision log 2026-11-27) with the same formula; the combined register line SEO-07 was never given a state, so it fell to not validated. CTR is split from the position and carried over like SEO-02 and SEO-06. To be confirmed by the owner (acceptance test 2026-12-07).
  'SEO-07': bestaand('v1', 'Klikken gedeeld door vertoningen uit Search Console, in gebruik sinds KPI Performance; formule ongewijzigd. Alleen de CTR; de positie is een eigen KPI (SEO-08).'),
  // Gecontroleerd op 2026-12-26 (eigenaar akkoord): 1 t/m 25 december, Amsterdamse dagen. De dagquery uit src/kpi/data.ts, in PostHog uitgevoerd, gaf dezelfde uitkomst als het controlegetal.
  'GRO-02': { state: 'gevalideerd', sinds: '2026-12-26', voorVersie: 'v1', opmerking: 'Controlegetal 2026-12-26 (1 t/m 25 december, groep visitor): 54 betrokken sessies van 102, waarvan 14 organisch; gelijk aan de dagquery.' },
  'SEO-09': nog('Nieuw: de zoektermanalyse draait wekelijks; de herkenning van relevante termen is nog niet inhoudelijk gecontroleerd door de eigenaar.'),
  'SEO-10': nog('Nieuw: zie SEO-09.'),
  'SEO-11': nog('Nieuw: zie SEO-09.'),
  'SEO-08': nog('Nieuw: de positie per dag staat pas in de dagcijfers na de eerste run met de acceptatiecorrectie en is nooit met Search Console vergeleken.'),
  // The four engagement figures were accepted in KPI Performance under the old visitor filter and, for the comparison, an older definition (2026-12-06 and 2026-12-07). They are new register lines for the present definition: not validated until a person has checked them.
  'ENG-01': nog('Definitie van de vergelijkactie veranderde op COMPARISON_DEFINITION_FROM en het verkeersfilter op 2026-12-06; nog niet gecontroleerd.'),
  'ENG-02': nog('Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.'),
  'ENG-03': nog('Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.'),
  'ENG-04': nog('Het verkeersfilter veranderde op 2026-12-06; nog niet gecontroleerd.'),
  'AFF-01': nog('Transactieregister nog niet tegen de echte netwerken gelezen.'),
  'AFF-02': nog('Transactieregister nog niet tegen de echte netwerken gelezen.'),
};

/** The state that counts today: a state given for another definition version than the current one is `niet_gevalideerd`. */
export function effectiveValidation(id: string, validation: Record<string, Validation> = KPI_VALIDATION): Validation | null {
  const v = validation[id];
  if (!v) return null;
  const def = KPI_REGISTRY.find((k) => k.id === id);
  if ((v.state === 'bestaand' || v.state === 'gevalideerd') && def && v.voorVersie !== def.definitionVersion) {
    return { state: 'niet_gevalideerd', sinds: null, voorVersie: null, opmerking: `Definitie gewijzigd sinds de controle (gecontroleerd voor ${v.voorVersie ?? 'onbekende versie'}, nu ${def.definitionVersion}): opnieuw controleren. ${v.opmerking}` };
  }
  return v;
}

/** The same gate per analysis query of src/kpi/intelligence.ts (F, Q), src/kpi/shopQueries.ts (C) and the page analysis (GP). All start as not validated. */
export const QUERY_VALIDATION: Record<string, Validation> = Object.fromEntries([
  ...['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09', 'Q10', 'Q11'].map((id) => [id, nog('Nog niet in PostHog uitgevoerd en nog niet onafhankelijk gecontroleerd.')]),
  // The growth chances per landing page (Search Console per page and the categories of src/seo/pageOpportunities.ts): new in opdracht 05.
  ['GP', nog('Nieuwe analyse (Search Console per pagina met zes categorieën); nog nooit gedraaid en gecontroleerd.')],
  // The shop analyses of opdracht 03: syntax checked then, on data without impressions (zero rows); no figure seen yet.
  ...['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09'].map((id) => [id, nog('In opdracht 03 op syntax gecontroleerd op data zonder vertoningen (nul rijen); nog geen cijfer gecontroleerd.')]),
]);

/** The studio's own KPI keys (kpi.js) for the register ids that have one. The studio keeps its calculations, not its definitions. */
export const STUDIO_KEYS: Record<string, string> = {
  'SEO-02': 'vertoningen',
  'SEO-06': 'googleKlikken',
  'SEO-07': 'googleCtr',
  'SEO-08': 'googlePositie',
  'SEO-09': 'top3',
  'SEO-10': 'top10',
  'SEO-11': 'top20',
  'ENG-01': 'vergelijker',
  'ENG-02': 'wijzerStart',
  'ENG-03': 'wijzerVoltooid',
  'ENG-04': 'resultaatCtr',
  'GRO-01': 'bezoeken',
  'WIN-02': 'partnerKlikken',
  'CON-01': 'partnerCtr',
};

/** Studio figures that share the validation of a register line (sessiesMetKlik is the numerator of CON-01). */
export const STUDIO_GATE_ALIAS: Record<string, string> = { sessiesMetKlik: 'CON-01' };

/** The primary management KPIs in the order of the overview, with the group they sit in. */
export const OVERVIEW_ROWS: readonly { id: string; groep: 'Groei & vindbaarheid' | 'Commercie & rendement'; studioKey: string | null }[] = [
  { id: 'SEO-02', groep: 'Groei & vindbaarheid', studioKey: 'vertoningen' },
  { id: 'SEO-06', groep: 'Groei & vindbaarheid', studioKey: 'googleKlikken' },
  { id: 'GRO-01', groep: 'Groei & vindbaarheid', studioKey: 'bezoeken' },
  { id: 'SEO-01', groep: 'Groei & vindbaarheid', studioKey: null },
  { id: 'WIN-02', groep: 'Commercie & rendement', studioKey: 'partnerKlikken' },
  { id: 'CON-01', groep: 'Commercie & rendement', studioKey: 'partnerCtr' },
  { id: 'AFF-01', groep: 'Commercie & rendement', studioKey: null },
  { id: 'AFF-02', groep: 'Commercie & rendement', studioKey: null },
];

/**
 * Livegang, first observed event and first full measuring day per change, to be filled in after the real go-live
 * (query Q10 and version.txt). Until then they are null and the studio says "nog niet vastgesteld": a planned
 * deployment date is never a proven go-live. Only a reviewed commit fills these in, together with
 * COMPARISON_DEFINITION_FROM (src/kpi/definitions.ts) when the real first full day differs from that date.
 */
export const MEASUREMENT_MOMENTS: readonly { fase: string; onderdeel: string; livegang: string | null; eersteEvent: string | null; eersteVolleDag: string | null }[] = [
  { fase: '02', onderdeel: 'Herkomst en winkelklik (#389)', livegang: '2026-12-07T13:38:06Z', eersteEvent: null, eersteVolleDag: '2026-12-08' },
  { fase: '03', onderdeel: 'Winkelvertoningen (#391)', livegang: '2026-12-07T13:38:06Z', eersteEvent: null, eersteVolleDag: '2026-12-08' },
  { fase: '04', onderdeel: 'Kaartklik, filterkeuze en definities (#393)', livegang: '2026-12-07T13:38:06Z', eersteEvent: null, eersteVolleDag: '2026-12-08' },
];
