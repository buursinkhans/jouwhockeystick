# Opdracht 03: overdracht voor de PostHog-analyse (winkelvertoningen)

Voor wie dashboards en analyses bouwt op `retailer_impression`. Alles hieronder is gebouwd en getest in code; er staat nog geen vertoning in PostHog tot de wijziging live is. Resultaten en onderbouwing: `posthog-2027-phase03-results.md`. Definities van opdracht 02 (`retailer_click`, verkeersgroepen, cookieloze grenzen): `posthog-2027-phase02-handover.md`.

## 0. Livegang: werkelijke datum en tijd (in te vullen na de build)

Niets hieronder geldt vóór de wijziging **in productie staat**. De site wordt één keer per dag gebouwd (besluit eigenaar, decision log 2026-12-06): de livegang is de eerste geplande build na de merge, niet het moment van de merge. Opdracht 03 wordt pas gemerged nadat opdracht 02 in productie is gevalideerd.

| Onderdeel | Waarde |
|---|---|
| Merge-commit | _in te vullen_ |
| **Livegang (UTC)** | _in te vullen na de build_ |
| Livegang (Amsterdam) | _in te vullen_ |
| Eerste volle dag met `retailer_impression` (Amsterdam) | _in te vullen: de dag na de livegang_ |
| Eerste volle dag waarop `offer_block_view` ook in de schoenwijzer staat | _dezelfde dag_ |
| Controle na de livegang (onderdeel 7): datum, tijd, uitkomst | _in te vullen_ |

Stel de livegang vast met `https://jouwhockeystick.nl/version.txt` (eerste regel = live commit, tweede regel = bouwdatum) en de run *Geplande publicatie* van die ochtend. Neem niet aan.

## 1. Het event

Naam: **`retailer_impression`**. Alleen naar PostHog, nooit naar Simple Analytics (`POSTHOG_ONLY_EVENTS` in `src/lib/analytics/track.ts`).

Eén event betekent: één winkelknop van één winkel, voor één product, op één plek op de pagina, is in beeld geweest (onderdeel 2), en dit is de eerste keer dat dit in deze paginaweergave gebeurt (onderdeel 3).

Het event heeft **dezelfde eigenschappen als `retailer_click`**, met dezelfde namen, datatypes en toegestane waarden, plus `trigger`. Het is dezelfde functie (`retailerContext` in `src/lib/analytics/retailerClick.ts`) die de eigenschappen van klik en vertoning samenstelt. Een vertoning en de klik erna kunnen dus niet uiteenlopen.

