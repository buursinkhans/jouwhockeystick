# PostHog-audit 2027: verbeterbacklog

**Datum:** 2026-12-06 · Hoort bij `posthog-2027-baseline.md` (verwijzingen F = fout, H = hypothese, T = test).

**Prioriteit:**

- **P0:** aangetoonde fout of ernstig meetrisico.
- **P1:** noodzakelijke commerciële meetfunctionaliteit.
- **P2:** aanvullende optimalisatie.
- **P3:** toekomstige mogelijkheid.

**Kosten:** geen van de acties vraagt een nieuwe dienst of een hoger PostHog-plan, tenzij anders vermeld; de kosten zijn ontwikkeltijd.

**Vervolgopdrachten:**

1. 01 nulmeting (deze audit).
2. 02 affiliate tracking en datakwaliteit.
3. 03 winkelvertoningen en commercial intelligence.
4. 04 conversietrechters en customer intelligence.
5. 05 PostHog-dashboards.
6. 06 KPI-dashboard en automatisering.

---

## P0

### P0-1 Zoektekst uit de URL-properties halen

| | |
|---|---|
| **Aanleiding** | Besluit 2026-11-24: de getypte zoektekst gaat nooit naar analytics. |
| **Bewijs** | F1/T5. Alle 16 paginaweergaven van `/zoeken` hebben `?q=<tekst>` in `$current_url`. De andere events op die pagina dragen hem ook, en de volgende pagina heeft hem in `$referrer`. `withoutSharedAnswers` (`src/lib/analytics/posthog.ts`) maskeert alleen `/stickwijzer/advies?` en `/hockeyschoenen/wijzer/advies?`. |
| **Impact** | Privacy: vrije tekst kan namen of andere gegevens bevatten. Geen invloed op de commerciële meting. |
| **Inspanning** | Klein: `before_send` uitbreiden met `/zoeken?…` (alle URL-properties, ook `$referrer` en `$initial_*`), plus een test. |
| **Risico** | Laag. Het aantal zoekopdrachten blijft meetbaar via `search_results` (`queryLength`). |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Besluit eigenaar over de bestaande 16+ events: laten staan of laten verwijderen. Verwijderen van data mag alleen na akkoord; de audit heeft niets verwijderd. Ook nagaan of Simple Analytics de query bewaart. Daarvoor is geen code-instelling bekend. |
| **Acceptatiecriteria** | 1. Een unittest toont dat `withoutSharedAnswers` `?q=…` uit `$current_url`, `$referrer`, `$initial_current_url` en `$pathname` haalt. 2. Na deploy geeft deze query 0 rijen: `SELECT count() FROM events WHERE timestamp > <deploy> AND (position(toString(properties.$current_url), 'q=') > 0 OR position(toString(properties.$referrer), '/zoeken?') > 0)`. 3. `search_results` blijft binnenkomen. 4. Decision log bijgewerkt. |
| **Opdracht** | 02 |

### P0-2 Middenklik op winkelknoppen meten

| | |
|---|---|
| **Aanleiding** | Een winkelklik die het netwerk wel en PostHog niet ziet, maakt de CTR en de vergelijking met de netwerkrapporten onbetrouwbaar. |
| **Bewijs** | F2/T1: middenklik op de Jumbo-knop geeft geen event; `RetailerLink` en `ShopPromoLink` luisteren alleen naar `onClick`. |
| **Impact** | Onbekend. Een middenklik bestaat alleen op desktop, en een deel van de klikken komt van telefoons. Wel structurele ondertelling op desktop. |
| **Inspanning** | Klein: `onAuxClick` (alleen `button === 1`) met hetzelfde event en een property `clickType: 'aux'`; de gewone klik krijgt `clickType: 'click'`. |
| **Risico** | Laag. Een nieuwe property met een vaste waarde; oude rapporten blijven werken. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Geen. |
| **Acceptatiecriteria** | 1. Browsertest (zoals T1): linkerklik, Ctrl-klik, Enter en middenklik geven elk precies één `retailer_click`. 2. Een rechterklik zonder openen geeft geen event. 3. `docs/analytics.md` noemt dat contextmenu en lang drukken niet gemeten worden. |
| **Opdracht** | 02 |

---

## P1

### P1-1 Winkelvertoningen per winkel

| | |
|---|---|
| **Aanleiding** | Voor een winkel-CTR zijn vertoningen per winkel nodig. |
| **Bewijs** | `offer_block_view` heeft alleen aantallen; kaarten (`OfferCardSummary`) hebben geen vertoning-event; het schoenadvies (`ShoeAdviceView`) heeft geen `offer_block_view`. |
| **Impact** | Hoog voor opdracht 03: zonder dit geen CTR per winkel of positie. |
| **Inspanning** | Middel: aan `offer_block_view` de getoonde winkels in volgorde toevoegen (bijv. `retailers: 'passasports,daka,jumbosports'`, `pricedRetailers`, `lowestRetailer`, `productSlug`), en een eigen vertoning op kaarten (in beeld, één keer per kaart per paginaweergave). |
| **Risico** | Meer events (kaarten in lange lijsten). Budget voor events binnen het PostHog-plan nagaan. |
| **Kosten** | Mogelijk meer events in PostHog; bij de huidige omvang (circa 7.000 events per maand) verwaarloosbaar. |
| **Afhankelijkheden** | P1-2 (dezelfde productsleutel). |
| **Acceptatiecriteria** | 1. Per vertoning zijn winkel-ID, positie en product bekend. 2. Een query geeft per winkel vertoningen en `retailer_click` over dezelfde periode, en de klik is aan de vertoning te koppelen via sessie en product. 3. Geen dubbele vertoning bij terug scrollen. 4. Test voor kaart en blok. |
| **Opdracht** | 03 |

