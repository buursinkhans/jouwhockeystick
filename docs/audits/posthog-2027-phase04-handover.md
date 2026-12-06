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

De bron van waarheid is `src/kpi/registry.ts` (één id, naam, bron, teller, noemer, filter, periode, ingangsdatum, definitieversie, frequentie, beperkingen, management of detail, beschikbaarheid). Een test bewaakt dat de events bestaan. Samengevat:

| Id | KPI | Bron | Niveau | Beschikbaar |
|---|---|---|---|---|
| GRO-01 | Relevante sessies | PostHog | management | ja |
| SEO-01 | Organische sessies (zoekmachines) | PostHog | management | ja |
| SEO-02 | Search Console: vertoningen, klikken, CTR, positie | Search Console | management | ja |
| SEO-03 | Bing: vertoningen en klikken | Bing | detail | ja |
| SEO-04 | AI-referralsessies | PostHog | management | ja |
| SEO-05 | AI-agent- en onbekend verkeer | PostHog | detail | ja |
| PRD-01 | Sessies met actieve productinteresse | PostHog | detail | nieuwe data nodig |
| ADV-01 | Wijzer gestart en afgerond | PostHog | management | ja |
| ADV-02 | Adviessessies met winkelklik | PostHog | management | ja |
| ADV-03 | Adviesproduct aangeklikt | PostHog | detail | nieuwe data nodig |
| CNT-01 | Content naar product | PostHog | management | ja |
| SRC-01 | Interne zoekfunctie | PostHog | detail | ja |
| WIN-01 | Winkelvertoningen (viewport) | PostHog | management | nieuwe data nodig |
| WIN-02 | Winkelklikken | PostHog | management | ja |
| WIN-03 | Klikken per 100 viewportvertoningen | PostHog | management | nieuwe data nodig |
| CON-01 | Commerciële sessieconversie | PostHog | management | ja |
| AFF-01 | Affiliateverkopen (aantal) | netwerken | management | ja |
| AFF-02 | Affiliatecommissie | netwerken | management | ja |
| AFF-03 | Winkelomzet (orderwaarde) | netwerken | detail | ja |
| AFF-04 | Eigen omzet (geen: de site verkoopt niets) | n.v.t. | detail | ja |
| SOC-01 | Social media | Metricool | detail | ja |
| DQ-01 | Verkeerskwaliteit | PostHog | management | ja |
| DQ-02 | Meetbreuken en ontbrekende metingen | PostHog | management | ja |

Regels: PostHog meet commerciële intentie, geen aankoop. Winkelomzet (orderwaarde bij de winkel), affiliatecommissie (ons inkomen) en eigen omzet (geen) zijn drie verschillende zaken. Een ontbrekend cijfer is geen nul. Interpretatiegrenzen voor winkelprestaties (besluit eigenaar 2026-12-06): indicatief onder 100 vertoningen of 10 klikken, beter onderbouwd vanaf 500 vertoningen en 30 klikken; geen significantietoets (`interpretationLevel` in `src/kpi/intelligence.ts`).

## 3. Funnels en chronologische stappen

Zeven funnels (F1 tot F7), elk gedefinieerd in `FUNNELS` (`src/kpi/intelligence.ts`) en gegenereerd door `funnelQuery`. Gemeenschappelijke regels:

- **Eenheid:** de sessie. **Instap:** de eerste keer dat de instapvoorwaarde optreedt. Een stap telt als zijn laatste optreden later is dan de instap én op dezelfde Amsterdamse dag valt. Cookieloos meten koppelt niets over dagen.
- **Verplicht:** zonder deze stap telt de klik niet als funnelvoltooiing (de wijzers: start en afgerond; lengtehulp: passend aanbod; zoeken: resultaat). De klik moet na het eerste moment van de laatste verplichte stap komen.
- **Optioneel:** een tussenstap die voorkomt maar niet hoeft (kaartklik, productpagina, aanbodblok, vertoning). Een winkelklik zonder tussenstap (bijvoorbeeld rechtstreeks vanaf een productkaart) telt als voltooid en staat apart in `klik_zonder_tussenstap`. Dat is **geen uitval**.
- **Zonder winkelklik** is niet hetzelfde als uitval: de bezoeker kan gevonden hebben wat nodig was.
- **Direct, ondersteund en landing:** `met_directe_klik` is een klik in de eigen context (kaartknop, binnen het advies, vanuit het artikel). `met_winkelklik` is elke klik daarna (ondersteund). Beide overlappen met andere funnels en zijn niet optelbaar. `landing_*` telt sessies die op die pagina begonnen.
- **Dezelfde filter** (live site en groep `visitor`) op teller en noemer, in één WHERE.
- Chronologie is gelezen vanaf de **eerste** instap [AANNAME: een tweede instap in dezelfde sessie wordt niet apart gevolgd].

