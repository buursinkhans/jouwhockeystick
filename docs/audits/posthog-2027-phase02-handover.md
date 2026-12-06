# PostHog-overdracht na opdracht 02 (voor analyse in PostHog)

**Datum:** 2026-12-06 · Vervangt waar het afwijkt `posthog-2027-chatgpt-handover.md`. Wat er is gebouwd staat in `posthog-2027-phase02-results.md`, de volledige uitleg per veld in `docs/analytics.md` (sectie "Winkelklik, herkomst en meetdefinities").

**Let op de ingangsdatum.** Alles hieronder over nieuwe velden en sub-ID's geldt vanaf de dag dat de PR van opdracht 02 live staat. Daarvoor ontbreken de nieuwe velden op oude events. Noteer die datum bij elke vergelijking. Datum van livegang: _in te vullen na de merge_.

## 1. Events en velden die veranderden

### `retailer_click`

Bestaande velden en waarden zijn gelijk gebleven (zie de eerste handover). Nieuw, allemaal optioneel:

| Veld | Type | Toegestane waarden | Ontbreekt wanneer |
|---|---|---|---|
| `network` | tekst | `bol_partner`, `tradetracker`, `awin`, `daisycon`, `odyssey` | vóór livegang |
| `page` | tekst | `home`, `sticks`, `zaalsticks`, `stickpagina`, `stickwijzer`, `vergelijk`, `versus`, `merk`, `kennis`, `blog`, `hockeyschoenen`, `schoenpagina`, `schoenmerk`, `schoenwijzer`, `zoeken`, `blackfriday`, `overig` | vóór livegang |
| `clickType` | tekst | `pointer` (linkerklik, tik, Ctrl/Cmd-klik), `keyboard`, `aux` (middenklik) | vóór livegang |
| `productSlug` | tekst | slug van stick of schoen | actiepagina; vóór livegang |
| `productType` | tekst | `stick`, `schoen`, `actie` | vóór livegang |
| `checked` | boolean | `true` = met de hand nagekeken, `false` = uit een winkelfeed | actiepagina; vóór livegang |
| `priceEur` | getal | euro | geen actuele prijs getoond |
| `shippingKnown` | boolean | `false` = `totalShownEur` is de prijs alleen | geen prijs getoond |
| `shippingEur` | getal | 0 = gratis; **ontbreekt = onbekend** | onbekend of geen prijs |
| `totalShownEur` | getal | het bedrag dat de bezoeker zag | geen prijs getoond |
| `isStrictlyLowest` | boolean | zie hieronder | onbekend |
| `lowestTied` | `true` | alleen samen met `isStrictlyLowest = false` | geen gedeelde laagste prijs |

**De vier toestanden van "laagste"** (alleen onder aanbiedingen met een actuele prijs, op voorraad en in de gekozen lengte):

| Toestand | `isStrictlyLowest` | `lowestTied` |
|---|---|---|
| Aantoonbaar de strikt laagste totaalprijs | `true` | ontbreekt |
| Meerdere winkels delen de laagste totaalprijs | `false` | `true` |
| Aantoonbaar niet de laagste | `false` | ontbreekt |
| Onbekend | ontbreekt | ontbreekt |

Filter nooit op `isStrictlyLowest != true` om "niet de laagste" te vinden: dat telt ook onbekend. Gebruik `isStrictlyLowest = false` voor "aantoonbaar niet de laagste of gedeeld". Een winkel met onbekende verzendkosten telt in de vergelijking met zijn prijs alleen.

**`placement` en `page`:** `placement` is nog steeds de plek van de knop (`compare_table`, `card_chips`, ...). Sinds 2026-12-01 is dat voor de winkelknop op een kaart overal `card_chips`; gebruik `page` (of `$pathname` bij oudere events) voor de pagina.

### Overig