### P1-2 `retailer_click` aanvullen

| | |
|---|---|
| **Aanleiding** | Voor commerciële analyse ontbreken: product-ID, getoonde prijs, het label "laagste totaalprijs", verzendkosten bekend, gecontroleerd of feed. |
| **Bewijs** | `events.ts` `retailer_click`: alleen `productName` (vrije tekst), `position`, `offerCount`, `priceShown`. |
| **Impact** | Hoog: zonder productslug geen betrouwbare koppeling aan catalogus, vertoningen of verkopen. |
| **Inspanning** | Klein tot middel: `RetailerLink` krijgt de gegevens al van `OfferRows` en `OfferCardSummary`. |
| **Risico** | Laag; alleen nieuwe, optionele properties. Geen bedragen die als korting gelezen kunnen worden. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Geen. |
| **Acceptatiecriteria** | 1. Elk `retailer_click` heeft `productSlug` (stick of schoen), `productType` (`stick`, `schoen`, `actie`), `totalShownEur` (getal of afwezig), `isStrictlyLowest` (bool), `shippingKnown` (bool), `checked` (bool). 2. Unittests per component. 3. `docs/analytics.md` en de handover bijgewerkt. |
| **Opdracht** | 02 |

### P1-3 Pagina-informatie in de sub-ID van kaartklikken (besluit nodig)

| | |
|---|---|
| **Aanleiding** | Verkoop per pagina is in de netwerkrapporten niet meer te zien. |
| **Bewijs** | §4.2: sinds 2026-12-01 heet elke kaartklik `card_chips`; in de netwerken staat geen `zaalkeuze`, `catalogus`, `vergelijk` of `artikel` meer bij kaartklikken. PostHog heeft de pagina wel (`$pathname`). |
| **Impact** | Middel: verkopen zijn alleen nog per kaart of blok te verdelen, niet per pagina. |
| **Inspanning** | Klein: bijvoorbeeld `card_<plek>` (`card-zaalkeuze`, max. lengte en tekens per netwerk respecteren; TradeTracker geen `_`). |
| **Risico** | Breekt de reeks van na 2026-12-01; het verkooprapport (`sales.ts`) moet de nieuwe waarden kennen. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Besluit eigenaar (het huidige gedrag is het besluit van 2026-12-01). |
| **Acceptatiecriteria** | 1. Elke kaartklik draagt kaart én plek in `placement` en in de sub-ID van alle zeven netwerken. 2. Tests op de URL-bouwers per netwerk. 3. `sales.ts` labelt de nieuwe waarden. 4. Decision log. |
| **Opdracht** | 02 |

### P1-4 Dubbele tellingen in "vergelijkactie" weghalen

| | |
|---|---|
| **Aanleiding** | De KPI "Gebruik productvergelijker" telt sessies met een van `COMPARE_EVENTS`. |
| **Bewijs** | F5. `TrackedBlock` (`src/components/catalog/TrackedBlock.tsx`) stuurt bij elke link in het blok `catalog_block_click`, ook bij een winkelknop (`target: winkel`, 2× gezien) en bij keuzes in de schoenenkeuzehulp (naast `shoe_filter`). |
| **Impact** | Middel: een winkelklik of navigatieklik telt als "vergelijken"; de KPI is te hoog en mengt intenties. |
| **Inspanning** | Klein: `TrackedBlock` negeert links met `target=_blank` of een `data-`markering. Of: de KPI telt `catalog_block_click` met `target = 'winkel'` niet mee. |
| **Risico** | De KPI-reeks verandert; een breuk op de datum vastleggen. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Definitie van "vergelijkactie" door de eigenaar (opdracht 06). |
| **Acceptatiecriteria** | 1. Een klik op een winkelknop in een `TrackedBlock` geeft alleen `retailer_click`. 2. Een keuze in de schoenenkeuzehulp geeft alleen `shoe_filter`. 3. Test. 4. KPI-documentatie noemt de breukdatum. |
| **Opdracht** | 02 / 06 |

### P1-5 Meetdefinities vastleggen voor cookieloos meten