| Id | Funnel | Instap | Verplicht |
|---|---|---|---|
| F1 | Productcatalogus naar winkelklik | paginaweergave op een catalogus- of merkpagina | geen |
| F2 | Stickwijzer naar winkelklik | paginaweergave `/stickwijzer` | start, afgerond |
| F3 | Schoenwijzer naar winkelklik | paginaweergave `/hockeyschoenen/wijzer` | start, afgerond |
| F4 | Kennisartikel naar commerciële actie | paginaweergave op een kennisartikel of blog | geen |
| F5 | Lengtetabel naar passend aanbod en winkelklik | `length_table_click` of `length_calculator_used` | lijst met resultaat |
| F6 | Interne zoekfunctie naar commerciële actie | `search` of `search_results` | zoekactie met resultaat |
| F7 | Productpagina naar winkelklik | paginaweergave op een stick- of schoenpagina | geen |

## 4. Verkeersfilters en historische beperkingen

- De vijf groepen blijven (`development`, `ai_agent`, `technical`, `outside`, `visitor`). `visitor` is een **rapportagefilter**, geen bewijs van menselijke bezoekers. Noem gefilterde sessies niet "bewezen mensen".
- Kanalen (`trafficChannel`, `channelSql`): `google`, `bing`, `other_search`, `social`, `ai_referral`, `ai_agent`, `campaign`, `own_site`, `other_site`, `direct_unknown`. Het kanaal komt van de **eerste paginaweergave** van de sessie (utm_source, anders de verwijzer). **AI-referral** = een bezoeker die van een assistent doorklikte; **AI-agent** = de groep `ai_agent` (browsernaam Claude; de enige die in onze data is gezien), buiten het bezoekersfilter; **onbekend** = geen verwijzer en dus ook geen bewijs voor of tegen een bot.
- **Combineren met Search Console en Bing:** alleen op geaggregeerd URL- en periodeniveau (pagina en week of maand), nooit per sessie. Search Console loopt ongeveer drie dagen achter. Houd rekening met het veld- en zaalseizoen: een daling in zoekklikken in een seizoenwissel is geen bewijs van een probleem; vergelijk met dezelfde periode van de vorige maand en kijk naar zoekvraag (vertoningen), positie en CTR apart. [AANBEVELING]
- **Historie:** de reeks begint op 2026-10-06. Het bezoekersfilter veranderde op 2026-11-27 en 2026-12-06. Klikken van vóór de livegang van opdracht 03 hebben geen vertoning; meng ze niet. `product_card_click` per lijst en `catalog_filter.changed` bestaan pas vanaf de ingangsdatum van opdracht 04 (Q10). Alle queries nemen de ingangsdatum als parameter (`since`).
- **Geen** meerdaagse attributie, retentie of claims over unieke personen.
- **Niet uitgevoerd:** de queries zijn gebouwd en getest op structuur (filter, volgorde, geen vrije tekst), maar in deze sessie **niet tegen PostHog uitgevoerd** (geen leessleutel beschikbaar). Draai elke query eerst met een korte periode en controleer het resultaat tegen een bekend aantal voordat je er een conclusie op baseert. [FEIT]

## 5. Herbruikbare HogQL-queries

De tekst hieronder is exact wat `src/kpi/intelligence.ts` bouwt voor de periode 2026-12-01 tot en met 2026-12-31 en ingangsdatum 2026-12-07 (een test bewaakt dat doc en code gelijk blijven). Pas de datums aan. Hergebruik daarnaast de bestaande queries van eerdere fasen: `trafficGroupsQuery` (verkeersgroepen), de dertien queries van opdracht 03 (winkelvertoningen en conversie per winkel, positie en prijs), `landingQuery`, `clicksQuery` en `pagesQuery` in `src/kpi/data.ts`, en de zoek-, merk- en reeksonderdelen in `src/analytics-report/siteSections.ts`.

### F1 Productcatalogus naar winkelklik

Let op: Een winkelklik op de kaart zelf slaat de productpagina over; dat is geen uitval. Alleen het ontbreken van elke klik telt als "zonder winkelklik".

