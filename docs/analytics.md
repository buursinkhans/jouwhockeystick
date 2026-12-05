# Meten: events, eigen verkeer en rapporten

Hoe de site meet, wat een shop-klik uit de stickwijzer vastlegt, hoe je je eigen bezoeken uitsluit en wat er nog ontbreekt in het verkooprapport. Besluit en reden: [decision-log.md](decision-log.md), 2026-11-11.

## Huidige situatie

| Onderdeel | Waar | Wat |
|---|---|---|
| PostHog (EU, cookieloos) | `src/instrumentation-client.ts`, `src/lib/analytics/posthog.ts` | Alleen op het productiedomein. Geen cookies, geen lokale opslag, geen opnames, geen persoonsprofielen. Via ons eigen domein (`/p8k`). |
| Simple Analytics | `src/app/layout.tsx` | Pagina's en dezelfde funnel-events. |
| Funnel-events | `src/lib/analytics/events.ts`, `track.ts` | `trackEvent` stuurt elk event naar beide diensten. Sessie-id en tijdstip blijven in de browser. |
| `retailer_click` | `src/components/ui/RetailerLink.tsx` | Eén event per klik op een winkelknop: winkel, merk, stick, plek op de site (`placement`), linktype en, in "Waar te koop", de plek van de winkel in de lijst (`position`). |
| Plekken (`placement`) | `src/lib/retailers.ts` (`RetailerPlacement`), `src/analytics-report/sales.ts` (labels) | Sinds 2026-12-01: `compare_table` (de rijen van "Waar te koop" op de stickpagina, was `productpagina`) en `card_chips` (de knop naar een winkel op een stickkaart, die eerder de plek van de kaart droeg). `productpagina` blijft in het verkooprapport als "oude plek" voor kliks en verkopen van vóór 2026-12-01; de overige plekken zijn ongewijzigd. De klik op "Bekijk maten en prijzen" en op de balk onderaan de stickpagina op een telefoon (`sticky_bar`) is een `offer_compare_click`, geen winkelklik. Een plek voor de balk met kerngetallen (`trust_bar`) bestaat niet: daar staat geen winkellink. |
| `compare_page_click`, `compare_page_view` | `src/components/compare/TrackedCompareLink.tsx`, `CompareViewTracking.tsx` | Sinds 2026-12-01 (fase 2 van vergelijken). Een klik op een link naar `/prijsvergelijker` met de plek: `hero_strip` (de regel in de hero), `footer_strip` (de winkelrij in de footer), `how_we_compare` (de uitklapper "Hoe we vergelijken" bij "Waar te koop"), `facts_bar` ("partnerwinkels naast elkaar" in de balk met kerngetallen) en `methodiek`. Eén keer per bezoek aan de pagina `compare_page_view` met plek `vergelijken_page`. Alleen kliks naar die pagina worden gemeten; op de pagina staat geen winkellink. Geen persoonsgegevens, geen cookie. |
| `homepage_hero_cta_click` | `src/components/home/HeroCtaLink.tsx` | Sinds 2026-12-03. Een klik op een van de routes in de hero van de homepage: `cta_type` `field` (`/sticks`), `indoor` (`/zaalsticks`) of `stickwijzer` (`/stickwijzer`; de snelle link `/stickwijzer?snel` stond alleen op 2026-12-03 even in de hero), met `source` `homepage_hero`. De foto in de hero blijft `home_block_click` (block `hero`) en telt niet dubbel. Aandeel per route: klikkers van dit event gedeeld door bezoekers met `$pageview` op `/`, in dezelfde periode. Vergelijken met de oude hero kan met de paginaweergaven na `/` en met PostHog-autocapture: de oude hoofdknop had geen eigen event. |
| `catalog_filter` | `src/components/catalog/FilterTracking.tsx` | Sinds 2026-12-04. "Filters gebruikt" op `/sticks` en `/zaalsticks` (`page`): het filterformulier verstuurd (`source` `form`) of een merkknop aangeklikt (`merkknop`). Alleen de gekozen filterwaarden (`niveau`, `lengte` = sticklengte in inch, `budget`, `bow`, `brand`); geen lichaamslengte en geen persoonsgegevens. Een formulier met de klaargezette waarden telt mee met die waarden. Zonder JavaScript geen event. |
| `product_card_click` | `src/components/catalog/CardClickTracking.tsx` | Een klik op een stickkaart op `/zaalsticks` die de stickpagina opent: plek in de lijst (`position`), met de hand nagekeken of uit een feed (`checked`), op een gefilterde lijst of niet (`filtered`). Sinds 2026-12-04 telt de plek per lijst (de niveaukeuze of "Alle zaalsticks"). |
| `indoor_finder_start`, `indoor_selection` | vervallen | Tot 2026-12-04, de keuzehulp van drie vragen op `/zaalsticks`. In de KPI telt `indoor_selection` voor oudere dagen nog mee als vergelijkactie. |
| `knowledge_to_product_click` | `src/components/article/ArticleProductTracking.tsx` | Sinds 2026-12-05. Een link in een kennisartikel of blog naar een productpagina: `sourcePage`, `sourcePageType` (`kennis`, `blog`), `category` (thema op `/kennis`), `destinationPage`, `destinationType` (`lijst`, `product`, `merk`, `vergelijking`), `filterTypes`, `filterValues`, `componentType` (`tekstlink`, `productblok`). Links in de lengtetabel en de rekenhulp hebben een eigen event; een klik telt nooit dubbel. |
| `length_table_click` | idem | Sinds 2026-12-05. Een maatlink in de lengtetabel: `sourcePage`, `lengthInch` (sticklengte), `productCategory`, `destinationPage`. |
| `length_calculator_used`, `length_calculator_product_click` | `src/components/length/HeightAdvice.tsx` | Sinds 2026-12-05. De rekenhulp toonde een advies (een keer per geadviseerde maat) en de klik van daaruit naar de sticks: `sourcePage` (lengtetabel of `/zaalsticks`), `lengthInch`, `destinationPage`. De lichaamslengte gaat nergens heen. |
| `filtered_product_view` | `src/components/catalog/FilteredViewEvent.tsx` | Sinds 2026-12-05. Een gefilterde lijst getoond op `/sticks`, `/zaalsticks` of `/hockeyschoenen`: `productCategory`, `filterTypes`, `filterValues`, `resultCount` (0 = niets paste). |
| `shoe_brand_card_click`, `shoe_filter` | `src/components/shoes/ShoeBrandLinks.tsx` | Sinds 2026-12-04. `shoe_brand_card_click`: een klik op een merkkaart op `/hockeyschoenen` of op "Meer [merk]-schoenen" op een modelpagina (`merk` = merkslug). `shoe_filter`: een keuze in de schoenenkiezer, met `page` (`overzicht` of `merk`), `merk` op een merkpagina, `filter` (`wie`, `type`, `budget`, `kleur`, `merk`, of `wijzig` en `opnieuw`) en `value`. `retailer_click` op een schoen met een prijssegment krijgt `segment` (`instap`, `midden`, `top`) en `group` (`senior`, `junior`). Geen persoonsgegevens; vraag 7 van de schoenenwijzer blijft buiten analytics. |
| Conversie-rapport | `conversion-report.yml`, `src/analytics-report/conversion.ts` | Maandag 05:53 UTC: de trechter, afhaken per vraag en kliks per winkel, plek, stick en pagina, uit PostHog. Sinds 2026-11-24 ook het zoeken in de header, de merkpagina's en de reekspagina's (zie "Zoeken, merkpagina's en reekspagina's in het Conversie-rapport"). |
| Verkooprapport | `sales-report.yml`, `src/analytics-report/sales.ts` | Aantallen kliks en bestellingen per plek: bol.com en PassaHockey, en sinds 2026-11-03 HockeyCity. |