| Eigenschap | Type | Toegestane waarden en betekenis |
|---|---|---|
| `retailer` | string | `bolcom`, `passasports`, `plutosport`, `hockeycity`, `daka`, `decathlon`, `jumbosports` |
| `brand` | string | Merknaam; `actie` bij een actiepagina |
| `productName` | string | Naam van het product (bij een actiepagina: "<winkel> actiepagina") |
| `placement` | string | `stickwijzer`, `productpagina`, `catalogus`, `vergelijk`, `zaalkeuze`, `schoenpagina`, `schoenencatalogus`, `schoenwijzer`, `blackfriday`, `versus`, `artikel`, `compare_table`, `card_chips`. Oude waarden blijven bestaan op oude klikken; een nieuwe vertoning heeft alleen de huidige plekken (`compare_table`, `card_chips`, `stickwijzer`, `schoenpagina`, `schoenwijzer`, `versus`, `blackfriday`). Lees ze via `placementComponentSql` |
| `linkType` | string | `product`, `search`, `actie` |
| `network` | string | `bol_partner`, `tradetracker`, `awin`, `daisycon`, `odyssey` |
| `page` | string | De soort pagina (`shopPageOf`): `home`, `sticks`, `zaalsticks`, `stickpagina`, `merk`, `kennis`, `blog`, `stickwijzer`, `vergelijk`, `versus`, `hockeyschoenen`, `schoenpagina`, `schoenmerk`, `schoenwijzer`, `blackfriday`, `zoeken`, `overig`. Ontbreekt als de pagina niet bekend is |
| `productSlug` | string | Stabiele sleutel van de stick of schoen. Ontbreekt bij een actiepagina |
| `productType` | string | `stick`, `schoen`, `actie` |
| `checked` | boolean | `true` = door ons met de hand gecontroleerd; `false` = uit een winkelfeed. Ontbreekt bij een actiepagina |
| `position` | number | Plek van de winkel in de gesorteerde lijst (1 = bovenaan). Op een productkaart altijd 1 |
| `offerCount` | number | **Beschikbare** winkels: alle winkels die dit product verkopen (zelfde definitie als op `retailer_click`) |
| `presentedCount` | number | **Gepresenteerde** knoppen in dit blok op dat moment: een productkaart toont er 1 van `offerCount`; een ingeklapt blok toont de open rijen. Nieuw in opdracht 03, ook op `retailer_click` |
| `pricedCount` | number | Winkels met een actuele prijs (hoogstens 14 dagen oud, op voorraad, in de gekozen lengte). Nieuw in opdracht 03, ook op `retailer_click` |
| `priceShown` | boolean | Of op de knop een actueel bedrag stond |
| `priceEur` | number | Getoonde productprijs, afgerond op eurocenten. Ontbreekt zonder getoonde prijs |
| `shippingKnown` | boolean | `false` = het getoonde bedrag is de prijs zonder verzending. Ontbreekt zonder getoonde prijs |
| `shippingEur` | number | Alleen als de verzendkosten bekend zijn; gratis is `0`; onbekend ontbreekt, nooit 0 |
| `totalShownEur` | number | Het bedrag dat de bezoeker zag: prijs plus verzending, of de prijs alleen als de verzending onbekend is |
| `isStrictlyLowest` | boolean | `true` = aantoonbaar de strikt laagste totaalprijs; `false` = aantoonbaar niet; ontbreekt = onbekend (ook als verzendkosten ontbreken) |
| `lowestTied` | boolean | Alleen `true`, alleen samen met `isStrictlyLowest: false`: een andere winkel heeft precies dezelfde laagste totaalprijs |
| `isLowestShown` | boolean | Het getoonde bedrag was het laagste (of gedeeld laagste) van de bedragen die de bezoeker kon vergelijken. Zegt niets over het echte totaal |
| `trigger` | string | `visible` = minstens 500 ms voor minstens de helft in beeld; `click` = de bezoeker klikte eerder, de vertoning is door de klik bevestigd. **Alleen op `retailer_impression`** |
| `adviceRole`, `adviceRank`, `adviceRoute`, `budgetBand`, `replacementReason` | string, number | Alleen binnen een stickwijzer-advies, zoals op de klik (opdracht 02-sectie "Wat een klik uit de stickwijzer vastlegt") |
| `segment`, `group` | string | Alleen een schoen met een prijssegment: `instap`/`midden`/`top` en `senior`/`junior` |
| `fromSearch` | boolean | Alleen `true`: de pagina is bereikt via de zoekfunctie in dezelfde bezoek. Zegt niets over de zoekterm |

Standaard PostHog-eigenschappen (`$session_id`, `$host`, `$browser`, `$timezone`, `$current_url`, enzovoort) komen mee zoals bij elk event. Er staat **geen** affiliate-URL, zoektekst, lichaamslengte, antwoord uit een gedeeld advies of eigen identificatie in.

**Onbekend is nooit nul of false.** Een ontbrekend veld betekent onbekend of niet van toepassing. Lees `priceEur`, `shippingEur` en `isStrictlyLowest` dus met `JSONHas(toString(properties), '<veld>')`, niet met een vergelijking op 0 of 'false'.

## 2. Wat telt als een vertoning

Vier dingen die niet door elkaar mogen:

| Begrip | Wat het is | Waar het staat |
|---|---|---|
| **Beschikbare aanbieder** | Een winkel die dit product heeft (`offerCount`) | Op elke klik en vertoning |
| **Gepresenteerde aanbieder** | Een winkel waarvan de knop in de pagina staat (`presentedCount`). Een ingeklapte rij of een niet getoonde winkel op een productkaart is niet gepresenteerd | Idem |
| **Zichtbare aanbieder** | Een gepresenteerde knop die voldoende lang in beeld was: één `retailer_impression` | Dit event |
| **Aangeklikte aanbieder** | Een uitgaande klik | `retailer_click` |

De drempel: **minstens 50% van de knop binnen het scherm, minstens 500 milliseconden aaneengesloten, terwijl het tabblad op de voorgrond staat.** Eén gedeelde `IntersectionObserver` met drempel 0,5 en één timer per knop die op dat moment in beeld is. Geen scroll-listener, geen polling.

