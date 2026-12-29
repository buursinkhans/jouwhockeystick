# Opdracht 04: overdracht voor de PostHog-analyse (klant-, SEO- en managementinzicht)

Voor wie analyses, reviews en het Intelligence Center bouwt op PostHog-gegevens. Resultaten en onderbouwing: `posthog-2027-phase04-results.md`. Ontwerp van het Intelligence Center en het AI-reviewformaat: `../spec/marketing-studio-intelligence-center.md`. Definities van eerdere fasen: `posthog-2027-phase02-handover.md` (klik, verkeersgroepen) en `posthog-2027-phase03-handover.md` (vertoningen, interpretatiegrenzen).

Labels: **[FEIT]** aangetoond in code of test, **[AANNAME]** niet aangetoond, **[HYPOTHESE]** te toetsen, **[AANBEVELING]** voorstel.

## 0. Livegang en ingangsdata (in te vullen na de build)

Niets hieronder dat nieuw is geldt vóór de wijziging in productie staat. De site wordt één keer per dag gebouwd; de livegang is de eerste geplande build na de merge, niet het moment van de merge.

| Onderdeel | Waarde |
|---|---|
| Livegang opdracht 04 (UTC en Amsterdam) | _in te vullen na de build (`version.txt` en de run *Geplande publicatie*)_ |
| Eerste volle dag met de uitgebreide `product_card_click` en `catalog_filter.changed` | _de dag na de livegang_ |
| Eerste volle dag met `retailer_impression` | _uit de handover van opdracht 03, onderdeel 0_ |

Controleer de werkelijke ingangsdata altijd met query Q10, en neem geen datum aan.

## 1. Events en eigenschappen

### 1.1 Gewijzigd in opdracht 04 [FEIT, getest]