## Van kennisartikel naar winkel (2026-12-05)

De events hierboven zijn in PostHog zo te gebruiken. Cookieloos meten koppelt stappen alleen binnen dezelfde dag.

| Vraag | PostHog |
|---|---|
| Hoeveel bezoekers gaan vanuit artikelen naar producten? | Trend, unieke bezoekers, van `knowledge_to_product_click`, `length_table_click` en `length_calculator_product_click` samen. |
| Welke artikelen geven de meeste productinteresse? | Dezelfde trend, uitgesplitst op `sourcePage`. |
| Hoe vaak worden lengtetabel en rekenhulp gebruikt? | `length_table_click` en `length_calculator_used`, uitgesplitst op `lengthInch`. |
| Welke filters worden het meest gebruikt? | `filtered_product_view`, uitgesplitst op `filterTypes` en `filterValues`. |
| Welke artikelen leiden tot een winkelklik? | Trechter: `knowledge_to_product_click` (of een van de lengte-events) gevolgd door `retailer_click`, uitgesplitst op `sourcePage` van de eerste stap. |
| Welke filters leveren niets op? | `filtered_product_view` met filter `resultCount = 0`, uitgesplitst op `filterTypes` en `filterValues`. |

De KPI "Gebruik productvergelijker" is niet gewijzigd: de nieuwe events tellen daar niet apart in mee.