Waarom deze waarden: de knoppen zijn laag (rijen en kaartknoppen van 44 tot 56 px), dus 50% betekent dat de bezoeker de knop kan lezen en aantikken; een halve seconde sluit een snelle scrol uit, waarin niets gelezen wordt (browsertest: 12 scrolstappen van 60 ms registreren alleen de knoppen op de plek waar de pagina stilstaat); en een tabblad op de achtergrond telt niet. Dit is een voorgestelde drempel, geen industriestandaard. Een knop die hoger is dan twee schermen kan de 50% niet halen; zo'n knop bestaat op de site niet.

Een knop die niet getoond wordt, wordt niet geregistreerd: een ingeklapte rij staat niet in de pagina, en een knop in een gesloten blok of met `display: none` heeft geen vlak en is dus nooit half in beeld. Een rij die de bezoeker opent, telt pas als hij in beeld is en aan de drempel voldoet.

**Een snelle klik** (voor de 500 ms voorbij zijn): een klik is bewijs dat de knop in beeld was. Vlak voor het `retailer_click`-event gaat één `retailer_impression` met `trigger: click`, met dezelfde eigenschappen. Is de vertoning al geregistreerd (`trigger: visible`), dan komt er geen tweede. Zo heeft elke klik een vertoning en nooit twee. Zonder `IntersectionObserver` (een heel oude browser) ontstaan alleen vertoningen door een klik.

## 3. Ontdubbeling

Per **paginaweergave** hoogstens één vertoning per `retailer | productSlug (of productName) | placement | position | priceShown | totalShownEur | shippingKnown` (`impressionKey`). De administratie zit in het geheugen van de pagina, niet in opslag, cookie of identificatie, en wordt gewist bij een nieuwe pagina.

| Situatie | Resultaat |
|---|---|
| Terugscrollen, opnieuw in beeld | geen nieuwe vertoning |
| Re-render, React StrictMode, remount van dezelfde knop | geen nieuwe vertoning |
| Tabblad weg en terug | geen nieuwe vertoning (de timer pauzeert en begint opnieuw; is de knop al geteld, dan niet nog eens) |
| Inklappen en opnieuw openen van dezelfde rij | geen nieuwe vertoning |
| Een andere winkel, een ander product of een andere plek op de pagina | een eigen vertoning |
| Hetzelfde product in een kaart en in de tabel | twee vertoningen (twee plekken) |
| Maatkeuze verandert bedrag of positie | één extra vertoning voor wat nu getoond wordt; terug naar een eerder getoonde stand telt niet nog eens |
| Winkelvolgorde verandert | zelfde als hierboven: andere `position`, dus een nieuwe vertoning |
| Nieuwe paginaweergave (andere pagina, of dezelfde pagina na weggaan en terugkomen) | alles telt opnieuw |

Een gewijzigde commerciële context rechtvaardigt een nieuwe vertoning als de bezoeker iets anders ziet: een ander bedrag, een andere positie, een andere verzendstatus. `presentedCount`, `pricedCount` en `isStrictlyLowest` horen er niet bij: een rij die al geteld is, krijgt niet opnieuw een vertoning omdat het blok daarna uitgeklapt is.

## 4. KPI-definities

Alle maten gebruiken **dezelfde periode, dezelfde plek, dezelfde verkeersfilters en dezelfde commerciële context** voor teller en noemer, en tellen alleen dagen vanaf de eerste volle dag na de livegang. Klikken van vóór de livegang hebben geen vertoning en horen niet in een noemer.