```sql
-- F1 Productcatalogus naar winkelklik
SELECT count() AS sessies_instap,
  countIf((t_kaartklik > t_entry AND toDate(toTimeZone(t_kaartklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_kaartklik,
  countIf((t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_productpagina,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND NOT ((t_kaartklik > t_entry AND toDate(toTimeZone(t_kaartklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND ((t_kaartklik > t_entry AND toDate(toTimeZone(t_kaartklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/sticks', '/zaalsticks', '/hockeyschoenen') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/merk/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/merken/[^/]+$'))) AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event IN ('product_card_click', 'brand_stick_click') AND coalesce(toString(properties.page), '') NOT IN ('stickwijzer', 'schoenwijzer')) AS t_kaartklik,
    maxIf(timestamp, event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$') AND coalesce(toString(properties.$pathname), '') != '/hockeyschoenen/wijzer')) AS t_productpagina,
    maxIf(timestamp, event = 'offer_block_view') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS t_vertoning,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) = 'card_chips') AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'product_card_click', 'brand_stick_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND (coalesce(toString(properties.$pathname), '') IN ('/sticks', '/zaalsticks', '/hockeyschoenen') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/merk/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/merken/[^/]+$'))) > 0
)
```

### F2 Stickwijzer naar winkelklik

Let op: Een advies zonder match eindigt hier zonder klik; dat is een uitkomst, geen meetfout. Een winkelklik zonder productpagina is normaal.

```sql
-- F2 Stickwijzer naar winkelklik
SELECT count() AS sessies_instap,
  countIf((t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_start,
  countIf((t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_afgerond,
  countIf((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_aanbeveling,
  countIf((t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_productklik,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND NOT ((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND ((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/stickwijzer') AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event = 'quiz_start' AND coalesce(toString(properties.quiz), 'stick') = 'stick') AS t_start,
    maxIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') = 'stick') AS t_afgerond,
    maxIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') = 'stick' AND toString(properties.hasRecommendation) = 'true') AS t_aanbeveling,
    maxIf(timestamp, event = 'product_card_click' AND coalesce(toString(properties.page), '') = 'stickwijzer') AS t_productklik,
    maxIf(timestamp, event = 'offer_block_view' AND coalesce(toString(properties.placement), '') = 'stickwijzer') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible' AND coalesce(toString(properties.placement), '') = 'stickwijzer') AS t_vertoning,
    minIf(timestamp, event = 'quiz_start' AND coalesce(toString(properties.quiz), 'stick') = 'stick') AS f_start,
    minIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), 'stick') = 'stick') AS f_afgerond,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND coalesce(toString(properties.placement), '') = 'stickwijzer') AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'quiz_start', 'quiz_complete', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/stickwijzer') > 0
)
```

### F3 Schoenwijzer naar winkelklik

Let op: Een keeper krijgt twee vragen en geen modelkeuze; de vragen over pasproblemen blijven in de browser en staan niet in de meting.

```sql
-- F3 Schoenwijzer naar winkelklik
SELECT count() AS sessies_instap,
  countIf((t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_start,
  countIf((t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_afgerond,
  countIf((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_aanbeveling,
  countIf((t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_productklik,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND NOT ((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond AND ((t_aanbeveling > t_entry AND toDate(toTimeZone(t_aanbeveling, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_start > t_entry AND toDate(toTimeZone(t_start, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_afgerond > t_entry AND toDate(toTimeZone(t_afgerond, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_afgerond) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/hockeyschoenen/wijzer') AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event = 'quiz_start' AND coalesce(toString(properties.quiz), '') = 'schoen') AS t_start,
    maxIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), '') = 'schoen') AS t_afgerond,
    maxIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), '') = 'schoen' AND toString(properties.hasRecommendation) = 'true') AS t_aanbeveling,
    maxIf(timestamp, event = 'product_card_click' AND coalesce(toString(properties.page), '') = 'schoenwijzer') AS t_productklik,
    maxIf(timestamp, event = 'offer_block_view' AND coalesce(toString(properties.placement), '') = 'schoenwijzer') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible' AND coalesce(toString(properties.placement), '') = 'schoenwijzer') AS t_vertoning,
    minIf(timestamp, event = 'quiz_start' AND coalesce(toString(properties.quiz), '') = 'schoen') AS f_start,
    minIf(timestamp, event = 'quiz_complete' AND coalesce(toString(properties.quiz), '') = 'schoen') AS f_afgerond,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND coalesce(toString(properties.placement), '') = 'schoenwijzer') AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'quiz_start', 'quiz_complete', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/hockeyschoenen/wijzer') > 0
)
```