| | |
|---|---|
| **Aanleiding** | Rapporten spreken van "bezoekers"; het id geldt één dag. |
| **Bewijs** | T4: 2 van 635 id's over meer dan één dag. `funnelQuery` (SEO) en `daysQuery` (KPI) groeperen per dag of sessie. |
| **Impact** | Hoog voor interpretatie: geen terugkerende bezoekers, geen meerdaagse attributie, kans op samenvallende bezoekers achter één IP. |
| **Inspanning** | Klein (documentatie). |
| **Risico** | Geen. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Geen. |
| **Acceptatiecriteria** | `docs/analytics.md` definieert "bezoeker" (id per dag), "sessie", "klikker" en "conversie", en zegt welke vragen niet te beantwoorden zijn. Elk rapport noemt de definitie die het gebruikt. |
| **Opdracht** | 04 |

### P1-6 Geautomatiseerd verkeer onderzoeken

| | |
|---|---|
| **Aanleiding** | 48% van de paginaweergaven valt al buiten het filter; een verdacht segment (desktop-Chrome, direct, één pagina) valt er mogelijk binnen. |
| **Bewijs** | H2; §5 baseline. |
| **Impact** | Middel: bezoekersaantallen en conversiepercentages kunnen scheef zijn. Winkelklikken zijn niet geraakt (45/45 in het bezoekerssegment). |
| **Inspanning** | Klein: analyse in PostHog (handover §6). Daarna eventueel een extra regel in `visitorFilter.ts`. |
| **Risico** | Een te streng filter haalt echte bezoekers weg. |
| **Kosten** | Geen. |
| **Afhankelijkheden** | Geen. |
| **Acceptatiecriteria** | 1. Een verdeling van het segment naar tijdzone, schermgrootte, sessieduur, `$pageleave` en `$web_vitals`. 2. Besluit wel of geen extra filterregel, met de verwachte omvang. 3. Elke nieuwe regel heeft een test in `visitorFilter.test.ts`. |
| **Opdracht** | 02 |

---

## P2

| # | Actie | Aanleiding en bewijs | Inspanning | Acceptatiecriteria | Opdracht |
|---|---|---|---|---|---|
| P2-1 | Kapotte filterregels in rapporten herstellen | F3: `scripts/daily-metrics.ts` breekt uit op `$geoip_country_code` (bestaat niet, altijd `?`). F4: `LIVE_VISITORS` filtert op `$raw_user_agent` (bestaat niet) | Klein | De landenregel weg of vervangen door tijdzone; de dode clausule weg; rapportuitkomsten gelijk of verklaard | 06 |
| P2-2 | Events die nooit binnenkwamen testen | §3.1 "Code": `compare_open`, `advice_compare_click`, `homepage_hero_cta_click`, `compare_select`, `brand_stick_click`, `select_search_result`, `interest_submit`, `shared_advice_opened`, `advice_shared`, `shoe_brand_card_click` | Klein | Per event een browsertest (zoals T1) die het event ziet, of een fix | 02 |
| P2-3 | Eén naam per stap in de stickwijzer | `quiz_start` = `advice_started`, `quiz_complete` = `advice_completed` (gelijke aantallen) | Klein | Besluit welke canoniek is; de andere blijft voor oude rapporten of vervalt met een breukdatum | 04 |
| P2-4 | `offer_block_view` in het schoenadvies | `ShoeAdviceView` gebruikt `OfferRows` zonder `OfferBlockView` | Klein | Een vertoning per schoen in het advies, `placement: schoenwijzer` | 03 |
| P2-5 | Toegestane waarden van `placement` vastleggen | `offer_block_view`, `offer_compare_click` hebben `placement: string` | Klein | Type `RetailerPlacement` of een eigen union; test | 02 |
| P2-6 | HockeyCity-actielink robuust maken | `shopPageTrackingUrl` vervangt `_` niet | Klein | Referentie zonder `_`; test met `card_chips` | 02 |
| P2-7 | `product_card_click` ook op `/sticks` en schoenen | Nu alleen `/zaalsticks` | Klein | Kaartklikken op alle lijsten, met positie | 04 |
| P2-8 | Interne apparaten bijhouden | `?intern=aan` per apparaat, zonder overzicht | Klein (proces) | Lijst van apparaten met vlag; controlepagina of -tekst | 02 |
| P2-9 | Autocapture-beleid vastleggen | Staat aan; de opdracht ging uit van uit | Klein (besluit) | Besluit: aan laten (nuttig als controlemeting, zie T2) of beperken met `autocapture.url_allowlist`/`element_allowlist` | 02 |

## P3

| # | Actie | Toelichting | Opdracht |
|---|---|---|---|
| P3-1 | Registry-test: elk event in `events.ts` heeft een zender en een regel in `docs/analytics.md` | Voorkomt dode events | 02 |
| P3-2 | Eén schrijfwijze voor properties | `cta_type` (snake) naast `ctaType`-stijl (camel) elders | 02 |
| P3-3 | Web Vitals per paginatype in een dashboard | `$web_vitals` komt al binnen | 05 |
| P3-4 | Opruimen campagne-events | `campaign_link_click` | 02 |
| P3-5 | Klik-ID naar netwerken voor koppeling met verkopen | Een anonieme klik-ID in sub-ID en event, om verkopen aan klikken te koppelen; vraagt privacy- en netwerkcheck | 02 |