## Wat een klik uit de stickwijzer nu vastlegt (2026-11-11)

`retailer_click` krijgt, alleen binnen een stickadvies, vijf velden erbij. Buiten een advies (stickpagina, catalogus, vergelijken) ontbreken ze en blijft het event zoals het was.

| Veld | Waarde | Opmerking |
|---|---|---|
| `adviceRole` | `best_match`, `safe_choice`, `ambitious_choice`, `closest_option`, `other_size`, `other_brand`, `same_brand` | De sleutels van het systeem. `best_match` heet op de site "Onze keuze", op de route START "Beste start". |
| `adviceRank` | 1, 2, 3 | Plek van de stick in het advies zoals getoond. `position` blijft de plek van de winkel. |
| `adviceRoute` | `START`, `ONTWIKKEL`, `PRESTATIE` | De niveaucategorie van het advies. |
| `budgetBand` | `lt_75`, `75_125`, `125_175`, `175_250`, `gt_250`, `compare_first` | Het antwoord op de budgetvraag. |
| `replacementReason` | `first_stick`, `outgrown`, `damaged`, `next_step`, `new_season`, `other` | Alleen als de vraag is beantwoord. |

Dezelfde `route`, `budgetBand` en `replacementReason` staan ook op `quiz_complete` (stickwijzer), zodat je ze zonder koppeling kunt tellen. De stick zelf zit al in `productName` en `brand`.

Een gedeeld advies (`/stickwijzer/advies`) levert wel rol, plek en route, maar geen budget of reden: die antwoorden zijn niet van ons om te meten.

Voorbeeld van wat PostHog ontvangt:

```json
{
  "event": "retailer_click",
  "properties": {
    "retailer": "bolcom",
    "brand": "Merk",
    "productName": "Voorbeeldmodel",
    "placement": "stickwijzer",
    "linkType": "product",
    "position": 1,
    "offerCount": 3,
    "priceShown": true,
    "adviceRole": "best_match",
    "adviceRank": 1,
    "adviceRoute": "ONTWIKKEL",
    "budgetBand": "125_175",
    "replacementReason": "outgrown"
  }
}
```

Het conversie-rapport toont onder "Kliks naar de winkels" de tabel "Per plek in het stickadvies" (rol en plek), zodra een klik een rol heeft.

Niet toegevoegd: lengte, leeftijd, speelwensen en alles wat een vrije tekst of een persoon kan herkennen. Leeftijd en lengte zijn bewust niet nodig om te zien welke stick wordt aangeklikt.

## Zoeken, merkpagina's en reekspagina's in het Conversie-rapport (2026-11-24)

Drie nieuwe delen in het wekelijkse Conversie-rapport, elk met "deze week", "vorige week" en het verschil. De zoekopdrachten staan in `src/analytics-report/siteSections.ts` en worden ook gebruikt voor het tabblad Conversie van de Marketingstudio (`docs/marketing/dagbericht.md`).

