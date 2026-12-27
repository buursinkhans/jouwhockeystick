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
| `catalog_filter` | `src/components/catalog/FilterTracking.tsx` | Sinds 2026-12-04. "Filters gebruikt" op `/sticks` en `/zaalsticks` (`page`): het filterformulier verstuurd (`source` `form`) of een merkknop aangeklikt (`merkknop`). Alleen de gekozen filterwaarden (`niveau`, `lengte` = sticklengte in inch, `budget`, `bow`, `brand`); geen lichaamslengte en geen persoonsgegevens. Een formulier met de klaargezette waarden telt mee met die waarden. Zonder JavaScript geen event. Sinds opdracht 04 (2026-12-06) bij `source: form` ook `changed`: de veldnamen die de bezoeker veranderde, leeg als het formulier is verstuurd met de waarden waarmee het openging; zonder `changed` (oudere events) is het onbekend. |
| `product_card_click` | `src/components/catalog/CardClickTracking.tsx`, `src/lib/analytics/cardClick.ts` | Een klik op een kaart of adviesproduct die de eigen pagina opent: de ene meting voor actieve productinteresse. `page` is de lijst: `zaalsticks`, `sticks`, `hockeyschoenen` (overzicht, merkpagina's, prijsladders), `zoeken` (sticks en schoenen elk een eigen lijst), `stickwijzer` en `schoenwijzer` (de klik naar de productpagina vanuit het advies). `position`, `checked`, `filtered`. Sinds opdracht 04 (2026-12-06) ook `productSlug`, `productType` (`stick` of `schoen`), `brand` en in een advies `adviceRole`; oudere klikken hebben die niet en bestonden alleen op `/zaalsticks`. Merkpagina's onder `/merken` houden `brand_stick_click`. Een getoond adviesproduct (`advice_product_viewed`) is geen interesse. |
| `indoor_finder_start`, `indoor_selection` | vervallen | Tot 2026-12-04, de keuzehulp van drie vragen op `/zaalsticks`. In de KPI telt `indoor_selection` voor oudere dagen nog mee als vergelijkactie. |
| `knowledge_to_product_click` | `src/components/article/ArticleProductTracking.tsx` | Sinds 2026-12-05. Een link in een kennisartikel of blog naar een productpagina: `sourcePage`, `sourcePageType` (`kennis`, `blog`), `category` (thema op `/kennis`), `destinationPage`, `destinationType` (`lijst`, `product`, `merk`, `vergelijking`), `filterTypes`, `filterValues`, `componentType` (`tekstlink`, `productblok`). Links in de lengtetabel en de rekenhulp hebben een eigen event; een klik telt nooit dubbel. |
| `length_table_click` | idem | Sinds 2026-12-05. Een maatlink in de lengtetabel: `sourcePage`, `lengthInch` (sticklengte), `productCategory`, `destinationPage`. |
| `length_calculator_used`, `length_calculator_product_click` | `src/components/length/HeightAdvice.tsx` | Sinds 2026-12-05. De rekenhulp toonde een advies (een keer per geadviseerde maat) en de klik van daaruit naar de sticks: `sourcePage` (lengtetabel of `/zaalsticks`), `lengthInch`, `destinationPage`. De lichaamslengte gaat nergens heen. |
| `size_card_share` | `src/components/length/SizeCardShare.tsx` | Sinds 2026-12-24. De deelbare maatkaart onder het rekenhulp-advies is gedeeld (`method: share`, het deelmenu van het toestel) of opgeslagen (`method: download`): `sourcePage`, `lengthInch`, `method`. Een gesloten deelmenu telt niet. De afbeelding wordt in de browser getekend en bevat de lengtegroep en de maat, nooit de ingevulde lengte of een naam; die gaan nergens heen. |
| `filtered_product_view` | `src/components/catalog/FilteredViewEvent.tsx` | Sinds 2026-12-05. Een gefilterde lijst getoond op `/sticks`, `/zaalsticks` of `/hockeyschoenen`: `productCategory`, `filterTypes`, `filterValues`, `resultCount` (0 = niets paste). |
| `shoe_brand_card_click`, `shoe_filter` | `src/components/shoes/ShoeBrandLinks.tsx` | Sinds 2026-12-04. `shoe_brand_card_click`: een klik op een merkkaart op `/hockeyschoenen` of op "Meer [merk]-schoenen" op een modelpagina (`merk` = merkslug). `shoe_filter`: een keuze in de schoenenkiezer, met `page` (`overzicht` of `merk`), `merk` op een merkpagina, `filter` (`wie`, `type`, `budget`, `kleur`, `merk`, of `wijzig` en `opnieuw`) en `value`. `retailer_click` op een schoen met een prijssegment krijgt `segment` (`instap`, `midden`, `top`) en `group` (`senior`, `junior`). Geen persoonsgegevens; vraag 7 van de schoenenwijzer blijft buiten analytics. |
| Conversie-rapport | `conversion-report.yml`, `src/analytics-report/conversion.ts` | Maandag 05:53 UTC: de trechter, afhaken per vraag en kliks per winkel, plek, stick en pagina, uit PostHog. Sinds 2026-11-24 ook het zoeken in de header, de merkpagina's en de reekspagina's (zie "Zoeken, merkpagina's en reekspagina's in het Conversie-rapport"). |
| Verkooprapport | `sales-report.yml`, `src/analytics-report/sales.ts` | Aantallen kliks en bestellingen per plek: bol.com en PassaHockey, en sinds 2026-11-03 HockeyCity. Daarna kwamen Plutosport, Daka, Decathlon en Jumbo Sports erbij (zie de tabel hieronder). |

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

De groepen staan in `src/analytics-report/visitorFilter.ts`. Het oude filter keek naar `$raw_user_agent`. De SDK stuurt die wel mee, maar PostHog haalt hem bij het verwerken weg, dus hij kwam nooit binnen en het filterde niets. Sinds 2026-12-06 leest de bot-test de browsernaam; zie "Verkeersgroepen" onderaan.

- **Gemeten, 12 tot en met 25 november:** 101 sessies technisch, 39 buiten Europa, 81 bezoek. De eerste twee groepen hadden geen enkele winkelklik.
- **Beperking:** sterke aanwijzing, geen bewijs. Een echte bezoeker buiten Europa valt weg; een bot die op een Europese telefoon lijkt blijft staan.
- **Trend:** de dagcijfers lezen de hele reeks elke keer opnieuw, dus de 35 dagen zijn onderling vergelijkbaar. Cijfers in rapporten van vóór deze datum zijn hoger en niet met nieuwe te vergelijken.
- De tracking op de site is niet veranderd.
- Controleer de kenmerken elk kwartaal.

## Betrokken sessies en het filter in PostHog zelf (2026-12-26)

- **Filter in PostHog:** onder "Filter out internal and test users" staat naast de host en de testgroep een derde regel: `$timezone` komt overeen met `^(Europe/|Arctic/Longyearbyen|Asia/(Famagusta|Nicosia)|Atlantic/(Azores|Canary|Faroe|Madeira|Reykjavik))`. Met de schakelaar "Filter test accounts" aan toont Web analytics ongeveer wat de rapporten tellen; uit toont alles. Het is de tijdzoneregel van `visitorFilter.ts`, niet de regels voor schermformaat en AI-assistenten. Wijzigt `EXTRA_EUROPEAN_ZONES`, pas dan ook deze instelling aan.
- **GRO-02 Betrokken sessies:** een relevante sessie met minstens 2 paginaweergaven, een bewuste actie (`ENGAGEMENT_ACTION_EVENTS` in `src/kpi/definitions.ts`) of minstens 10 seconden met 25% gescrold. Autocapture en automatische weergave-events tellen niet. Per eerste pagina ook de organische en de organisch betrokken sessies, in de Marketingstudio onder KPI, Traffic. Gevalideerd op 2026-12-26 (definitie v1): bij een gewijzigde definitie is een nieuwe controle nodig.
- **Waarom het ingebouwde botfilter niets doet:** in cookieloze modus zijn user agent en IP weg voordat PostHog ze kan beoordelen.

## Klant-, SEO- en managementinzicht (opdracht 04, 2026-12-06)

Definities en queries voor het Intelligence Center staan in `src/kpi/registry.ts` (KPI-register), `src/kpi/definitions.ts` en `src/kpi/intelligence.ts` (kanalen, zeven funnels, elf analyses) en zijn uitgeschreven in `docs/audits/posthog-2027-phase04-handover.md`. Kort:

- **Wijzers:** `quiz_start` en `quiz_complete` (met `quiz` = `stick` of `schoen`) zijn canoniek. `advice_started`, `advice_completed` en `advice_product_viewed` zijn dezelfde stickbezoeken en worden nooit bij `quiz_*` opgeteld.
- **Productinteresse** is een klik naar de productpagina (`product_card_click`, `brand_stick_click`); een getoond product is dat niet.
- **Verkeersbron** van een sessie: de eerste paginaweergave (utm_source, anders de verwijzer): Google, Bing, overige zoekmachines, social, AI-referral, AI-agent (groep `ai_agent`), campagne, onbekend of direct.
- **Geld:** winkelomzet, affiliatecommissie en eigen omzet (geen) zijn drie verschillende zaken, en PostHog meet commerciële intentie, geen aankoop.

## Marketingstudio: Management Overview, affiliatestatussen en weekanalyses (opdracht 05, 2026-12-07)

Geen nieuwe meting op de site: er zijn geen nieuwe events. Wat er bijkwam, draait in de workflows en de Studio, versleuteld en zonder nieuwe Netlify-build. Volledige beschrijving: `docs/audits/posthog-2027-phase05-results.md` en `-handover.md`.

- **Eén register:** `src/kpi/registry.ts` is de bron van de KPI-definities; `social/studio/kpi-registry.js` wordt eruit gegenereerd (`npm run studio:registry`) en een test faalt bij afwijking. De Studio houdt alleen zijn rekenregels.
- **Validatiepoort:** alleen een gevalideerde of eerder geaccepteerde bron toont een getal (`gevalideerd`, `bestaand`). `niet_gevalideerd` en `uitgevoerd` (gedraaid, inhoud niet gecontroleerd) tonen **geen getal**, ook niet in verdieping, trend, targets, SEO-kanslabels of financiële tabellen; wat is berekend staat alleen in de afgescheiden technische validatieweergave, die geen managementcijfers bevat. Een status geldt voor één definitieversie: verandert die, dan is de KPI vanzelf weer niet gevalideerd. Een status verandert alleen in een gecontroleerde commit. Een handmatige workflow (*Querycontrole*) draait de queries één keer en logt alleen aantallen rijen.
- **Acht hoofd-KPI's:** Google-vertoningen, Google-klikken, relevante sessies, organische sessies, winkelklikken, commerciële sessieconversie, goedgekeurde affiliateverkopen en -commissies. Perioden: 14, 30 en 90 dagen, maand, kwartaal en jaar, uit de echte dagen, zonder extrapolatie; het verschil is altijd met een stuk van gelijke lengte.
- **Organische sessies:** sessies waarvan de eerste paginaweergave uit een zoekmachine kwam (Google, Bing, overige), eigen query in een eigen deel `kpi.organisch`. Een UTM-bron van Google of Bing is een gemarkeerde campagne en telt niet mee.
- **Transactieregister** (`src/affiliate/`): één rij per transactieregel met sleutel `netwerk:programma:id` (bol.com: bestelregel, Daisycon: deel); een **verkoop is een bestelling** en een bestelling kan uit meer regels bestaan; statussen in afwachting, goedgekeurd, afgekeurd, onbekend; uitbetaald apart (bol.com "goedgekeurd voor uitbetaling" is *betaalproces gestart*, niet uitbetaald); negatieve correcties tellen niet als verkoop; de oorspronkelijke netwerkstatus blijft bewaard. Een transactie wordt in de maand van haar registratie gerapporteerd, met de status van vandaag. Awin, TradeTracker, Daisycon en bol.com (orderrapport) leveren een status; Odyssey (Decathlon) alleen totalen en blijft onbekend. Gedeeltelijke netwerkdekking wordt altijd getoond.
- **Maandsnapshots:** op de 4e van de volgende maand de oorspronkelijke stand, daarnaast de actuele stand, het verschil en de correcties; kwartaal en jaar uit opgetelde tellers en noemers.
- **Weekanalyses:** funnels (F1 tot F7), klantanalyses (Q01 tot Q11), winkelanalyses (C01 tot C09) en groeikansen per pagina, versleuteld, elke maandag en met de hand.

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

Het verkooprapport (`sales-report.yml`, maandag 05:41 UTC, issue met label `verkoop`) telt alleen aantallen, nooit bedragen: de repository is openbaar. Sinds 2026-11-11 staan er vijf winkels in, sinds 2026-12-01 zeven (Decathlon en Jumbo Sports).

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

1. **Welke retailers converteren het best?** Kan nu al, per winkel: verkopen gedeeld door kliks per week (bol.com, PassaHockey, HockeyCity en Daka; bij Plutosport met de totale kliks; bij Decathlon en Jumbo Sports met de winkelklikken uit PostHog). Tel pas conclusies als er over enkele weken genoeg verkopen zijn, en vergelijk de kliks van het netwerk met `retailer_click` in PostHog: een verschil is meetverlies (adblockers).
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

## Winkelklik, herkomst en meetdefinities (2026-12-06, opdracht 02 van de PostHog-audit)

Uitgangspunt en bewijs: `docs/audits/posthog-2027-baseline.md` (audit-commit `bda5e6f`). Wat er is gebouwd en getest: `docs/audits/posthog-2027-phase02-results.md`.

### `retailer_click`: wat er bij kwam

Het bestaande event en al zijn velden blijven. Nieuw, allemaal optioneel (voor 2026-12-06 ontbreken ze):

| Veld | Waarden | Betekenis |
|---|---|---|
| `network` | `bol_partner`, `tradetracker`, `awin`, `daisycon`, `odyssey` | Het netwerk achter de winkel (vast per winkel) |
| `page` | `home`, `sticks`, `zaalsticks`, `stickpagina`, `stickwijzer`, `vergelijk`, `versus`, `merk`, `kennis`, `blog`, `hockeyschoenen`, `schoenpagina`, `schoenmerk`, `schoenwijzer`, `zoeken`, `blackfriday`, `overig` | Soort pagina, uit het adres; `src/lib/analytics/shopPage.ts` |
| `clickType` | `pointer`, `keyboard`, `aux` | Linkerklik of tik (ook Ctrl/Cmd), Enter op de link, middelste muisknop |
| `productSlug`, `productType` | slug; `stick`, `schoen`, `actie` | Het product achter de klik; een actiepagina van een winkel heeft geen slug |
| `checked` | `true`, `false` | Met de hand nagekeken (true) of uit een winkelfeed (false) |
| `priceEur` | getal | De prijs die de bezoeker bij deze winkel zag |
| `shippingKnown` | `true`, `false` | `false`: het getoonde bedrag is de prijs zonder verzendkosten |
| `shippingEur` | getal | Alleen als de verzendkosten bekend zijn; gratis is 0, onbekend ontbreekt |
| `totalShownEur` | getal | Het bedrag dat de bezoeker zag: prijs plus verzending, of alleen de prijs als `shippingKnown` false is |
| `isStrictlyLowest` | `true`, `false`, ontbreekt | `true`: aantoonbaar de strikt laagste totaalprijs. `false`: aantoonbaar niet de laagste. Ontbreekt: onbekend |
| `lowestTied` | `true` | Alleen samen met `isStrictlyLowest: false`: een andere winkel heeft precies dezelfde laagste totaalprijs |
| `isLowestShown` | `true`, `false`, ontbreekt | Het getoonde bedrag was het laagste (of gedeeld laagste) van de bedragen die de bezoeker kon vergelijken. Zegt niets over het echte totaal: een winkel met onbekende verzendkosten toont alleen zijn prijs |

Regels:

- **Onbekend is nooit nul of false.** Een veld dat niet getoond of niet bekend was, ontbreekt.
- **Prijsvelden alleen met een actuele prijs in beeld.** Ouder dan 14 dagen of niet getoond: geen bedragen.
- **De vier toestanden van "laagste"** (`lowestStanding` in `src/catalog/offers/sort.ts`), gemeten onder de aanbiedingen die de bezoeker kon vergelijken (actuele prijs, op voorraad, in de gekozen lengte):

| Toestand | `isStrictlyLowest` | `lowestTied` |
|---|---|---|
| Aantoonbaar laagste | `true` | ontbreekt |
| Meerdere winkels met dezelfde laagste totaalprijs | `false` | `true` |
| Aantoonbaar niet de laagste (een winkel met bekende verzendkosten is lager) | `false` | ontbreekt |
| Onbekend (eigen verzendkosten onbekend, een andere winkel met onbekende verzending kan lager of hoger zijn, één winkel, niet vergelijkbaar) | ontbreekt | ontbreekt |

- Bij een winkel met onbekende verzendkosten telt alleen de prijs (ondergrens). Zo ziet een andere winkel er nooit goedkoper uit dan hij aantoonbaar is.
- **Drie dingen die niet door elkaar mogen:** het laagste getoonde bedrag (`isLowestShown`), de aantoonbaar laagste totaalprijs (`isStrictlyLowest`) en onbekend (het veld ontbreekt). Een winkel met onbekende verzendkosten is nooit `isStrictlyLowest: true`. Wanneer een ontbrekende prijs of ontbrekende verzendkosten de uitkomst kunnen veranderen, is de stand onbekend. Eén functie (`clickPriceFor`) beslist dit voor de rijen van "Waar te koop" en voor de productkaart.
- Er gaat geen webadres in het event. De volledige partnerlink staat alleen in de automatische klikregistratie.
- **Dit zegt niets over zichtbaarheid van een winkelrij.** Zie "Winkelvertoningen: `retailer_impression`".

### Hoe de link is geactiveerd

- Linkerklik, tik en Ctrl/Cmd-klik: `pointer`. Enter op de gefocuste link: `keyboard`. Middelste muisknop: `aux`, via `onAuxClick`. Eén functie voor beide handlers, dus nooit twee events voor één actie.
- Niet gemeten: het contextmenu ("Openen in nieuw tabblad"), lang drukken op een telefoon en "kopieer link". De browser meldt daarbij niet dat de winkel is geopend; een klik wordt dan niet geforceerd. PostHog-winkelklikken blijven daardoor een ondergrens.
- Het event gaat weg vóór de navigatie: de winkel opent in een nieuw tabblad en de eigen pagina blijft staan. PostHog stuurt in batches en leegt de wachtrij bij het sluiten van de pagina. Een klik vóór PostHog geladen is, wacht in `posthogClient.ts` (hoogstens 50 events).

### Herkomst in de partnerlink

Sinds 2026-12-01 zegt de winkelknop op elke productkaart `card_chips`, op elke pagina. Nu staat de pagina ervoor: `zaalsticks_card_chips`, `sticks_card_chips`, `kennis_card_chips`, `schoenmerk_card_chips` (`affiliateSubId` in `src/lib/retailers.ts`).

| Netwerk | Waar de sub-ID staat | Opmerking |
|---|---|---|
| bol.com | `subid` | Zelfde tekens als de waarden die al in gebruik waren (kleine letters en `_`) |
| TradeTracker (PassaHockey, HockeyCity) | vierde deel van `tt` | `_` wordt `-`: `zaalsticks-card-chips`; geen `_` in de referentie |
| Awin (Plutosport) | `clickref` | Geen `&`, `#` of `+` |
| Daisycon (Daka, Jumbo Sports) | `ws` | |
| Odyssey (Decathlon) | `utm_content` | |

- Alleen `card_chips` krijgt de pagina. Elke andere plek (`compare_table`, `stickwijzer`, `schoenpagina`, `schoenwijzer`, `versus`, `blackfriday`) zegt al welke pagina het is en blijft hetzelfde, zodat die rapporten vergelijkbaar blijven.
- Hoogstens 40 tekens; onbekende pagina: geen voorvoegsel.
- **Niet door ons te controleren:** de maximale lengte en toegestane tekens per netwerk staan niet in de repository. De nieuwe waarden gebruiken dezelfde tekens als de oude en zijn korter dan 30 tekens. Controleer na livegang in elk netwerkrapport dat de eerste klikken met `<pagina>_card_chips` of `<pagina>-card-chips` verschijnen.
- **Ingangsdatum:** de dag van livegang van PR voor opdracht 02. Klikken ervoor staan als `card_chips` zonder pagina.
- **Het verkooprapport** (`sales.ts`) leest beide spellingen (`card_chips` en `card-chips`, TradeTracker maakt er een streepje van; die vielen eerder in "Overig") en de nieuwe waarden met pagina. Een oude waarde zonder pagina houdt zijn oude label, met de aanvulling "pagina niet bekend". Er wordt geen herkomst verzonnen die het netwerk niet doorgaf.

### Oude en nieuwe plekken in PostHog

Op 2026-12-01 veranderden de plekken (`productpagina` werd `compare_table`, de winkelknop van een kaart werd `card_chips`). `src/analytics-report/placements.ts` leest de oude waarden als wat ze waren:

| Oude waarde | Component |
|---|---|
| `productpagina` | `compare_table` |
| `catalogus`, `zaalkeuze`, `vergelijk`, `artikel`, `schoenencatalogus` | `card_chips` |
| `blackfriday` met `linkType = actie` | `actie_link` |
| `blackfriday` anders | `card_chips` |

De pagina van een oud event komt uit `$pathname`, met dezelfde regels als de site (`shopPageSql` in `src/lib/analytics/shopPage.ts`). De ruwe waarde blijft in PostHog; niets wordt herschreven. De KPI-klikken per plek (`clicksQuery`) en het Conversie-rapport (`clicksByPlacement`) gebruiken deze lezing. `offer_compare_click` houdt zijn eigen plek (`catalogus` enzovoort): dat is de klik op "Bekijk maten en prijzen", niet de winkelknop. Toegestane waarden van `placement`: `RETAILER_PLACEMENTS` in `src/lib/retailers.ts` (en `sticky_bar` bij `offer_compare_click`).

### Wat wel en niet "vergelijken" is (KPI "Gebruik productvergelijker")

`src/kpi/definitions.ts` legt vast welk event bij welke maat hoort. Elk event staat in één groep.

| Maat | Events |
|---|---|
| Productinteresse | `product_card_click`, `brand_stick_click`, `advice_product_viewed` |
| Filtergebruik | `catalog_filter`, `shoe_filter`, `filtered_product_view` |
| Zoeken | `search`, `search_results`, `select_search_result` |
| Actieve productvergelijking (gebruik van een functie) | `compare_select`, `compare_open`, `advice_compare_click` |
| Actieve prijsvergelijking (gebruik van een functie) | `offer_compare_click` |
| Bezoek aan een vergelijkingspagina (geen actie) | `versus_view`, `compare_page_view`: de events blijven, ze tellen niet mee in de KPI |
| Vergelijkvertoning (geen actie) | `offer_block_view` met `pricedCount >= 2`; een blok in beeld betekent niet dat elke winkelrij zichtbaar was |
| Winkelklik | `retailer_click` |
| Affiliateconversie | Alleen uit het netwerk, met een eigen goedkeuringsstatus; nooit uit PostHog |

- **"Gebruik productvergelijker"** telt vanaf **2026-12-07** een bezoek (sessie) met een van de events uit de twee vergelijkgroepen: actief gebruik van een vergelijkfunctie. Een pagina openen (`versus_view`, `compare_page_view`) is een bezoek, geen gebruik, en telt niet.
- **Ingangsdatum:** 2026-12-07 gaat uit van een livegang op 2026-12-06. De rapporten tellen de dagen vanaf die datum met de nieuwe definitie, ook als die al gepubliceerd waren. Gaat het later live, zet `COMPARISON_DEFINITION_FROM` dan op de dag na de werkelijke livegang (zie de handover, onderdeel 0). Een winkelklik, een filter, een kaartklik of een klik in een contentblok telt niet.
- **Daarvoor** gold de oude lijst (`LEGACY_COMPARE_EVENTS`: ook `product_card_click`, `catalog_filter`, `indoor_selection` en `catalog_block_click`). Die dagen blijven zoals gepubliceerd, dus de reeks maakt op 2026-12-07 een sprong omlaag. Geen echte daling van gedrag.
- Het probleem was classificatie, geen dubbele telling van sessies: een sessie telde al maar één keer. `catalog_block_click` en `shoe_filter` zijn niet uit de code gehaald; ze bevatten ook een winkelklik (`target: winkel`, 2 in 30 dagen) of een filterkeuze, maar vallen buiten de nieuwe definitie.

### Verkeersgroepen

Elk event valt in precies één groep; de eerste die past wint, dus niets wordt dubbel afgetrokken en de groepen tellen op tot het totaal (`TRAFFIC_GROUPS` in `src/analytics-report/visitorFilter.ts`):

| Volgorde | Groep | Kenmerk | In de cijfers |
|---|---|---|---|
| 1 | `development` | host is niet de live site (preview, localhost) | nee (komt niet voor in PostHog: `isTrackedHost`) |
| 2 | `ai_agent` | browsernaam "Claude" (een AI-assistent die een pagina voor iemand ophaalt) | nee, apart te tellen |
| 3 | `technical` | geen of UTC-tijdzone, scherm 800 x 600, venster meer dan 1,5 keer het scherm, of een browsernaam met bot, crawler, headless, lighthouse, pagespeed of preview | nee |
| 4 | `outside` | tijdzone van de browser buiten Europa | nee, apart te tellen |
| 5 | `visitor` | al het overige | ja |

- **De twee defecte regels zijn hersteld.** (1) De bot-test las `$raw_user_agent`. De SDK stuurt die wel mee, maar PostHog haalt hem bij het verwerken weg: in 30 dagen kwam hij in geen enkel event binnen. De test leest nu de browsernaam (`$browser`). (2) De dagcijfers zochten de landen in `$geoip_country_code`, dat niet bestaat; `landen` in de dagcijfers is nu de tijdzone van de browser (bijvoorbeeld `Europe/Amsterdam`).
- **Geen GeoIP.** "Buiten Europa" betekent: de browser staat op een tijdzone buiten Europa. Een VPN, een vakantie of een telefoon op een andere tijdzone valt er ook onder. Trek er geen conclusies over landen uit.
- **Niet gebruikt als reden om iemand uit te sluiten:** desktop-Chrome, een ontbrekende verwijzer, één paginaweergave of een korte sessie. Die zijn gecontroleerd, niet aangenomen.
- **Bekende crawlers** (Googlebot enzovoort) sturen niets: de SDK filtert hun user agent zelf (`opt_out_useragent_filter` staat niet aan). In PostHog staat dus alleen verkeer dat JavaScript uitvoert en niet als bekende bot wordt herkend. Een AI-assistent als "Claude" valt daar niet onder.
- **Eigen testverkeer** is niet te herkennen behalve via `?intern=aan` (hieronder).
- Overzicht per groep over een periode: `trafficGroupsQuery` in `visitorFilter.ts`.

### Automatische klikregistratie: beleid

- **Blijft aan**, als tweede, onafhankelijke telling van winkelklikken (controle op `retailer_click`) en voor heatmaps. Nooit optellen bij `retailer_click` en nooit een KPI.
- **Privacy:** geen invoerwaarden en geen gekopieerde tekst (SDK-standaard, niet aangezet). Niet op de zoekresultatenpagina (`url_ignorelist: ['/zoeken']`), omdat die herhaalt wat is getypt. `ph-no-capture` op de schoenwijzer en de lengte-rekenhulp. De winkellinks verschijnen er met hun volledige partnerlink in (onze eigen ID's en sub-ID, geen bezoekergegevens).
- **Volume:** 1.666 van circa 7.000 events in 30 dagen (24%). Het gebruikslimiet is geen probleem bij deze omvang; herzien als het verkeer vervijfvoudigt.
- **Controle op individueel niveau:** twee tellingen met hetzelfde totaal zijn geen bewijs van overeenstemming. Vergelijk per event op dag, sessie en tijd (binnen enkele seconden); zie de handover voor de query en de uitkomst.

### Zoekopdrachten en privacy

- De getypte zoektekst staat in het adres van de zoekpagina (`/zoeken?q=...`). Vóór 2026-12-06 ging dat adres mee in `$current_url`, `$referrer` en de andere URL-velden van PostHog: 72 events van 5 (dag-)bezoekers tussen 2026-11-04 en 2026-12-03. Hersteld in `src/lib/analytics/sensitiveUrls.ts`: vlak vóór het versturen wordt elke waarde van een event schoongemaakt, ook geneste waarden (`$set_once`, `$elements`, arrays), tot 32 niveaus diep; wat dieper zit of naar zichzelf terugwijst wordt weggelaten.
- Het hele queryadres van de zoekpagina en van een gedeeld advies gaat eruit. Een zoekachtige parameter (`q`, `query`, `search`, `zoek`, `zoekterm`, `zoekopdracht`) gaat op elk ander adres eruit. Filters, UTM-tags en andere adressen blijven zoals ze waren.
- Toegestaan: `queryLength`, aantal resultaten, de publieke naam van een gekozen resultaat (`itemName`) en een label van een voorgestelde zoekopdracht. **Nooit vrije zoektekst**, ook niet in toekomstige SEO-meting.
- **Simple Analytics:** laat standaard alle URL-parameters weg behalve `utm_*`, `ref` en `source`; vanaf scriptversie 12 verzamelt het alleen de namen van parameters, niet de waarden. Er staat geen `data-allow-params` in de site. De zoektekst komt daar dus niet binnen (bron: documentatie van Simple Analytics, geraadpleegd 2026-12-06; niet vanuit de repository te toetsen).
- **Historische events** zijn niet verwijderd of aangepast. Een beslisvoorstel staat in `docs/audits/posthog-2027-phase02-results.md`.

### Cookieloze definities

Vastgesteld uit de code, de SDK-versie 1.457.10 en PostHog-data van 30 dagen (635 bezoekers-id's):

| Begrip | Definitie | Beperking |
|---|---|---|
| Bezoeker (`distinct_id`) | Een `cookieless_...`-hash die PostHog op de server maakt. Er staat niets in de browser. Het id verandert per dag: 2 van de 635 id's kwamen op meer dan één dag voor | Er zijn geen terugkerende bezoekers. Twee mensen met hetzelfde IP-adres en dezelfde browser kunnen één id delen; één persoon met twee apparaten telt als twee |
| Unieke bezoeker | Aantal verschillende id's in een periode, binnen één dag betrouwbaar | Over meerdere dagen is "uniek" een overschatting van het aantal mensen. Noem het "bezoeken op verschillende dagen" |
| Sessie (`$session_id`) | Loopt mee over navigaties binnen de site. 28 sessies met een winkelklik hadden gemiddeld 4,7 paginaweergaven | Een nieuw tabblad in dezelfde browser krijgt waarschijnlijk hetzelfde id; niet vastgesteld |
| Winkelklikker | Een sessie, of een id op een dag, met minstens één `retailer_click` | Alleen binnen één dag betrouwbaar |
| Conversie | Binnen een sessie of dag: paginaweergave, vergelijking, winkelklik, advies | Een artikel van gisteren en een klik van vandaag zijn niet te koppelen |
| Nieuw tabblad | Winkellinks openen met `target="_blank"`; de eigen pagina blijft staan en het event gaat weg | Een klik in het winkeltabblad zien we niet |
| Terugkerend | Niet meetbaar | |

Rapporten tonen geen percentages met meer cijfers dan de aantallen dragen: 45 winkelklikken in 30 dagen zeggen niets over verschillen van een paar procent.

### Eigen apparaten controleren

1. Open op elk eigen apparaat en elke browser `https://jouwhockeystick.nl/?intern=aan` (ook in een nieuwe browser of na het wissen van gegevens).
2. Controle: open de ontwikkelaarstools, tabblad Application, Local Storage, en zoek de sleutel `jhs-intern` met waarde `1`. Op een telefoon: surf nog eens naar dezelfde link en zie dat in PostHog (Live events) geen event van dat apparaat verschijnt.
3. Houd een lijstje bij van apparaten met de vlag (naam, browser, datum). Zonder lijstje is niet te zien welk testverkeer nog meetelt.
4. `?intern=uit` zet het terug.

### Winkelvertoningen: `retailer_impression` (opdracht 03, gebouwd 2026-12-06, live na de eerste dagelijkse build na de merge)

Een winkelvertoning is iets anders dan `offer_block_view`: dat event meldt dat het blok voor minstens 40% in beeld was, niet welke winkelknoppen. `retailer_impression` meldt dat **één knop van één winkel** in beeld is geweest. Volledige definitie, queries en kanttekeningen: `docs/audits/posthog-2027-phase03-handover.md`; onderbouwing en volumeprognose: `posthog-2027-phase03-results.md`.

- **Wanneer:** minstens 50% van de knop binnen het scherm, minstens 500 ms aaneengesloten, tabblad op de voorgrond. Eén gedeelde `IntersectionObserver` (`src/lib/analytics/impressions.ts`), geen scroll-listener en geen polling. Ingeklapte of niet getoonde winkels zijn geen knoppen en tellen niet; een rij telt zodra de bezoeker hem opent en hij in beeld is.
- **Eigenschappen:** dezelfde namen, datatypes en waarden als `retailer_click` (één functie, `retailerContext`, stelt ze voor beide samen), plus `trigger`. `presentedCount` (gepresenteerde knoppen) en `pricedCount` (winkels met een actuele prijs) staan op beide events; `offerCount` blijft het aantal beschikbare winkels.
- **Snelle klik:** een klik vóór de 500 ms geeft één vertoning met `trigger: click` vlak vóór de klik; nooit twee, en elke klik heeft er één.
- **Ontdubbeling:** per paginaweergave één vertoning per winkel, product, plek, positie en getoond bedrag; in het geheugen van de pagina, gewist bij een nieuwe pagina. Geen opslag, geen ID.
- **Bestemming:** alleen PostHog (`POSTHOG_ONLY_EVENTS` in `track.ts`), niet naar Simple Analytics. Intern en eigen geautomatiseerd verkeer sturen niets.
- **Niet gemeten:** knoppen buiten beeld, bedekte knoppen worden wel als in beeld gezien, en vertoningen in de laatste halve seconde van een bezoek.
- **Koppeling met de klik:** dezelfde sessie, winkel, `productSlug`, `placement` en `position`, binnen één dag; geen join, tel beide in één `GROUP BY`. Geen klik-ID.
- **Verkeer:** dezelfde verkeersgroepen en hetzelfde bezoekersfilter op klik en vertoning; het filter is een rapportagefilter, geen bewijs dat elke sessie een mens is.
$1- **Twee soorten vertoning:** `trigger: visible` (knop in beeld) en `trigger: click` (klik vóór de halve seconde). Analyseer ze apart en noem bij elke verhouding teller en noemer; deel nooit alle klikken door alleen de zichtbare vertoningen.
- **Leesregels (besluit eigenaar 2026-12-06):** onder 100 vertoningen of onder 10 klikken is het indicatief; vanaf 100 en 10 voorlopig inzicht; vanaf 500 en 30 beter onderbouwd. Geen statistische significantie; verberg kleine aantallen niet.

### Eigen automatisering (2026-12-06)

- **Wat meet niets:** een browser met `navigator.webdriver = true` (Playwright, Puppeteer, Selenium). De PostHog-SDK stuurt daar zelf al niets uit; de site behandelt zo'n browser nu ook als intern, dus ook geen eigen funnel-events en geen Simple Analytics-events (`isAutomatedBrowser` in `src/lib/analytics/internal.ts`).
- **Een eigen script zonder `webdriver`** (bijvoorbeeld Chrome met een debugpoort): zet `jhs-intern` in de user agent, of open eenmalig `/?intern=aan` in het profiel van het script.
- **Geen** regel voor Chrome, desktop, een ontbrekende verwijzer of een korte sessie: die raken ook gewone bezoekers en winkelklikken.
- **Wat in de repository gebeurt:** geen geplande taak opent de live site in een browser met JavaScript. De workflows en scripts gebruiken `fetch` of `curl`; de Playwright-taken (`social-render`, `video-publiceren`) tekenen studio-HTML. Previews en localhost worden niet gemeten. Wat daarbuiten draait (uptimecontrole, linkchecker, SEO-tools, agents van de eigenaar) is niet vanuit de repository te zien.