- `offer_block_view`, `offer_compare_click`: `placement` heeft nu vaste waarden (`RETAILER_PLACEMENTS` in `src/lib/retailers.ts`, plus `sticky_bar` bij `offer_compare_click`). Geen nieuwe velden.
- `catalog_block_click`, `shoe_filter`, alle andere events: ongewijzigd. Wel gebruik: een winkelklik of schoenfilterkeuze binnen een contentblok geeft naast `retailer_click` of `shoe_filter` ook `catalog_block_click` (bewust niet uit de code gehaald). Tel `catalog_block_click` nooit mee bij winkelklikken of filters.
- Nieuwe events van 2026-12-05 (zie `docs/analytics.md`): `knowledge_to_product_click`, `length_table_click`, `length_calculator_used`, `length_calculator_product_click`, `filtered_product_view`.

## 2. Meetdefinities (vanaf 2026-12-07 voor de KPI)

| Maat | Events |
|---|---|
| Productinteresse | `product_card_click`, `brand_stick_click`, `advice_product_viewed` |
| Filtergebruik | `catalog_filter`, `shoe_filter`, `filtered_product_view` |
| Zoeken | `search`, `search_results`, `select_search_result` |
| Actieve productvergelijking | `compare_select`, `compare_open`, `advice_compare_click`, `versus_view` |
| Actieve prijsvergelijking | `offer_compare_click`, `compare_page_view` |
| Vergelijkvertoning | `offer_block_view` met `pricedCount >= 2` (een blok in beeld; niet elke winkelrij) |
| Winkelklik | `retailer_click` |
| Affiliateconversie | alleen uit het netwerk, met goedkeuringsstatus |

"Gebruik productvergelijker" = bezoeken (sessies) met een event uit de twee vergelijkgroepen. Vóór 2026-12-07 gold de oude lijst (ook kaartklikken, filters, `indoor_selection`, `catalog_block_click`); de reeks springt op die dag omlaag door de definitie, niet door gedrag.