| Deel | Events | Wat het laat zien |
|---|---|---|
| Zoeken in de header | `search`, `search_no_results`, `select_search_result`, `retailer_click` met `fromSearch`, `quiz_start` en `quiz_complete` met `source = search` | Zoekacties, bezoekers die zochten en die dag naar een winkel klikten, aandeel zonder resultaat, gekozen resultaat per type en per naam, winkelkliks via een zoekresultaat (aantal, aandeel en per stick), Stickwijzer-starts en -afrondingen vanuit zoeken |
| Merkpagina's | `brand_view`, `brand_stick_click` | Per merk: weergaven, kliks op een stick en de doorklik |
| Reekspagina's | `versus_view`, `versus_retailer_click` | Per reeks: weergaven, winkelkliks, klikratio, en de kliks per winkel |

- **Geen zoektekst:** wat een bezoeker typt wordt niet vastgelegd (besluit 2026-11-24). Het rapport kan dus niet laten zien wélke zoekopdrachten geen resultaat geven, alleen hoeveel. Het signaal "Veel zoekacties zonder resultaat" staat in de lijst met signalen vanaf 20 zoekacties en 30% zonder resultaat (`SITE_THRESHOLDS`).
- **Omzet via zoeken:** het rapport telt winkelkliks (`fromSearch`), geen bestellingen. De netwerken geven aantallen per sub-ID (de plek, hier `productpagina`), niet per bron. Bestellingen via zoeken zijn dus niet los te zien; zie "Van klik naar omzet".
- **Ontbrekende data:** kan PostHog een van de drie delen niet beantwoorden, dan staat er "PostHog kon dit deze week niet beantwoorden" en gaat de rest van het rapport door.

## Welke bezoeken tellen (botfilter, 2026-11-27)

Alle rapporten (dagcijfers, Conversie-rapport, SEO-kansenrapport) gebruiken één filter: `LIVE_VISITORS` in `src/analytics-report/hogql.ts`. Alleen de live site telt, en alleen events die geen van deze kenmerken hebben:

| Groep | Kenmerk | In de cijfers |
|---|---|---|
| `technical` | geen of UTC-tijdzone, scherm van 800 × 600, of een venster meer dan 1,5 keer zo breed als het scherm | nee |
| `outside` | tijdzone buiten Europa | nee, apart te tellen |
| `visitor` | al het overige | ja |

De groepen staan in `src/analytics-report/visitorFilter.ts`. Het oude filter keek naar `$raw_user_agent`, een eigenschap die de site niet meestuurt: het filterde niets.

- **Gemeten, 12 tot en met 25 november:** 101 sessies technisch, 39 buiten Europa, 81 bezoek. De eerste twee groepen hadden geen enkele winkelklik.
- **Beperking:** sterke aanwijzing, geen bewijs. Een echte bezoeker buiten Europa valt weg; een bot die op een Europese telefoon lijkt blijft staan.
- **Trend:** de dagcijfers lezen de hele reeks elke keer opnieuw, dus de 35 dagen zijn onderling vergelijkbaar. Cijfers in rapporten van vóór deze datum zijn hoger en niet met nieuwe te vergelijken.
- De tracking op de site is niet veranderd.
- Controleer de kenmerken elk kwartaal.

## Eigen verkeer uitsluiten

Open de site eenmaal op elk eigen apparaat met `?intern=aan`, bijvoorbeeld `https://jouwhockeystick.nl/?intern=aan`. Vanaf dan stuurt die browser geen PostHog-metingen en geen funnel-events meer. `?intern=uit` zet het weer terug. Code: `src/lib/analytics/internal.ts`.