| KPI | Definitie |
|---|---|
| Winkelvertoningen | Aantal `retailer_impression` |
| Winkelklikken | Aantal `retailer_click` |
| **Klikken per 100 vertoningen** | `100 * klikken / vertoningen` in dezelfde context. Een bezoeker kan meer dan eens klikken, dus dit kan boven 100 komen en is **geen percentage unieke bezoekers** |
| Vertoningsconversie | Vertoningen waarop minstens één klik volgt, gedeeld door vertoningen. Alleen te gebruiken met de contextsleutel `sessie, winkel, productSlug, placement, position` (query 10) en alleen als query 10 laat zien dat vrijwel geen klik zonder vertoning bestaat |
| Sessieconversie per winkel | Sessies met minstens één klik op die winkel, gedeeld door sessies met minstens één vertoning van die winkel (query 3). Sessies met een klik maar zonder vertoning staan er apart bij |
| Conversie per positie | Klikken en vertoningen per `position` (query 4); positie 1 en overige posities apart |
| Keuze versus één aanbieder | `offerCount = 1` (één aanbieder), `offerCount > 1` en `presentedCount = 1` (meerdere beschikbaar, één getoond), `presentedCount > 1` (meerdere getoond), telkens positie 1 apart van positie 2 en hoger (query 5) |
| Prijsgerelateerde conversie | Per prijspositie: aantoonbaar laagste, gedeeld laagste, aantoonbaar niet de laagste, onbekend, geen prijs getoond (query 6). Alleen blokken waar vergeleken kan worden (`pricedCount >= 2`) |
| Aandeel in aanbod en klikken | Aandeel van een winkel in vertoningen, in klikken en het verschil (query 13): verklaart of een winkel veel klikken krijgt omdat hij vaak getoond wordt of omdat bezoekers hem vaker kiezen |

Regels voor de rapportage:

- Een ontbrekende vertoning is geen nul. Staat een winkel niet in de vertoningen maar wel in de klikken, dan is dat een ontbrekende koppeling (query 10); geen conversie van 0 of oneindig.
- Gebruik geen join tussen klikken en vertoningen. Tel beide in één `GROUP BY` met `countIf` (queries 3 en 10); een join op winkel, product en plek vermenigvuldigt de aantallen.
- Meng klikken van vóór de livegang niet met vertoningen van erna.
- Toon aantallen naast elk percentage. **Voorstel voor leesbaarheid (nog geen besluit):** onder 100 vertoningen of 10 klikken in een rij: "indicatief"; daarboven pas vergelijken. De huidige aantallen (45 klikken in 30 dagen) zijn klein; de eerste weken geven richting, geen bewijs.
- Eén winkel zonder concurrent (`offerCount = 1`) zegt niets over de aantrekkingskracht van een positie. De 25 van de 45 klikken die uit zo'n blok kwamen, waren er geen keuze: houd ze apart.

## 5. Verkeer en filters

De vijf groepen uit opdracht 02 blijven: `visitor`, `outside`, `technical`, `ai_agent`, `development`. Een vertoning heeft dezelfde browser-, tijdzone- en schermeigenschappen als elk ander event, dus **dezelfde filter** werkt op klik en vertoning. Gebruik in elke commerciële query hetzelfde filter voor beide.

De `visitor`-groep is een **rapportagefilter**, geen bewijs dat elke sessie in die groep een mens is. Elk event valt in precies één groep; de ruwe metingen blijven in PostHog staan en er wordt niets verwijderd. Er zijn geen nieuwe regels toegevoegd voor Chrome, desktop, direct verkeer of een ontbrekende verwijzer.

- Interne bezoeken (`?intern=aan`) en eigen geautomatiseerde browsers (`navigator.webdriver` of `jhs-intern` in de user agent) sturen geen vertoning: `trackEvent` slaat ze over, net als bij elk ander event. Getest.
- **Belangrijk voor de noemer:** sinds 2026-12-05 komt een groot deel van het verkeer van een verdacht segment (zie opdracht 02). Zo'n bezoek krijgt wel vertoningen als de pagina's in beeld komen. Zonder het filter zouden de vertoningen opgeblazen zijn en de klikken per 100 vertoningen te laag. Het filter staat daarom in elke query hieronder en query 9 laat zien hoe de vertoningen over de groepen verdeeld zijn.

Het filter (`VISITOR` uit `src/analytics-report/visitorFilter.ts`), hieronder `{VISITOR}`:

```sql
NOT (match(coalesce(toString(properties.$browser), ''), '(?i)claude')) AND NOT (coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview')) AND (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik'))
```

en, voor query 9, de groepsindeling (`TRAFFIC_SEGMENT(LIVE_HOSTS)`), hieronder `{TRAFFIC_SEGMENT}`:

```sql
multiIf(properties.$host NOT IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl'), 'development', multiIf(match(coalesce(toString(properties.$browser), ''), '(?i)claude'), 'ai_agent', coalesce(toString(properties.$timezone), '') IN ('', 'UTC', 'Etc/UTC', 'Etc/Unknown') OR (coalesce(toFloat(properties.$screen_width), 0) = 800 AND coalesce(toFloat(properties.$screen_height), 0) = 600) OR (coalesce(toFloat(properties.$screen_width), 0) > 0 AND coalesce(toFloat(properties.$viewport_width), 0) > 1.5 * coalesce(toFloat(properties.$screen_width), 0)) OR match(coalesce(toString(properties.$browser), ''), '(?i)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview'), 'technical', NOT (coalesce(toString(properties.$timezone), '') LIKE 'Europe/%' OR coalesce(toString(properties.$timezone), '') IN ('Arctic/Longyearbyen', 'Asia/Famagusta', 'Asia/Nicosia', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Faroe', 'Atlantic/Madeira', 'Atlantic/Reykjavik')), 'outside', 'visitor'))
```

## 6. Cookieloze grenzen

- Geen bezoekers-ID, geen cookie, geen opslag. PostHog werkt in `cookieless_mode: 'always'`; het ID wisselt dagelijks. Een koppeling tussen vertoning en klik kan alleen **binnen één sessie** (`$session_id`), binnen één dag. Over dagen heen is geen koppeling mogelijk en wordt geen koppeling gemaakt.
- Daardoor geen terugkerende bezoekers en geen trechters over meerdere dagen. Een bezoeker die op maandag een winkel ziet en op dinsdag klikt, telt als vertoning zonder klik en als klik zonder vertoning.
- De sessie loopt door over pagina's heen (client-side navigatie). Vertoningen en klikken in één sessie op verschillende pagina's vallen onder dezelfde `$session_id`; koppel daarom altijd ook op `productSlug`, `placement` en `position` (query 10), niet op de sessie alleen.
- Er is **geen presentatie-ID** toegevoegd: sessie, winkel, product, plek en positie zijn genoeg om vertoning en klik te koppelen, en query 3 en 10 tellen beide in één groep, zonder join. Alleen na een maatkeuze kan dezelfde winkel, plek en positie met een ander bedrag voorkomen (twee vertoningen, één klik): dat geeft hoogstens een lichte onderschatting van de vertoningsconversie, nooit een vermenigvuldiging van aantallen.

## 7. Historische vergelijkbaarheid

- `retailer_click` blijft ongewijzigd, op twee extra eigenschappen na (`presentedCount`, `pricedCount`). Bestaande queries en rapporten lezen ze niet en blijven gelijk. Klikken van vóór de livegang hebben die twee velden niet.
- `offer_block_view` heeft dezelfde betekenis. Nieuw: het schoenwijzer-advies stuurt het nu ook (plek `schoenwijzer`). De KPI "Prijsvergelijking bekeken" (blokken met `pricedCount >= 2`) telt vanaf de livegang dus ook de schoenwijzer: een kleine, verklaarbare stijging die niets met gedrag te maken heeft. Noteer de livegangsdatum bij die reeks.
- Er is geen terugwerkende vertoning: de reeks `retailer_impression` begint op de livegang.
- Een bezoeker met een tabblad dat vóór de livegang openstond, draait nog de oude code. Zijn klikken hebben geen vertoning en geen `presentedCount`. Tel voor "moet kloppen" vanaf **één volle dag na de livegang**.

## 8. Queries

Alle queries zijn syntactisch getest op de huidige gegevens (zonder vertoningen geven ze nul in de vertoningskolom). `<start>` is het begin van de eerste volle dag na de livegang (UTC, `toDateTime('JJJJ-MM-DD 00:00:00')`), `{VISITOR}` en `{TRAFFIC_SEGMENT}` staan in onderdeel 5. Actiepagina's (`linkType = 'actie'`) hebben geen product en blijven buiten de winkelconversie.

**Direct bruikbaar na de livegang:** 9 (verkeerskwaliteit), 10 (klikken zonder vertoning), 11 (soort vertoning) en 12 (volume). **Betekenisvol zodra er genoeg data is** (zie de leesregel in onderdeel 4): 1 tot 8 en 13.

### 1. Vertoningen en klikken per winkel

```sql
SELECT toString(properties.retailer) AS winkel, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY winkel ORDER BY vertoningen DESC
```

### 2. Klikken per 100 vertoningen per winkel

Alleen winkels met minstens 100 vertoningen. Toon altijd de aantallen ernaast.

