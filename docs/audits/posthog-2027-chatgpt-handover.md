# PostHog-handover voor analyse (jouwhockeystick.nl)

> **Bijgewerkt na opdracht 02 (2026-12-06):** zie `posthog-2027-phase02-handover.md` voor de nieuwe velden, definities, filters en de analyse van het verdachte verkeerssegment. Dit document blijft de nulmeting van vóór opdracht 02.

**Datum:** 2026-12-06. Vastgesteld uit de code (branch `audit/posthog-2027`) en leesquery's op PostHog-project 296246. Details in `posthog-2027-baseline.md`, acties in `posthog-2027-backlog.md`.

Dit document is bedoeld voor een analist met toegang tot de PostHog-data. Alle query's zijn HogQL.

## 1. Project en filters

- **Projectnaam:** PostHog-project 296246 (EU). Tijdzone voor rapporten: `Europe/Amsterdam`.
- **Live hosts:** `jouwhockeystick.nl`, `www.jouwhockeystick.nl`. Previews en localhost sturen niets.
- **Eigen bezoeken:** apparaten met `?intern=aan` sturen niets. Niet alle eigen bezoeken zijn daarmee uitgesloten.

**Bezoekersfilter van alle rapporten** (`src/analytics-report/visitorFilter.ts`). Gebruik dit om cijfers gelijk te laten lopen met de site-rapporten:

```sql
-- technical (geautomatiseerde browser)
coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown')
OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600)
OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0))
-- visitor = NOT technical AND (tijdzone LIKE 'Europe/%' OR in: Arctic/Longyearbyen, Asia/Famagusta, Asia/Nicosia, Atlantic/Azores, Atlantic/Canary, Atlantic/Faroe, Atlantic/Madeira, Atlantic/Reykjavik)
-- plus: properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl')
```

Gebruik **niet** `$raw_user_agent` (bestaat niet) en **niet** `$geoip_*` (GeoIP staat uit).

## 2. Cookieloze beperkingen

- `distinct_id` begint met `cookieless_` en wisselt **per dag**. 2 van 635 id's kwamen in 30 dagen op meer dan één dag voor.
- **Gevolgen:**
  - Geen terugkerende bezoekers.
  - Geen retentie of lifecycle.
  - Geen trechters over meerdere dagen.
  - Geen attributie van een eerder bezoek aan een latere klik.
- Er zijn geen persoonsprofielen (`identify` wordt niet gebruikt).
- Mensen achter hetzelfde IP-adres met dezelfde browser kunnen één id delen. Eén persoon met twee apparaten telt als twee id's.
- `$session_id` loopt mee over navigaties: sessies met een winkelklik hadden gemiddeld 4,7 paginaweergaven. Gebruik voor trechters bij voorkeur **sessie**, anders **id + dag**, en een conversievenster van hooguit 1 dag.

## 3. Meetdefinities zoals de site ze gebruikt

| Begrip | Definitie | Bron |
|---|---|---|
| Bezoek | Sessie (`$session_id`) met minstens één `$pageview`, binnen het bezoekersfilter, op de Amsterdamse dag van het eerste event | `src/kpi/data.ts` |
| Winkelklik | `retailer_click`. Eén event per klik, niet ontdubbeld; herhaalde klikken van één bezoeker komen echt voor | `RetailerLink.tsx` |
| Bezoek met klik | Bezoek met minstens één `retailer_click` | KPI |
| Vergelijkactie | Bezoek met een van `offer_compare_click`, `product_card_click`, `catalog_filter`, `indoor_selection` (tot 2026-11-30), `versus_view`, `catalog_block_click` | `COMPARE_EVENTS` |
| Organische klikker (SEO) | Id + dag waarvan de eerste `$pageview` een Google-verwijzer heeft, zonder `utm_source`, met een `retailer_click` op die dag | `src/seo/funnel.ts` |
| Stickwijzer gestart / klaar | `advice_started` / `advice_completed` (gelijk aan `quiz_start` / `quiz_complete` met `quiz = 'stick'`) | `QuizForm.tsx` |

