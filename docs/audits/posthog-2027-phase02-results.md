# PostHog-audit 2027, opdracht 02: resultaten

**Datum:** 2026-12-06 · **Branch:** `feature/posthog-data-quality` · **Uitgangspunt:** `posthog-2027-baseline.md`, `posthog-2027-backlog.md` en `posthog-2027-chatgpt-handover.md` (audit-commit `bda5e6f`, branch `audit/posthog-2027`, geen PR) plus het addendum van de eigenaar.

Labels: **[FEIT]** aangetoond, **[TEST]** automatisch of in een browser getest, **[VRAAG]** niet vanuit de repository te beantwoorden.

## 1. Opgeloste bevindingen

| Backlog | Bevinding | Wat er nu is | Bewijs |
|---|---|---|---|
| P0-1 | Zoektekst kwam via het paginaadres in PostHog | Alle waarden van een event worden vlak vóór het versturen schoongemaakt, geneste waarden ook; hele query van de zoekpagina en van een gedeeld advies gaat eruit | [TEST] 9 tests met synthetische zoektermen; browsertest: `search_results` bevat alleen `queryLength`, `sticks`, `shoes` |
| P0-2 | Middenklik werd niet gemeten | `onAuxClick` met dezelfde functie als `onClick`; `clickType` zegt hoe de link is geactiveerd | [TEST] unit en browser: linkerklik, Ctrl-klik, middenklik en Enter geven elk één event, een rechterklik geen |
| P1-2 | Winkelklik mist product, prijs en laagste-prijs | Nieuwe velden, zie 3 | [TEST] tests per winkel; browsertest op een stickpagina |
| P1-3 | Pagina van een kaartklik weg uit de netwerkrapporten | `card_chips` krijgt de pagina ervoor: `zaalsticks_card_chips` | [TEST] 7 winkels, 4 pagina's, oude plekken onveranderd |
| P1-4 | "Vergelijkactie" telde filters, kaartklikken en winkelklikken | Nieuwe KPI-definitie met vijf klassen, oude reeks bewaard tot 2026-12-06 | [TEST] `src/kpi/definitions.test.ts` |
| P1-5 | Meetdefinities cookieloos ontbraken | Vastgelegd in `docs/analytics.md` | [FEIT] data van 30 dagen |
| P1-6 | Geautomatiseerd verkeer onduidelijk | Vijf exclusieve verkeersgroepen en transparante query; geen nieuwe uitsluiting zonder bewijs | [FEIT] 1.017 paginaweergaven: 530 visitor, 302 outside, 183 technical, 2 ai_agent |
| P2-1 | Twee kapotte filterregels | Zie 6 | [FEIT] |
| P2-2 | Events nooit gezien | Zes events in code getest (de eenvoudige koppelingen); registertest die voor elk event een sender eist | [TEST] `eventsEmitted.test.ts` |
| P2-5 | `placement` was vrije tekst | `RETAILER_PLACEMENTS` en een type per event | tsc |
| P2-6 | HockeyCity-actielink | `_` wordt `-` in de referentie | [TEST] |
| P2-8 | Eigen apparaten | Instructie met controle in `docs/analytics.md` | n.v.t. |
| P2-9 | Autocapture-beleid | Vastgelegd; niet op de zoekpagina | [TEST] |

Niet gedaan, bewust: P2-3 (namen `quiz_*` en `advice_*`), P2-4 (`offer_block_view` in het schoenadvies), P2-7 (`product_card_click` elders) en P3. Het addendum vraagt geen grootschalige hernoeming.

## 2. Gewijzigde bestanden

Nieuw:

- `src/lib/analytics/sensitiveUrls.ts` (+ test)
- `src/lib/analytics/shopPage.ts`
- `src/lib/analytics/retailerClick.ts` (+ test)
- `src/analytics-report/placements.ts` (+ test)
- `src/kpi/definitions.ts` (+ test)
- `src/catalog/offers/lowestStanding.test.ts`
- `src/components/ui/RetailerLink.test.ts`
- `src/lib/analytics/eventsEmitted.test.ts`

Gewijzigd, onderdelen van het meten:

- `src/lib/analytics/posthog.ts`: schoonmaken en autocapture-beleid
- `src/lib/analytics/events.ts`: nieuwe velden en types
- `src/lib/retailers.ts`: netwerk, sub-ID met pagina, toegestane plekken
- `src/components/ui/RetailerLink.tsx` en `src/components/campaign/ShopPromoLink.tsx`
- `src/components/offers/{OfferRows,OfferCardSummary,WhereToBuy,CompareLink,StickyCompareBar,OfferBlockView}.tsx`
- `src/components/shoes/{ShoeWhereToBuy,ShoeLineCard}.tsx` en `src/components/schoenenwijzer/ShoeAdviceView.tsx`
- `src/catalog/offers/sort.ts`: `comparableOffers`, `lowestStanding`

Gewijzigd, rapporten:

- `src/analytics-report/{hogql,visitorFilter,sales}.ts`
- `src/kpi/data.ts`
- `scripts/{daily-metrics,conversion-report}.ts`
- `social/studio/{kpi,kpi-tab}.js` (tekst en labels)

Gewijzigd, overig:

- `src/app/zoeken/page.tsx`: `ph-no-capture` op de tekst die de zoekopdracht herhaalt
- `docs/analytics.md`, `docs/decision-log.md`

**Geen** wijziging aan de privacyverklaring, de adviesregels, de productfeeds, de catalogus, de persistence-instellingen of de SEO (titels, canonicals, structured data, sitemap).

## 3. Eigenschappen van `retailer_click`

Behouden: `retailer`, `brand`, `productName`, `placement`, `linkType`, `position`, `offerCount`, `priceShown`, de adviesvelden, `segment`, `group`, `fromSearch`. Alles hieronder is nieuw en optioneel.

| Veld | Type en waarden | Opmerking |
|---|---|---|
| `network` | `bol_partner` \| `tradetracker` \| `awin` \| `daisycon` \| `odyssey` | Constante per winkel |
| `page` | 17 soorten pagina (zie analytics.md) | Uit het adres |
| `clickType` | `pointer` \| `keyboard` \| `aux` | |
| `productSlug` | tekst | Niet bij een actiepagina |
| `productType` | `stick` \| `schoen` \| `actie` | |
| `checked` | boolean | Met de hand nagekeken |
| `priceEur`, `totalShownEur` | getal, euro, afgerond op centen | Alleen met een actuele prijs in beeld |
| `shippingKnown` | boolean | Bij een getoonde prijs; false = totaal is de prijs alleen |
| `shippingEur` | getal | Alleen als bekend; 0 = gratis |
| `isStrictlyLowest` | boolean of afwezig | Vier toestanden, zie analytics.md |
| `lowestTied` | `true` of afwezig | Alleen bij een gedeelde laagste prijs |
| `isLowestShown` | boolean of afwezig | Het getoonde bedrag was het laagste getoonde; zegt niets over het echte totaal |

Onderscheid dat de eigenaar vroeg: onbekend (veld ontbreekt), aantoonbaar niet de laagste (`false`), aantoonbaar de laagste (`true`), gedeelde laagste (`false` plus `lowestTied`). Er is niet gekozen voor het eerder voorgestelde `lowestTotal`; de namen volgen de backlog (`isStrictlyLowest`, `totalShownEur`).

## 4. Nieuwe meetdefinities

Zie `docs/analytics.md`, sectie "Winkelklik, herkomst en meetdefinities". Kort:

- Vijf klassen: productinteresse, filtergebruik (en zoeken), actieve productvergelijking, actieve prijsvergelijking, winkelklik. Daarnaast de vergelijkvertoning (een blok met minstens twee winkels met een actuele prijs in beeld) en de affiliateconversie (alleen uit het netwerk).
- "Gebruik productvergelijker" telt vanaf 2026-12-07 de twee vergelijkklassen. De reeks maakt op die dag een sprong omlaag; dat is een andere definitie, geen ander gedrag.
- Cookieloze begrippen zijn gedefinieerd: bezoeker, unieke bezoeker, sessie, winkelklikker, conversie.

## 5. Testresultaten