- **Hoe:** één sleutel (`jhs-intern`) in de lokale opslag van die browser. Bezoekers zonder de parameter worden niet geraakt; voor hen leest de site alleen die sleutel en doet niets.
- **Waarom niet op IP of via PostHog:** PostHog draait cookieloos en zonder bezoeker-id, dus er is niets om op te filteren, en een IP-filter vraagt een vast adres.
- **Wat het niet dekt:** de paginatelling van Simple Analytics (alleen de funnel-events van de site worden onderdrukt), en een nieuwe browser, een privévenster of gewist browsergeheugen. Open dan de link opnieuw.
- **Iedereen kan het zelf aanzetten.** Dat is geen risico: het sluit alleen de eigen bezoeken van die persoon uit.

### Gevolgen voor cookiebeleid, privacyverklaring en toestemming (niet aangepast)

- **Opslag in de browser:** de privacyverklaring zegt over PostHog "zonder lokale opslag in je browser". Dit is een aparte sleutel, die alleen ontstaat als iemand zelf `?intern=aan` opent. Een voorkeur om niet gemeten te worden wordt meestal gezien als functionele opslag waar geen toestemming voor nodig is, maar dat is een juridische afweging van de eigenaar.
- **Geen toestemmingsbanner nodig** voor gewone bezoekers: voor hen verandert niets.
- **Voorstel voor de privacyverklaring** (alleen na akkoord, niet doorgevoerd): "Wie niet gemeten wil worden, kan dat zelf aanzetten met de link jouwhockeystick.nl/?intern=aan; dat bewaart één instelling in je eigen browser."
- De nieuwe eventvelden (budgetband en reden voor een nieuwe stick) vallen onder wat de verklaring al noemt: "welke antwoorden vaak worden gekozen en op welke winkellinks wordt geklikt", anoniem en zonder koppeling aan een persoon.

## Verkooprapport: wat het toont en wat nog ontbreekt

Het verkooprapport (`sales-report.yml`, maandag 05:41 UTC, issue met label `verkoop`) telt alleen aantallen, nooit bedragen: de repository is openbaar. Sinds 2026-11-11 staan er vijf winkels in, sinds 2026-12-01 zes (Decathlon).

| Winkel | Bron | Sleutel in de link | Kliks | Verkopen |
|---|---|---|---|---|
| bol.com | Affiliate Reporting API | `subid` (de plek) en `name` (de stick) | per plek en per stick | per plek en per stick |
| PassaHockey, HockeyCity | TradeTracker, referentierapport | referentie (de plek) | per plek | per plek |
| Plutosport | Awin, publisher-API | `clickref` (de plek) | alleen in totaal (rapport per adverteerder) | per plek (transacties) |
| Daka | Daisycon, transactie-export (URL met vast token) | `ws` (de plek, het sub-ID) | niet in de export, zie PostHog | per plek |
| Decathlon | Odyssey Partnerships, Data API (`per-content`, bearer-token), sinds 2026-12-01; zie "Odyssey (Decathlon)" hieronder | `utm_content` (de plek) | niet uit Odyssey, zie PostHog | per plek, voorlopig |
| Jumbo Sports | Daisycon, dezelfde transactie-export als Daka, gefilterd op programma 3672 (besluit 2026-12-01) | `ws` (de plek, het sub-ID) | niet in de export, zie PostHog | per plek |

**Eerste echte run (2026-11-11, week 4 t/m 10 november):** bol.com, PassaHockey en HockeyCity werken (bol.com 11 kliks en 1 bestelling, PassaHockey 127 kliks en 2 verkopen). Plutosport: de Awin-token werkt, maar het rapport per adverteerder had geen rij voor adverteerder 8342, waarschijnlijk omdat er geen klik was (het conversie-rapport van PostHog toont ook geen Plutosport-klik). Daka: nog niet opgehaald.

- **Plutosport:** de verkopen komen uit `GET /publishers/{id}/transactions/` (zonder afgewezen en verwijderde transacties), de kliks uit `GET /publishers/{id}/reports/advertiser` (regio NL). Awin geeft geen kliks per `clickref`, dus per plek staat daar een streepje.
- **Daka:** `GET /publishers/{id}/statistics/subid`, gefilterd op programma 7290 en media 441384. Verkopen zijn open plus goedgekeurde transacties.
- **Elke bron valt apart uit.** Ontbreekt een sleutel, dan staat er "kon niet worden opgehaald" met de reden, nooit een nul.