Let op bij "Vergelijkactie": een winkelknop binnen een contentblok geeft naast `retailer_click` ook `catalog_block_click` met `target = 'winkel'`. Een keuze in de schoenenkeuzehulp geeft naast `shoe_filter` ook `catalog_block_click` met `block = 'filters'`. Sluit die uit als je zuiver wilt tellen.

## 4. Events en bevestigde properties

Aantallen: totaal sinds 2026-10-06, stand 2026-12-06. "Nooit gezien" = staat in de code maar kwam nog niet binnen.

### Commercieel

| Event | Properties en toegestane waarden |
|---|---|
| `retailer_click` (74) | Zie de uitsplitsing hieronder. |
| `offer_block_view` (262) | Blok "Waar te koop" ≥40% in beeld, één keer per paginaweergave. `placement` (`productpagina` tot 2026-12-01, `compare_table` vanaf 2026-12-01, `stickwijzer`, `schoenpagina`, `versus`), `offerCount` num, `pricedCount` num, `inSizeCount` num (alleen in een advies). **Geen winkel-ID's.** |
| `offer_compare_click` (12) | Kaart → stickpagina "Bekijk maten en prijzen", of de vaste balk. `placement` (`catalogus`, `zaalkeuze`, `vergelijk`, `artikel`, `schoenencatalogus`, `blackfriday`, `sticky_bar`), `offerCount`. |
| `versus_retailer_click` (nooit gezien) | Naast `retailer_click` op `/vergelijk/<reeks>`: `page` `versus`, `reeks`, `retailer`. **Niet optellen.** |

`retailer_click` heeft deze properties:

- **Winkel:** `retailer` = `bolcom`, `passasports` (weergegeven als PassaHockey), `plutosport`, `hockeycity`, `daka`, `decathlon` of `jumbosports`.
- **Product:** `brand` (vrije tekst), `productName` (vrije tekst, geen ID).
- **Plek:** `placement`, zie §5.
- **Link:** `linkType` = `product`, `search` (bol.com-zoeklink) of `actie`. Ontbreekt bij één klik van 2026-10-07.
- **Positie in de vergelijking** (sinds 2026-10-29): `position` (1 = bovenaan, gesorteerd op totaalprijs), `offerCount`, `priceShown` (bool).
- **Alleen in een stickwijzer-advies:** `adviceRole` (`best_match`, `safe_choice`, `ambitious_choice`, `closest_option`, `other_size`, `other_brand`, `same_brand`), `adviceRank` (1 t/m 3), `adviceRoute` (`START`, `ONTWIKKEL`, `PRESTATIE`), `budgetBand` (`lt_75`, `75_125`, `125_175`, `175_250`, `gt_250`, `compare_first`), `replacementReason` (`first_stick`, `outgrown`, `damaged`, `next_step`, `new_season`, `other`).
- **Alleen schoenen met een prijssegment** (sinds 2026-12-04): `segment` (`instap`, `midden`, `top`), `group` (`senior`, `junior`).
- **Na de zoekfunctie:** `fromSearch` = true (sinds 2026-11-24).
- **Pagina:** gebruik `$pathname` van het event.

### Stickwijzer en schoenwijzer

| Event | Properties |
|---|---|
| `quiz_start` (60), `quiz_complete` (59) | `quiz` (`stick`; `schoen` nooit gezien; ontbreekt vóór 2026-11-01 = stick), `source` (`search`). `quiz_complete`: `ruleSetVersion`, `hasRecommendation`, `isUncertain`, `route`, `budgetBand`, `replacementReason`. |
| `advice_started` (60), `route_selected` (61), `question_answered` (1.050), `advice_completed` (59), `advice_product_viewed` (150), `advice_feedback_submitted` (2) | `route`, `questionId`, `answerKey` (nooit de lichaamslengte), `productId` (slug). `advice_completed.answerKey` = `match` of een reden zonder match. `advice_product_viewed.answerKey` = rol. |
| `optional_questions_open` (86) | `screen` |
| `stickwijzer_exit` (11) | `target` (`zaal`, `keeper`) |
| `advice_compare_click`, `advice_shared`, `shared_advice_opened` | Nooit gezien. |

### Catalogus, navigatie en zoeken