| Event | Wat is nieuw | Terugwerkend |
|---|---|---|
| `product_card_click` | Bestond alleen op `/zaalsticks`. Nu ook `page` = `sticks`, `hockeyschoenen` (overzicht, merkpagina's, prijsladders), `zoeken`, `stickwijzer`, `schoenwijzer`. Nieuwe eigenschappen: `productSlug`, `productType` (`stick`, `schoen`), `brand`, en alleen in een advies `adviceRole`. `position` is de plek in de lijst zoals getoond (1 = bovenaan; in een advies de plek in het advies). | Nee. Oude klikken hebben alleen `page: zaalsticks` en geen slug, soort of merk. Zie 4. |
| `catalog_filter` | Alleen bij `source: form`: `changed`, de veldnamen (komma-gescheiden) die de bezoeker op het formulier veranderde. Leeg is: het formulier is verstuurd met de waarden waarmee het openging (bijvoorbeeld de klaargezette sticklengte en het budget). Alleen namen, nooit waarden of tekst. | Nee. Zonder `changed` is het onbekend, niet "niets gewijzigd". |

Niet gewijzigd: merkpagina's onder `/merken` houden `brand_stick_click` (dezelfde klik, een eigen event; nooit beide). De homepage, de Black Friday-pagina en gerelateerde modellen op een modelpagina sturen geen kaartklik: een kaartklik daar is alleen te zien aan de volgende paginaweergave.

### 1.2 Canonieke betekenis per stap van de wijzers [FEIT, code]

| Stap | Stickwijzer | Schoenwijzer | Opmerking |
|---|---|---|---|
| Bezoek | `$pageview` op `/stickwijzer` | `$pageview` op `/hockeyschoenen/wijzer` | |
| Start | `quiz_start` (`quiz` = `stick` of afwezig) | `quiz_start` (`quiz` = `schoen`) | Eerste beantwoorde vraag, niet het openen |
| Afgerond | `quiz_complete` | `quiz_complete` | `hasRecommendation` zegt of er een aanbeveling was |
| Aanbeveling getoond | `advice_product_viewed` (per getoonde stick) | geen | **Getoond is geen interesse** |
| Productinteresse | `product_card_click` met `page` = `stickwijzer` | idem `schoenwijzer` | Alleen een klik naar de productpagina |
| Aanbodblok | `offer_block_view` met `placement` = `stickwijzer` | `schoenwijzer` | Schoenwijzer sinds opdracht 03 |
| Winkelvertoning | `retailer_impression` | idem | `trigger: visible` is de hoofdmaat |
| Winkelklik | `retailer_click` met `placement` = `stickwijzer` (direct) of een latere klik (ondersteund) | idem | |

`advice_started`, `advice_completed` en `advice_product_viewed` zijn dezelfde stickbezoeken als `quiz_*`, apart verstuurd (ze voeden Simple Analytics en de eerste KPI-reeks). **Tel ze nooit bij `quiz_*` op.** Q06 toont ze naast elkaar als controle. Conditionele vragen: `question_answered` met `questionId` (alleen stickwijzer; de wijzer toont een vraag alleen als een eerder antwoord hem nodig maakt, dus de noemer per vraag is het aantal sessies dat hem kon zien, niet het aantal starts). De afhaakmaat per vraag staat al in het wekelijkse Conversie-rapport; bouw die niet opnieuw.

### 1.3 Onderscheid productlagen

| Laag | Wat | Waar |
|---|---|---|
| Beschikbaar | Het aanbod in de catalogus of bij winkels | Geen event; `offerCount` op `retailer_click` en `retailer_impression` |
| Getoond | Een blok of adviesproduct in beeld | `offer_block_view`, `advice_product_viewed` |
| Actief aangeklikt | Klik naar de productpagina | `product_card_click`, `brand_stick_click` |
| Commercieel bekeken | Een winkelknop in beeld | `retailer_impression` |
| Commerciële actie | Klik naar een winkel | `retailer_click` |

## 2. Canonieke KPI's

De bron van waarheid is `src/kpi/registry.ts` (één id, naam, bron, teller, noemer, filter, periode, ingangsdatum, definitieversie, frequentie, beperkingen, management of detail, beschikbaarheid). Een test bewaakt dat de events bestaan en dat **precies acht** KPI's primair (management) zijn, volgens de keuze van de eigenaar (2026-12-06). De rest is detail, via verdieping.

**Primaire management-KPI's**

| Id | KPI | Bron | Beschikbaar |
|---|---|---|---|
| SEO-02 | Google-vertoningen | Search Console | ja |
| SEO-06 | Google-klikken | Search Console | ja |
| GRO-01 | Relevante sessies | PostHog | ja |
| SEO-01 | Organische sessies (zoekmachines) | PostHog | ja |
| WIN-02 | Winkelklikken | PostHog | ja |
| CON-01 | Commerciële sessieconversie | PostHog | ja |
| AFF-01 | Goedgekeurde affiliateverkopen | netwerken | **nieuwe data nodig** (de rapporten tellen nu open plus goedgekeurd samen; alleen goedgekeurd vraagt de status per transactie; Decathlon geeft geen status: onbekend, niet nul) |
| AFF-02 | Goedgekeurde affiliatecommissies | netwerken | **nieuwe data nodig** (idem) |

**Detail (verdieping):** SEO-03 Bing, SEO-04 AI-referralsessies, SEO-05 AI-agent- en onbekend verkeer, SEO-07 Google CTR en positie, PRD-01 productinteresse, ADV-01 tot ADV-03 (wijzers), CNT-01 content, SRC-01 zoeken, WIN-01 vertoningen, WIN-03 klikken per 100 viewportvertoningen, AFF-05 open en voorlopige verkopen en commissie, SOC-01 social, DQ-01 verkeerskwaliteit, DQ-02 mogelijke meetafwijkingen.

**Geld wordt in vijf aparte stukken gehouden, nooit door elkaar:**

| Id | Wat | Opmerking |
|---|---|---|
| FIN-01 | Winkelomzet (orderwaarde bij de winkel) | Niet van ons |
| FIN-02 | Eigen productverkopen | Geen: de site heeft geen eigen checkout. **Dat betekent niet dat er geen eigen omzet is** |
| AFF-02 / AFF-05 | Affiliatecommissie: goedgekeurd, en open of voorlopig | Ons inkomen via de netwerken |
| FIN-03 | Eigen omzet: de goedgekeurde commissie plus andere inkomsten, als die er zijn | Andere inkomsten staan nergens in de repository: de eigenaar levert ze aan. **Bron nog niet gekoppeld** |
| FIN-04 | Directe kosten | Alleen door de eigenaar aan te leveren, nooit in de repository. **Bron nog niet gekoppeld** |
| FIN-05 | Operationeel resultaat (FIN-03 min FIN-04) | Wordt niet getoond zolang een deel ontbreekt of onvolledig is. **Bron nog niet gekoppeld** |

Regels: PostHog meet commerciële intentie, geen aankoop. Een ontbrekend cijfer is geen nul. Interpretatiegrenzen voor winkelprestaties (besluit eigenaar 2026-12-06): indicatief onder 100 vertoningen of 10 klikken, beter onderbouwd vanaf 500 vertoningen en 30 klikken; geen significantietoets (`interpretationLevel` in `src/kpi/intelligence.ts`).

## 3. Funnels en chronologische stappen

Zeven funnels (F1 tot F7), elk gedefinieerd in `FUNNELS` (`src/kpi/intelligence.ts`). Dezelfde definitie bestaat twee keer: als HogQL (`funnelQuery`) en als referentie in code (`evaluateFunnel`), met dezelfde regels, zodat de volgorde-regels met **synthetische eventreeksen** zijn getest (`intelligence.test.ts`: goede en onjuiste volgordes, meerdere starts en afrondingen, rechtstreekse klikken, gelijke tijdstempels). Dat bewijst de regels, niet de werking van de HogQL in PostHog (zie onderdeel 4).

**Twee lezingen, nooit door elkaar:**

1. **Bereikt na instap** (`bereikt_<stap>`): de stap vond plaats op of na het instapmoment, in dezelfde sessie. Een activiteitentelling. Zegt niets over de volgorde van de stappen onderling of ten opzichte van de klik.
2. **Strikt chronologische conversie** (`keten_compleet`, `conversie_klik`, `conversie_direct`): de instap, daarna elke **verplichte** stap in de volgorde van de lijst, daarna een winkelklik. Elke stap is het vroegste optreden op of na de vorige (gretig, dat vindt een keten zodra er één bestaat). Meerdere starts of afrondingen in één sessie breken dus geen bestaande keten; een afronding vóór de start telt niet. De klik moet op of na de laatste verplichte stap liggen.

**Tussenstappen** (`voor_klik_<stap>`): een optionele stap telt alleen als tussenstap als hij tussen de instap en de eerste kwalificerende klik ligt. Een optionele stap ná de klik verklaart de klik niet. Een winkelklik zonder enige tussenstap converteert wel (`klik_zonder_tussenstap`): dat is een directe klik, geen uitval. `klik_zonder_keten`: een klik na de instap zonder dat de verplichte keten compleet is (bijvoorbeeld een klik vóór de afronding): een signaal om te controleren, geen conversie.

**Overige regels**

- **Eenheid:** de sessie. **Instap:** het eerste optreden van de instapvoorwaarde. Een PostHog-sessie duurt hooguit 24 uur, dus "dezelfde sessie" is in de praktijk ook "dezelfde dag". Cookieloos meten koppelt niets over dagen.
- **Gelijke tijdstempels** tellen als in volgorde (`>=`): de volgorde binnen één milliseconde is niet bekend, en een zoekactie die zelf het resultaat draagt, of een vertoning die in dezelfde milliseconde als haar klik is verstuurd, mag de keten niet breken.
- **Verplicht** per funnel: F2 en F3 start en afgerond; F6 zoekactie met resultaat; de andere geen. **Optioneel**: kaartklik, productpagina, aanbodblok, vertoning.
- **Direct, ondersteund en landing:** `conversie_direct` is een klik in de eigen context (kaartknop, binnen het advies, vanuit het artikel, na de zoekactie) op of na de laatste verplichte stap. `conversie_klik` is elke klik daarna (ondersteund). Beide overlappen met andere funnels en zijn niet optelbaar. `landing_*` telt sessies die op de instappagina begonnen (alleen bij een paginaweergave als instap).
- **F5 (lengtehulp):** een gefilterde lijst met lengtefilter ná de lengtehulp is een **verband in tijd, geen bewijs van oorzaak** (de bezoeker kan de lijst elders hebben gevonden). Die stappen staan als `association` in de definitie en zijn optioneel; de doorklik zelf (`length_table_click`, `length_calculator_product_click`) is wel een eigen event. Een ontbrekend `resultCount` is onbekend: het telt noch als resultaat noch als lege lijst.
- **Dezelfde filter** (live site en groep `visitor`) op teller en noemer, in één WHERE.
- Chronologie wordt gelezen vanaf de **eerste** instap [AANNAME: een tweede instap in dezelfde sessie wordt niet apart gevolgd].

| Id | Funnel | Instap | Verplicht |
|---|---|---|---|
| F1 | Productcatalogus naar winkelklik | paginaweergave op een catalogus- of merkpagina | geen |
| F2 | Stickwijzer naar winkelklik | paginaweergave `/stickwijzer` | start, afgerond |
| F3 | Schoenwijzer naar winkelklik | paginaweergave `/hockeyschoenen/wijzer` | start, afgerond |
| F4 | Kennisartikel naar commerciële actie | paginaweergave op een kennisartikel of blog | geen |
| F5 | Lengtehulp naar productaanbod en winkelklik | `length_table_click` of `length_calculator_used` | geen |
| F6 | Interne zoekfunctie naar commerciële actie | `search` of `search_results` | zoekactie met resultaat |
| F7 | Productpagina naar winkelklik | paginaweergave op een stick- of schoenpagina | geen |

## 4. Verkeersfilters en historische beperkingen

- De vijf groepen blijven (`development`, `ai_agent`, `technical`, `outside`, `visitor`). `visitor` is een **rapportagefilter**, geen bewijs van menselijke bezoekers. Noem gefilterde sessies niet "bewezen mensen".
- Kanalen (`trafficChannel`, `channelSql`): `google`, `bing`, `other_search`, `social`, `ai_referral`, `ai_agent`, `campaign`, `own_site`, `other_site`, `direct_unknown`. Het kanaal komt van de **eerste paginaweergave** van de sessie (utm_source, anders de verwijzer). Een UTM-bron van Google of Bing (`utm:google`, `utm:bing`) is een gemarkeerde campagnelink en telt als `campaign`, niet als organisch verkeer; organisch is alleen een verwijzer van een zoekmachine zonder UTM. **AI-referral** = een bezoeker die van een assistent doorklikte; **AI-agent** = de groep `ai_agent` (browsernaam Claude; de enige die in onze data is gezien), buiten het bezoekersfilter; **onbekend** = geen verwijzer en dus ook geen bewijs voor of tegen een bot.
- **Combineren met Search Console en Bing:** alleen op geaggregeerd URL- en periodeniveau (pagina en week of maand), nooit per sessie. Search Console loopt ongeveer drie dagen achter. Houd rekening met het veld- en zaalseizoen: een daling in zoekklikken in een seizoenwissel is geen bewijs van een probleem; vergelijk met dezelfde periode van de vorige maand en kijk naar zoekvraag (vertoningen), positie en CTR apart. [AANBEVELING]
- **Historie:** de reeks begint op 2026-10-06. Het bezoekersfilter veranderde op 2026-11-27 en 2026-12-06. Klikken van vóór de livegang van opdracht 03 hebben geen vertoning; meng ze niet. `product_card_click` per lijst en `catalog_filter.changed` bestaan pas vanaf de ingangsdatum van opdracht 04 (Q10). Alle queries met vertoningen nemen de ingangsdatum als parameter (`since`); de standaard is **2026-12-08**, de eerste volle Amsterdamse dag na de eerste dagelijkse build na de merge van #391 (gemerged 2026-12-06 20:58 UTC, build van 2026-12-07 04:03 UTC). [AANNAME: bevestig met Q10 en de livegang in de handover van opdracht 03.] `trigger: visible` is de definitie van opdracht 03: minstens de helft van de knop minstens 500 ms in beeld met de pagina op de voorgrond (`VISIBLE_RATIO` en `VISIBLE_MS` in `src/lib/analytics/impressions.ts`; een test bewaakt dat).
- **Geen** meerdaagse attributie, retentie of claims over unieke personen.
- **Niet live gevalideerd:** de queries zijn gebouwd en getest op opbouw (filter, volgorde-regels via synthetische eventreeksen in een referentie-implementatie, geen vrije tekst), maar **niet tegen PostHog uitgevoerd** (geen leessleutel beschikbaar). Vooral `groupArrayIf` en `arrayFilter` met een lambda in de funnels, `UNION ALL` in Q10 en `JSONHas` zijn nog niet in HogQL bevestigd. Draai elke query eerst met een korte periode en leg het resultaat naast een bekend aantal voordat je er een conclusie op baseert. [FEIT]

## 5. Herbruikbare HogQL-queries

De tekst hieronder is exact wat `src/kpi/intelligence.ts` bouwt voor de periode 2026-12-01 tot en met 2026-12-31 en ingangsdatum 2026-12-08 (een test bewaakt dat doc en code gelijk blijven). Pas de datums aan. Hergebruik daarnaast de bestaande queries van eerdere fasen: `trafficGroupsQuery` (verkeersgroepen), de dertien queries van opdracht 03 (winkelvertoningen en conversie per winkel, positie en prijs), `landingQuery`, `clicksQuery` en `pagesQuery` in `src/kpi/data.ts`, en de zoek-, merk- en reeksonderdelen in `src/analytics-report/siteSections.ts`.

### F1 Productcatalogus naar winkelklik

Let op: Een winkelklik op de kaart zelf slaat de productpagina over; dat is geen uitval.

```sql
-- F1 Productcatalogus naar winkelklik
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_kaartklik)) AS bereikt_kaartklik,
  countIf(arrayExists(x -> x >= e, a_productpagina)) AS bereikt_productpagina,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_kaartklik)) AS voor_klik_kaartklik,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_productpagina)) AS voor_klik_productpagina,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_kaartklik) OR arrayExists(x -> x >= e AND x <= click_t, a_productpagina) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_kaartklik) OR arrayExists(x -> x >= e AND x <= click_t, a_productpagina) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie,
  countIf(e = first_pv) AS landing_sessies,
  countIf(e = first_pv AND converted) AS landing_conversie
FROM (
SELECT sid, e, first_pv, a_kaartklik, a_productpagina, a_winkelblok, a_vertoning, a_click, a_direct, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_kaartklik, a_productpagina, a_winkelblok, a_vertoning, a_click, a_direct, 1 AS chain_ok, e AS chain_t
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, (event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/sticks', '/zaalsticks', '/hockeyschoenen') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/merk/[^/]+$|^/merken/[^/]+$')))) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, (event IN ('product_card_click', 'brand_stick_click') AND coalesce(toString(properties.page), '') NOT IN ('stickwijzer', 'schoenwijzer'))) AS a_kaartklik,
    groupArrayIf(timestamp, (event = '$pageview' AND ((match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$')) OR ((match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$')) AND coalesce(toString(properties.$pathname), '') NOT IN ('/hockeyschoenen/wijzer'))))) AS a_productpagina,
    groupArrayIf(timestamp, event = 'offer_block_view') AS a_winkelblok,
    groupArrayIf(timestamp, (event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('card_chips'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'product_card_click', 'brand_stick_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf((event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/sticks', '/zaalsticks', '/hockeyschoenen') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/merk/[^/]+$|^/merken/[^/]+$')))) > 0
  )
  )
)
```

### F2 Stickwijzer naar winkelklik

Let op: De strikte keten is: bezoek, start, afgerond, klik. Een advies zonder match eindigt zonder klik; dat is een uitkomst, geen meetfout.

```sql
-- F2 Stickwijzer naar winkelklik
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_start)) AS bereikt_start,
  countIf(arrayExists(x -> x >= e, a_afgerond)) AS bereikt_afgerond,
  countIf(arrayExists(x -> x >= e, a_aanbeveling)) AS bereikt_aanbeveling,
  countIf(arrayExists(x -> x >= e, a_productklik)) AS bereikt_productklik,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_aanbeveling)) AS voor_klik_aanbeveling,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_productklik)) AS voor_klik_productklik,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie,
  countIf(e = first_pv) AS landing_sessies,
  countIf(e = first_pv AND converted) AS landing_conversie
FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, t_afgerond, ok_afgerond, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, t_afgerond, ok_afgerond, ok_afgerond AS chain_ok, t_afgerond AS chain_t
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, arrayMin(arrayFilter(x -> x >= t_start, a_afgerond)) AS t_afgerond, (ok_start AND length(arrayFilter(x -> x >= t_start, a_afgerond)) > 0) AS ok_afgerond
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, arrayMin(arrayFilter(x -> x >= e, a_start)) AS t_start, (1 AND length(arrayFilter(x -> x >= e, a_start)) > 0) AS ok_start
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, (event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/stickwijzer')))) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, (event = 'quiz_start' AND coalesce(toString(properties.quiz), 'stick') IN ('stick'))) AS a_start,
    groupArrayIf(timestamp, (event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') IN ('stick'))) AS a_afgerond,
    groupArrayIf(timestamp, (event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') IN ('stick') AND coalesce(toString(properties.hasRecommendation), '') IN ('true'))) AS a_aanbeveling,
    groupArrayIf(timestamp, (event = 'product_card_click' AND coalesce(toString(properties.page), '') IN ('stickwijzer'))) AS a_productklik,
    groupArrayIf(timestamp, (event = 'offer_block_view' AND coalesce(toString(properties.placement), '') IN ('stickwijzer'))) AS a_winkelblok,
    groupArrayIf(timestamp, ((event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible')) AND coalesce(toString(properties.placement), '') IN ('stickwijzer'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND coalesce(toString(properties.placement), '') IN ('stickwijzer'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'quiz_start', 'quiz_complete', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf((event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/stickwijzer')))) > 0
  )
  )
  )
  )
)
```

### F3 Schoenwijzer naar winkelklik

Let op: Een keeper krijgt twee vragen en geen modelkeuze. Vraag 7 (pasproblemen) blijft in de browser en staat niet in de meting.

```sql
-- F3 Schoenwijzer naar winkelklik
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_start)) AS bereikt_start,
  countIf(arrayExists(x -> x >= e, a_afgerond)) AS bereikt_afgerond,
  countIf(arrayExists(x -> x >= e, a_aanbeveling)) AS bereikt_aanbeveling,
  countIf(arrayExists(x -> x >= e, a_productklik)) AS bereikt_productklik,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_aanbeveling)) AS voor_klik_aanbeveling,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_productklik)) AS voor_klik_productklik,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie,
  countIf(e = first_pv) AS landing_sessies,
  countIf(e = first_pv AND converted) AS landing_conversie
FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, t_afgerond, ok_afgerond, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, t_afgerond, ok_afgerond, ok_afgerond AS chain_ok, t_afgerond AS chain_t
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, t_start, ok_start, arrayMin(arrayFilter(x -> x >= t_start, a_afgerond)) AS t_afgerond, (ok_start AND length(arrayFilter(x -> x >= t_start, a_afgerond)) > 0) AS ok_afgerond
  FROM (
SELECT sid, e, first_pv, a_start, a_afgerond, a_aanbeveling, a_productklik, a_winkelblok, a_vertoning, a_click, a_direct, arrayMin(arrayFilter(x -> x >= e, a_start)) AS t_start, (1 AND length(arrayFilter(x -> x >= e, a_start)) > 0) AS ok_start
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, (event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/hockeyschoenen/wijzer')))) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, (event = 'quiz_start' AND coalesce(toString(properties.quiz), '') IN ('schoen'))) AS a_start,
    groupArrayIf(timestamp, (event = 'quiz_complete' AND coalesce(toString(properties.quiz), '') IN ('schoen'))) AS a_afgerond,
    groupArrayIf(timestamp, (event = 'quiz_complete' AND coalesce(toString(properties.quiz), '') IN ('schoen') AND coalesce(toString(properties.hasRecommendation), '') IN ('true'))) AS a_aanbeveling,
    groupArrayIf(timestamp, (event = 'product_card_click' AND coalesce(toString(properties.page), '') IN ('schoenwijzer'))) AS a_productklik,
    groupArrayIf(timestamp, (event = 'offer_block_view' AND coalesce(toString(properties.placement), '') IN ('schoenwijzer'))) AS a_winkelblok,
    groupArrayIf(timestamp, ((event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible')) AND coalesce(toString(properties.placement), '') IN ('schoenwijzer'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND coalesce(toString(properties.placement), '') IN ('schoenwijzer'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'quiz_start', 'quiz_complete', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf((event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/hockeyschoenen/wijzer')))) > 0
  )
  )
  )
  )
)
```

### F4 Kennisartikel naar commerciele actie

Let op: Ondersteunde bijdragen (artikel eerder in de sessie, klik later) overlappen met andere funnels en zijn niet optelbaar. Landingspaginaconversie: de sessie begon op het artikel.

```sql
-- F4 Kennisartikel naar commerciele actie
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_productklik)) AS bereikt_productklik,
  countIf(arrayExists(x -> x >= e, a_productpagina)) AS bereikt_productpagina,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_productklik)) AS voor_klik_productklik,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_productpagina)) AS voor_klik_productpagina,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_productpagina) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_productklik) OR arrayExists(x -> x >= e AND x <= click_t, a_productpagina) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie,
  countIf(e = first_pv) AS landing_sessies,
  countIf(e = first_pv AND converted) AS landing_conversie
FROM (
SELECT sid, e, first_pv, a_productklik, a_productpagina, a_winkelblok, a_vertoning, a_click, a_direct, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_productklik, a_productpagina, a_winkelblok, a_vertoning, a_click, a_direct, 1 AS chain_ok, e AS chain_t
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, (event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/(kennis|blog)/[^/]+$')))) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click')) AS a_productklik,
    groupArrayIf(timestamp, (event = '$pageview' AND ((match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$')) OR ((match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$')) AND coalesce(toString(properties.$pathname), '') NOT IN ('/hockeyschoenen/wijzer'))))) AS a_productpagina,
    groupArrayIf(timestamp, event = 'offer_block_view') AS a_winkelblok,
    groupArrayIf(timestamp, (event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND coalesce(toString(properties.page), '') IN ('kennis', 'blog'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf((event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/(kennis|blog)/[^/]+$')))) > 0
  )
  )
)
```

### F5 Lengtehulp naar productaanbod en winkelklik

Let op: Een gefilterde lijst na de lengtehulp is een verband in tijd: de bezoeker kan die lijst elders hebben gevonden. Er is geen verplichte stap en geen lichaamslengte in de meting.

```sql
-- F5 Lengtehulp naar productaanbod en winkelklik
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_doorklik)) AS bereikt_doorklik,
  countIf(arrayExists(x -> x >= e, a_lijst_lengte)) AS bereikt_lijst_lengte,
  countIf(arrayExists(x -> x >= e, a_lijst_leeg)) AS bereikt_lijst_leeg,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_doorklik)) AS voor_klik_doorklik,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_lijst_lengte)) AS voor_klik_lijst_lengte,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_lijst_leeg)) AS voor_klik_lijst_leeg,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_doorklik) OR arrayExists(x -> x >= e AND x <= click_t, a_lijst_lengte) OR arrayExists(x -> x >= e AND x <= click_t, a_lijst_leeg) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_doorklik) OR arrayExists(x -> x >= e AND x <= click_t, a_lijst_lengte) OR arrayExists(x -> x >= e AND x <= click_t, a_lijst_leeg) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie
FROM (
SELECT sid, e, first_pv, a_doorklik, a_lijst_lengte, a_lijst_leeg, a_winkelblok, a_vertoning, a_click, a_direct, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_doorklik, a_lijst_lengte, a_lijst_leeg, a_winkelblok, a_vertoning, a_click, a_direct, 1 AS chain_ok, e AS chain_t
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event IN ('length_table_click', 'length_calculator_used')) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, event IN ('length_table_click', 'length_calculator_product_click')) AS a_doorklik,
    groupArrayIf(timestamp, (event = 'filtered_product_view' AND position(coalesce(toString(properties.filterTypes), ''), 'lengte') > 0 AND (JSONHas(toString(properties), 'resultCount') AND toFloat(properties.resultCount) > 0))) AS a_lijst_lengte,
    groupArrayIf(timestamp, (event = 'filtered_product_view' AND position(coalesce(toString(properties.filterTypes), ''), 'lengte') > 0 AND (JSONHas(toString(properties), 'resultCount') AND toFloat(properties.resultCount) = 0))) AS a_lijst_leeg,
    groupArrayIf(timestamp, event = 'offer_block_view') AS a_winkelblok,
    groupArrayIf(timestamp, (event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('card_chips'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'length_table_click', 'length_calculator_used', 'length_calculator_product_click', 'filtered_product_view', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('length_table_click', 'length_calculator_used')) > 0
  )
  )
)
```

### F6 Interne zoekfunctie naar commerciele actie

Let op: De zoekactie zelf kan het resultaat dragen: de stap "resultaat" mag dezelfde gebeurtenis (of dezelfde tijdstempel) zijn als de instap. Een zoekactie zonder resultaat (search_no_results) staat in Q08.

```sql
-- F6 Interne zoekfunctie naar commerciele actie
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_resultaat)) AS bereikt_resultaat,
  countIf(arrayExists(x -> x >= e, a_gekozen)) AS bereikt_gekozen,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_gekozen)) AS voor_klik_gekozen,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_gekozen) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_gekozen) OR arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie
FROM (
SELECT sid, e, first_pv, a_resultaat, a_gekozen, a_winkelblok, a_vertoning, a_click, a_direct, t_resultaat, ok_resultaat, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_resultaat, a_gekozen, a_winkelblok, a_vertoning, a_click, a_direct, t_resultaat, ok_resultaat, ok_resultaat AS chain_ok, t_resultaat AS chain_t
  FROM (
SELECT sid, e, first_pv, a_resultaat, a_gekozen, a_winkelblok, a_vertoning, a_click, a_direct, arrayMin(arrayFilter(x -> x >= e, a_resultaat)) AS t_resultaat, (1 AND length(arrayFilter(x -> x >= e, a_resultaat)) > 0) AS ok_resultaat
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event IN ('search', 'search_results')) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, ((event = 'search' AND (JSONHas(toString(properties), 'resultsCount') AND toFloat(properties.resultsCount) > 0)) OR (event = 'search_results' AND (coalesce(toFloat(properties.sticks), 0) + coalesce(toFloat(properties.shoes), 0)) > 0))) AS a_resultaat,
    groupArrayIf(timestamp, (event = 'select_search_result' OR (event = 'product_card_click' AND coalesce(toString(properties.page), '') IN ('zoeken')))) AS a_gekozen,
    groupArrayIf(timestamp, event = 'offer_block_view') AS a_winkelblok,
    groupArrayIf(timestamp, (event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND coalesce(toString(properties.fromSearch), '') IN ('true'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'search', 'search_results', 'select_search_result', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
  )
  )
  )
)
```

### F7 Productpagina naar winkelklik

Let op: Een productpagina zonder prijs of met een enkele winkel kan geen vergelijking tonen; lees dat naast de conversie (`offerCount` op `retailer_click`).

```sql
-- F7 Productpagina naar winkelklik
SELECT count() AS sessies_instap,
  countIf(arrayExists(x -> x >= e, a_winkelblok)) AS bereikt_winkelblok,
  countIf(arrayExists(x -> x >= e, a_vertoning)) AS bereikt_vertoning,
  countIf(chain_ok) AS keten_compleet,
  countIf(converted) AS conversie_klik,
  countIf(chain_ok AND arrayExists(x -> x >= chain_t, a_direct)) AS conversie_direct,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_winkelblok)) AS voor_klik_winkelblok,
  countIf(converted AND arrayExists(x -> x >= e AND x <= click_t, a_vertoning)) AS voor_klik_vertoning,
  countIf(converted AND NOT (arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_zonder_tussenstap,
  countIf(converted AND (arrayExists(x -> x >= e AND x <= click_t, a_winkelblok) OR arrayExists(x -> x >= e AND x <= click_t, a_vertoning))) AS klik_met_tussenstap,
  countIf(NOT chain_ok AND arrayExists(x -> x >= e, a_click)) AS klik_zonder_keten,
  countIf(NOT converted) AS zonder_conversie,
  countIf(e = first_pv) AS landing_sessies,
  countIf(e = first_pv AND converted) AS landing_conversie
FROM (
SELECT sid, e, first_pv, a_winkelblok, a_vertoning, a_click, a_direct, chain_ok, chain_t, (chain_ok AND length(arrayFilter(x -> x >= chain_t, a_click)) > 0) AS converted, arrayMin(arrayFilter(x -> x >= chain_t, a_click)) AS click_t
  FROM (
SELECT sid, e, first_pv, a_winkelblok, a_vertoning, a_click, a_direct, 1 AS chain_ok, e AS chain_t
  FROM (
SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, (event = '$pageview' AND ((match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$')) OR ((match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$')) AND coalesce(toString(properties.$pathname), '') NOT IN ('/hockeyschoenen/wijzer'))))) AS e,
    minIf(timestamp, event = '$pageview') AS first_pv,
    groupArrayIf(timestamp, (event = 'offer_block_view' AND coalesce(toString(properties.placement), '') IN ('productpagina', 'compare_table', 'schoenpagina'))) AS a_winkelblok,
    groupArrayIf(timestamp, ((event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible')) AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('compare_table', 'schoenpagina'))) AS a_vertoning,
    groupArrayIf(timestamp, event = 'retailer_click') AS a_click,
    groupArrayIf(timestamp, (event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('compare_table', 'schoenpagina'))) AS a_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf((event = '$pageview' AND ((match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$')) OR ((match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$')) AND coalesce(toString(properties.$pathname), '') NOT IN ('/hockeyschoenen/wijzer'))))) > 0
  )
  )
)
```

### Q01 Landingspagina en kanaal

Vraag: Welke landingspagina's brengen sessies met productinteresse, advies, winkelvertoning en winkelklik?

Let op: Eerste paginaweergave en bron van de sessie. Vertoningen tellen vanaf de ingangsdatum. Een UTM-bron van Google of Bing is een gemarkeerde campagnelink en geen organisch verkeer.

```sql
-- Q01 Landingspagina, kanaal en commerciele sessieconversie
SELECT landing, multiIf(lower(src) IN ('', '$direct'), 'direct_unknown', lower(src) IN ('utm:chatgpt.com', 'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'copilot.microsoft.com', 'gemini.google.com', 'claude.ai'), 'ai_referral', startsWith(lower(src), 'utm:'), if(match(substring(lower(src), 5, 200), 'tiktok|instagram|youtube|facebook|pinterest|^ig$|^fb$|^yt$'), 'social', 'campaign'), position(lower(src), 'jouwhockeystick') > 0, 'own_site', match(lower(src), '(^|[.])google[.]'), 'google', match(lower(src), '(^|[.])bing[.]'), 'bing', match(lower(src), '(^|[.])(duckduckgo|ecosia|yahoo|brave)[.]'), 'other_search', match(lower(src), '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$'), 'social', 'other_site') AS kanaal, count() AS sessies,
  countIf(product > 0) AS met_productinteresse, countIf(filter > 0) AS met_filterkeuze, countIf(wijzer > 0) AS met_adviesstart,
  countIf(blok > 0) AS met_winkelblok,
  countIf(d >= toDate('2026-12-08')) AS sessies_sinds_vertoningen, countIf(d >= toDate('2026-12-08') AND vertoning > 0) AS met_winkelvertoning,
  countIf(klik > 0) AS met_winkelklik, round(100 * countIf(klik > 0) / count(), 1) AS sessieconversie_pct
FROM (
  SELECT toString(properties.$session_id) AS sid, toDate(toTimeZone(min(timestamp), 'Europe/Amsterdam')) AS d,
    argMinIf(if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct')), timestamp, event = '$pageview') AS src,
    argMinIf(coalesce(toString(properties.$pathname), ''), timestamp, event = '$pageview') AS landing,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS product,
    countIf(event IN ('catalog_filter', 'shoe_filter')) AS filter,
    countIf(event = 'quiz_start') AS wijzer,
    countIf(event = 'offer_block_view') AS blok,
    countIf((event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS vertoning,
    countIf(event = 'retailer_click') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'product_card_click', 'brand_stick_click', 'catalog_filter', 'shoe_filter', 'quiz_start', 'quiz_complete', 'offer_block_view', 'retailer_impression', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY landing, kanaal ORDER BY sessies DESC LIMIT 300
```

### Q02 Kanalen en AI-verkeer

Vraag: Hoeveel sessies komen uit Google, Bing, social, AI-referrals, AI-agents en onbekend?

Let op: AI-agents staan buiten het bezoekersfilter en alleen hier apart. Een AI-referral per platform bewijst geen vermelding in een AI-antwoord. Direct en onbekend zijn een kanaal.

```sql
-- Q02 Kanalen: bezoekers, AI-referrals, AI-agents en onbekend verkeer
SELECT groep, multiIf(lower(src) IN ('', '$direct'), 'direct_unknown', lower(src) IN ('utm:chatgpt.com', 'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'copilot.microsoft.com', 'gemini.google.com', 'claude.ai'), 'ai_referral', startsWith(lower(src), 'utm:'), if(match(substring(lower(src), 5, 200), 'tiktok|instagram|youtube|facebook|pinterest|^ig$|^fb$|^yt$'), 'social', 'campaign'), position(lower(src), 'jouwhockeystick') > 0, 'own_site', match(lower(src), '(^|[.])google[.]'), 'google', match(lower(src), '(^|[.])bing[.]'), 'bing', match(lower(src), '(^|[.])(duckduckgo|ecosia|yahoo|brave)[.]'), 'other_search', match(lower(src), '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$'), 'social', 'other_site') AS kanaal, multiIf(lower(src) IN ('chatgpt.com', 'chat.openai.com', 'utm:chatgpt.com'), 'ChatGPT', lower(src) IN ('perplexity.ai', 'www.perplexity.ai'), 'Perplexity', lower(src) IN ('copilot.microsoft.com'), 'Copilot', lower(src) IN ('gemini.google.com'), 'Gemini', lower(src) IN ('claude.ai'), 'Claude', '') AS ai_platform, count() AS sessies, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid, any(multiIf(properties.$host NOT IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl'), 'development', multiIf(match(coalesce(toString(properties.$browser), ''), '(?i)claude'), 'ai_agent', coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview'), 'technical', NOT (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')), 'outside', 'visitor'))) AS groep,
    argMinIf(if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct')), timestamp, event = '$pageview') AS src,
    countIf(event = 'retailer_click') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND event IN ('$pageview', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY groep, kanaal, ai_platform ORDER BY sessies DESC LIMIT 200
```

### Q03 Productinteresse

Vraag: Welke producten, merken en lijsten krijgen actieve klikken?

Let op: Voor opdracht 04 bestond de kaartklik alleen op /zaalsticks. Een onbekende plek telt niet mee in het gemiddelde.

```sql
-- Q03 Productinteresse per lijst en product (actief aangeklikt)
SELECT coalesce(toString(properties.page), '') AS lijst, if(coalesce(toString(properties.productType), '') = '', 'onbekend (voor opdracht 04)', coalesce(toString(properties.productType), '')) AS soort, coalesce(toString(properties.brand), '') AS merk,
  coalesce(toString(properties.productSlug), '') AS productslug, count() AS kaartkliks, uniq(toString(properties.$session_id)) AS sessies,
  countIf(JSONHas(toString(properties), 'position')) AS positie_bekend, round(avg(toFloat(properties.position)), 1) AS gemiddelde_plek
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('product_card_click', 'brand_stick_click')
GROUP BY lijst, soort, merk, productslug ORDER BY kaartkliks DESC LIMIT 500
```

### Q04 Productlagen

Vraag: Hoeveel sessies zagen een adviesproduct of aanbodblok, klikten op een product en zagen een winkelknop?

Let op: Getoond is niet aangeklikt. Beschikbaar (aanbod in de catalogus) is geen event.

```sql
-- Q04 Productlagen per sessie: adviesproduct getoond, aanbodblok getoond, aangeklikt, knop gezien, winkelklik
SELECT count() AS sessies, countIf(advies > 0) AS adviesproduct_getoond, countIf(blok > 0) AS aanbodblok_getoond, countIf(actief > 0) AS actief_aangeklikt,
  countIf(d >= toDate('2026-12-08')) AS sessies_sinds_vertoningen, countIf(d >= toDate('2026-12-08') AND gezien > 0) AS winkelknop_gezien, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid, toDate(toTimeZone(min(timestamp), 'Europe/Amsterdam')) AS d,
    countIf(event = 'advice_product_viewed') AS advies,
    countIf(event = 'offer_block_view') AS blok,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS actief,
    countIf((event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') IN ('visible'))) AS gezien,
    countIf(event = 'retailer_click') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'advice_product_viewed', 'offer_block_view', 'product_card_click', 'brand_stick_click', 'retailer_impression', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
```

### Q05 Homepage

Vraag: Hoe vaak is de homepage landing, en welke route volgt?

Let op: Vervolgroute alleen via CTA- en blokklikken; paginaweergaven erna staan in F1 tot F7.

```sql
-- Q05 Homepage: landing, bezoek, CTA-klik en vervolgroute
SELECT count() AS sessies_met_homepage, countIf(landing = '/') AS homepage_als_landing,
  countIf(hero > 0) AS met_hero_cta, countIf(blok > 0) AS met_blokklik, countIf(hero > 0 OR blok > 0) AS met_enige_klik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    argMinIf(coalesce(toString(properties.$pathname), ''), timestamp, event = '$pageview') AS landing,
    countIf(event = 'homepage_hero_cta_click') AS hero,
    countIf(event = 'home_block_click') AS blok
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'homepage_hero_cta_click', 'home_block_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/') > 0
)
```

### Q06 Wijzers

Vraag: Hoeveel advies gestart en afgerond, per wijzer, in events en in unieke sessies?

Let op: quiz_* is canoniek; advice_* is dezelfde bezoeken. De route staat alleen op de afronding, niet op de start.

```sql
-- Q06 Wijzers: canoniek quiz_start en quiz_complete (advice_* alleen ter controle)
SELECT coalesce(nullIf(coalesce(toString(properties.quiz), ''), ''), 'stick') AS wijzer, if(coalesce(toString(properties.route), '') = '', 'onbekend (de route staat alleen op de afronding)', coalesce(toString(properties.route), '')) AS route,
  countIf(event = 'quiz_start') AS events_start, uniqIf(toString(properties.$session_id), event = 'quiz_start') AS sessies_gestart,
  countIf(event = 'quiz_complete') AS events_afgerond, uniqIf(toString(properties.$session_id), event = 'quiz_complete') AS sessies_afgerond,
  uniqIf(toString(properties.$session_id), event = 'quiz_complete' AND coalesce(toString(properties.hasRecommendation), '') = 'true') AS sessies_met_aanbeveling,
  countIf(event = 'advice_started') AS legacy_events_advice_started, uniqIf(toString(properties.$session_id), event = 'advice_started') AS legacy_sessies_advice_started,
  countIf(event = 'advice_completed') AS legacy_events_advice_completed
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('quiz_start', 'quiz_complete', 'advice_started', 'advice_completed')
GROUP BY wijzer, route ORDER BY events_start DESC LIMIT 100
```

### Q07 Filters

Vraag: Welke filters kiest een bezoeker echt, en welke staan klaar?

Let op: Een getoonde gefilterde lijst is geen bewijs van een keuze. Het veld changed bestaat vanaf opdracht 04. Een ontbrekend resultCount is onbekend.

```sql
-- Q07 Filters: gekozen, klaargezet en getoonde lijsten
SELECT event, coalesce(toString(properties.page), '') AS pagina, coalesce(toString(properties.source), '') AS bron,
  multiIf(event = 'catalog_filter' AND NOT JSONHas(toString(properties), 'changed'), 'onbekend (voor opdracht 04)', event = 'catalog_filter' AND coalesce(toString(properties.changed), '') = '', 'alleen klaargezette waarden', event = 'catalog_filter', 'minstens een veld gewijzigd', event = 'shoe_filter', 'keuze (klik op een filter)', 'getoonde lijst, geen bewijs van een keuze') AS betekenis,
  coalesce(toString(properties.filterTypes), '') AS filtertypes, coalesce(toString(properties.changed), '') AS gewijzigde_velden, count() AS events, uniq(toString(properties.$session_id)) AS sessies,
  countIf(event = 'filtered_product_view' AND JSONHas(toString(properties), 'resultCount') AND toFloat(properties.resultCount) = 0) AS lijst_zonder_resultaat,
  countIf(event = 'filtered_product_view' AND NOT JSONHas(toString(properties), 'resultCount')) AS resultaat_onbekend
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('catalog_filter', 'shoe_filter', 'filtered_product_view')
GROUP BY event, pagina, bron, betekenis, filtertypes, gewijzigde_velden ORDER BY events DESC LIMIT 300
```

### Q08 Zoeken

Vraag: Hoeveel sessies zoeken, vinden niets en gaan naar een winkel (direct en ondersteund)?

Let op: Alleen aantallen; nooit de tekst. Ondersteund telt elke klik op of na de eerste zoekactie in de sessie en overlapt met directe conversie.

```sql
-- Q08 Zoeken: gebruik, zonder resultaat, directe en ondersteunde conversie
SELECT count() AS zoeksessies, countIf(zonder > 0) AS met_zoekactie_zonder_resultaat, countIf(gekozen > 0) AS met_gekozen_resultaat,
  countIf(direct > 0) AS directe_conversie, countIf(laatste_klik >= eerste_zoek) AS ondersteunde_conversie
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event IN ('search', 'search_results')) AS eerste_zoek,
    maxIf(timestamp, event = 'retailer_click') AS laatste_klik,
    countIf(event = 'search_no_results') AS zonder,
    countIf(event = 'select_search_result') AS gekozen,
    countIf(event = 'retailer_click' AND coalesce(toString(properties.fromSearch), '') = 'true') AS direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('search', 'search_results', 'search_no_results', 'select_search_result', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
)
```

### Q09 Content en lengtehulp

Vraag: Welke artikelen en welke lengtehulp leiden naar producten?

Let op: Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes. Een ontbrekend resultCount is onbekend.

```sql
-- Q09 Kennisartikelen en lengtehulp: productklikken en lijsten zonder resultaat
SELECT event, coalesce(toString(properties.sourcePage), '') AS bronpagina, coalesce(toString(properties.destinationType), '') AS bestemming, coalesce(toString(properties.componentType), '') AS onderdeel, coalesce(toString(properties.productCategory), '') AS categorie,
  count() AS events, uniq(toString(properties.$session_id)) AS sessies,
  countIf(event = 'filtered_product_view' AND JSONHas(toString(properties), 'resultCount') AND toFloat(properties.resultCount) = 0) AS lijst_zonder_resultaat,
  countIf(event = 'filtered_product_view' AND NOT JSONHas(toString(properties), 'resultCount')) AS resultaat_onbekend
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'length_calculator_product_click', 'filtered_product_view')
GROUP BY event, bronpagina, bestemming, onderdeel, categorie ORDER BY events DESC LIMIT 300
```

### Q10 Eerste waarneming

Vraag: Sinds wanneer bestaat elk event, elke nieuwe eigenschap en elke nieuwe waarde echt?

Let op: Gebruik dit voor elke periode over een wijziging heen.

```sql
-- Q10 Eerste en laatste dag per event, eigenschap en waarde (live site, een scan)
SELECT if(countIf(event = 'product_card_click') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click'), 'Europe/Amsterdam')))) AS eerste_0,
  if(countIf(event = 'product_card_click') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click'), 'Europe/Amsterdam')))) AS laatste_0,
  if(countIf(event = 'catalog_filter') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'catalog_filter'), 'Europe/Amsterdam')))) AS eerste_1,
  if(countIf(event = 'catalog_filter') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'catalog_filter'), 'Europe/Amsterdam')))) AS laatste_1,
  if(countIf(event = 'retailer_impression') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_impression'), 'Europe/Amsterdam')))) AS eerste_2,
  if(countIf(event = 'retailer_impression') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_impression'), 'Europe/Amsterdam')))) AS laatste_2,
  if(countIf(event = 'retailer_click') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_click'), 'Europe/Amsterdam')))) AS eerste_3,
  if(countIf(event = 'retailer_click') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_click'), 'Europe/Amsterdam')))) AS laatste_3,
  if(countIf(event = 'offer_block_view') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'offer_block_view'), 'Europe/Amsterdam')))) AS eerste_4,
  if(countIf(event = 'offer_block_view') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'offer_block_view'), 'Europe/Amsterdam')))) AS laatste_4,
  if(countIf(event = 'quiz_start') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'quiz_start'), 'Europe/Amsterdam')))) AS eerste_5,
  if(countIf(event = 'quiz_start') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'quiz_start'), 'Europe/Amsterdam')))) AS laatste_5,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'productSlug')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'productSlug')), 'Europe/Amsterdam')))) AS eerste_6,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'productSlug')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'productSlug')), 'Europe/Amsterdam')))) AS laatste_6,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'productType')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'productType')), 'Europe/Amsterdam')))) AS eerste_7,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'productType')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'productType')), 'Europe/Amsterdam')))) AS laatste_7,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'brand')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'brand')), 'Europe/Amsterdam')))) AS eerste_8,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'brand')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'brand')), 'Europe/Amsterdam')))) AS laatste_8,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'adviceRole')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'adviceRole')), 'Europe/Amsterdam')))) AS eerste_9,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'adviceRole')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'adviceRole')), 'Europe/Amsterdam')))) AS laatste_9,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'sticks') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'sticks'), 'Europe/Amsterdam')))) AS eerste_10,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'sticks') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'sticks'), 'Europe/Amsterdam')))) AS laatste_10,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'hockeyschoenen') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'hockeyschoenen'), 'Europe/Amsterdam')))) AS eerste_11,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'hockeyschoenen') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'hockeyschoenen'), 'Europe/Amsterdam')))) AS laatste_11,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'zoeken') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'zoeken'), 'Europe/Amsterdam')))) AS eerste_12,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'zoeken') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'zoeken'), 'Europe/Amsterdam')))) AS laatste_12,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'stickwijzer') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'stickwijzer'), 'Europe/Amsterdam')))) AS eerste_13,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'stickwijzer') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'stickwijzer'), 'Europe/Amsterdam')))) AS laatste_13,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'schoenwijzer') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'schoenwijzer'), 'Europe/Amsterdam')))) AS eerste_14,
  if(countIf(event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'schoenwijzer') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'product_card_click' AND JSONHas(toString(properties), 'page') AND coalesce(toString(properties.page), '') = 'schoenwijzer'), 'Europe/Amsterdam')))) AS laatste_14,
  if(countIf(event = 'catalog_filter' AND JSONHas(toString(properties), 'changed')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'catalog_filter' AND JSONHas(toString(properties), 'changed')), 'Europe/Amsterdam')))) AS eerste_15,
  if(countIf(event = 'catalog_filter' AND JSONHas(toString(properties), 'changed')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'catalog_filter' AND JSONHas(toString(properties), 'changed')), 'Europe/Amsterdam')))) AS laatste_15,
  if(countIf(event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'visible') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'visible'), 'Europe/Amsterdam')))) AS eerste_16,
  if(countIf(event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'visible') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'visible'), 'Europe/Amsterdam')))) AS laatste_16,
  if(countIf(event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'click') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'click'), 'Europe/Amsterdam')))) AS eerste_17,
  if(countIf(event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'click') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_impression' AND JSONHas(toString(properties), 'trigger') AND coalesce(toString(properties.trigger), '') = 'click'), 'Europe/Amsterdam')))) AS laatste_17,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'presentedCount')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'presentedCount')), 'Europe/Amsterdam')))) AS eerste_18,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'presentedCount')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'presentedCount')), 'Europe/Amsterdam')))) AS laatste_18,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'pricedCount')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'pricedCount')), 'Europe/Amsterdam')))) AS eerste_19,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'pricedCount')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'pricedCount')), 'Europe/Amsterdam')))) AS laatste_19,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'clickType')) = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'clickType')), 'Europe/Amsterdam')))) AS eerste_20,
  if(countIf(event = 'retailer_click' AND JSONHas(toString(properties), 'clickType')) = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'retailer_click' AND JSONHas(toString(properties), 'clickType')), 'Europe/Amsterdam')))) AS laatste_20,
  if(countIf(event = 'offer_block_view' AND JSONHas(toString(properties), 'placement') AND coalesce(toString(properties.placement), '') = 'schoenwijzer') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'offer_block_view' AND JSONHas(toString(properties), 'placement') AND coalesce(toString(properties.placement), '') = 'schoenwijzer'), 'Europe/Amsterdam')))) AS eerste_21,
  if(countIf(event = 'offer_block_view' AND JSONHas(toString(properties), 'placement') AND coalesce(toString(properties.placement), '') = 'schoenwijzer') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'offer_block_view' AND JSONHas(toString(properties), 'placement') AND coalesce(toString(properties.placement), '') = 'schoenwijzer'), 'Europe/Amsterdam')))) AS laatste_21,
  if(countIf(event = 'quiz_start' AND JSONHas(toString(properties), 'quiz') AND coalesce(toString(properties.quiz), '') = 'schoen') = 0, '', toString(toDate(toTimeZone(minIf(timestamp, event = 'quiz_start' AND JSONHas(toString(properties), 'quiz') AND coalesce(toString(properties.quiz), '') = 'schoen'), 'Europe/Amsterdam')))) AS eerste_22,
  if(countIf(event = 'quiz_start' AND JSONHas(toString(properties), 'quiz') AND coalesce(toString(properties.quiz), '') = 'schoen') = 0, '', toString(toDate(toTimeZone(maxIf(timestamp, event = 'quiz_start' AND JSONHas(toString(properties), 'quiz') AND coalesce(toString(properties.quiz), '') = 'schoen'), 'Europe/Amsterdam')))) AS laatste_22
FROM events
WHERE properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND event IN ('product_card_click', 'catalog_filter', 'retailer_impression', 'retailer_click', 'offer_block_view', 'quiz_start')
```

### Q11 Mogelijke meetafwijkingen

Vraag: Op welke dagen zijn er aanbodblokken maar geen vertoningen?

Let op: Een mogelijke afwijking, geen bewezen meetbreuk. Geen aanbodblokken betekent dat er geen vertoningen te verwachten waren.

```sql
-- Q11 Datakwaliteit per dag: mogelijke meetafwijkingen, met paginaweergaven en aanbodblokken als context
SELECT toString(toDate(toTimeZone(timestamp, 'Europe/Amsterdam'))) AS dag, countIf(event = '$pageview') AS paginaweergaven, uniqIf(toString(properties.$session_id), event = 'offer_block_view') AS sessies_met_aanbodblok,
  countIf(event = 'offer_block_view') AS aanbodblokken, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  countIf(event = 'product_card_click') AS kaartkliks, uniq(toString(properties.$session_id)) AS sessies,
  if(toDate(dag) < toDate('2026-12-08'), 'voor de ingangsdatum', if(countIf(event = 'offer_block_view') > 0 AND countIf(event = 'retailer_impression') = 0, 'mogelijke meetafwijking: aanbodblokken maar geen vertoningen', 'geen afwijking gezien')) AS beoordeling
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik'))
GROUP BY dag ORDER BY dag
```

## 6. Wat direct bruikbaar is en wat nieuwe data vraagt

| Meting | Status |
|---|---|
| Kanalen, landingspagina en sessieconversie (Q01, Q02), wijzers (Q06, events en unieke sessies), zoeken (Q08, direct en ondersteund), content (Q09), funnels F2, F3, F4, F6, F7 | **Direct bruikbaar** op bestaande data. Kleine aantallen: lees als richting. |
| Productinteresse op `/sticks`, schoenen, zoekresultaten en adviezen (Q03, F1) | **Nieuwe data nodig:** vanaf de ingangsdatum van opdracht 04 (eerste waarneming per eigenschap: Q10). Voor `/zaalsticks` en merkpagina's bestaat een reeks. |
| Gewijzigde versus klaargezette filters (Q07, kolom `soort`) | **Nieuwe data nodig:** `changed` vanaf de ingangsdatum. Filters uit kennisartikelen of adviezen zijn niet los te herkennen: een lijst via een link heeft geen `catalog_filter`. Het gevolg is dat `filtered_product_view` zonder voorafgaand `catalog_filter` binnen dezelfde sessie "via een link" is (artikel, advies of een gedeelde URL). [AANNAME] |
| Winkelvertoningen, klikken per 100 vertoningen, vertoningen per landingspagina (Q01, Q04, F1 tot F7 kolom `vertoning`) | **Nieuwe data nodig:** vanaf de ingangsdatum van opdracht 03. |
| Affiliateverkopen en commissie, open plus goedgekeurd samen | **Direct bruikbaar** uit de netwerken, niet uit PostHog; alleen via het (versleutelde) verkooprapport. |
| Alleen goedgekeurde verkopen en commissie (AFF-01, AFF-02) | **Nieuwe data nodig:** de status per transactie bewaren. Decathlon geeft geen status. |
| Eigen omzet naast commissie, directe kosten, operationeel resultaat (FIN-03 tot FIN-05) | **Bron nog niet gekoppeld:** de eigenaar levert dit aan, nooit in de repository. |
| Verkoop per kaartklik of pagina | **Niet te meten:** de netwerken kennen alleen het sub-ID (de plek), niet de pagina. |
| Wie klikt en later koopt | **Niet te meten:** cookieloos, geen koppeling tussen dagen of tussen PostHog en een netwerk. |