```sql
SELECT toString(properties.retailer) AS winkel, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  round(100 * countIf(event = 'retailer_click') / nullIf(countIf(event = 'retailer_impression'), 0), 1) AS klikken_per_100_vertoningen
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY winkel HAVING vertoningen >= 100 ORDER BY klikken_per_100_vertoningen DESC
```

### 3. Sessieconversie per winkel

Eén `GROUP BY` per sessie en winkel, geen join: klikken en vertoningen kunnen niet vermenigvuldigen. `sessies_klik_zonder_vertoning` hoort bij nieuwe code 0 te zijn; een positief aantal zijn tabbladen met oude code of een ontbrekende koppeling.

```sql
SELECT winkel, countIf(v > 0) AS sessies_met_vertoning, countIf(v > 0 AND k > 0) AS sessies_met_klik, countIf(k > 0 AND v = 0) AS sessies_klik_zonder_vertoning,
  round(100 * countIf(v > 0 AND k > 0) / nullIf(countIf(v > 0), 0), 1) AS sessieconversie_pct
FROM (
  SELECT toString(properties.$session_id) AS sessie, toString(properties.retailer) AS winkel, countIf(event = 'retailer_impression') AS v, countIf(event = 'retailer_click') AS k
  FROM events
  WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
  GROUP BY sessie, winkel
)
GROUP BY winkel ORDER BY sessies_met_vertoning DESC
```

### 4. Conversie per positie

```sql
SELECT if(toInt(properties.position) >= 4, '4+', toString(toInt(properties.position))) AS positie, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  round(100 * countIf(event = 'retailer_click') / nullIf(countIf(event = 'retailer_impression'), 0), 1) AS klikken_per_100_vertoningen
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND JSONHas(toString(properties), 'position') AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY positie ORDER BY positie
```

### 5. Eén aanbieder, meerdere beschikbaar of meerdere getoond

De drie groepen uit onderdeel 4, met positie 1 apart. Alleen events met `presentedCount` (dus van na de livegang).

```sql
SELECT multiIf(toInt(properties.offerCount) <= 1, '1 één aanbieder', toInt(properties.presentedCount) <= 1, '2 meerdere beschikbaar, één getoond', '3 meerdere getoond') AS keuze,
  if(toInt(properties.position) = 1, 'positie 1', 'positie 2+') AS plek,
  countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  round(100 * countIf(event = 'retailer_click') / nullIf(countIf(event = 'retailer_impression'), 0), 1) AS klikken_per_100_vertoningen
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND JSONHas(toString(properties), 'presentedCount') AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY keuze, plek ORDER BY keuze, plek
```

### 6. Conversie naar de aantoonbaar goedkoopste aanbieder

Alleen blokken met minstens twee winkels met een actuele prijs. "Onbekend" is een eerlijke groep, geen fout.

```sql
SELECT multiIf(toString(properties.priceShown) != 'true', '5 geen prijs getoond',
    NOT JSONHas(toString(properties), 'isStrictlyLowest'), '4 onbekend',
    toString(properties.isStrictlyLowest) = 'true', '1 aantoonbaar laagste',
    JSONHas(toString(properties), 'lowestTied'), '2 gedeeld laagste', '3 aantoonbaar niet de laagste') AS prijspositie,
  countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  round(100 * countIf(event = 'retailer_click') / nullIf(countIf(event = 'retailer_impression'), 0), 1) AS klikken_per_100_vertoningen
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND JSONHas(toString(properties), 'pricedCount') AND toInt(properties.pricedCount) >= 2 AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY prijspositie ORDER BY prijspositie
```

### 7. Productkaart versus vergelijkingstabel

`card_chips` is de directe knop op een productkaart, `compare_table` de rijen van "Waar te koop". Oude plekwaarden worden gelezen als het onderdeel dat ze waren (`src/analytics-report/placements.ts`).

```sql
SELECT onderdeel, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken,
  round(100 * countIf(event = 'retailer_click') / nullIf(countIf(event = 'retailer_impression'), 0), 1) AS klikken_per_100_vertoningen
FROM (
  SELECT event, multiIf(toString(properties.placement) = 'productpagina', 'compare_table', toString(properties.placement) IN ('catalogus', 'zaalkeuze', 'vergelijk', 'artikel', 'schoenencatalogus'), 'card_chips', toString(properties.placement) = 'blackfriday' AND toString(properties.linkType) = 'actie', 'actie_link', toString(properties.placement) = 'blackfriday', 'card_chips', toString(properties.placement)) AS onderdeel
  FROM events
  WHERE event IN ('retailer_impression', 'retailer_click') AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
)
GROUP BY onderdeel ORDER BY vertoningen DESC
```