### F4 Kennisartikel naar commerciele actie

Let op: Ondersteunde bijdragen (artikel eerder in de sessie, klik later) overlappen met andere funnels en zijn niet optelbaar. Landingspaginaconversie: de sessie begon op het artikel.

```sql
-- F4 Kennisartikel naar commerciele actie
SELECT count() AS sessies_instap,
  countIf((t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_productklik,
  countIf((t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_productpagina,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND NOT ((t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND ((t_productklik > t_entry AND toDate(toTimeZone(t_productklik, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_productpagina > t_entry AND toDate(toTimeZone(t_productpagina, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event = '$pageview' AND match(coalesce(toString(properties.$pathname), ''), '^/(kennis|blog)/[^/]+$')) AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click')) AS t_productklik,
    maxIf(timestamp, event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$') AND coalesce(toString(properties.$pathname), '') != '/hockeyschoenen/wijzer')) AS t_productpagina,
    maxIf(timestamp, event = 'offer_block_view') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS t_vertoning,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND coalesce(toString(properties.page), '') IN ('kennis', 'blog')) AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'knowledge_to_product_click', 'length_table_click', 'length_calculator_product_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND match(coalesce(toString(properties.$pathname), ''), '^/(kennis|blog)/[^/]+$')) > 0
)
```

### F5 Lengtetabel naar passend aanbod en winkelklik

Let op: Een lijst zonder resultaat (resultCount 0) is geen passend aanbod; tel die apart (query Q09). De lichaamslengte wordt nooit gemeten, alleen de sticklengte.

```sql
-- F5 Lengtetabel naar passend aanbod en winkelklik
SELECT count() AS sessies_instap,
  countIf((t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_passend,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend AND NOT ((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend AND ((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_passend > t_entry AND toDate(toTimeZone(t_passend, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_passend) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event IN ('length_table_click', 'length_calculator_used')) AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event = 'filtered_product_view' AND coalesce(toFloat(properties.resultCount), 0) > 0) AS t_passend,
    maxIf(timestamp, event = 'offer_block_view') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS t_vertoning,
    minIf(timestamp, event = 'filtered_product_view' AND coalesce(toFloat(properties.resultCount), 0) > 0) AS f_passend,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) = 'card_chips') AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'length_table_click', 'length_calculator_used', 'filtered_product_view', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('length_table_click', 'length_calculator_used')) > 0
)
```

### F6 Interne zoekfunctie naar commerciele actie

Let op: De zoektekst wordt nooit vastgelegd, alleen de lengte en het aantal resultaten. Een zoekactie zonder resultaat (search_no_results) staat in query Q08.

```sql
-- F6 Interne zoekfunctie naar commerciele actie
SELECT count() AS sessies_instap,
  countIf((t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_resultaat,
  countIf((t_gekozen > t_entry AND toDate(toTimeZone(t_gekozen, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_gekozen,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat AND NOT ((t_gekozen > t_entry AND toDate(toTimeZone(t_gekozen, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat AND ((t_gekozen > t_entry AND toDate(toTimeZone(t_gekozen, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND (t_resultaat > t_entry AND toDate(toTimeZone(t_resultaat, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND t_click > f_resultaat) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event IN ('search', 'search_results')) AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, (event = 'search' AND coalesce(toFloat(properties.resultsCount), 0) > 0) OR (event = 'search_results' AND coalesce(toFloat(properties.sticks), 0) + coalesce(toFloat(properties.shoes), 0) > 0)) AS t_resultaat,
    maxIf(timestamp, event = 'select_search_result' OR (event = 'product_card_click' AND coalesce(toString(properties.page), '') = 'zoeken')) AS t_gekozen,
    maxIf(timestamp, event = 'offer_block_view') AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS t_vertoning,
    minIf(timestamp, (event = 'search' AND coalesce(toFloat(properties.resultsCount), 0) > 0) OR (event = 'search_results' AND coalesce(toFloat(properties.sticks), 0) + coalesce(toFloat(properties.shoes), 0) > 0)) AS f_resultaat,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND toString(properties.fromSearch) = 'true') AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'search', 'search_results', 'select_search_result', 'product_card_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
)
```

### F7 Productpagina naar winkelklik