| Controle | Uitkomst |
|---|---|
| Lint | 0 fouten, 3 bestaande waarschuwingen |
| Typecheck | geen fouten |
| Unit- en integratietests | 2.950 van 2.950 groen (149 nieuw) |
| SEO | Alle 192 sitemap-adressen vergeleken met de vorige momentopname: gelijk aantal, alles 200, geen verschil in titel, omschrijving, canonical, H1, robots of structured data |
| Build | goed |
| Browsertest, productie-build, winkelverkeer geblokkeerd, geen echte klik | Zie hieronder |

Browsertest (`/zaalsticks`, desktop):

| Handeling | Events | `clickType` |
|---|---|---|
| Linkerklik | 1 | `pointer` |
| Ctrl-klik | 1 | `pointer` |
| Middenklik | 1 | `aux` |
| Rechterklik | 0 | n.v.t. |
| Enter op de link | 1 | `keyboard` |

De link bevat de sub-ID `zaalsticks_card_chips`. Op een stickpagina gaf een klik op Jumbo Sports een event met `productSlug`, `productType: stick`, `checked: true`, `priceEur`, `totalShownEur`, `shippingKnown: true`, `shippingEur: 0` en `isStrictlyLowest: false` (er was een goedkopere winkel). Er ging geen verzoek naar een winkel of netwerk.

Per winkel getest (alle zeven): het sub-ID staat in het juiste veld van elk netwerk (`subid`, `tt`, `clickref`, `ws`, `utm_content`), met pagina en zonder, en de rest van de link is gelijk gebleven (programma, kanaal, doelpagina).

## 6. De twee filterregels: waarom ze niet werkten

| Regel | Oorzaak | Herstel |
|---|---|---|
| `NOT match($raw_user_agent, ...)` in `LIVE_VISITORS` | De SDK stuurt `$raw_user_agent` wel mee (zichtbaar in de SDK-code), maar PostHog haalt de waarde bij het verwerken weg. In 30 dagen had geen enkel event hem. De regel kon dus nooit iets uitsluiten | Dezelfde bedoeling, nu op `$browser`: browsernamen met bot, crawler, headless, lighthouse, pagespeed of preview. In de data van 60 dagen is er geen paginaweergave met zo'n browsernaam (1.573 weergaven getoetst), dus de cijfers veranderen niet. Aparte groep voor "Claude" (2 weergaven) |
| `$geoip_country_code` in de dagcijfers | De eigenschap bestaat niet in dit project. [VRAAG] waarom: het project heeft `anonymize_ips` aan; of dat de oorzaak is, is niet vastgesteld | `landen` is nu de tijdzone van de browser |

## 7. Historische compatibiliteit

- **PostHog:** niets verwijderd of herschreven. Oude events houden hun eigenschappen; nieuwe velden ontbreken erop.
- **Placements:** rapporten lezen `productpagina` als `compare_table` en de oude kaartplekken als `card_chips`, via `placementComponentSql`. De pagina van een oud event komt uit `$pathname`.
- **KPI:** oude definitie voor de dagen vóór 2026-12-07; in de data één sprong.
- **Verkooprapport:** oude sub-ID's houden hun label ("pagina niet bekend" bij `card_chips`). TradeTracker-rijen met een streepje (`card-chips`, `compare-table`) vielen eerder in "Overig" en krijgen nu hun label; dat verandert oude rapporten van PassaHockey en HockeyCity bij de rijen met die plek.
- **Netwerken:** voor klikken vóór de ingangsdatum staat `card_chips` zonder pagina. Geen herkomst is verzonnen.

## 8. Privacyverbeteringen

- Zoektekst en gedeelde antwoorden gaan niet meer mee in adressen, ook niet in `$referrer`, `$initial_*`, `$session_entry_*`, links in een autocapture of geneste waarden.
- De schoonmaak loopt door elke diepte van een event (tot 32 niveaus); wat dieper zit of naar zichzelf terugwijst wordt weggelaten, nooit ongewijzigd verstuurd (punt van de review-agent).
- Geen autocapture op de zoekpagina; de lege-resultaattekst die de zoekopdracht herhaalt is van autocapture uitgesloten.
- Een test controleert dat geen `trackEvent`-aanroep een eigenschap heeft die naar getypte tekst klinkt.
- Simple Analytics: standaard alleen `utm_*`, `ref` en `source`, van scriptversie 12 de namen van overige parameters zonder waarden; `allow-params` staat niet aan.
- De privacyverklaring is niet gewijzigd. De code doet nu wat besluit 2026-11-24 al zei.