**GitHub-secrets die het rapport leest** (de waarden komen nooit in code, logs of het issue):

| Secret | Voor | Status |
|---|---|---|
| `BOL_AFFILIATE_CLIENT_ID`, `BOL_AFFILIATE_CLIENT_SECRET` | bol.com | **Ontbreekt in de repo:** de lijst met secrets heeft `BOL_CLIENT_ID`, `BOL_CLIENT_SECRET` en `BOL_CLIENT_ID_RAPPORT`, maar niet deze namen. Daarom stond bol.com in het rapport van 9 november als "sleutels ontbreken". |
| `TRADETRACKER_CUSTOMER_ID`, `TRADETRACKER_PASSPHRASE` | PassaHockey, HockeyCity | Staat er |
| `AWIN_API_TOKEN` | Plutosport | Nieuw |
| `BOL_AFFILIATE_CLIENT_ID`, `BOL_AFFILIATE_CLIENT_SECRET`, `AWIN_API_TOKEN` | bol.com, Plutosport | Staan er sinds 2026-11-11 |
| `DAISYCON_EXPORT_URL` | Daka en Jumbo Sports (zelfde export; die moet alle programma's van de publisher bevatten) | Staat er sinds 2026-11-11 (de export-URL met token en gebruikersnaam, zonder datums) |
| `ODYSSEY_API_TOKEN` | Decathlon | Staat er sinds 2026-12-01 (bearer-token van de Data API van Odyssey Partnerships) |

**Hoe de eigenaar de nieuwe sleutels maakt**
- **Awin:** ui.awin.com/awin-api (of "API Credentials" in het gebruikersmenu), wachtwoord invullen, "Show my API token". Het token hoort bij de eigen gebruiker en vraagt beheerrechten op het uitgeversaccount. De documentatie noemt geen verlooptijd. Zet het als `AWIN_API_TOKEN`.
- **Daisycon:** de export-URL, zie "Daisycon (Daka)" hieronder. Het token maak je in de Swagger-pagina van Daisycon (`docs-common.daisycon.com`: `/authenticate`, daarna `/export/token`) en blijft geldig tot alle export-tokens worden ingetrokken.

**Beperkingen en risico's (eerlijk)**
- **Daisycon-export:** het formaat is niet gedocumenteerd en de export was bij de eerste controle een lege lijst (`[]`, nog geen transacties), dus de veldnamen zijn nog niet gezien. De code leest de twee vormen van de Daisycon-API (`sub_id` en `status` op de transactie, of `parts[].subid` en `parts[].status`). Komt een verkoop onder "Overig (andere of oude link)", dan heet het veld anders en pas ik de parser aan.
- **Awin-velden:** de documentatie noemt `clickRef` en `clickRefs` als voorwaardelijke velden zonder de rest van het antwoord te beschrijven. De code leest beide vormen. Staan alle verkopen na de eerste run onder "Overig (andere of oude link)", dan heet het veld anders en pas ik de parser aan. Het token gaat in de `Authorization`-header; staat er toch HTTP 401, dan verwacht Awin het als queryparameter.
- **Klikken van de netwerken zijn hoger dan die van PostHog.** In de eerste run telde PassaHockey 127 kliks (waarvan 71 op "Catalogus") en bol.com 11, terwijl PostHog in de week van 2 tot 8 november 5 en 1 klik op die winkels telde. De weken verschillen een paar dagen, maar dit verschil is te groot daarvoor. Waarschijnlijk volgen bots en crawlers de links (PostHog filtert bots eruit en mist adblock-gebruikers; de waarheid zit er waarschijnlijk tussenin). **Gebruik de verkopen van de netwerken, en reken de conversie (verkopen gedeeld door kliks) met de kliks van PostHog.** Met de kliks van het netwerk lijkt de conversie veel te laag.
- **Cijfers uit de netwerken** komen per dag of per week en kunnen later nog veranderen (open naar goedgekeurd of afgewezen). Een week zegt weinig bij 1 of 2 verkopen per week: kijk naar een reeks weken.
- **Nog niet gebouwd:** Jumbo Sports (Daisycon, aangevraagd) staat niet in het rapport.

### Daisycon (Daka): wat Daisycon zelf zegt

Bron: de hulppagina's van Daisycon voor uitgevers ("API Authentication with OAuth", "oAuth over CLI for server-to-server authentication", "Daisycon Exports for publishers") en de OpenAPI-specificatie op docs-publisher.daisycon.com.

- **De API werkt alleen met OAuth 2.1 met PKCE.** Een toegangstoken verloopt na 30 minuten. Een refresh-token **kan maar één keer worden gebruikt**, geldt 30 dagen, en elke vernieuwing geeft een nieuw refresh-token dat je moet bewaren.
- **Gevolg:** de code in `scripts/sales-report.ts` (één vast refresh-token in een secret) werkt maar één keer. Een workflow kan zelf geen nieuw secret opslaan zonder een tweede, zeer krachtig token met schrijfrechten op de secrets, en de repo is openbaar, dus het token kan niet in de repo staan. Die route is daarom niet geschikt voor een wekelijks rapport.
- **Betere route: een export-URL met een vast token.** Daisycon biedt URL-exports (`export.daisycon.com/publishers/{id}/transactions/json?token=...&username=...&start_date=...&end_date=...`) zonder OAuth. Het token blijft geldig tot je alle export-tokens ongeldig maakt. De export geeft **verkopen per sub-ID** (transacties), geen kliks; voor kliks gebruiken we PostHog (zie hierboven). De velden van de export zijn niet gedocumenteerd, dus de eerste keer is een voorbeeld van de veldnamen nodig voordat de code ze leest.
- **Gebouwd (2026-11-12):** het rapport leest de export-URL uit het secret `DAISYCON_EXPORT_URL` (naar het voorbeeld van `AWIN_PLUTOSPORT_FEED_URL`) en voegt zelf de datums toe. De URL komt nooit in een melding. Kliks staan niet in de export: in het rapport staat "kliks onbekend (zie PostHog)", en de kliks van Daka zie je in het conversie-rapport.

### Odyssey (Decathlon)

Sinds 2026-12-01 (besluit eigenaar) staat Decathlon in het verkooprapport en in de versleutelde dagcijfers (tabblad Verkoop en KPI, Omzet). **Alleen het aantal verkopen**: geen orderwaarde en geen commissie, ook niet versleuteld.

- **Bron:** de Data API van Odyssey Partnerships (`partnerships.odysseyattribution.co/data-api/`, documentatie op partnerships-docs.odysseyattribution.co, gelezen 2026-12-01). Het rapport gebruikt `GET /publishers/{publisher}/advertisers/{advertiser}/per-content` met `from` en `to` als dd-mm-yyyy. Dat antwoord is een object per `utm_content`-label, met onder meer `conversions` en `returned_transactions`. Een datumfilter is er (`from`, `to`); paginering noemt de documentatie niet.
- **Token:** `ODYSSEY_API_TOKEN` (GitHub-secret), als `Authorization: Bearer` in de header, nooit in de URL. Een fout noemt alleen de HTTP-status.
- **Rekeningnummers:** publisher-ID **2715** (aanname: het campagnenummer in onze links), adverteerder via `GET /publishers/2715/contracts`, gezocht op contract 1318, decathlon.nl of de naam "Decathlon NL".
- **Wat telt:** per plek `conversions` min `returned_transactions`. Krijgen we toch losse transacties met een status, dan tellen open (`pending`, `open`) en goedgekeurde (`approved`, `accepted`), en afgewezen, geannuleerde, verwijderde en onbekende niet. **Voorlopig**: de stand kan nog veranderen.
- **Kliks:** niet uit Odyssey (de API heeft `/clicks`, maar we houden de kliks bij PostHog, zoals bij Daka). In het rapport: "kliks onbekend (zie PostHog)".

**Onzeker, te controleren na de eerste echte run**
- Of 2715 echt het publisher-ID is. Geeft Odyssey HTTP 403 of 404, kijk dan in het portaal (adres van het dashboard of de accountinstellingen) welk nummer het account heeft, en pas `ODYSSEY_ACCOUNT.publisherId` in `partnerApi.ts` aan.
- Of het contractenoverzicht het adverteerder-ID geeft. Staat er "contract 1318 niet gevonden bij Odyssey", dan heeft het antwoord een andere vorm; het adverteerder-ID kan dan als vast nummer in `ODYSSEY_ACCOUNT`.
- Of `conversions` afgewezen verkopen al weglaat. De documentatie definieert het veld niet. Vergelijk het aantal per plek met het portaal.

## Van klik naar omzet: voorstel voor latere analyse (niet gebouwd)

Het enige wat elke winkel en PostHog delen is de **plek** (`placement`): in het netwerk is dat het sub-ID, de `clickref` of de referentie, in PostHog is het `retailer_click.placement`. Daarom kan het rapport nu antwoorden op "welke plek levert verkopen". De vervolgvragen vragen meer dan dat:

1. **Welke retailers converteren het best?** Kan nu al, per winkel: verkopen gedeeld door kliks per week (bol.com, PassaHockey, HockeyCity en Daka; bij Plutosport met de totale kliks). Tel pas conclusies als er over enkele weken genoeg verkopen zijn, en vergelijk de kliks van het netwerk met `retailer_click` in PostHog: een verschil is meetverlies (adblockers).
2. **Welke content levert omzet?** Het netwerk kent de pagina niet. Voorstel in twee stappen:
   - Stap A, zonder wijziging aan links: in PostHog per bezoeker-dag het pad van pagina naar winkelklik tellen (zoals de bestaande trechter), dus kliks per instappagina. Gecombineerd met de conversie per winkel uit dit rapport geeft dat een **schatting** van verkopen per pagina, die we ook zo moeten noemen.
   - Stap B, met akkoord van de eigenaar: de pagina in het sub-ID meegeven, bijvoorbeeld `productpagina.<artikel>`. Dat wijzigt de partnerlinks en de plaatsnamen in het rapport (`PLACEMENT_LABELS`).
3. **Welke adviesroutes en welke stickadviezen presteren?** De route, de rol (`best_match`, `safe_choice`, ...) en de plek in het advies zitten sinds PR #218 in `retailer_click`, maar niet in de links. Twee winkels hebben daar al een kanaal voor zonder het hoofd-sub-ID te wijzigen: Awin `clickRef2` tot en met `clickRef6`, en Daisycon `subid_2` en `subid_3` (de statistieken-API kan erop filteren). Bij bol.com staat de stick al in `name`. TradeTracker heeft alleen de referentie.
   Voorstel: eerst de rol en plek in `clickRef2` en `subid_2` zetten voor Plutosport en Daka, en pas als dat werkt overwegen hetzelfde bij bol.com en TradeTracker te doen via het sub-ID zelf.
4. **Wat we niet kunnen:** een klik niet koppelen aan één bestelling per persoon (geen cookies, de netwerken geven aantallen per sub-ID) en geen bedragen in de openbare repo. Voor omzet per route is dus een privé-weergave nodig (bijvoorbeeld de eigen netwerk-dashboards), of een rapport dat alleen verhoudingen toont.

## Risico's en afhankelijkheden

- Een nieuw veld op `retailer_click` verandert een bestaand event; alle velden zijn optioneel, en de bestaande rapporten lezen alleen de oude velden.
- Het rapport en de tabel "Per plek in het stickadvies" tonen pas iets na de eerste klikken na de livegang; oudere klikken hebben geen rol.
- `?intern=aan` werkt per browser en per apparaat. Zonder opnieuw te openen na het wissen van browserdata telt een bezoek weer mee.