Let op: Een productpagina zonder prijs of met een enkele winkel kan geen vergelijking tonen; lees dat naast de conversie (`offerCount` op `retailer_click`).

```sql
-- F7 Productpagina naar winkelklik
SELECT count() AS sessies_instap,
  countIf((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_winkelblok,
  countIf((t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS bereikt_vertoning,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS met_winkelklik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND (t_direct > t_entry AND toDate(toTimeZone(t_direct, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam')))) AS met_directe_klik,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND NOT ((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_zonder_tussenstap,
  countIf((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1 AND ((t_winkelblok > t_entry AND toDate(toTimeZone(t_winkelblok, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) OR (t_vertoning > t_entry AND toDate(toTimeZone(t_vertoning, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))))) AS klik_met_tussenstap,
  countIf(NOT ((t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1)) AS zonder_winkelklik,
  countIf(t_entry = t_first_pv) AS landing_sessies,
  countIf(t_entry = t_first_pv AND (t_click > t_entry AND toDate(toTimeZone(t_click, 'Europe/Amsterdam')) = toDate(toTimeZone(t_entry, 'Europe/Amsterdam'))) AND 1) AS landing_met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid,
    minIf(timestamp, event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$') AND coalesce(toString(properties.$pathname), '') != '/hockeyschoenen/wijzer')) AS t_entry,
    minIf(timestamp, event = '$pageview') AS t_first_pv,
    maxIf(timestamp, event = 'offer_block_view' AND coalesce(toString(properties.placement), '') IN ('productpagina', 'compare_table', 'schoenpagina')) AS t_winkelblok,
    maxIf(timestamp, event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('compare_table', 'schoenpagina')) AS t_vertoning,
    maxIf(timestamp, event = 'retailer_click') AS t_click,
    maxIf(timestamp, event = 'retailer_click' AND multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', coalesce(toString(properties.placement), '')) IN ('compare_table', 'schoenpagina')) AS t_direct
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'retailer_click', 'offer_block_view', 'retailer_impression') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND (match(coalesce(toString(properties.$pathname), ''), '^/sticks/[^/]+$') OR match(coalesce(toString(properties.$pathname), ''), '^/hockeyschoenen/[^/]+$') AND coalesce(toString(properties.$pathname), '') != '/hockeyschoenen/wijzer')) > 0
)
```

### Q01 Landingspagina en kanaal

Vraag: Welke landingspagina's brengen sessies met productinteresse, advies, winkelvertoning en winkelklik?

Let op: Eerste paginaweergave en bron van de sessie. Vertoningen tellen vanaf de ingangsdatum.

```sql
-- Q01 Landingspagina, kanaal en commerciele sessieconversie
SELECT landing, multiIf(lower(src) IN ('', '$direct'), 'direct_unknown', lower(src) IN ('utm:chatgpt.com', 'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'copilot.microsoft.com', 'gemini.google.com', 'claude.ai'), 'ai_referral', startsWith(lower(src), 'utm:'), if(match(substring(lower(src), 5), 'tiktok|instagram|youtube|facebook|^ig$|^fb$|^yt$'), 'social', 'campaign'), position(lower(src), 'jouwhockeystick') > 0, 'own_site', match(lower(src), '(^|[.])google[.]'), 'google', match(lower(src), '(^|[.])bing[.]'), 'bing', match(lower(src), '(^|[.])(duckduckgo|ecosia|yahoo)[.]'), 'other_search', match(lower(src), '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$'), 'social', 'other_site') AS kanaal, count() AS sessies,
  countIf(product > 0) AS met_productinteresse, countIf(filter > 0) AS met_filtergebruik, countIf(wijzer > 0) AS met_adviesstart,
  countIf(blok > 0) AS met_winkelblok,
  countIf(d >= toDate('2026-12-07')) AS sessies_sinds_vertoningen, countIf(d >= toDate('2026-12-07') AND vertoning > 0) AS met_winkelvertoning,
  countIf(klik > 0) AS met_winkelklik, round(100 * countIf(klik > 0) / count(), 1) AS sessieconversie_pct
FROM (
  SELECT toString(properties.$session_id) AS sid, toDate(toTimeZone(min(timestamp), 'Europe/Amsterdam')) AS d,
    argMinIf(if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct')), timestamp, event = '$pageview') AS src,
    argMinIf(coalesce(toString(properties.$pathname), ''), timestamp, event = '$pageview') AS landing,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS product,
    countIf(event IN ('catalog_filter', 'shoe_filter')) AS filter,
    countIf(event = 'quiz_start') AS wijzer,
    countIf(event = 'offer_block_view') AS blok,
    countIf(event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS vertoning,
    countIf(event = 'retailer_click') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'product_card_click', 'brand_stick_click', 'catalog_filter', 'shoe_filter', 'filtered_product_view', 'quiz_start', 'quiz_complete', 'offer_block_view', 'retailer_impression', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY landing, kanaal ORDER BY sessies DESC LIMIT 300
```

