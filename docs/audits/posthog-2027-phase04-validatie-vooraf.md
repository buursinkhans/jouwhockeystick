# Productievalidatie fase 02 t/m 04 en briefing voor de HogQL-validatie

Uitgevoerd op 2026-12-06, 22:00 tot 23:30 UTC (zondagavond), op main na de merge van #393 (`203aed7`). Er is niets gemerged, gedeployed of aan het deploymentbeleid veranderd. Er zijn geen echte klikken naar affiliatepartners gedaan en er is niets naar PostHog gestuurd.

Labels: **geslaagd**, **niet geslaagd**, **nog niet controleerbaar** (kan pas na de livegang). Lees eerst onderdeel 1: de grootste bevinding gaat over de livegang zelf.

## 1. Belangrijkste bevinding: alles gaat tegelijk live

[FEIT] `https://jouwhockeystick.nl/version.txt` toont nog commit `65cfdd05…`, gebouwd op 2026-12-05 13:12 UTC. De run *Geplande publicatie* van vandaag (13:13 UTC) bouwde niet. Fase 02 (#389, gemerged 18:48 UTC), fase 03 (#391, 20:58 UTC) en fase 04 (#393, **22:11 UTC**) zijn alle drie gemerged vóór de eerstvolgende geplande build (2026-12-07 04:03 UTC, `publicatie.yml`). De publicatieregels bouwen zodra main commits heeft die de site raken, dus de verwachting is [AANNAME] dat die ene build alle drie brengt.

Gevolgen:

- **Productie staat nog niet op fase 02, 03 of 04.** Een productievalidatie van fase 02 vóór fase 03 en 04 (zoals eerder bedoeld) is niet meer mogelijk: de drie komen tegelijk. Fouten zijn dan minder goed uit elkaar te halen. De lokale controles hieronder zijn daarom extra waardevol.
- **Eén gezamenlijke eerste volle meetdag** voor alle drie: bij een geslaagde build op 2026-12-07 rond 04:30 UTC (05:30 Amsterdam) is dat **2026-12-08**. Op 2026-12-07 draaide de nacht en de vroege ochtend nog oude code.
- Drie begrippen blijven gescheiden: *livegang* (de build staat live, uit `version.txt`), *eerste waargenomen event* (Q10) en *eerste volledige meetdag* (de Amsterdamse dag na de livegang). Een geplande datum is geen bewezen livegang.

## 2. Resultaten per controle

### 2.1 Noodzakelijk vóór de merge (nu uitgevoerd, alle op de lokale productiebuild van main)

| # | Controle | Uitkomst | Toelichting |
|---|---|---|---|
| 1 | Mergeconflicten PR #393 | **geslaagd** | Gemerged om 22:11 UTC zonder conflict. De branch met het ontwerp voor fase 05 voegt er schoon aan toe (verschil met main: één nieuw documentbestand). |
| 2 | Lint, typecheck, tests, build op main | **geslaagd** | Typecheck schoon, 3088 tests groen (197 bestanden), lint 0 fouten (3 oude waarschuwingen), build groen. |
| 3 | SEO-regressie: productie (oude build) tegen lokale build van main | **geslaagd** | Alle 192 adressen uit de sitemap van productie: gelijke status, titel, omschrijving, canonical, robots, aantal H1, tekst van de H1 en aantal en lengte van de structured data. `robots.txt` gelijk. De lokale sitemap heeft één adres meer: `/kennis/zaalhockeyschoenen-of-indoorschoenen` (artikel #388, geen onderdeel van fase 02 t/m 04). **Beperking:** structured data is vergeleken op aantal en lengte, niet op inhoud. |
| 4 | Privacyfix vrije zoektekst (browsertest) | **geslaagd** (lokaal) | `/zoeken?q=geheimtest123` met de echte PostHog-bibliotheek: `$pageview` en `search_results`; de unieke term kwam in **geen enkel** event voor en `q=` stond in geen `$current_url` of `$referrer`. |
| 5 | `retailer_click`-eigenschappen | **geslaagd** (lokaal) | Klik op de eerste winkel van een stickpagina met twee winkels (zonder navigatie, partnerhosts geblokkeerd): `retailer`, `brand`, `productName`, `placement: compare_table`, `linkType`, `network: tradetracker`, `page: stickpagina`, `position`, `offerCount`, `presentedCount`, `pricedCount`, `priceShown`, `productSlug`, `productType`, `checked`, `priceEur`, `totalShownEur`, `shippingKnown`, `shippingEur`, `isStrictlyLowest`, `isLowestShown`, `clickType: pointer`. Geen affiliate-URL, zoektekst of lichaamslengte. Kaartknop: `placement: card_chips`, `page: sticks`, `presentedCount: 1` tegen `offerCount: 2`. |
| 6 | Sub-ID's in de partnerlinks | **geslaagd** (in de HTML) | 133 stick- en schoenpagina's in de lokale build. TradeTracker-referentie: `compare-table` (60), `schoenpagina` (14), `schoenpagina-card-chips` (42), HockeyCity `schoenpagina`. Daisycon `ws`: `compare_table` (22), `schoenpagina` (3). bol.com `subid`: `compare_table` (83). Awin `clickref`: `compare_table`, `schoenpagina`, `schoenpagina_card_chips`. Odyssey `utm_content`: `schoenpagina` met `utm_source=Odyssey_Partnerships`, `utm_medium=affiliate`, `utm_campaign=2715`. Geen klik naar de partner gedaan; wat het netwerk met de waarde doet (lengtegrens, tekens) is **nog niet controleerbaar** (alleen in het netwerkrapport na een echte verkoop of klik). |
| 7 | `retailer_impression` en zichtbare aanbiedingen | **geslaagd** (lokaal) | Stickpagina met twee winkels: twee vertoningen `trigger: visible` (positie 1 en 2, `presentedCount: 2`, `pricedCount: 2`, bedragen 54,95 en 59,99), nul dubbele sleutels, ook na heen en weer scrollen; `offer_block_view` één keer. Een klik gaf **geen** extra vertoning (de vertoning bestond al). |
| 8 | Kaartklik, filter en adviesklik (fase 04) | **geslaagd** (lokaal) | `/sticks`: `product_card_click` met `page`, `position`, `productSlug`, `productType`, `brand`. Filterformulier ongewijzigd verstuurd: `lengte 36.5`, `budget 100`, `changed: ""`. Schoenwijzer doorlopen tot het advies en op het eerste adviesmodel geklikt: `quiz_start` en `quiz_complete` met `quiz: schoen`, `product_card_click` met `page: schoenwijzer`, `adviceRole: eerste`. |
| 9 | Stickwijzer tot het advies met adviesklik | **nog niet controleerbaar** | Mijn generieke scriptflow koos de zaal-uitgang (`stickwijzer_exit`) en kwam niet bij het advies. Niet doorlopen; alleen de functie en typecontrole dekken dit. Doen bij de eerste handmatige proef. |
| 10 | Schoenwijzer: `offer_block_view` en vertoningen in het advies | **nog niet controleerbaar** | In deze run toonde het eerste advies geen aanbodblok (geen winkels bij de geadviseerde modellen), dus er viel niets te meten. Niet bewezen dat het werkt; ook niet bewezen dat het niet werkt. |
| 11 | Snelle klik op een nog niet geziene rij (`trigger: click`) | **nog niet controleerbaar** hier | Gedekt door tests uit fase 03; niet opnieuw in de browser gedaan. |

Hoe de browsertest werd gedaan: Chrome met de domeinnaam naar de lokale productiebuild omgeleid, `navigator.webdriver` uitgezet (anders sluit onze eigen code geautomatiseerd verkeer terecht uit), alle PostHog-verzoeken lokaal onderschept en gelezen, alle andere externe hosts geblokkeerd (afbeeldingen en het meetscript), klikken zonder navigatie. Geen enkele partnerlink is geladen. Er ging niets naar PostHog.

### 2.2 Pas mogelijk na de livegang (nog niet controleerbaar)

| # | Controle | Uitkomst | Wat nodig is |
|---|---|---|---|
| 12 | Werkelijke productieversie en livegang | **nog niet controleerbaar** | Na de build van 2026-12-07: `version.txt` moet de merge-commit van #393 (`203aed7` of later) tonen. Datum en tijd vastleggen in de handovers 02 (onderdeel 0), 03 (onderdeel 0) en 04 (onderdeel 0). |
| 13 | Privacyfix in productie | **nog niet controleerbaar** | Proefbezoek met een unieke verzonnen term (fase 02, onderdeel 6) en daarna de query dat er na de livegang geen `q=` meer in events staat. De 72 oude events met zoektekst zijn een apart besluit (verwijdervoorstel). |
| 14 | `retailer_click` en sub-ID's in echte PostHog-data | **nog niet controleerbaar** | Validatiequeries van fase 02 (onderdeel 6). Er zijn weinig klikken (45 in 30 dagen); de eerste dagen geven richting. |
| 15 | `retailer_impression` in echte data | **nog niet controleerbaar** | Fase 03 onderdeel 7, Q10 en Q11 van fase 04. Verwacht: vertoningen aanwezig, klikken zonder vertoning bijna nul. |
| 16 | Werkelijke ingangsdata van gewijzigde definities | **nog niet controleerbaar** | Q10 (eerste waarneming per event, eigenschap en waarde). |
| 17 | `COMPARISON_DEFINITION_FROM` | **nog niet controleerbaar, wel een duidelijk risico** | De constante staat op `2026-12-07`. De handover van fase 02 zegt zelf: zet hem op de dag **na** de livegang. Bij livegang op 2026-12-07 hoort hij dus op **2026-12-08**. Pas aan in dezelfde commit als het invullen van de werkelijke livegang, en zet de datum in de decision log (een test eist dat). Niet nu aangepast: de livegang is nog niet vastgesteld. |
| 18 | `IMPRESSIONS_SINCE_DEFAULT` (fase 04) | **nog niet controleerbaar** | Staat op `2026-12-08`; bevestigen met Q10. |
| 19 | HogQL-queries van fase 04 in PostHog | **nog niet controleerbaar** | Niet uitgevoerd (geen leessleutel); zie onderdeel 3. |
| 20 | Browser- en SEO-regressie op de **productiebuild** na de livegang | **nog niet controleerbaar** | Herhaal controle 3 met productie tegen productie van vóór de livegang is niet meer mogelijk (die staat niet bewaard); vergelijk dan met de lokale build van vandaag. |

## 3. Briefing voor ChatGPT: onafhankelijke HogQL-validatie

ChatGPT kan geen query tegen PostHog uitvoeren. De validatie is daarom een **beoordeling van syntax en betekenis**; de eigenaar of een sessie met toegang draait de queries daarna kort in PostHog. Lever aan ChatGPT: `docs/audits/posthog-2027-phase04-handover.md` (definitief, met alle 18 queries) en `src/kpi/intelligence.ts` (de bron waaruit ze worden gebouwd). **Geen echte cijfers meesturen.**

Plak onderstaande opdracht:

> Je beoordeelt HogQL-queries voor PostHog (EU, cookieloos) van jouwhockeystick.nl. De queries staan in het bijgevoegde document, onderdeel 5 (F1 tot F7 en Q01 tot Q11). Ze zijn **nooit uitgevoerd**. Beoordeel ze zonder de definities te veranderen: de definities staan in onderdeel 2 tot 4 en zijn besloten.
>
> Beantwoord per query in een tabel: **geldig HogQL / waarschijnlijk geldig / ongeldig**, met de reden, en bij ongeldig een voorgestelde herschrijving die dezelfde definitie behoudt.
>
> Controleer specifiek, in deze volgorde:
> 1. **Functies en combinators in HogQL:** `groupArrayIf`, `arrayFilter` met een lambda (`x -> x >= e`), `arrayExists`, `arrayMin`, `length`, `minIf`, `maxIf`, `argMinIf`, `uniqIf`, `countIf`, `multiIf`, `nullIf`, `match`, `position`, `toTimeZone`, `JSONHas(toString(properties), '…')`, `UNION ALL` met een `GROUP BY` in de eerste tak (Q10). Geef aan welke HogQL niet toestaat, en wat de bewezen alternatieven zijn (bijvoorbeeld `windowFunnel` of `sequenceMatch`).
> 2. **Geneste subqueries:** meerdere niveaus met expliciete kolomlijsten, aliasgebruik tussen niveaus en `HAVING` in de binnenste query.
> 3. **Eigenschappen:** `properties.$pathname`, `$session_id`, `$referring_domain`, `utm_source`; een ontbrekende eigenschap moet NULL zijn en nooit 0 of lege tekst.
> 4. **Semantiek van de funnels** (onderdeel 3 van het document): de gretige keten (instap, verplichte stappen in volgorde, klik), gelijke tijdstempels tellen als in volgorde, "bereikt na instap" is los van "strikte conversie". Zoek gevallen waarin de SQL afwijkt van de beschreven regels, zoals een klik vóór de afronding, een afronding vóór de start, meerdere starts, of een zoekactie die zelf het resultaat draagt.
> 5. **Teller en noemer:** dezelfde periode, hetzelfde verkeersfilter; geen join die aantallen vermenigvuldigt.
> 6. **Privacy:** geen query leest vrije tekst, een volledige URL of een persoonsidentificatie.
>
> Geef aan het eind: (a) de queries die zeker eerst herschreven moeten worden, (b) de volgorde waarin de eigenaar ze het beste kan proefdraaien (kort, bijvoorbeeld één dag) en (c) voor elke query één controlegetal dat in PostHog zelf met de hand na te rekenen is. Verzin geen resultaten.

**Wat de eigenaar daarna doet:** per query een periode van één dag draaien, één controlegetal naast een bekend aantal leggen, en de uitkomst (geslaagd, herschreven, mislukt) terugmelden. Pas daarna wordt een query als `gevalideerd` gemarkeerd en mag zijn uitkomst een definitief managementcijfer zijn.

## 4. Onderscheid in één oogopslag

**Noodzakelijk vóór de merge (hier gedaan):** controles 1 tot 8. Alle geslaagd. #393 was al gemerged toen deze controles klaar waren; er is geen blokkerende afwijking gevonden.

**Pas mogelijk na de livegang van fase 04:** controles 12 tot 20, plus de twee open browserpunten (9, 10, 11).

**Aanbevolen volgorde na de build van 2026-12-07:** (1) `version.txt` en de run *Geplande publicatie* vastleggen; (2) proefbezoek met de unieke zoekterm; (3) een proefbezoek op een telefoon en een laptop zonder partnerklik; (4) Q10 en Q11; (5) daarna `COMPARISON_DEFINITION_FROM`, de handovers 02, 03 en 04 (onderdeel 0) en de decision log invullen in één commit; (6) de HogQL-queries proefdraaien volgens de briefing.