| Event | Properties |
|---|---|
| `catalog_filter` (4, sinds 05-12) | `page` (`sticks`, `zaalsticks`), `source` (`form`, `merkknop`); filters `groep` (`junior`, `volwassen`), `niveau` (`beginner`, `gevorderd`, `ervaren`), `lengte` (inch, bijv. `36.5`), `budget` (`50`, `100`, `150`, `200`, `300`), `bow` (`ultrabow`, `midbow`, `dynabow`, `probow`, `lowbow`, `extreme_lowbow`), `carbon` (`tot-30`, `31-69`, `70-84`, `85-plus`), `brand`. **Een formulier met klaargezette waarden (36.5 en 100) telt mee.** |
| `filtered_product_view` (18, sinds 05-12) | `productCategory` (`veld`, `zaal`, `schoenen`), `filterTypes` en `filterValues` (komma-gescheiden, alfabetisch op type), `resultCount` (0 = niets paste). |
| `product_card_click` (17, alleen `/zaalsticks`) | `page`, `position`, `checked`, `filtered`. |
| `catalog_block_click` (44) | `page` (`sticks`, `zaalsticks`, `hockeyschoenen`, `stickpagina`, `black-friday`), `block`, `target` (pad, `winkel` of `aanbod-laden`). |
| `knowledge_to_product_click`, `length_table_click`, `length_calculator_used`, `length_calculator_product_click` (live sinds 05-12, nog niet gezien) | Zie `docs/analytics.md`. |
| `home_block_click` (19), `homepage_hero_cta_click` (nooit gezien, sinds 03-12) | `block`, `target`; `cta_type` (`field`, `indoor`, `stickwijzer`), `destination`. |
| `brand_view` (16), `brand_stick_click` (nooit gezien), `versus_view` (3) | `merk`; `target`; `reeks`. |
| `shoe_filter` (13, één bezoeker) | `page`, `merk`, `filter`, `value`. |
| `search` (1), `search_no_results` (1), `search_results` (16), `select_search_result` (nooit gezien) | Alleen `queryLength` en aantallen; `itemName` = publieke naam. **Maar zie §6: het paginaadres bevat de zoektekst.** |
| `figure_interaction` (26), `compare_*`, `interest_submit`, `campaign_link_click` | Laag of nooit. |
| `indoor_selection` (67), `indoor_finder_start` (25) | **Vervallen** na 2026-11-30 (zaalkeuzehulp vervangen door filters). |

### Events van de SDK

- `$pageview`: ook bij navigatie binnen de app.
- `$pageleave`: pas sinds 2026-11-18.
- `$autocapture`: met `elements_chain_href`; bruikbaar als controlemeting op winkelklikken.
- `$web_vitals`: LCP, FCP, CLS, INP, niet elke weergave alle vier.
- `$dead_click`, `$dead_swipe`, `$rageclick`.

## 5. Historische compatibiliteit

| Datum | Wijziging | Gevolg voor analyse |
|---|---|---|
| 2026-10-06 | Start PostHog | |
| 2026-10-26/28 | Proxy `/p8k`; events tot 28-10 mogelijk deels geweigerd (gzip-fout) | Oktober voorzichtig lezen |
| 2026-10-29 | `position`, `offerCount`, `priceShown` op `retailer_click` | Daarvoor leeg |
| 2026-11-01 | `quiz` op `quiz_*` | Leeg = stick |
| 2026-11-05 | Kaart: "Bekijk maten en prijzen" (`offer_compare_click`) | |
| 2026-11-09 | Zaalkeuzehulp met `indoor_*`, `product_card_click` | |
| 2026-11-24 | Zoeken in de kop, `fromSearch` | |
| 2026-12-01 | `placement`: `productpagina` → `compare_table` (stickpagina); winkelknop op kaarten → `card_chips` overal (voorheen `catalogus`, `zaalkeuze`, `vergelijk`, `artikel`, `schoenencatalogus`, …). Jumbo Sports live (20:08) | Voor reeksen per plek: combineer `placement` met `$pathname` |
| 2026-12-03 | `homepage_hero_cta_click` | |
| 2026-12-04 | `/zaalsticks` met filters; `indoor_*` vervallen; `catalog_filter`; schoensegmenten | |
| 2026-12-05 | `filtered_product_view`, kennisartikel- en lengte-events; filters `groep` en `carbon` | |