## 9. Historische zoekdata: beslisvoorstel (niets verwijderd)

**Omvang** (alleen aantallen, de zoektermen zijn niet gelezen): 72 events van 5 dag-bezoekers, 2026-11-04 tot en met 2026-12-03, allemaal op de live site. Per soort: 19 `$web_vitals`, 16 `search_results`, 16 `$pageview`, 14 `$autocapture`, 4 `offer_compare_click`, en 1 elk van `$pageleave`, `$dead_click`, `retailer_click`. De zoektekst staat in `$current_url`, en bij 5 events ook in `$referrer`.

| Optie | Wat | Gevolgen voor rapportages |
|---|---|---|
| A. Laten staan | Geen actie. De tekst staat in 72 events van vóór 2026-12-06 | Geen. Wel blijft vrije tekst in de data staan |
| B. Gericht verwijderen | De 72 events verwijderen via PostHog | Verlies van 1 `retailer_click` (45 wordt 44), 4 `offer_compare_click`, 16 paginaweergaven en de zoekcijfers van die dagen |
| C. Anonimiseren | Alleen `$current_url` en `$referrer` van die events overschrijven | Alleen de tekst verdwijnt. Of PostHog dit voor bestaande events toestaat, is niet nagegaan [VRAAG]; vermoedelijk een export en herimport of een verzoek bij PostHog |

**Advies:** B of C, in overleg met een jurist of de privacyverantwoordelijke; bij A is het risico klein maar niet nul (de tekst kon alles bevatten). Aanvullend: controleer of PostHog een verwijderverzoek per event toestaat (er is geen persoon aan de events gekoppeld, dus "persoon verwijderen" bereikt ze niet). **Dit vraagt jouw akkoord; er is niets gedaan.**

## 10. Openstaande beperkingen en handmatige controles

- **Netwerkregels:** maximale lengte en toegestane tekens van elke sub-ID staan niet in de repository. De nieuwe waarden gebruiken de bestaande tekens en zijn korter dan 30 tekens. Controleer na livegang in de rapporten van bol.com, TradeTracker, Awin, Daisycon en Odyssey dat de eerste klikken met `<pagina>_card_chips` verschijnen.
- **Rapporten van netwerken**: een verkoop van vóór de ingangsdatum heeft geen pagina.
- **Contextmenu, lang drukken en "kopieer link"** worden niet gemeten; PostHog blijft een ondergrond.
- **IP-opslag:** `anonymize_ips` staat aan in het project (gelezen uit de projectinstellingen). Wijzig niets.
- **API-sleutel van de rapporten:** de code gaat uit van een sleutel met alleen leesrechten voor queries (`src/analytics-report/hogql.ts`). De rechten van de sleutel zelf zijn niet vanuit de repository te controleren. [VRAAG]
- **Wat niet vanuit de repository kon:** de rechten van de API-sleutel, de instellingen "Discard client IP data" (`anonymize_ips` is gelezen, de organisatie-instelling niet), de instellingen en limieten van de netwerken, de dashboards in PostHog en Simple Analytics, en welke eigen apparaten `?intern=aan` hebben.
- **Individuele vergelijking van de twee klikregistraties:** elk van de 45 automatisch geregistreerde klikken heeft een `retailer_click` van dezelfde bezoeker binnen 3 seconden, en omgekeerd. Dat is sterker dan gelijke totalen, maar geen bewijs van een één-op-één-koppeling (twee klikken kort na elkaar kunnen elk met beide matchen). Klik-ID's zijn buiten scope.
- **Afrondingen:** `priceEur`, `shippingEur` en `totalShownEur` zijn op centen afgerond; vergelijken gebeurt in centen (24,85 is gelijk aan 19,90 plus 4,95).

