# PostHog-audit 2027: technische nulmeting

**Datum:** 2026-12-06 · **Branch:** `audit/posthog-2027` · **Opdracht:** 01 van het meetprogramma (alleen audit, geen implementatie)
**Bronnen:** de code op `main` (commit `b3f0e6b`), het PostHog-project 296246 (alleen leesquery's), één gecontroleerde lokale test.

Labels in dit document:

- **[FEIT]** aangetoond in code of data.
- **[FOUT]** aangetoonde technische fout.
- **[RISICO]** technisch risico, niet als fout bewezen.
- **[HYPOTHESE]** onbewezen verklaring.
- **[VRAAG]** nog te onderzoeken.

Bij elke bewering staat hoe ze is vastgesteld: *code* (statisch onderzoek), *test* (lokale browsertest) of *data* (query op PostHog-productiedata).

---

## 1. Managementsamenvatting

1. **Winkelklikken worden volledig geregistreerd, voor zover het om een gewone klik gaat.** [FEIT, data] In de 30 dagen tot 2026-12-06 registreerde PostHog 45 `retailer_click`-events en, los daarvan via autocapture, 45 klikken op een affiliate-link. Twee onafhankelijke meetwegen geven hetzelfde aantal. Er is geen bewijs van eventverlies of dubbele registratie door de code.
2. **Een klik met de middelste muisknop wordt niet gemeten.** [FOUT, test] Daarmee opent een bezoeker de winkel in een nieuw tabblad zonder `retailer_click`. Openen via het contextmenu ("Openen in nieuw tabblad") of lang drukken op een telefoon wordt evenmin gemeten [RISICO, code]. Hoe vaak dit voorkomt is onbekend.
3. **De zoektekst van bezoekers komt in PostHog terecht.** [FOUT, data] Elk event op `/zoeken` draagt het paginaadres `/zoeken?q=<getypte tekst>` (16 van de 16 paginaweergaven). Dat gaat in tegen het besluit van 2026-11-24 ("de getypte tekst gaat nooit naar analytics").
4. **Jumbo Sports ontbreekt door te weinig klikken, niet door een meetfout.** [FEIT + test] Jumbo staat sinds 2026-12-01 20:08 live. Sindsdien registreerde de hele site 4 winkelklikken, de laatste op 2026-12-03 19:30. Lokaal getest: een klik op de Jumbo-knop stuurt een correct `retailer_click` met `retailer: jumbosports`. Autocapture zag na 2026-12-03 ook geen enkele klik op een winkellink, dus er is ook niets "stil" verloren.
5. **Cookieloos meten betekent: één bezoeker is hooguit één dag dezelfde.** [FEIT, data] Van 635 bezoekers-id's in 30 dagen kwamen er 2 op meer dan één dag voor. Trechters over meerdere dagen, terugkerende bezoekers en attributie van een eerder artikelbezoek aan een latere klik zijn niet te meten.
6. **De helft van de paginaweergaven is waarschijnlijk geen echte bezoeker.** [FEIT + HYPOTHESE, data] Het bezoekersfilter van de rapporten zet 481 van de 1010 paginaweergaven apart: 180 als "technisch" en 301 als "buiten Europa". Daarnaast hebben 369 bezoekers-id's van desktop-Chrome samen 429 paginaweergaven, meestal zonder verwijzer. Dat patroon past bij geautomatiseerd verkeer, maar is niet bewezen.
7. **Voor een winkel-CTR ontbreken de vertoningen per winkel.** [FEIT, code] `offer_block_view` zegt alleen hoeveel winkels er in het blok stonden, niet welke en in welke volgorde.
8. **De sub-ID van de kaartknop zegt niet meer waar op de site geklikt werd.** [FEIT, code + data] Sinds 2026-12-01 heeft de winkelknop op elke productkaart `placement: card_chips`, op elke pagina. In PostHog is de pagina nog terug te vinden via `$pathname`. In de verkooprapporten van de affiliatenetwerken (sub-ID, `ws`, `clickref`, `utm_content`) is "zaalkeuze", "catalogus", "vergelijk" of "artikel" voor kaartklikken verdwenen.

---

## 2. Huidige architectuur

### 2.1 Laden en initialiseren

| Onderdeel | Waar | Bevinding |
|---|---|---|
| SDK | `package.json`: `posthog-js ^1.438.1`; geïnstalleerd 1.457.10 (`package-lock.json`) | [FEIT] De versie in de events loopt van 1.438.1 (oktober) tot 1.456.2 (december): de SDK schuift mee met elke build. |
| Laden | `src/instrumentation-client.ts` | [FEIT, code] Dynamische `import('posthog-js')` na de eerste weergave, alleen als `isTrackedHost(hostname)` en de bezoeker niet intern is. |
| Wachtrij | `src/lib/analytics/posthogClient.ts` | [FEIT, code] Events van vóór het laden wachten in het geheugen (max. 50) en gaan daarna in volgorde weg. Mislukt het laden, dan wordt de wachtrij geleegd. |
| Centrale functie | `src/lib/analytics/track.ts` `trackEvent()` | [FEIT, code] Elk eigen event gaat naar Simple Analytics (`sa_event`) en PostHog (`capture`). `adviceSessionId` en `timestamp` blijven in de browser (`LOCAL_ONLY_FIELDS`). |
| Typen | `src/lib/analytics/events.ts` | [FEIT, code] Eén union `AnalyticsEvent`: een eventnaam met verkeerde properties geeft een typefout. Toegestane waarden zijn alleen bij een deel van de properties vastgelegd (zie §3). |
| Opties | `src/lib/analytics/posthog.ts` `POSTHOG_INIT_OPTIONS` | Zie 2.2. |
| Proxy | `next.config.ts` `rewrites()`: `/p8k/*` → `eu.i.posthog.com`, `/p8k/static|array` → `eu-assets.i.posthog.com` | [FEIT, code] Via het eigen domein, zodat adblockers minder blokkeren. `disable_compression: true` omdat de proxy gzip beschadigde (decision log 2026-10-28). |
| Sleutel | `POSTHOG_KEY` = `NEXT_PUBLIC_POSTHOG_KEY` of een vaste projectsleutel | [FEIT] Een publieke projectsleutel, bedoeld om in elke pagina te staan. Geen geheim. |
| Rapport-API | GitHub-secret `POSTHOG_PERSONAL_API_KEY` in `conversion-report.yml`, `dagcijfers.yml`, `seo-kansen.yml` | [FEIT] Niet in de code. [VRAAG] Welke scopes heeft de sleutel? Alleen-lezen is genoeg. |

### 2.2 Configuratie (`POSTHOG_INIT_OPTIONS`)

| Optie | Waarde | Gevolg |
|---|---|---|
| `cookieless_mode` | `'always'` | [FEIT, data] Geen cookies of lokale opslag door PostHog. De server maakt de bezoekers-id als hash (`cookieless_…`) die per dag wisselt. |
| `person_profiles` | `'identified_only'` | [FEIT, code] Er wordt nooit `identify` aangeroepen, dus er zijn geen persoonsprofielen. |
| `capture_pageview` | `'history_change'` | [FEIT, data] Ook navigatie binnen de app (Next.js App Router) geeft een `$pageview`. |
| `capture_pageleave` | `true` | [FEIT, data] `$pageleave` komt pas voor sinds 2026-11-18 (248 events in totaal). [VRAAG] Waarom begint dat event pas op die datum? Mogelijk een SDK-versie. |
| `autocapture` | `true` | [FEIT, data] 5.653 `$autocapture`-events sinds 2026-10-06, met linkadres (`elements_chain_href`) en CSS-klassen. **Autocapture staat dus al aan**; de opdracht noemt het als iets wat niet geactiveerd mag worden. |
| `enable_heatmaps`, `capture_dead_clicks` | `true` | [FEIT, data] Geeft `$dead_click`, `$dead_swipe` en `$rageclick`. |
| `disable_session_recording`, `disable_surveys` | `true` | [FEIT] Geen opnames, geen enquêtes. |
| `before_send` | `withoutSharedAnswers` | [FEIT, code] Haalt de query van een gedeeld stick- of schoenadvies (`/stickwijzer/advies?…`) uit elke string-property. **Niet** de zoekquery `/zoeken?q=…` (zie §6). |
| Web Vitals | niet in de code | [FEIT, data] `$web_vitals` komt binnen met `$web_vitals_enabled_server_side`: het staat aan in de projectinstellingen van PostHog, niet in de code. De SDK stuurt LCP, FCP, CLS en INP. |

### 2.3 Omgevingen

| Omgeving | Gedrag | Bewijs |
|---|---|---|
| Productie (`jouwhockeystick.nl`, `www.`) | PostHog laadt | `isTrackedHost`, `src/lib/analytics/trackedHost.test.ts` |
| Netlify-previews (`deploy-preview-*.netlify.app`) | PostHog laadt niet | [FEIT, code] host niet in de lijst |
| Lokaal (`localhost`) | PostHog laadt niet | [FEIT, code + test] `sa_event` wordt wel aangeroepen; Simple Analytics telt `localhost` volgens zijn eigen regels |
| Eigen bezoeken | `?intern=aan` zet `jhs-intern` in `localStorage`; daarna geen PostHog en geen eigen events | `src/lib/analytics/internal.ts` |

[FEIT, data] Alle events in de afgelopen 30 dagen hebben een productie-`$host`; er is geen preview- of lokaal verkeer in PostHog.
[RISICO] Eigen bezoeken van een apparaat zonder `?intern=aan` tellen gewoon mee. Of alle apparaten van de eigenaar en de testtools de vlag hebben, is niet te controleren.

### 2.4 Bezoekers en sessies (cookieloos)

| Meting | Uitkomst (30 dagen) | Label |
|---|---|---|
| Bezoekers-id's met `$pageview` | 635 | [FEIT, data] |
| Id's die op meer dan één dag voorkomen | 2 | [FEIT, data] Het id wisselt per dag. |
| Id's met meer dan één sessie | 28, maximaal 5 | [FEIT, data] |
| Sessies met een winkelklik | 28; alle 28 hebben een `$pageview`; 19 bekeken meer dan één pagina; gemiddeld 4,7 paginaweergaven | [FEIT, data] De sessie loopt mee over navigaties. |
| Sessies met stickwijzer én winkelklik | 5 | [FEIT, data] |
| Nieuw tabblad | Winkelknoppen openen met `target="_blank"`; de pagina blijft staan en het event gaat gewoon weg | [FEIT, code + test] |
| Interne nieuwe tabbladen | Een tweede tabblad op dezelfde dag, vanaf hetzelfde IP en dezelfde browser, krijgt hetzelfde bezoekers-id (hash). [HYPOTHESE] Of het ook hetzelfde `$session_id` krijgt, is niet vastgesteld. | [VRAAG] |

**Gevolgen voor trechters:**

- Trechters zijn alleen betrouwbaar binnen één dag, en het best binnen één sessie.
- "Terugkerende bezoeker", retentie en meerdaagse attributie bestaan niet.
- Twee mensen achter hetzelfde IP-adres met dezelfde browser (een gezin, een club, een bedrijfsnetwerk) zijn mogelijk één bezoeker.
- Eén persoon met twee apparaten telt als twee bezoekers.

---

## 3. Eventinventarisatie

**Status:**

- **PH** = aangetroffen in PostHog. Tussen haakjes het aantal sinds de start (2026-10-06) en de laatst geziene datum.
- **Code** = staat in de code maar is nooit in PostHog gezien.
- **Vervallen** = staat in PostHog maar niet meer in de code.

**Registratie:** `onClick` vuurt bij een linkerklik, Ctrl/Cmd-klik en Enter, niet bij een klik met de middelste muisknop (zie §4).
**StrictMode:** `next.config.ts` zet geen `reactStrictMode`. In productie draaien effecten één keer. De effecten met een event (`OfferBlockView`, `FilteredViewEvent`, `VersusTracking`, `BrandTracking`, `CompareViewTracking`) hebben een eenmalige observer of een `useRef`-guard. [FEIT, code] Geen dubbele registratie gezien.

### 3.1 Eigen events

| Event | Doel | Bronbestand | Functie | Properties (type, waarden) | Trigger | Status | Risico | Aanbeveling | Prio |
|---|---|---|---|---|---|---|---|---|---|
| `retailer_click` | Klik naar partnerwinkel | `src/components/ui/RetailerLink.tsx`, `src/components/campaign/ShopPromoLink.tsx` | `RetailerLink` onClick | `retailer` (`bolcom`, `passasports`, `plutosport`, `hockeycity`, `daka`, `decathlon`, `jumbosports`), `brand` str, `productName` str, `placement` (zie §4.2), `linkType` (`product`, `search`, `actie`), `position` num, `offerCount` num, `priceShown` bool; in een advies `adviceRole`, `adviceRank`, `adviceRoute`, `budgetBand`, `replacementReason`; schoen `segment`, `group`; `fromSearch` bool | Linkerklik, Ctrl-klik, Enter | PH (74, t/m 2026-12-03) | Middenklik niet geteld; geen productslug, prijs of "laagste"-vlag; `placement card_chips` zonder pagina | Zie backlog P0-2, P1-1, P1-2 | P0 |
| `offer_block_view` | "Waar te koop" in beeld | `src/components/offers/OfferBlockView.tsx` | IntersectionObserver (40%), één keer per weergave | `placement` str, `offerCount` num, `pricedCount` num, `inSizeCount` num? | Blok in beeld | PH (262) | Geen winkels of volgorde: geen vertoning per winkel; ontbreekt in het schoenadvies (`ShoeAdviceView` gebruikt `OfferRows` zonder wrapper) | P1-1 | P1 |
| `offer_compare_click` | Kaart → "Bekijk maten en prijzen", of de vaste balk onderaan | `src/components/offers/CompareLink.tsx`, `StickyCompareBar.tsx` | onClick | `placement` str (`catalogus`, `zaalkeuze`, `vergelijk`, `artikel`, `schoenencatalogus`, `blackfriday`, `sticky_bar`…), `offerCount` num | Klik | PH (12) | `placement` is vrije tekst | P2-5: waarden vastleggen | P2 |
| `versus_retailer_click` | Winkelklik op `/vergelijk/<reeks>` | `RetailerLink.tsx` | onClick, naast `retailer_click` | `page` `versus`, `reeks` str, `retailer` | Klik | Code | Bewust dubbel met `retailer_click` (`placement versus`) | Niet optellen bij `retailer_click` | P3 |
| `quiz_start` | Stick- of schoenwijzer begonnen | `src/components/stickwijzer/QuizForm.tsx`, `src/components/schoenenwijzer/ShoeQuiz.tsx` | eerste antwoord | `quiz` (`stick`, `schoen`; ontbreekt vóór 2026-11-01), `source` (`search`)? | Eerste antwoord | PH (60; nooit `quiz: schoen`) | Overlapt met `advice_started` | P2-3 | P2 |
| `quiz_complete` | Advies getoond | idem | na het advies | `quiz`, `source`?, `ruleSetVersion` str, `hasRecommendation` bool, `isUncertain` bool, `route`?, `budgetBand`?, `replacementReason`? | Advies ontvangen | PH (59) | Overlapt met `advice_completed` | P2-3 | P2 |
| `advice_started` | Spec-funnel stickwijzer | `QuizForm.tsx` `track()` | idem quiz_start | `route`? | Eerste antwoord | PH (60) | Dubbel met `quiz_start` | P2-3 | P2 |
| `route_selected` | Route gekozen | `QuizForm.tsx` | antwoord op route | `route` (`START`, `ONTWIKKEL`, `PRESTATIE`) | Keuze | PH (61) | Geen | Geen | P3 |
| `question_answered` | Antwoorden per scherm | `QuizForm.tsx` `trackScreenAnswers` | bij volgende/versturen | `questionId` str, `answerKey` str (nooit lichaamslengte), `route` | Scherm afgerond | PH (1.050) | Een scherm dat twee keer wordt verstuurd telt twee keer | Bij analyse per sessie ontdubbelen | P3 |
| `advice_completed` | Advies klaar | `QuizForm.tsx` | na advies | `answerKey` (`match` of reden zonder match), `route` | Advies | PH (59) | Dubbel met `quiz_complete` | P2-3 | P2 |
| `advice_product_viewed` | Stick in advies getoond | `QuizForm.tsx` | per stick in het advies | `productId` (slug), `answerKey` (rol), `route` | Advies | PH (150) | Is "getoond", niet "bekeken" | Naam documenteren | P3 |
| `advice_feedback_submitted` | Feedback op advies | `QuizForm.tsx` | knop | `answerKey` | Klik | PH (2, okt) | Geen | Geen | P3 |
| `optional_questions_open` | Optionele vragen open | `QuizForm.tsx` | klik | `screen` str | Klik | PH (86, t/m 26-11) | Geen | Geen | P3 |
| `stickwijzer_exit` | Wijzer → zaal of keeper | `StickUseChoice.tsx` | keuze | `target` (`zaal`, `keeper`) | Keuze | PH (11) | Geen | Geen | P3 |
| `advice_compare_click` | Advies → naast elkaar | `QuizResult.tsx` | onClick | `pair` str | Klik | Code | Nooit gezien | Testen | P2 |
| `advice_shared` | Advies gedeeld | `ShareAdviceButton.tsx` | onClick | `method` (`native`, `copy`) | Klik | Code | Geen | Geen | P3 |
| `shared_advice_opened` | Gedeeld advies geopend | `SharedAdvice.tsx` | effect | `changed` bool | Paginaweergave | Code | Geen | Geen | P3 |
| `interest_submit` | Interesseformulier verstuurd | `src/components/interesse/InterestForm.tsx` | na versturen | `source` str, `hasProductSlug` bool | Verzonden | Code (5 weergaven `/interesse`, 0 verstuurd) | Geen | Geen | P3 |
| `catalog_filter` | Filters gebruikt | `src/components/catalog/FilterTracking.tsx` | submit / klik merkknop | `page` (`sticks`, `zaalsticks`), `source` (`form`, `merkknop`), `groep`, `carbon`, `niveau`, `lengte`, `budget`, `bow`, `brand` (str) | Versturen | PH (4, sinds 05-12) | Formulier met klaargezette waarden telt als filterkeuze | Bij analyse weten | P3 |
| `filtered_product_view` | Gefilterde lijst getoond | `src/components/catalog/FilteredViewEvent.tsx` | effect + `useRef` | `productCategory` (`veld`, `zaal`, `schoenen`), `filterTypes` str (komma), `filterValues` str (komma), `resultCount` num | Weergave | PH (18, sinds 05-12) | Bij schoenen telt de keuzehulp `wie=alle` niet als filter, wel `type=veld` | Geen | P3 |
| `product_card_click` | Kaart → stickpagina | `src/components/catalog/CardClickTracking.tsx` | onClickCapture | `page` (`zaalsticks`), `position` num, `checked` bool, `filtered` bool | Klik | PH (17, t/m 30-11) | Alleen op `/zaalsticks`; positie telt per lijst | Uitbreiden naar `/sticks` (opdracht 04) | P2 |
| `catalog_block_click` | Klik in contentblok | `TrackedBlock.tsx`, `ImportedSticks.tsx` | onClickCapture | `page`, `block`, `target` (pad of `winkel`) | Klik op link in blok | PH (44) | **Dubbel:** een winkelknop in een blok geeft ook `catalog_block_click` met `target: winkel` (2× gezien); de schoenenkeuzehulp geeft `shoe_filter` én `catalog_block_click` | P1-4 | P1 |
| `knowledge_to_product_click` | Artikel → product | `src/components/article/ArticleProductTracking.tsx` | onClickCapture | `sourcePage`, `sourcePageType` (`kennis`, `blog`), `category` (thema), `destinationPage`, `destinationType` (`lijst`, `product`, `merk`, `vergelijking`), `filterTypes`, `filterValues`, `componentType` (`tekstlink`, `productblok`) | Klik | Code (live sinds 05-12) | Nog geen data | Na een week controleren | P2 |
| `length_table_click` | Maatlink in lengtetabel | idem | idem | `sourcePage`, `lengthInch` str, `productCategory`, `destinationPage` | Klik | Code | idem | idem | P2 |
| `length_calculator_used` | Rekenhulp gaf advies | `src/components/length/HeightAdvice.tsx` | effect, 800 ms na typen, één keer per maat | `sourcePage`, `lengthInch`, `productCategory` | Advies | Code | idem | idem | P2 |
| `length_calculator_product_click` | Rekenhulp → lijst | idem | onClick | `sourcePage`, `lengthInch`, `destinationPage` | Klik | Code | idem | idem | P2 |
| `compare_select` | Vinkje "Vergelijk deze stick" | `src/components/compare/CompareToggle.tsx` | onChange | `action` (`add`, `remove`), `count` | Klik | Code | Nooit gezien | Testen | P2 |
| `compare_open` | Vergelijkbalk geopend | `CompareBar.tsx` | onClick | `count` | Klik | Code (35 weergaven `/vergelijk`) | Nooit gezien, terwijl `/vergelijk` bezocht wordt (ook via advies en direct) | Testen in browser | P2 |
| `compare_page_click` | Link naar `/prijsvergelijker` | `TrackedCompareLink.tsx` | onClick | `placement` (`hero_strip`, `footer_strip`, `how_we_compare`, `facts_bar`, `methodiek`) | Klik | Code | `/prijsvergelijker` heeft 0 weergaven: past erbij | Geen | P3 |
| `compare_page_view` | `/prijsvergelijker` geopend | `CompareViewTracking.tsx` | effect | `placement` (`vergelijken_page`) | Weergave | Code | idem | Geen | P3 |
| `homepage_hero_cta_click` | Route in de hero | `src/components/home/HeroCtaLink.tsx` | onClick | `cta_type` (`field`, `indoor`, `stickwijzer`), `source`, `destination` | Klik | Code (sinds 03-12) | 32 homepagina-weergaven sinds 03-12; de 2 autocapture-klikken naar `/stickwijzer` hebben de klassen van de oranje knop in de kop, niet van de hero | Na meer verkeer controleren | P2 |
| `home_block_click` | Blok op homepage | `HomeBlockLink.tsx` | onClick | `block` (`season`, `buying`, `hero`, `slot`, `zoeken`, `blackfriday`), `target` | Klik | PH (19) | Geen | Geen | P3 |
| `brand_view` | Merkpagina geopend | `src/components/brand/BrandTracking.tsx` | effect | `page` (`merk`), `merk` | Weergave | PH (16) | Geen | Geen | P3 |
| `brand_stick_click` | Merkpagina → stick | idem | onClickCapture | `page`, `merk`, `target` (pad) | Klik | Code | Nooit gezien | Testen | P3 |
| `versus_view` | Reeksvergelijking geopend | `src/components/compare/VersusTracking.tsx` | effect | `page` (`versus`), `reeks` | Weergave | PH (3) | Geen | Geen | P3 |
| `shoe_filter` | Keuze in schoenenkeuzehulp | `src/components/shoes/ShoeBrandLinks.tsx` | onClick | `page` (`overzicht`, `merk`), `merk`?, `filter` (`wie`, `type`, `budget`, `kleur`, `merk`, `wijzig`, `opnieuw`), `value` | Klik | PH (13, één bezoeker op 05-12) | Dubbel met `catalog_block_click` (`block filters`) | P1-4 | P1 |
| `shoe_brand_card_click` | Merkkaart schoenen | idem | onClick | `merk` | Klik | Code | Geen | Geen | P3 |
| `search` | Zoeken in de kop | `src/components/search/SiteSearch.tsx` | 800 ms na typen | `queryLength` num, `resultsCount` num | Typen | PH (1) | Geen tekst, goed | Geen | P3 |
| `search_no_results` | Niets gevonden | idem | idem | `queryLength` | idem | PH (1) | idem | Geen | P3 |
| `select_search_result` | Resultaat gekozen | idem | onClick | `resultType` (`stick`, `merk`, `kennisbank`, `stickwijzer`, `popular_suggestion`), `itemName` (publieke naam) | Klik | Code | Geen | Geen | P3 |
| `search_results` | Zoekpagina | `src/components/search/SearchTracker.tsx` | effect | `queryLength`, `sticks`, `shoes` | Weergave | PH (16) | **Het paginaadres zelf bevat de zoektekst** | P0-1 | P0 |
| `figure_interaction` | Bow-figuur | `src/components/article/BowProfileFigure.tsx` | klik | `figure` (`bow-profiles`), `option` | Klik | PH (26, okt) | Geen | Geen | P3 |
| `campaign_link_click` | Campagnebalk | `CampaignBarLink.tsx` | onClick | `source` (`bovenbalk`), `target` | Klik | Code | Campagne voorbij | Opruimen als de balk niet terugkomt | P3 |
| `indoor_selection`, `indoor_finder_start` | Oude zaalkeuzehulp | verwijderd 2026-12-04 | n.v.t. | `player`, `budget`, `sizes`, `resultCount`, `sizeSource`; `first` | n.v.t. | Vervallen (67 en 25, t/m 30-11) | Staat nog in `COMPARE_EVENTS` (bewust, voor oude dagen) | Geen | P3 |

### 3.2 Events van de SDK

| Event | Bron | 30 dagen | Opmerking |
|---|---|---|---|
| `$pageview` | `capture_pageview: 'history_change'` | 1.010 | Basis van alle rapporten |
| `$pageleave` | `capture_pageleave` | 140 | Pas sinds 2026-11-18 |
| `$autocapture` | `autocapture: true` | 1.666 | Bevat linkadressen, inclusief volledige affiliate-URL's met sub-ID en productnaam |
| `$web_vitals` | projectinstelling | 607 | LCP, FCP, CLS, INP; niet elke weergave heeft alle vier |
| `$dead_click`, `$dead_swipe`, `$rageclick` | `capture_dead_clicks`, heatmaps | 104, 133, 10 | Rageclicks: 10 van één bezoeker op 22-11 |

### 3.3 Dode of verdachte code

| Bevinding | Label | Bewijs |
|---|---|---|
| `LIVE_VISITORS` in `src/analytics-report/hogql.ts` filtert op `$raw_user_agent`; die property bestaat niet in dit project | [FEIT, data + code] | Ook genoemd in `visitorFilter.ts`; de clausule doet niets. |
| `scripts/daily-metrics.ts` breekt uit op `$geoip_country_code`; die property bestaat niet (GeoIP staat uit) | [FOUT, data + code] | De landenregel in de dagcijfers is altijd `?`. |
| `shopPageTrackingUrl` (HockeyCity) vervangt `_` niet in de referentie, anders dan `hockeyCityTrackingUrl` | [RISICO, code] | Werkt nu, omdat alleen `blackfriday` wordt gebruikt; een placement met `_` (`card_chips`, `compare_table`) zou de TradeTracker-parameter breken. |
| Events die nooit in PostHog voorkwamen: zie status "Code" in §3.1 | [VRAAG] | Weinig verkeer is een waarschijnlijke verklaring; een browsertest per event bevestigt of ze werken. |

---

## 4. Affiliate tracking

### 4.1 Winkels en netwerken

| Winkel | Retailer-ID | Netwerk | Linkformaat | Plek op de site in de link |
|---|---|---|---|---|
| bol.com | `bolcom` | bol.com Partnerprogramma, site 1547833 | `partner.bol.com/click/click?t=url&s=…&url=…&f=TXL&subid=<placement>&name=<product>` | `subid` |
| PassaHockey | `passasports` | TradeTracker, campagne 39608 | `passasports.nl/tt/passa-nl/?tt=39608_12_517408_<placement>&r=<pad>` | 4e deel van `tt`; `_` → `-` |
| Plutosport | `plutosport` | Awin 8342 / 3132918 | `awin1.com/cread.php?awinmid=…&awinaffid=…&clickref=<placement>&ued=<url>` | `clickref` |
| HockeyCity | `hockeycity` | TradeTracker, campagne 27931 | `hockeycity.nl/tracking/tradetracker/redirect/?tt=27931_1633756_517408_<placement>&r=<url>` | 4e deel van `tt` |
| Daka | `daka` | Daisycon 7290 | `partner.daka.nl/c/?si=7290&li=1765148&wi=441384&ws=<placement>&dl=<pad>` | `ws` |
| Decathlon | `decathlon` | Odyssey Partnerships, contract 1318 | eigen productpagina + `utm_source=Odyssey_Partnerships&utm_medium=affiliate&utm_campaign=2715&utm_content=<placement>` | `utm_content` |
| Jumbo Sports | `jumbosports` | Daisycon 3672 | `ds1.nl/c/?si=3672&li=1483374&wi=441384&ws=<placement>&dl=<pad>` | `ws` |

Bron: `src/lib/retailers.ts`. [FEIT, code] Elke URL wordt in de browser gebouwd. Er zijn geen eigen redirect-routes (`/go/…`) en geen server-side omleidingen naar winkels. De `redirects` in `next.config.ts` en `netlify.toml` gaan alleen over domeinen en schuine strepen. Een winkel-URL die niet aan het patroon voldoet, geeft `null`: dan is er geen knop.

### 4.2 Plekken (`placement`) en wat de winkel ziet

| Websiteonderdeel | Component | `placement` in `retailer_click` en sub-ID | Sinds |
|---|---|---|---|
| Stickpagina, "Waar te koop" | `WhereToBuy` → `OfferRows` | `compare_table` | 2026-12-01 (was `productpagina`) |
| Productkaart, winkelknop (alle lijsten) | `OfferCardSummary` | `card_chips` | 2026-12-01 (daarvoor de plek van de kaart: `catalogus`, `zaalkeuze`, …) |
| Productkaart, "Bekijk maten en prijzen" | `CompareLink` | geen winkelklik; `offer_compare_click` met de plek van de kaart | 2026-11-05 |
| Stickwijzer-advies | `RecommendationCard` → `WhereToBuy` | `stickwijzer` | |
| Reeksvergelijking `/vergelijk/<reeks>` | `WhereToBuy` | `versus` (+ `versus_retailer_click`) | 2026-11-22 |
| Vergelijkpagina `/vergelijk` | `OfferSummary` → kaart | `card_chips` | |
| Kennisartikel (prijsvoorbeelden) | `StickPriceExamples` → `OfferSummary` | `card_chips` | |
| Zaalsticks | `ProductGrid` → kaart | `card_chips` (de opgegeven `zaalkeuze` gaat alleen naar `offer_compare_click`) | |
| Schoenmodel | `ShoeWhereToBuy` → `OfferRows` | `schoenpagina` | |
| Schoenoverzicht en merkpagina's | `ShoeLineCard` → `OfferCardSummary` | `card_chips` | |
| Schoenwijzer-advies | `ShoeAdviceView` → `OfferRows` | `schoenwijzer` | |
| Black Friday | `ShopPromoLink`, kaarten | `blackfriday` (actiepagina); kaarten `card_chips` | |
| Merkpagina's sticks | geen winkelknop | `brand_stick_click` | |
| Homepage | geen winkelknop | n.v.t. | |

[FEIT, data] In de rapportage van het netwerk heet een kaartklik na 2026-12-01 overal `card_chips`. Gezien in PostHog: `subid=card_chips` vanaf `/zaalsticks` (02-12) en `tt=…_card-chips` vanaf `/zaalsticks` (03-12). De pagina staat wel in PostHog (`$pathname`).
[RISICO] Het verkooprapport (`src/analytics-report/sales.ts`) labelt `card_chips` als "Stickkaart: winkelknop": verkopen vanaf kaarten zijn niet meer per pagina te verdelen. Het besluit van 2026-12-01 was bewust; de gevolgen voor de rapportage per pagina zijn niet eerder vastgelegd.

### 4.3 Controlematrix

**Teststatus:**

- **S** = statisch codeonderzoek.
- **T** = gecontroleerde lokale test (2026-12-06, productie-build op `localhost:3113`, mobiel 390 px). Alle verzoeken naar winkel- en netwerkdomeinen waren geblokkeerd, en `window.open` en de navigatie waren onderdrukt, zodat er geen echte affiliateklik plaatsvond.
- **P** = geverifieerd in productiedata (PostHog).

| Winkel | Websiteonderdeel | Linktype | Event | Retailer-ID | Registratiemechanisme | Risico | Teststatus |
|---|---|---|---|---|---|---|---|
| Alle | Stickpagina | product, `_blank`, `rel=sponsored` | `retailer_click` | zie 4.1 | `onClick` op `<a>` | Middenklik niet geteld | S, P |
| Jumbo Sports | Stickpagina (`/sticks/grays-jb10-composite`) | product (`ds1.nl`, `ws=compare_table`) | `retailer_click` `retailer: jumbosports`, `position 4`, `offerCount 4`, `priceShown true` | `jumbosports` | `onClick` | Middenklik niet geteld | **T**: linkerklik ✔, Ctrl-klik ✔, middenklik ✘ |
| Alle | Productkaart (alle lijsten) | product | `retailer_click` `card_chips` | | `onClick` | Plek van de kaart niet in de sub-ID | S, P |
| bol.com | Productkaart zonder product-URL | `search` | `retailer_click` `linkType search` | `bolcom` | `onClick` | Zoeklink, geen productlink | S, P (2× gezien) |
| Alle | Stickwijzer | product | `retailer_click` + adviesvelden | | `onClick` met `useAdviceClick()` | Geen | S, P |
| Alle | Zaalsticks | product | `retailer_click` `card_chips` (voor 01-12 `zaalkeuze`) | | `onClick` | zie boven | S, P |
| Alle | Reeksvergelijking | product | `retailer_click` `versus` + `versus_retailer_click` | | twee events per klik | Niet optellen | S |
| Alle | Hockeyschoenen (model, overzicht, wijzer) | product | `retailer_click` `schoenpagina` / `card_chips` / `schoenwijzer` + `segment`, `group` | | `onClick` met `useShoeSegment()` | Geen `offer_block_view` in de schoenwijzer | S, P |
| Alle | Kennisartikel (prijsvoorbeelden) | product | `retailer_click` `card_chips` | | `onClick` | Plek "artikel" niet in de sub-ID | S |
| Alle | Black Friday, actiepagina | `actie` | `retailer_click` `linkType actie` | | `onClick` | HockeyCity-referentie zonder `_`-vervanging (zie 3.3) | S |
| Alle | Merkpagina, homepage | geen winkelknop | n.v.t. | | n.v.t. | n.v.t. | S |
| Alle | Blok met `TrackedBlock` om kaarten | product | `retailer_click` **en** `catalog_block_click target winkel` | | twee listeners | Dubbel in KPI "vergelijkactie" | S, P (2×) |

**Mechanisme per interactie:** [FEIT, code + test]

| Interactie | Gemeten? | Opmerking |
|---|---|---|
| Linkerklik, tik op telefoon | Ja | `click` |
| Enter op toetsenbord | Ja | De browser maakt er een `click` van (S); niet apart getest |
| Ctrl/Cmd-klik | Ja | Getest |
| Middelste muisknop | **Nee** | `auxclick`, geen `click`; getest |
| Contextmenu "Openen in nieuw tabblad", lang drukken op telefoon | Nee | Geen klik-event; met code niet betrouwbaar te meten |
| Kopiëren van het linkadres | Nee | Niet te meten |
| Eventverlies door navigatie | Nee | Winkel opent in nieuw tabblad; de eigen pagina blijft staan en verzendt het event |
| Klik vóór PostHog geladen is | Ja | Wachtrij in `posthogClient.ts` (max. 50) |
| Prefetch | n.v.t. | Winkellinks zijn gewone `<a>` zonder prefetch; prefetch van interne pagina's stuurt geen events |
| Automatische linkcontroles (crawlers) | Niet in PostHog | Crawlers voeren geen klik-handlers uit. In de netwerkrapporten kunnen ze wel als klik tellen, omdat de href een trackinglink is [HYPOTHESE] |
| Dubbele handlers | Alleen bewust (`versus_retailer_click`) en via `TrackedBlock` | zie matrix |

### 4.4 Waarom Jumbo Sports ontbreekt

| Stap | Uitkomst | Label |
|---|---|---|
| Live sinds | 2026-12-01 20:08 (merge #342) | [FEIT, git] |
| Knoppen in de catalogus | 227 van de 816 sticks hebben een Jumbo-aanbod; bij 74 is Jumbo de winkel van de kaartknop. 33 schoenen hebben een Jumbo-aanbod | [FEIT, code] |
| Alle winkelklikken sinds livegang | 4 (02-12: 1, 03-12: 3), daarna 0 tot en met 06-12 | [FEIT, data] |
| Autocapture-klikken op winkellinks sinds 03-12 19:30 | 0 | [FEIT, data] Een onafhankelijke meting ziet ook niets. |
| Lokale test | `retailer_click` met `retailer: jumbosports` en de juiste properties | [FEIT, test] |
| Conclusie | Bij 4 klikken in 4 dagen is 0 Jumbo-klikken te verwachten. Een meetfout is niet aangetoond. | [HYPOTHESE, sterk onderbouwd] |
| Open | Hoeveel klikken Daisycon voor programma 3672 registreerde | [VRAAG] Vergelijk in het Daisycon-dashboard. |

Opvallend en apart te volgen: sinds 2026-12-03 19:30 is er op de hele site geen winkelklik geweest (ook niet volgens autocapture), terwijl er wel stickpagina's en `offer_block_view`'s waren. [VRAAG] Gaat het om weinig verkeer, of is er sinds de deploys van 03-12 tot 05-12 iets aan de knoppen veranderd? De lokale test van 06-12 toont werkende knoppen.

### 4.5 De 45 klikken van 30 dagen, nader bekeken

| Controle | Uitkomst | Label |
|---|---|---|
| `retailer_click` tegen autocapture-klik op affiliate-URL | 45 = 45 | [FEIT, data] |
| Bezoekers en sessies | 28 en 28 | [FEIT, data] |
| Herhaalde klikken van één bezoeker op dezelfde winkel en hetzelfde product | Komt voor (bijv. 3× bol.com op 24-11); omdat autocapture even vaak telt, gaat het om echte herhaalde klikken | [FEIT, data] |
| In het bezoekerssegment van het filter | 45 van 45 | [FEIT, data] |
| Eigen tests van de eigenaar | Niet vast te stellen | [VRAAG] |

---

## 5. Datakwaliteit

| Onderwerp | Huidige situatie | Label |
|---|---|---|
| Eigen testverkeer | `?intern=aan` per apparaat; geen lijst van welke apparaten de vlag hebben | [RISICO] |
| Lokaal en previews | Uitgesloten door `isTrackedHost` | [FEIT, code + data] |
| Bots, technisch | Filter in de rapporten (`visitorFilter.ts`): tijdzone leeg of UTC, scherm 800×600, venster breder dan 1,5× het scherm. 180 van de 1010 paginaweergaven | [FEIT, data] |
| Buiten Europa | Tijdzone niet Europees: 301 paginaweergaven apart gezet | [FEIT, data] |
| `$raw_user_agent`-filter | Bestaat niet in dit project; doet niets | [FEIT] |
| AI-crawlers | 2 paginaweergaven met browser "Claude"; crawlers zonder JavaScript komen nooit in PostHog | [FEIT, data] |
| Desktop-Chrome zonder verwijzer | 369 id's / 429 weergaven; Linux 45 id's / 54 weergaven, allemaal direct | [HYPOTHESE] deels geautomatiseerd |
| GeoIP | Geen landen- of stadseigenschappen (`$geoip_*` ontbreekt) | [FEIT, data] |
| Dubbele events | Code: alleen bewuste paren (`quiz_start`/`advice_started`, `quiz_complete`/`advice_completed`, `versus_retailer_click`) en de `TrackedBlock`-overlap | [FEIT] |
| Ontbrekende properties | `linkType` ontbreekt bij 1 klik van 2026-10-07; `position`, `offerCount` pas sinds 2026-10-29; `quiz` pas sinds 2026-11-01 | [FEIT, data] |

**Noodzakelijke verbeteringen** (details in de backlog):

1. Zoekquery uit de URL-properties.
2. De twee kapotte filterregels in de rapportscripts opruimen.
3. Een vaste lijst van apparaten met `?intern=aan`.
4. De overlap van `catalog_block_click` met winkel- en filterklikken weghalen of in de KPI uitsluiten.
5. Een korte check op het desktop-Chrome-patroon voordat er conclusies uit bezoekersaantallen worden getrokken.

---

## 6. Privacy en security

| Bevinding | Label | Bewijs | Ernst |
|---|---|---|---|
| Zoektekst in `$current_url` (en daarmee in `$referrer` van de volgende pagina) op `/zoeken?q=…` | [FOUT] | 16 van 16 `$pageview` op `/zoeken`, plus `search_results`, `$autocapture`, `$web_vitals`, `retailer_click` vanaf die pagina. `before_send` maskeert alleen gedeelde adviezen. | Hoog: vrije tekst kan alles bevatten; strijdig met besluit 2026-11-24 |
| Autocapture staat aan en neemt linkadressen en klassen op | [FEIT] | `POSTHOG_INIT_OPTIONS.autocapture: true` | Laag: geen invoerwaarden; `ph-no-capture` op de schoenwijzer (vraag 7) en de lengte-rekenhulp |
| Lichaamslengte | Niet verstuurd | [FEIT, code] `answerKey` slaat `height_cm` over; rekenhulp stuurt alleen de sticklengte | n.v.t. |
| Gedeelde adviezen | Query gemaskeerd | [FEIT, code] `withoutSharedAnswers` | n.v.t. |
| Cookies of lokale opslag door PostHog | Geen | [FEIT, code] cookieless | n.v.t. |
| Eigen `localStorage` | Alleen `jhs-intern` na `?intern=aan` | [FEIT, code] | n.v.t. |
| Fingerprinting | Geen eigen code; de cookieloze hash van PostHog is de server-side methode van PostHog | [FEIT] | n.v.t. |
| Sleutels | Projectsleutel publiek (bedoeld); persoonlijke API-sleutel alleen als GitHub-secret | [FEIT] | [VRAAG] scope van de API-sleutel |
| IP-adres | Gaat via de proxy naar PostHog (`X-Forwarded-For`), nodig voor de cookieloze hash; PostHog slaat geen GeoIP op | [FEIT, code + data] | [VRAAG] Is "Discard client IP data" in het project aangezet? |

---

## 7. Voorbereiding vervolgopdrachten

| Vraag | Antwoord |
|---|---|
| Is `offer_block_view` genoeg voor vertoningen per winkel? | **Nee.** [FEIT] Alleen `placement`, `offerCount`, `pricedCount`, `inSizeCount`. Geen winkel-ID's, geen volgorde, geen prijzen, geen productslug. Kaarten (`OfferCardSummary`) hebben helemaal geen vertoning-event. |
| Is `retailer_click` genoeg voor een winkel-CTR? | **Deels.** [FEIT] Winkel, plek, positie en aantal winkels zijn er. Ontbrekend: productslug (alleen `productName`), getoonde totaalprijs, verzendkosten bekend ja/nee, "laagste totaalprijs"-badge, of de stick met de hand is gecontroleerd. Zonder vertoningen per winkel is een CTR alleen per blok te berekenen. |
| Zijn de events geschikt voor trechters? | **Binnen een sessie of dag wel.** Paginaweergave → `offer_block_view` → `retailer_click` werkt per sessie. Stickwijzer → advies → klik werkt (5 sessies in 30 dagen). Meerdaags of over apparaten heen: nee. |
| Welke data gebruikt het KPI-dashboard? | `src/kpi/data.ts`: `$pageview`, `retailer_click` (+ `placement`, `retailer`), `advice_started`, `advice_completed`, `COMPARE_EVENTS` (`offer_compare_click`, `product_card_click`, `catalog_filter`, `indoor_selection`, `versus_view`, `catalog_block_click`), `$pathname`, `$referring_domain`, `utm_source`, `$device_type`, `$session_id`, gefilterd met `LIVE_VISITORS`. Een "bezoek" = een sessie met een paginaweergave. |
| Welke analyticsdata gebruikt het SEO-kansenrapport? | `scripts/seo-opportunities.ts` → `src/seo/funnel.ts` `funnelQuery`: per bezoekers-id en dag de landingspagina, `$referring_domain` (Google), `utm_source` (leeg) en of er een `retailer_click` volgde, gefilterd met `LIVE_VISITORS`. [FEIT, code] De "organische trechter" leunt dus op het id per dag: een bezoeker die vandaag via Google landt en morgen klikt, telt niet als klikker. |
| Overige rapporten | `scripts/conversion-report.ts`: trechter stickwijzer, `retailer_click` met alle adviesvelden, `homepage_hero_cta_click`, `home_block_click`. `scripts/daily-metrics.ts`: `$pageview`, `advice_*`, `retailer_click`, `$geoip_country_code` (bestaat niet). `src/analytics-report/siteSections.ts`: `quiz_*`, `search`, `brand_*`, `versus_*`, `retailer_click`. |

---

## 8. Aangetoonde fouten

| # | Fout | Bewijs | Backlog |
|---|---|---|---|
| F1 | Zoektekst komt in PostHog via `$current_url` en `$referrer` | data, 16/16 | P0-1 |
| F2 | Middenklik op een winkelknop geeft geen `retailer_click` | lokale test | P0-2 |
| F3 | Landenoverzicht in de dagcijfers gebruikt een property die niet bestaat | data + code | P2-1 |
| F4 | Botfilter op `$raw_user_agent` doet niets | data + code | P2-1 |
| F5 | Winkel- en filterklikken tellen ook als `catalog_block_click` en dus twee keer in "vergelijkactie" | code + data (2× `winkel`) | P1-4 |

## 9. Onbewezen hypotheses

| # | Hypothese | Hoe te toetsen |
|---|---|---|
| H1 | Jumbo ontbreekt door te weinig verkeer | Over 2 tot 4 weken: Jumbo-klikken tegenover het aandeel Jumbo-knoppen; Daisycon-klikken |
| H2 | Een deel van het desktop-Chrome-verkeer is geautomatiseerd | Verdeling van tijdzone, schermgrootte, sessieduur en `$pageleave` van dit segment (handover §6) |
| H3 | Netwerken tellen meer klikken dan PostHog door middenklik, contextmenu en crawlers | Klikken per netwerk naast `retailer_click` per winkel en week |
| H4 | `compare_open`, `advice_compare_click`, `homepage_hero_cta_click` werken, maar hadden te weinig verkeer | Browsertest per event |
| H5 | De stilte in winkelklikken sinds 03-12 komt door weinig verkeer | Klikken per dag over de komende week, naast `offer_block_view` |

## 10. Bekende beperkingen

- Cookieloos: id per dag, geen terugkerende bezoekers, geen meerdaagse attributie.
- Geen GeoIP.
- Kleine aantallen: 45 winkelklikken in 30 dagen. Percentages per winkel of plek zijn statistisch zwak.
- De netwerkrapporten zijn de enige bron voor verkopen (CLAUDE.md); PostHog meet intentie.
- Contextmenu en lang drukken zijn niet te meten.

## 11. Gecontroleerde tests en resultaten

| Test | Opzet | Resultaat |
|---|---|---|
| T1 Jumbo-knop stickpagina | Productie-build lokaal, `/sticks/grays-jb10-composite`, mobiel. Winkelverzoeken geblokkeerd, `sa_event` afgevangen | `offer_block_view` (`compare_table`, 4, 4); linkerklik → `retailer_click` `jumbosports` positie 4; Ctrl-klik idem; middenklik geen event; nul verzoeken naar `ds1.nl` |
| T2 Autocapture tegen `retailer_click` | PostHog, 30 dagen | 45 = 45 |
| T3 Sessiecontinuïteit | PostHog, sessies met een klik | 28/28 met paginaweergave, gemiddeld 4,7 |
| T4 Duur bezoekers-id | PostHog, 30 dagen | 2 van 635 id's op meer dan één dag |
| T5 Zoektekst in URL | PostHog, 60 dagen, pad `/zoeken` | `?q=` in 100% van de events op die pagina |
| T6 Filtersegmenten | PostHog, 30 dagen | visitor 529, technical 180, outside 301 paginaweergaven; alle 45 klikken visitor |

De inhoud van zoekopdrachten is niet uitgelezen of in dit document opgenomen.

## 12. Bronbestanden

`src/instrumentation-client.ts`, `src/lib/analytics/{posthog,posthogClient,track,events,internal,productDestination,adviceContext,searchContext,shoeSegmentContext,versusContext}.ts`, `src/components/ui/RetailerLink.tsx`, `src/components/campaign/ShopPromoLink.tsx`, `src/components/offers/{OfferBlockView,OfferCardSummary,OfferRows,WhereToBuy,CompareLink,StickyCompareBar}.tsx`, `src/lib/retailers.ts`, `src/analytics-report/{hogql,visitorFilter,siteClicks,siteSections,conversion,sales}.ts`, `src/kpi/data.ts`, `scripts/{daily-metrics,conversion-report,seo-opportunities}.ts`, `next.config.ts`, `netlify.toml`, `docs/analytics.md`.