### 8. Winkelprestaties per productcategorie en paginasoort

```sql
SELECT toString(properties.productType) AS soort, toString(properties.page) AS pagina, toString(properties.retailer) AS winkel,
  countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken
FROM events
WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY soort, pagina, winkel ORDER BY vertoningen DESC LIMIT 100
```

### 9. Verkeerskwaliteit van de vertoningen

Ruwe vertoningen per verkeersgroep, **zonder** het bezoekersfilter, over alle hosts. Hier zie je hoeveel van de ruwe vertoningen buiten de commerciële rapportage vallen.

```sql
SELECT {TRAFFIC_SEGMENT} AS groep, count() AS vertoningen, uniq(toString(properties.$session_id)) AS sessies
FROM events
WHERE event = 'retailer_impression' AND timestamp >= <start>
GROUP BY groep ORDER BY vertoningen DESC
```

### 10. Klikken zonder passende vertoning

Eén `GROUP BY` op sessie, winkel, product, plek en positie. Verwacht na een dag na de livegang bijna nul; elke klik zonder vertoning is een koppelfout of een oude tab.

```sql
SELECT count() AS contexten_met_klik, countIf(vertoningen = 0) AS contexten_zonder_vertoning, sumIf(klikken, vertoningen = 0) AS klikken_zonder_vertoning, sum(klikken) AS klikken_totaal
FROM (
  SELECT toString(properties.$session_id) AS sessie, toString(properties.retailer) AS winkel, toString(properties.productSlug) AS product, toString(properties.placement) AS plek, toString(properties.position) AS positie,
    countIf(event = 'retailer_click') AS klikken, countIf(event = 'retailer_impression') AS vertoningen
  FROM events
  WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
  GROUP BY sessie, winkel, product, plek, positie
)
WHERE klikken > 0
```

### 11. Gewone en door klik bevestigde vertoningen

Het aandeel `click` zegt hoe vaak een klik sneller was dan 500 ms of een knop nooit lang genoeg in beeld was. Een hoog aandeel wijst op een te strenge drempel.

```sql
SELECT toString(properties.trigger) AS soort, count() AS vertoningen, round(100 * count() / sum(count()) OVER (), 1) AS aandeel_pct
FROM events
WHERE event = 'retailer_impression' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
GROUP BY soort ORDER BY vertoningen DESC
```

### 12. Dagelijks en maandelijks volume

Voor het bewaken van de kosten (onderdeel 9). Voor het maandtotaal: dezelfde query met `toStartOfMonth(timestamp)` in plaats van `toDate(timestamp)`.

```sql
SELECT toDate(timestamp) AS dag, event, count() AS aantal
FROM events
WHERE event IN ('retailer_impression', 'retailer_click', 'offer_block_view') AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY dag, event ORDER BY dag DESC, event
```

### 13. Aandeel in vertoningen en in klikken

Een winkel met een groter aandeel klikken dan vertoningen wordt vaker gekozen dan hij getoond wordt; omgekeerd wordt hij vaak getoond zonder gekozen te worden.

```sql
SELECT winkel, vertoningen, klikken, round(100 * vertoningen / sum(vertoningen) OVER (), 1) AS aandeel_vertoningen_pct, round(100 * klikken / nullIf(sum(klikken) OVER (), 0), 1) AS aandeel_klikken_pct
FROM (
  SELECT toString(properties.retailer) AS winkel, countIf(event = 'retailer_impression') AS vertoningen, countIf(event = 'retailer_click') AS klikken
  FROM events
  WHERE event IN ('retailer_impression', 'retailer_click') AND toString(properties.linkType) != 'actie' AND timestamp >= <start> AND properties.$host IN ('jouwhockeystick.nl', 'www.jouwhockeystick.nl') AND {VISITOR}
  GROUP BY winkel
)
ORDER BY vertoningen DESC
```

## 9. Voorbeelden van betrouwbare aggregaties