### Q02 Kanalen en AI-verkeer

Vraag: Hoeveel sessies komen uit Google, Bing, social, AI-referrals, AI-agents en onbekend?

Let op: AI-agents staan buiten het bezoekersfilter en alleen hier apart. Direct en onbekend zijn een kanaal.

```sql
-- Q02 Kanalen: bezoekers, AI-referrals, AI-agents en onbekend verkeer
SELECT groep, multiIf(lower(src) IN ('', '$direct'), 'direct_unknown', lower(src) IN ('utm:chatgpt.com', 'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'copilot.microsoft.com', 'gemini.google.com', 'claude.ai'), 'ai_referral', startsWith(lower(src), 'utm:'), if(match(substring(lower(src), 5), 'tiktok|instagram|youtube|facebook|^ig$|^fb$|^yt$'), 'social', 'campaign'), position(lower(src), 'jouwhockeystick') > 0, 'own_site', match(lower(src), '(^|[.])google[.]'), 'google', match(lower(src), '(^|[.])bing[.]'), 'bing', match(lower(src), '(^|[.])(duckduckgo|ecosia|yahoo)[.]'), 'other_search', match(lower(src), '(^|[.])(instagram|facebook|tiktok|youtube|linkedin|pinterest|twitter|whatsapp)[.]|(^|[.])(t[.]co|x[.]com)$'), 'social', 'other_site') AS kanaal, count() AS sessies, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid, any(multiIf(properties.$host NOT IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl'), 'development', multiIf(match(coalesce(toString(properties.$browser), ''), '(?i)claude'), 'ai_agent', coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview'), 'technical', NOT (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')), 'outside', 'visitor'))) AS groep,
    argMinIf(if(coalesce(toString(properties.utm_source), '') != '', concat('utm:', toString(properties.utm_source)), coalesce(toString(properties.$referring_domain), '$direct')), timestamp, event = '$pageview') AS src,
    countIf(event = 'retailer_click') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND event IN ('$pageview', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview') > 0
)
GROUP BY groep, kanaal ORDER BY sessies DESC LIMIT 200
```

### Q03 Productinteresse

Vraag: Welke producten, merken en lijsten krijgen actieve klikken?

Let op: Voor opdracht 04 bestond de kaartklik alleen op /zaalsticks; eerdere dagen zijn niet vergelijkbaar per lijst.

```sql
-- Q03 Productinteresse per lijst (actief aangeklikt)
SELECT coalesce(toString(properties.page), '') AS lijst, if(coalesce(toString(properties.productType), '') = '', 'onbekend (voor opdracht 04)', coalesce(toString(properties.productType), '')) AS soort, coalesce(toString(properties.brand), '') AS merk,
  count() AS kaartkliks, uniq(toString(properties.$session_id)) AS sessies, round(avg(coalesce(toFloat(properties.position), 0)), 1) AS gemiddelde_plek
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('product_card_click', 'brand_stick_click')
GROUP BY lijst, soort, merk ORDER BY kaartkliks DESC LIMIT 300
```

### Q04 Productlagen

Vraag: Hoeveel sessies zagen een product, klikten erop en zagen een winkelknop?

Let op: Getoond is niet aangeklikt. Beschikbaar (aanbod in de catalogus) is geen event.

```sql
-- Q04 Productlagen per sessie: getoond, aangeklikt, commercieel gezien, winkelklik
SELECT count() AS sessies, countIf(getoond > 0) AS adviesproduct_getoond, countIf(actief > 0) AS actief_aangeklikt,
  countIf(d >= toDate('2026-12-07')) AS sessies_sinds_vertoningen, countIf(d >= toDate('2026-12-07') AND gezien > 0) AS winkelknop_gezien, countIf(klik > 0) AS met_winkelklik
FROM (
  SELECT toString(properties.$session_id) AS sid, toDate(toTimeZone(min(timestamp), 'Europe/Amsterdam')) AS d,
    countIf(event = 'advice_product_viewed' OR event = 'offer_block_view') AS getoond,
    countIf(event IN ('product_card_click', 'brand_stick_click')) AS actief,
    countIf(event = 'retailer_impression' AND coalesce(toString(properties.trigger), '') = 'visible') AS gezien,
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
    countIf(event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/') AS home,
    countIf(event = 'homepage_hero_cta_click') AS hero,
    countIf(event = 'home_block_click') AS blok
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('$pageview', 'homepage_hero_cta_click', 'home_block_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event = '$pageview' AND coalesce(toString(properties.$pathname), '') = '/') > 0
)
```