**Cookieloos:** een bezoeker is een per dag wisselende hash (2 van 635 id's op meer dan één dag); een sessie loopt wel mee over navigaties. Terugkerende bezoekers en meerdaagse trechters zijn niet meetbaar. Zeg "bezoeken", niet "unieke mensen". Geen percentages met meer cijfers dan de aantallen dragen.

## 3. Filters voor PostHog-analyses

**Zo wil de site het zelf lezen.** Dit sluit het verdachte segment uit via de tijdzone, niet via Chrome of de verwijzer:

```sql
-- groep per event (eerste die past wint; ze tellen op tot het totaal)
multiIf(
  properties.$host NOT IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl'), 'development',
  match(coalesce(toString(properties.$browser), ''), '(?i)claude'), 'ai_agent',
  <technisch: tijdzone leeg of UTC, scherm 800x600, venster > 1,5x scherm, of browsernaam met bot/crawl/spider/slurp/headless/lighthouse/pagespeed/preview>, 'technical',
  NOT (tijdzone LIKE 'Europe/%' OR tijdzone in de extra Europese zones), 'outside',
  'visitor')
```

De volledige tekst staat in `trafficGroupsQuery` en `VISITOR_SEGMENT` (`src/analytics-report/visitorFilter.ts`), en in `docs/analytics.md` onder "Verkeersgroepen". PostHog zelf ziet een deel hiervan als "Regular" omdat de bot-classificatie van PostHog op de user agent leunt en die niet verdacht is.

Voor de plaats van een winkelklik over de wissel van 2026-12-01 heen:

```sql
-- component: productpagina en compare_table zijn één plek; de oude kaartplekken zijn card_chips
multiIf(toString(properties.placement) = 'productpagina', 'compare_table',
        toString(properties.placement) IN ('catalogus','zaalkeuze','vergelijk','artikel','schoenencatalogus'), 'card_chips',
        toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link',
        toString(properties.placement) = 'blackfriday', 'card_chips',
        coalesce(toString(properties.placement), ''))
```

(`placementComponentSql` in `src/analytics-report/placements.ts`.) De pagina van een event zonder `page` komt uit `shopPageSql(...)` in `src/lib/analytics/shopPage.ts`.

## 4. Het verdachte verkeerssegment (analyse 2026-12-06)

De eigenaar leverde een analyse aan; ik heb de cijfers met een asterisk zelf in PostHog nagerekend. Alleen aantallen, geen inhoud.

| Bevinding | Bron |
|---|---|
| *45 winkelklikken in 30 dagen; 39 op positie 1, 5 op 2, 1 op 3; PassaHockey 21 van 22 op positie 1 | nagerekend |
| *Van die 45 klikken hadden 25 een blok met één winkel (positie 1 is dan geen keuze). Bij blokken met meerdere winkels: 14 op positie 1, 5 op 2, 1 op 3 | nagerekend; let op bij conclusies over positie |
| *6 december: 138 paginaweergaven in 138 sessies, waarvan 137 direct desktop-Chrome | nagerekend |
| *Dat segment is sinds 5 december circa 16:00 UTC een constante stroom van 6 tot 10 paginaweergaven per uur, dag en nacht | nagerekend |
| *Tijdzones `Asia/Singapore`, `Asia/Shanghai`, enkele `America/Los_Angeles`; Chrome 148 tot 150; `$viewport_width` gelijk aan `$screen_width`; vrijwel elk id één paginaweergave; wisselende schermgroottes | nagerekend |
| *Pagina's: veel `/sticks`, `/vergelijk`, `/hockeyschoenen`, `/interesse`, daarnaast losse stick- en schoenpagina's en `/aanbod/...` | nagerekend |
| *Sinds 4 december 72 aanbodblokvertoningen (`offer_block_view`) in 70 sessies, 69 uit dit segment, 3 met een Europese tijdzone; geen winkelklik | nagerekend |
| *In onze rapporten (zie §3) vallen sinds 5 december van de 200 paginaweergaven van het segment 186 in `outside`, 13 in `technical` en 1 in `visitor`. Vóór 5 december bevatte hetzelfde Chrome-direct-segment 38 paginaweergaven in `visitor`: gewone bezoekers | nagerekend |
| 671 sessies, 28 met winkelklik; Google zonder UTM 87 sessies, 10 met klik, 17 klikken; 333 sessies direct desktop-Chrome met 95,8% één paginaweergave | aangeleverd, niet herberekend |
| Of het verkeer geautomatiseerd is | **vermoeden, niet bewezen** |

Conclusie voor analyse: de rapporten van de site tellen dit verkeer al niet mee, en wel via de tijdzone, niet via Chrome. Een regel op Chrome, desktop of een ontbrekende verwijzer zou ook gewone bezoekers raken (zie de 38 paginaweergaven van vóór 5 december) en winkelklikken verliezen. Er is geen zo'n regel toegevoegd.

### Komt het van onszelf?

Onderzocht in de repository, 2026-12-06:

| Proces | Gebruikt een JavaScript-browser tegen de live site? | Effect op PostHog |
|---|---|---|
| Alle geplande workflows en scripts (`technical-seo`, `search-console`, `seo-kansen`, `security-check`, `check-domain-redirects`, `indexnow`, `dagcijfers`, catalogus- en feedcontroles) | Nee: alleen `fetch` of `curl`, zonder JavaScript | Geen events |
| `social-render` en `video-publiceren` (Playwright en Chromium) | Nee: ze tekenen studio-HTML en media, niet de live site | Geen events; zou het toch gebeuren dan filtert de SDK ze (zie onder) |
| Lokale tests en schermafdrukken door mij en de eigenaar | Alleen op `localhost` of previews | Geen events: PostHog laadt alleen op `jouwhockeystick.nl` |
| IndexNow-melding bij elke deploy | Geen eigen browser; Bing en andere zoekmachines kunnen daarna zelf pagina's ophalen | Het uurpatroon (constant, dag en nacht) volgt de deploys niet: die zijn gebundeld en wisselend. Geen aanwijzing |
| Netlify-previews | Niet getrackt | Geen events |

Dus: **geen eigen proces veroorzaakt dit verkeer, voor zover uit de repository vast te stellen.** Niet vast te stellen vanuit de repository: monitoringdiensten buiten GitHub (uptimecontrole, linkchecker, SEO-tools van derden of van de eigenaar), AI-agents of browsers die de eigenaar of een agent elders draait (Claude in Chrome, cloudroutines, de Marketingstudio) en Netlify-instellingen. Vraag aan de eigenaar: welke geplande controles of agents bestaan er buiten de repository?

### Eigen automatisering herkenbaar of buiten de statistieken

- **PostHog-SDK:** stuurt niets uit een browser met `navigator.webdriver = true` of een bekende bot-user-agent (`opt_out_useragent_filter` staat niet aan). Playwright, Puppeteer en Selenium vallen daar dus onder.
- **Nieuw in opdracht 02:** de site behandelt zo'n browser ook als "intern": geen PostHog, en ook geen eigen funnel-events en geen Simple Analytics-events (`isAutomatedBrowser` in `src/lib/analytics/internal.ts`).
- **Eigen script zonder `webdriver`** (bijvoorbeeld een Chrome met debugpoort): voeg `jhs-intern` toe aan de user agent, of open eenmalig `/?intern=aan` in het profiel van het script. Dat staat ook in `docs/analytics.md`.
- Geen generieke uitsluiting van Chrome, desktop of een ontbrekende verwijzer.

## 5. Gecontroleerde browsertests (2026-12-06)

Productie-build lokaal, headless Chrome, de metingen afgevangen op de browser; geen echte klik op een winkel of netwerk.

| Event | Handeling | Uitkomst |
|---|---|---|
| `homepage_hero_cta_click` | klik op de drie hero-routes | `cta_type` `field`, `indoor`, `stickwijzer` met `destination` `/sticks`, `/zaalsticks`, `/stickwijzer`; elk één event |
| `knowledge_to_product_click` | klik op een link in een productblok en op een gewone tekstlink in een artikel | `componentType` `productblok` met `filterTypes` `carbon`, `filterValues` `tot-30`; en `tekstlink` zonder filters |
| `length_table_click` | klik op "Sticks in 34"" in de lengtetabel | één event met `lengthInch` 34; geen `knowledge_to_product_click` erbij |
| `length_calculator_used` | 175 cm invullen, daarna 176 cm | één event met `lengthInch` 36.5; geen tweede event bij dezelfde geadviseerde maat; de lichaamslengte zit nergens in het event |
| `length_calculator_product_click` | klik op een link uit het advies | één event; geen `knowledge_to_product_click` erbij |

Eerder in dezelfde ronde: winkelklikken met linkerklik, Ctrl-klik, middenklik en Enter geven elk één `retailer_click`; rechtermuisklik geeft er geen.

**Waarom ze nog niet in PostHog stonden:** `knowledge_to_product_click`, `length_*` en `filtered_product_view` staan pas sinds 2026-12-05 live; `homepage_hero_cta_click` sinds 2026-12-03, toen er tot de audit van 2026-12-06 circa 32 homepageweergaven waren, waarvan 2 uit het verdachte segment. Dat de hero-knoppen niet zijn aangeklikt past bij het kleine aantal gewone bezoekers; de code werkt (test hierboven).

## 6. Aanbevolen validatiequeries na de deployment

1. **Nieuwe velden komen binnen:** `SELECT count(), countIf(JSONHas(toString(properties), 'productSlug')), countIf(JSONHas(toString(properties), 'clickType')), countIf(JSONHas(toString(properties), 'network')) FROM events WHERE event = 'retailer_click' AND timestamp > <livegang>`. Verwacht: alle drie gelijk aan het totaal.
2. **Sub-ID met pagina in de partnerlink** (via autocapture): `SELECT count() FROM events WHERE event = '$autocapture' AND timestamp > <livegang> AND (position(elements_chain_href, '_card_chips') > 0 OR position(elements_chain_href, '-card-chips') > 0)`. En controleer in de rapporten van bol.com, TradeTracker, Awin, Daisycon en Odyssey dat de eerste klikken verschijnen.
3. **Zoektekst weg:** `SELECT count() FROM events WHERE timestamp > <livegang> AND (position(toString(properties.$current_url), '/zoeken?') > 0 OR position(toString(properties.$referrer), '/zoeken?') > 0)`. Verwacht: 0.
4. **Klikken per `clickType`** na een week: aandeel `aux` en `keyboard` (hoe groot was de ondertelling?).
5. **Vier toestanden van laagste** per `placement`: tel `isStrictlyLowest` true, false met en zonder `lowestTied`, en afwezig. Afwezig hoort bij kaarten met één winkel te overheersen.
6. **Individuele vergelijking van de twee klikregistraties:** elk automatisch geregistreerde winkelklik heeft een `retailer_click` van hetzelfde id binnen enkele seconden. Vóór de wijziging: 45 van 45 en 45 van 45 (laatste 30 dagen, 2026-12-06).
7. **Verkeersgroepen per week** met `trafficGroupsQuery`: volgt het verdachte segment nog `outside` en `technical`? Komt er een groep in `visitor` bij?
8. **Positie na het filteren op blokken met meerdere winkels:** zie §4, 25 van de 45 klikken kwamen uit een blok met één winkel.

## 6b. Metingen die na de deployment gecontroleerd moeten worden (handmatig)

- De rapporten van de vijf netwerken tonen de eerste `<pagina>_card_chips`-klikken (maximale lengte en toegestane tekens van elk netwerk zijn niet in de repository te controleren).
- De KPI "Gebruik productvergelijker" springt op 2026-12-07 omlaag; vergelijk niet over die grens heen.
- Autocapture: de volumes (nu 24% van de events); herzien als het verkeer vervijfvoudigt.

## 7. Afhankelijkheden voor opdracht 03 (nog niet gebouwd)

- **Een blok in beeld is geen winkel in beeld.** `offer_block_view` zegt dat een blok voor minstens 40% zichtbaar was (`placement`, `offerCount`, `pricedCount`). Rijen kunnen ingeklapt zijn ("Toon nog N winkels"; hoogstens twee rijen in een advies); een productkaart toont één winkel. Een vertoning per winkel moet dus per rij of knop gemeten worden, niet per blok.
- **Zelfde sleutels als de klik:** `retailer`, `placement`, `page`, `productSlug`, `productType`, `checked`, `position`, `offerCount`, `priceShown`, `totalShownEur`, `shippingKnown`, `isStrictlyLowest`, `lowestTied`. Dan is een klikratio per winkel en positie te berekenen met een gewone join op sessie, `productSlug`, `retailer` en `placement`.
- **Eén vertoning per paginaweergave en winkel**, en alleen met een actuele prijs als `priceShown` waar is.
- **Het verdachte segment** moet in elke ratio buiten de noemer blijven (via `outside`/`technical`), anders is de klikratio te laag. Dat geldt in het bijzonder voor vertoningen: 69 van de 72 blokvertoningen sinds 4 december komen uit dat segment.
- **Cookieloos:** koppeling vertoning en klik is binnen één sessie of dag betrouwbaar, niet daarbuiten.
- **Geen nieuwe klik-ID's** of persistente identificatie (buiten scope).

## 8. Vragen die de repository niet beantwoordt

1. Welke geplande controles, monitoring en agents draaien buiten de repository en bezoeken de site met een browser?
2. Hoeveel klikken en verkopen tellen de vijf netwerken, en komen de eerste `<pagina>_card_chips`-sub-ID's goed aan?
3. Welke rechten heeft de persoonlijke API-sleutel van de rapporten? De code gaat uit van alleen "Query Read".
4. Waarom heeft het project geen GeoIP-velden (`anonymize_ips` staat aan; of dat de oorzaak is, is niet vastgesteld)?
5. Krijgt een tweede tabblad in dezelfde browser hetzelfde `$session_id`?
6. Wat betekent `cookieless_server_hash_mode: 2` in de projectinstellingen precies voor het wisselen van bezoeker-id's en sessies? De metingen (2 van 635 id's op meer dan één dag) staan vast, de verklaring niet.
7. Welke eigen apparaten hebben `?intern=aan`?
8. Besluit over het verwijderen of anonimiseren van de 72 events met zoektekst (zie het beslisvoorstel in de resultaten).