## 6. Bekende trackingproblemen

1. **Zoektekst in URL's:** `$current_url` op `/zoeken` bevat `?q=<tekst>`, en `$referrer` op de pagina daarna ook. **Niet uitlezen, niet exporteren, niet in rapporten opnemen.** Herstel volgt (backlog P0-1).
2. **Middenklik** op een winkelknop geeft geen `retailer_click`. Contextmenu en lang drukken ook niet. PostHog-klikken zijn daardoor een ondergrens.
3. **Geen winkelvertoningen per winkel:** CTR per winkel is niet te berekenen. Wel per blok: `retailer_click` / `offer_block_view` per `placement`.
4. **Dubbele tellingen in "vergelijkactie"**, zie §3.
5. **Geen GeoIP:** landfilters werken niet. Gebruik `$timezone`.
6. **Kleine aantallen:** 45 winkelklikken in 30 dagen (PassaHockey 22, bol.com 13, Daka 5, HockeyCity 3, Decathlon 1, Plutosport 1). Geen conclusies per winkel of plek zonder betrouwbaarheidsmarge.

## 7. Aanbevolen controles in PostHog

1. **Controlemeting winkelklikken** (verwacht: gelijk aantal):
   ```sql
   SELECT
     countIf(event = 'retailer_click') AS custom,
     countIf(event = '$autocapture' AND (position(elements_chain_href, 'partner.bol.com') > 0 OR position(elements_chain_href, 'passasports.nl/tt') > 0 OR position(elements_chain_href, 'awin1.com') > 0 OR position(elements_chain_href, 'hockeycity.nl/tracking') > 0 OR position(elements_chain_href, 'partner.daka.nl') > 0 OR position(elements_chain_href, 'ds1.nl') > 0 OR position(elements_chain_href, 'Odyssey') > 0)) AS auto
   FROM events WHERE timestamp > now() - INTERVAL 30 DAY
   ```
2. **Klikken per dag en winkel,** om de stilte sinds 2026-12-03 19:30 en de eerste Jumbo-klik te volgen: `retailer_click` per `toDate(timestamp)` × `properties.retailer`, naast `offer_block_view` per dag.
3. **Bezoekerssegmenten:** `$pageview` per segment (technical / outside / visitor) per week.
4. **Verdacht segment:** `$browser = 'Chrome' AND $device_type = 'Desktop'` per `$timezone`, `$screen_width × $screen_height`, aantal events per sessie, aanwezigheid van `$pageleave` en `$web_vitals`.
5. **Klik per blok:** `retailer_click` / `offer_block_view` per `placement` (alleen `compare_table`, `stickwijzer`, `schoenpagina`, `versus`).
6. **Trechter per sessie:** `$pageview` op `/sticks/*` → `offer_block_view` → `retailer_click`, venster 1 dag, segment visitor.
7. **Stickwijzer:** `advice_started` → `advice_completed` → `retailer_click` met `placement = 'stickwijzer'`, per `route`.
8. **Nieuwe events na een week:** komen `knowledge_to_product_click`, `length_*` en `homepage_hero_cta_click` binnen?
9. **Web Vitals** per paginatype (`$pathname` gegroepeerd: `/sticks/*`, `/kennis/*`, `/`), p75 van LCP, INP, CLS.

## 8. Vragen die de code niet beantwoordt

1. Hoeveel klikken registreren de netwerken (bol.com, TradeTracker, Awin, Daisycon, Odyssey) per winkel, en hoeveel meer is dat dan `retailer_click`?
2. Staat in de projectinstellingen "Discard client IP data" aan, en welke scopes heeft de persoonlijke API-sleutel van de rapporten?
3. Is de Web Vitals-meting bewust aangezet in de projectinstellingen?
4. Waarom begint `$pageleave` pas op 2026-11-18?
5. Krijgt een tweede tabblad in dezelfde browser op dezelfde dag hetzelfde `$session_id`?
6. Welke apparaten van de eigenaar en de testtools hebben `?intern=aan`?
7. Bevat Simple Analytics ook de zoekquery van `/zoeken`?
8. Is de afwezigheid van winkelklikken sinds 2026-12-03 19:30 alleen weinig verkeer? Vergelijk met de netwerken.