- **Per winkel:** vertoningen, klikken en klikken per 100 vertoningen naast elkaar, voor één plek (`compare_table`) of één productsoort, met het bezoekersfilter. Niet over plekken heen optellen als de plekverdeling per winkel verschilt (een winkel die vooral op kaarten staat, klikt anders dan een winkel in de tabel).
- **Per positie:** positie 1 in een blok met één aanbieder is geen keuze; vergelijk positie 1 met positie 2 alleen bij `presentedCount >= 2`.
- **Prijsgerelateerd:** de vier groepen naast elkaar bij `pricedCount >= 2`. "Aantoonbaar laagste" vergelijkt met "aantoonbaar niet de laagste" op klikken per 100 vertoningen; zeg niet "bezoekers kiezen de goedkoopste" voordat de groepen elk minstens 100 vertoningen hebben.
- **Nieuwe partners** (Jumbo Sports, Decathlon): klikken per 100 vertoningen per winkel en per positie, en het aandeel in vertoningen. Een winkel met een lage positie heeft weinig vertoningen; vergelijk dus op positie, niet op totaal.

## 10. Controles op ontbrekende vertoningen

1. Query 10: klikken zonder vertoning (verwacht bijna nul vanaf een dag na de livegang).
2. Query 11: het aandeel `click` onder de vertoningen. Een groot aandeel wijst op te weinig tijd in beeld, een winkelknop die meteen bovenaan staat, of een drempel die niet past.
3. Query 12: de verhouding vertoningen en klikken per dag. Een plotseling lage verhouding na een deploy wijst op een kapotte observer.
4. Vergelijk het aantal `offer_block_view` per dag met de vertoningen: elke blokweergave met minstens één rij hoort minstens één vertoning te hebben.
5. Query 9: de ruwe vertoningen per verkeersgroep; stijgt `visitor` plotseling zonder dat het verkeer stijgt, dan komt er nieuw verdacht verkeer bij.

## 11. Bekende uitzonderingen

- **Niet in beeld herkend:** een knop die door een andere laag wordt bedekt (de plakkende balk onderaan, een banner) telt als in beeld. De browser meldt alleen de geometrie.
- **Context-menu, lang drukken en "kopieer link"** zijn geen klik (opdracht 02); een vertoning zonder klik is dan niet bewezen onbeklikt.
- **Een vertoning vlak voor het sluiten** van de pagina (de laatste 500 ms) telt niet; een klik daarop wel.
- **PostHog geblokkeerd of niet geladen:** geen vertoningen en geen klikken uit PostHog. Dat is in beide gevallen hetzelfde, dus de verhouding blijft kloppen; het absolute aantal is een ondergrens.
- **Wachtrij:** een vertoning die vóór het laden van PostHog klaar is, wacht in de wachtrij. Vertoningen mogen hoogstens 30 van de 50 plaatsen bezetten, zodat ze `quiz_start` en klikken niet verdringen. Boven die grens vallen ze weg tijdens het laden (hoogstens een seconde na de eerste weergave).
- **`presentedCount` en `pricedCount` zijn van dat moment.** Opent de bezoeker een ingeklapt blok, dan hebben rijen die later in beeld komen een groter `presentedCount` dan rijen die al geteld waren. Een klik op een rij die al geteld was, heeft het `presentedCount` van het klikmoment.
- **Hetzelfde product tweemaal op dezelfde plek met dezelfde positie en hetzelfde bedrag** telt in één paginaweergave één keer.
- **Alleen de schoenwijzer en de rijen daarin:** de vraag over pijn, blessure en blaren (vraag 7) komt niet in het event; de vertoning heeft alleen de gewone winkelcontext.

## 12. Verwacht volume en kosten

Zie onderdeel 11 van het resultatenrapport voor de berekening en aannames. Kort: de eerste 1 miljoen events per maand zijn gratis (PostHog, geraadpleegd op 2026-12-06); bij het verwachte scenario (3 extra events per bezoek) blijft de site daar onder tot ongeveer 100.000 bezoeken per maand. Bewaak het volume met query 12.

## 13. Wat dit wel en niet kan beantwoorden

Wel: welke winkels vaak getoond worden, welke winkels relatief veel klikken per vertoning krijgen, of een positie of prijs samengaat met klikken, en hoeveel van de klikken uit een echte keuze komen. Niet: oorzaak (een winkel op positie 1 kan om de prijs gekozen worden, niet om de positie), gedrag over dagen, en verkoop of omzet per vertoning (de partnernetwerken rapporteren dat; er is geen klik-ID aan toegevoegd).