### Q06 Wijzers

Vraag: Hoeveel advies gestart en afgerond, per wijzer en route?

Let op: quiz_* is canoniek; advice_* is dezelfde bezoeken en wordt nooit opgeteld.

```sql
-- Q06 Wijzers: canoniek quiz_start en quiz_complete (advice_* alleen ter controle)
SELECT coalesce(nullIf(coalesce(toString(properties.quiz), ''), ''), 'stick') AS wijzer, coalesce(toString(properties.route), '') AS route,
  countIf(event = 'quiz_start') AS gestart, countIf(event = 'quiz_complete') AS afgerond,
  countIf(event = 'quiz_complete' AND toString(properties.hasRecommendation) = 'true') AS met_aanbeveling,
  countIf(event = 'advice_started') AS legacy_advice_started, countIf(event = 'advice_completed') AS legacy_advice_completed
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('quiz_start', 'quiz_complete', 'advice_started', 'advice_completed')
GROUP BY wijzer, route ORDER BY gestart DESC LIMIT 100
```

### Q07 Filters

Vraag: Welke filters kiest een bezoeker echt, en welke staan klaar?

Let op: Het veld changed bestaat vanaf opdracht 04; daarvoor is een klaargezette waarde niet te scheiden van een keuze.

```sql
-- Q07 Filters: gekozen, klaargezet en getoond
SELECT event, coalesce(toString(properties.page), '') AS pagina, coalesce(toString(properties.source), '') AS bron, if(coalesce(toString(properties.changed), '') = '' AND event = 'catalog_filter' AND JSONHas(toString(properties), 'changed'), 'niets gewijzigd (alleen klaargezet)', if(JSONHas(toString(properties), 'changed') OR event != 'catalog_filter', 'gewijzigd of keuze', 'onbekend (voor opdracht 04)')) AS soort,
  coalesce(toString(properties.filterTypes), '') AS filtertypes, coalesce(toString(properties.changed), '') AS gewijzigde_velden, count() AS events, uniq(toString(properties.$session_id)) AS sessies, countIf(event = 'filtered_product_view' AND coalesce(toFloat(properties.resultCount), 0) = 0) AS zonder_resultaat
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('catalog_filter', 'shoe_filter', 'filtered_product_view')
GROUP BY event, pagina, bron, soort, filtertypes, gewijzigde_velden ORDER BY events DESC LIMIT 300
```

### Q08 Zoeken

Vraag: Hoeveel sessies zoeken, vinden niets en gaan naar een winkel?

Let op: Alleen aantallen en lengte; nooit de tekst.

```sql
-- Q08 Zoeken: gebruik, zonder resultaat en commerciele vervolgactie
SELECT count() AS zoeksessies, countIf(zonder > 0) AS met_zoekactie_zonder_resultaat, countIf(gekozen > 0) AS met_gekozen_resultaat, countIf(klik > 0) AS met_winkelklik_na_zoeken
FROM (
  SELECT toString(properties.$session_id) AS sid,
    countIf(event = 'search_no_results') AS zonder,
    countIf(event = 'select_search_result') AS gekozen,
    countIf(event = 'retailer_click' AND toString(properties.fromSearch) = 'true') AS klik
  FROM events
  WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('search', 'search_results', 'search_no_results', 'select_search_result', 'retailer_click') AND toString(properties.$session_id) != ''
  GROUP BY sid HAVING countIf(event IN ('search', 'search_results')) > 0
)
```

### Q09 Content en lengteadvies

Vraag: Welke artikelen en welke lengtehulp leiden naar producten?

Let op: Ondersteunde bijdragen overlappen en zijn niet optelbaar. Nooit lichaamslengtes.