## 11. Aanvulling na de analyse van 2026-12-06

Zie `posthog-2027-phase02-handover.md`, onderdeel 4 en 5, voor de uitwerking. Samengevat:

- **Eigen processen veroorzaken dit verkeer niet**, voor zover uit de repository vast te stellen: elke geplande workflow gebruikt `fetch` of `curl` (geen JavaScript, dus geen events); de Playwright-taken tekenen studio-HTML; lokale tests lopen op `localhost`, dat niet wordt gemeten. De SDK stuurt bovendien niets uit een browser met `navigator.webdriver`.
- **Gebouwd:** een browser met `webdriver` of met `jhs-intern` in de user agent telt als intern: geen PostHog en geen eigen funnel- of Simple Analytics-events. Test: `src/lib/analytics/internal.test.ts`.
- **Geen generieke regel voor Chrome, desktop of een ontbrekende verwijzer.** Het segment (direct desktop-Chrome, tijdzone Azië of Los Angeles, vrijwel elk id één paginaweergave, constant per uur sinds 2026-12-05 16:00 UTC) valt in onze rapporten al buiten de cijfers via de tijdzone: sinds 5 december 186 van 200 weergaven in `outside`, 13 in `technical`, 1 in `visitor`. Vóór 5 december bleven 38 paginaweergaven van hetzelfde type in `visitor`; dat waren gewone bezoekers.
- **Vijf events gevalideerd in een gecontroleerde browsertest:** `knowledge_to_product_click`, `length_table_click`, `length_calculator_used`, `length_calculator_product_click`, `homepage_hero_cta_click` (alle drie de hero-routes). Plus unit tests voor de artikelmeting (`ArticleProductTracking.test.ts`).
- **Nuance voor opdracht 03:** van de 45 winkelklikken kwamen er 25 uit een blok met één winkel; positie 1 is daar geen keuze.

## 12. Aanpassingen na de eindbeoordeling (2026-12-06)

- **Laagste totaalprijs.** Gecontroleerd en met regressietests vastgelegd: een winkel met onbekende verzendkosten is nooit `isStrictlyLowest: true`; als een ontbrekende prijs of verzending de uitkomst kan veranderen, is het veld afwezig (onbekend). Nieuw: `isLowestShown`, het laagste getoonde bedrag, apart van de aantoonbaar laagste totaalprijs. Eén functie (`clickPriceFor`) beslist het voor het blok en de kaart. Een test loopt alle combinaties van prijzen en verzendkosten door en controleert dat een uitspraak "laagste", "gedeeld" of "niet de laagste" blijft staan wat de onbekende verzending ook blijkt te zijn. De rangschikking en weergave op de site zijn niet veranderd.
- **Vergelijk-KPI.** `versus_view` en `compare_page_view` zijn een bezoek aan een pagina, geen gebruik van een functie, en vallen buiten "Gebruik productvergelijker". De events blijven bestaan. De KPI telt `compare_select`, `compare_open`, `advice_compare_click` en `offer_compare_click`. De ingangsdatum is vastgelegd als regel: de dag na de werkelijke livegang, met een plek in de handover om die te noteren.
- **Historische zoekdata.** Uitvoeringsvoorstel: `posthog-2027-search-data-deletion-proposal.md`. Anonimiseren van bestaande events wordt niet beschreven; gericht verwijderen loopt via support (of de self-service Data Deletion Requests API als die voor dit plan beschikbaar is). Niets uitgevoerd.
- **Validatie na de deploy.** Query 1 houdt rekening met actiepagina's (geen `productSlug`, geen `checked`); alle queries noemen hun uitzonderingen en zijn syntactisch getest op de huidige data. Er is een proefbezoek met een verzonnen zoekterm om de privacyfix in productie te bewijzen. Het veld voor de werkelijke livegang staat in de handover, onderdeel 0.

## 13. Kostenimpact

Geen nieuwe tooling of diensten. De events groeien licht: elke winkelklik heeft circa 10 properties meer (45 klikken per maand). Autocapture is niet uitgebreid en op de zoekpagina uit.