```sql
-- Q09 Kennisartikelen en lengteadvies: productklikken en lijsten zonder passende stick
SELECT event, coalesce(toString(properties.sourcePage), '') AS bronpagina, coalesce(toString(properties.destinationType), '') AS bestemming, coalesce(toString(properties.componentType), '') AS onderdeel, coalesce(toString(properties.productCategory), '') AS categorie,
  count() AS events, uniq(toString(properties.$session_id)) AS sessies, countIf(event = 'filtered_product_view' AND coalesce(toFloat(properties.resultCount), 0) = 0) AS lijst_zonder_resultaat
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')) AND event IN ('knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'length_calculator_product_click', 'filtered_product_view')
GROUP BY event, bronpagina, bestemming, onderdeel, categorie ORDER BY events DESC LIMIT 300
```

### Q10 Ingangsdata

Vraag: Sinds wanneer bestaat elk event en elke eigenschap echt?

Let op: Gebruik dit voor elke periode over een wijziging heen.

```sql
-- Q10 Werkelijke ingangsdata per event (live site)
SELECT event, toString(toDate(toTimeZone(min(timestamp), 'Europe/Amsterdam'))) AS eerste_dag, toString(toDate(toTimeZone(max(timestamp), 'Europe/Amsterdam'))) AS laatste_dag, count() AS events,
  countIf(JSONHas(toString(properties), 'productSlug')) AS met_productslug, countIf(JSONHas(toString(properties), 'changed')) AS met_changed, countIf(JSONHas(toString(properties), 'trigger')) AS met_trigger
FROM events
WHERE properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND event IN ('product_card_click', 'brand_stick_click', 'catalog_filter', 'retailer_impression', 'retailer_click', 'offer_block_view', 'quiz_start', 'quiz_complete', 'advice_started', 'advice_product_viewed', 'knowledge_to_product_click', 'length_table_click', 'length_calculator_used', 'search', 'search_results', 'filtered_product_view')
GROUP BY event ORDER BY event
```

### Q11 Datakwaliteit

Vraag: Welke dagen missen commerciele metingen?

Let op: Een dag zonder vertoningen na de ingangsdatum is een meetbreuk, geen nul.

```sql
-- Q11 Datakwaliteit per dag: ontbrekende metingen
SELECT toString(toDate(toTimeZone(timestamp, 'Europe/Amsterdam'))) AS dag, countIf(event = '$pageview') AS paginaweergaven, countIf(event = 'offer_block_view') AS aanbodblokken,
  countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken, countIf(event = 'product_card_click') AS kaartkliks,
  uniq(toString(properties.$session_id)) AS sessies
FROM events
WHERE timestamp >= toDateTime('2026-12-01 00:00:00', 'Europe/Amsterdam') AND timestamp < toDateTime('2027-01-01 00:00:00', 'Europe/Amsterdam') AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik'))
GROUP BY dag ORDER BY dag
```

## 6. Wat direct bruikbaar is en wat nieuwe data vraagt

| Meting | Status |
|---|---|
| Kanalen, landingspagina en sessieconversie (Q01, Q02), wijzers (Q06), zoeken (Q08), content (Q09), funnels F2, F3, F4, F6, F7 | **Direct bruikbaar** op bestaande data. Kleine aantallen: lees als richting. |
| Productinteresse op `/sticks`, schoenen, zoekresultaten en adviezen (Q03, F1) | **Nieuwe data nodig:** vanaf de ingangsdatum van opdracht 04. Voor `/zaalsticks` en merkpagina's bestaat een reeks. |
| Gewijzigde versus klaargezette filters (Q07, kolom `soort`) | **Nieuwe data nodig:** `changed` vanaf de ingangsdatum. Filters uit kennisartikelen of adviezen zijn niet los te herkennen: een lijst via een link heeft geen `catalog_filter`. Het gevolg is dat `filtered_product_view` zonder voorafgaand `catalog_filter` binnen dezelfde sessie "via een link" is (artikel, advies of een gedeelde URL). [AANNAME] |
| Winkelvertoningen, klikken per 100 vertoningen, vertoningen per landingspagina (Q01, Q04, F1 tot F7 kolom `vertoning`) | **Nieuwe data nodig:** vanaf de ingangsdatum van opdracht 03. |
| Affiliateverkopen en commissie | **Direct bruikbaar** uit de netwerken, niet uit PostHog; alleen via het (versleutelde) verkooprapport. |
| Verkoop per kaartklik of pagina | **Niet te meten:** de netwerken kennen alleen het sub-ID (de plek), niet de pagina. |
| Wie klikt en later koopt | **Niet te meten:** cookieloos, geen koppeling tussen dagen of tussen PostHog en een netwerk. |
