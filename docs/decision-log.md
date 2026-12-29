# Decision log — adviesregels

Vastlegging van wijzigingen aan de adviesengine (hard filters, scoring, `ruleSetVersion`), conform `docs/source-policy.md` §7.

## Waar staat wat

Dit bestand bevat de besluiten van de lopende maand. Oudere besluiten staan ongewijzigd per maand in `docs/decision-log/`:

- [september 2026](decision-log/2026-09.md)
- [oktober 2026](decision-log/2026-10.md)
- [november 2026](decision-log/2026-11.md)

Een verwijzing als "decision log van 2026-10-27" vind je in het archief van die maand; zoek op de datum. Nieuwe besluiten komen onderaan dit bestand. Aan het begin van een nieuwe maand gaan de besluiten van de vorige maand naar `docs/decision-log/JJJJ-MM.md`, met de regel erbij in de lijst hierboven.

## 2026-12-01 — Jumbo Sports als zevende partnerwinkel (Daisycon)

**Opdracht eigenaar (2026-12-01):** Jumbo Sports koppelen via Daisycon, "opzet is gelijk aan Daka". Programma 3672, vandaag goedgekeurd; accountnummer 490679; dezelfde voorwaarden als bij Daka. Besluiten van de eigenaar: de maten van de productpagina's lezen (optie B) en akkoord met de privacytekst.

1. **Links:** het Daisycon-deeplinkformaat uit de feed, `ds1.nl/c/?si=3672&li=1483374&wi=441384&ws=<plek>&dl=<pad>`, zonder de `pid` per product en zonder de `channable`-parameter. Alleen productpagina's (`/<naam>-<artikelnummer van 10 cijfers>`). Geen geheim: de feed-URL en de ID's staan in elke link.
2. **Feed (standaard 1; de Fashion-variant bestaat voor dit programma niet, HTTP 204):** 6.758 regels, waarvan 3.112 hockey, allemaal in één categorie "Hockey en lacrosse". Per variant prijs, voorraad met aantal, EAN en verzendkosten. **Geen lengte of maat en geen modeljaar.** `price_old` en de kortingsvelden lezen we niet.
3. **Maten van de productpagina:** de pagina bevat per artikelnummer de lengte of schoenmaat. robots.txt sluit alleen zoek-, account- en filterpagina's uit; in de algemene voorwaarden, retourpagina en disclaimer (gelezen op 2026-12-01) staat niets over automatisch uitlezen. Het script leest alleen pagina's van sticks en schoenen met varianten, één per seconde. Faalt meer dan 20%, dan wordt niets bijgewerkt. Een maat die de pagina niet noemt blijft onbekend; de omschrijving is geen bron.
4. **Herkennen** (`src/catalog/jumboFeed.ts`, geijkt op de feed van 2026-12-01): een stick als de omschrijving opent met "hockeystick" of "zaalstick" en de titel geen tas, grip, kleding, speelgoed of keeperartikel noemt; zaal als titel of omschrijving dat zegt. Een schoen als de omschrijving een hockeyschoen noemt en het product maatvarianten heeft; veld of zaal alleen uit de titel, anders onbekend.
5. **Koppelen:** sticks op EAN (via de PassaHockey-EAN's) of naam, alleen 'zeker' of met de hand bevestigd. Schoenen alleen op EAN. De Daka-uitzondering voor een onbekend modeljaar geldt niet. Een stick met een zekere koppeling zonder bekende lengte krijgt de knop zonder lengtes.
6. **Alleen bij Jumbo Sports** (`noindex`): dezelfde import als bij de andere winkels; een stick zonder bekende lengte komt niet binnen.
7. **Verzendkosten:** €4,99 tot en met €40, daarboven gratis (verzendpagina van de winkel, bevestigd door de feed). Retour: 30 dagen, gratis in een winkel, per post betaalt de winkel een deel.
8. **Wekelijkse sync:** de stap `jumbo:feed` draait na Decathlon; `src/catalog/shoes/importedJumbo.ts` en het rapport gaan mee in de PR. De tijdslimiet van de workflow ging van 30 naar 45 minuten door de pagina's.
9. **Teksten:** footer, partnervermelding, Over ons, methodiek, clubs, catalogus, veld en zaal, ProductNotice, de `nofollow`-lijst (`ds1.nl`), het artikel "Waar koop je een hockeystick?" (zevende kolom; ook de verouderde zin "die vijf" rechtgezet) en de Black Friday-lijst ("nog niet nagekeken").
10. **Privacyverklaring 1.9** (akkoord eigenaar): Jumbo Sports bij de winkels voor productfoto's en doorklikken, en een alinea over Daisycon en `ds1.nl`.

**Bewust niet:** het verkooprapport, oude prijzen of levertijden, veld of zaal bij schoenen uit de omschrijving. Merkprofiel en juniorsticks: zie de entry hieronder.

**Betrokken bestanden:** `src/lib/retailers.ts`, `src/catalog/jumboFeed.ts` (+ test), `scripts/jumbo-feed.ts`, `package.json`, `src/catalog/{index,types,feedDates,plutosportImport,shoeFeed}.ts`, `src/catalog/offers/{index,jumbo,jumboConfirmed}.ts`, `src/catalog/imported/jumbo.ts`, `src/catalog/shoes/{feedImport,index,types,importedJumbo}.ts`, de teksten en tests, `.github/workflows/passa-sync.yml`, `CLAUDE.md` en `docs/analytics.md`.

## 2026-12-01 — Jumbo Sports: juniorsticks koppelen, Balling erbij, PROTOUCH geen stick
**Opdracht eigenaar (2026-12-01):** "ja, koppel ook de junior sticks"; Balling opnemen met de info van ballinghockey.com; PROTOUCH is geen stick maar een sticker voor op de stick.

- **Juniorsticks:** Jumbo Sports verkoopt junior- en seniorlengtes op één pagina en noemt dat niet. De proefrun gaf 14 van de eerste 40 twijfelgevallen met "EAN gelijk, maar Jumbo noemt hem senior en wij niet". Voor Jumbo Sports telt een gedeeld EAN nu als zeker, ook als alleen de leeftijd verschilt (`matchStick`, optie `eanIsEnough`; andere winkels ongewijzigd). Past onze kant niet bij de pagina, dan houdt de knop alleen de lengtes van onze kant (onder 36,5 inch is junior, zoals in `similar.ts`). Staat er geen lengte van onze kant op voorraad, dan komt er geen knop. Een pagina zonder bekende lengtes geeft een knop zonder lengtes.
- **Balling:** nieuw merk in de lijst (`Balling`) met een profiel op `/merken`. De officiële site gaf maar twee pagina's (homepage en veelgestelde vragen; de collectiepagina gaf HTTP 429 en is niet opnieuw geprobeerd). Daaruit overgenomen: wat Balling maakt (veld, zaal, keeper), de vijf niveaus, de bows, de carbonpercentages in het menu, de lijnnamen en de tagline als citaat. Niet overgenomen, omdat het er niet staat: oprichting, herkomst, wat de getallen in de modelnamen betekenen en carbon per model. Het profiel zegt dat eerlijk en noemt Jumbo Sports als bron van de gegevens.
- **Geen eigen merkpagina** `/merken/balling`: die zou leeg en `noindex` zijn, want de poort tegen dunne pagina's (besluit 2026-11-23) telt alleen met de hand gecontroleerde sticks met bow, carbon, lengtes en foto. Elke Balling-stick krijgt wel zijn eigen stickpagina (`noindex`, zoals alle feedsticks). Een merkpagina volgt zodra er vijf sticks met de hand zijn gecontroleerd.
- **PROTOUCH:** sticker voor op de stick, geen stick. Merk en titels als "Pods" en "Sticker" tellen niet meer als stick.
- **Test:** `jumboFeed.test.ts` (juniorkant, geen knop zonder lengte aan onze kant, PROTOUCH).
- **Betrokken bestanden:** `src/catalog/{plutosportFeed,jumboFeed,similar,types}.ts`, `scripts/jumbo-feed.ts`, `src/content/brands.ts` en de tests.

## 2026-12-01 — Jumbo Sports: carbonpercentage ("70% Toray carbon") goed lezen (gevonden in de eerste sync)
- **Aanleiding:** bij de controle van de eerste Jumbo-sync (PR #343) kreeg NAKED Supreme 70 een carbonpercentage van 100% en Supernova 70 van 50%. De omschrijvingen van Jumbo zijn marketingteksten. Ze noemen het eigen percentage met een woord ertussen ("70% Toray carbon", "70% raw carbon"), en vergelijken met andere sticks ("wat puur 100% carbon sticks soms missen", "meer dan een 50% carbon stick"). De carbonlezer zag alleen "100% carbon" en "50% carbon" en nam de vergelijking voor het eigen percentage. Dat geeft ook een verkeerd niveau.
- **Gekozen:** voor Jumbo wordt "70% Toray carbon" vóór het lezen "70% carbon" (`plainCarbon`, hooguit twee woorden ertussen). Staan er dan twee verschillende percentages in de tekst, dan zegt de lezer niets (onbekend, het niveau volgt dan de prijs, zoals bij alle sticks zonder percentage). Eén percentage blijft één percentage.
- **Effect op de echte feed (316 stickpagina's):** 278 ongewijzigd, 36 sticks krijgen een percentage dat eerder onbekend was (steekproef gecontroleerd in de omschrijvingen: onder meer Balling Power 97 = 97%, Y1 LB X.2 = 80%, Stag Pro 75 = 75%, NAKED Supernova Plus = 100%), 2 foute percentages zijn nu onbekend.
- **Gevolg voor de lopende sync:** PR #343 bevat de foute percentages en niveaus. Volgorde: deze PR mergen, #343 sluiten zonder te mergen, de synctak van die PR weggooien en de workflow "PassaHockey-sync" opnieuw starten.
- **Test:** `jumboFeed.test.ts` (percentage met een woord ertussen, vergelijking, ander materiaal).
- **Betrokken bestanden:** `src/catalog/jumboFeed.ts` (+ test).

## 2026-12-01 — Schoentest: een uitverkochte schoen mag geen winkel hebben
- **Aanleiding:** de kwaliteitscontrole van de sync-PR faalde op `shoes/health.test.ts`: "osaka-furo-court: expected 0 to be greater than 0". De test eiste dat elke met de hand gecontroleerde schoen minstens één winkel heeft. Deze week staat de kleurvariant die wij kennen (EAN's `5404041544…`) in geen enkele feed meer: de feeds noemen alleen wat op voorraad is. Jumbo Sports verkoopt een andere kleurvariant van Furo Court (EAN's `5404033289…`), en koppelen gebeurt alleen op EAN. De fout stond al in de eerste sync van vandaag en komt dus niet door Jumbo Sports of de carbonfix.
- **Gekozen:** de test eist niet meer dat elke gecontroleerde schoen een winkel heeft, alleen dat er nog gecontroleerde schoenen met een winkel zijn. Een uitverkochte schoen toont "We kennen nog geen partnerwinkel die dit model verkoopt" (`ShoeWhereToBuy`), zoals bij sticks.
- **Bewust niet:** de twee kleurvarianten koppelen (nooit op naam, alleen op EAN), de schoen uit de catalogus halen.
- **Betrokken bestanden:** `src/catalog/shoes/health.test.ts`.

## 2026-12-01 — Decathlon (Odyssey Partnerships) in het verkooprapport en de dagcijfers
**Besluit eigenaar (2026-12-01):** Odyssey koppelen als verkoopbron via de Data API, met het GitHub-secret `ODYSSEY_API_TOKEN`. Alleen aantallen: geen bedragen en geen commissie, ook niet in het versleutelde verkoopbestand.

- **Bron:** `GET https://partnerships.odysseyattribution.co/data-api/publishers/{publisher}/advertisers/{advertiser}/per-content?from=dd-mm-yyyy&to=dd-mm-yyyy`, met het token als bearer-token in de header. Het antwoord is per `utm_content` (de plek op de site, zoals het sub-ID bij de andere winkels). Lezer en aannames: `src/analytics-report/odyssey.ts`; de aanroep: `odysseyGet` in `partnerApi.ts`.
- **Wat telt:** per plek `conversions` min `returned_transactions` (nooit onder nul). Geeft Odyssey losse transacties met een status, dan tellen open en goedgekeurde, en afgewezen, geannuleerde, verwijderde en onbekende niet. Het aantal heet "voorlopig".
- **Kliks:** niet uit Odyssey. Het rapport zegt "kliks onbekend (zie PostHog)"; de kliks staan in het conversie-rapport.
- **Rekeningnummers (geen secrets):** publisher-ID 2715 is een aanname: het campagnenummer in elke Decathlon-link, en het voorbeeld van de API zet daar ook het nummer van de publisher. Het adverteerder-account zoekt het script één keer per run op in `/publishers/2715/contracts` (contract 1318, anders decathlon.nl of de naam "Decathlon NL").
- **Veilig:** het token staat alleen in GitHub Secrets en in de header; een fout noemt alleen "Odyssey gaf HTTP <status>", "Odyssey was niet bereikbaar" of "sleutel ontbreekt". Valt Odyssey uit, dan valt alleen Decathlon uit, met de reden.
- **Studio:** het tabblad Verkoop toont Decathlon zonder aanpassing (naam uit het bestand). In KPI is `kpi.js` aangepast: de naam "Decathlon" in de partnerlijst (anders stond er "decathlon"), en de bron zegt niet meer "zonder Decathlon". `kpi-tab.js`: de zin "Verkopen zijn zonder Decathlon" weg.
- **Getest op nagemaakte antwoorden:** leeg, één verkoop, afgewezen, onbekende status, geretourneerd, HTTP 401 en 500, geen secret, niet bereikbaar; het token staat in geen enkele foutmelding of uitvoer. **Niet getest:** de echte API (pas na het mergen, met het secret).
- **Bewust niet:** bedragen, commissie, kliks uit Odyssey, wijzigingen aan links, `utm_content`, de privacyverklaring of de adviesregels.
- **Betrokken bestanden:** `src/analytics-report/{odyssey,partnerApi,sales}.ts` (+ `odyssey.test.ts`), `scripts/{daily-sales,sales-report}.ts`, `.github/workflows/{sales-report,dagcijfers}.yml`, `social/studio/{kpi,kpi-tab}.js`, `src/kpi/studioKpi.test.ts`, `docs/analytics.md`, `docs/marketing/dagbericht.md`.

## 2026-12-01 — Verkoop: Jumbo Sports in het verkooprapport en de dagcijfers
**Opdracht eigenaar (2026-12-01):** na de koppeling met Daisycon ook Jumbo Sports in de rapportage ("doe beide").

- **Wat:** het weekrapport (`scripts/sales-report.ts`) en de dagcijfers (`scripts/daily-sales.ts`, tabblad Verkoop en KPI in de studio) krijgen Jumbo Sports naast Daka. Beide komen uit dezelfde Daisycon-export (`DAISYCON_EXPORT_URL`); de lezer filtert op het programmanummer (Daka 7290, Jumbo Sports 3672). Verkopen per plek (`ws`), zonder afgewezen transacties; geen kliks, die staan in PostHog.
- **Wat de eigenaar nog moet controleren:** dat de export in Daisycon alle programma's van de publisher bevat (niet alleen Daka). Staat Jumbo niet in de export, dan blijft het aantal nul, zonder foutmelding, omdat een export zonder programma-informatie niet te onderscheiden is van "nog geen verkopen".
- **Bewust niet:** bedragen of commissie in het openbare rapport (blijft zoals bij de andere partners), kliks uit Daisycon.
- **Test:** `sales.test.ts` (Jumbo naast Daka uit één export, elk met het eigen programma; zonder Jumbo ongewijzigd; foutmelding bij een mislukte bron).
- **Betrokken bestanden:** `src/analytics-report/sales.ts` (+ test), `scripts/{sales-report,daily-sales}.ts`, `social/studio/{kpi,kpi-tab}.js`, `docs/analytics.md`.

## 2026-12-01 — Balling: drie gecontroleerde sticks (deel 1)
**Opdracht eigenaar (2026-12-01):** een Balling-pagina maken. De Balling-site was voor ons niet leesbaar (HTTP 429, daarna geweigerd), dus de eigenaar stuurde schermafbeeldingen van zes productpagina's (Balance 55 Latebow Umber, Control 75 Latebow Opal, Power 97 Probow Aqua, Bloom 97 Lowbow Marigold, Neo 25 Lowbow Glacier, Evo 40 Lowbow Frost).

- **Gecontroleerd en in de catalogus** (`src/catalog/products/balling-*.ts`): Neo 25 Lowbow, Evo 40 Lowbow en Power 97 Probow. Specificaties van de Balling-pagina (bow, kromming, carbonpercentage, prijs); lengtes, voorraad en foto van Jumbo Sports, met die bron erbij. Elke stick heeft een Jumbo Sports-knop via `jumboConfirmed.ts`, want Jumbo noemt geen modeljaar en een naamkoppeling is dan nooit zeker.
- **Niet opgenomen:**
  - **Balance 55 Latebow en Control 75 Latebow:** onze bow-lijst (`bowProfile`) kent geen latebow. Een latebow onder een andere bow zetten zou een claim zijn die niet op de pagina staat. Ze blijven feedsticks tot de lijst een latebow kent of de eigenaar anders beslist.
  - **Bloom 97 Lowbow:** de Balling-pagina noemt geen carbonpercentage ("100% Carbon" is alleen de categorie) en Jumbo verkoopt hem niet; zonder percentage geen gecontroleerde stick.
- **Power 97 Probow:** het percentage (97%) komt van Jumbo Sports, niet van Balling; dat staat zo bij de stick.
- **Neo 25 Lowbow:** Balling noemt spelers die hun eerste stappen zetten. Onze regel (eigenaar, 2026-11-15) zegt dat een stick met lowbow nooit een beginnersstick is, dus het niveau is "gevorderd", als schatting met die uitleg.
- **Prijs:** de reguliere prijs op de Balling-pagina, nooit de actieprijs (Black Week). Een doorgestreepte prijs of kortingspercentage wordt niet overgenomen.
- **Evo 40:** de tekst op de pagina zegt "Evo 40 Lowbow Blush" onder de titel "Evo 40 Lowbow Frost". De feiten zijn dezelfde; dit staat in de code vermeld.
- **Merkpagina `/merken/balling` nog niet:** daarvoor zijn vijf gecontroleerde sticks nodig (besluit 2026-11-23) en er zijn er nu drie. Zodra er twee bij zijn (bijvoorbeeld Balance 55 Probow en Control 75 Lowbow) komt de pagina.
- **Bronadressen:** de adressen van de Balling-productpagina's zijn afgeleid van de producttitels (Shopify-adres). Alleen `balance-55-latebow-umber` stond zichtbaar in de adresbalk van een schermafbeelding. De eigenaar controleert de drie adressen in de PR.
- **Opgeschoond:** de Jumbo-import (`imported/jumbo.ts`) is opnieuw gegenereerd, zodat de drie sticks niet dubbel staan. Daarnaast de datum van de verkoop-entry rechtgezet (2026-12-02 was een vergissing; het is 2026-12-01).
- **Betrokken bestanden:** `src/catalog/products/balling-{neo-25-lowbow,evo-40-lowbow,power-97-probow}.ts`, `src/catalog/index.ts`, `src/catalog/offers/{jumbo,jumboConfirmed}.ts`, `src/catalog/imported/jumbo.ts`, `src/catalog/shoes/importedJumbo.ts`.

## 2026-12-01 — Balling: vijf gecontroleerde sticks en de merkpagina (deel 2)
**Opdracht eigenaar (2026-12-01):** de twee extra schermafbeeldingen (Balance 55 Probow Mauve en Control 75 Lowbow Frost) zijn aangeleverd; de merkpagina volgt.

- **Gecontroleerd en toegevoegd:** Balance 55 Probow en Control 75 Lowbow (`src/catalog/products/balling-*.ts`), met een Jumbo Sports-knop via `jumboConfirmed.ts`. Samen met Neo 25 Lowbow, Evo 40 Lowbow en Power 97 Probow zijn dat vijf gecontroleerde sticks.
- **Control 75 Lowbow:** de tekst van de Balling-pagina noemt geen carbonpercentage en geen kromming in millimeters. Het carbonpercentage (75%) staat bij de categorie "75% Carbon" en bij Jumbo Sports; dat staat zo bij de stick. De prijs is de reguliere €210, niet de actieprijs van €147.
- **Merkpagina `/merken/balling`:** Balling staat nu in `brandPageDefinitions.ts`. Of de pagina wordt geïndexeerd bepaalt de poort tegen dunne pagina's (`brandPages.ts`, besluit 2026-11-23): vijf sticks met bow, carbon, lengtes, richtprijs en foto, twee bow-profielen (lowbow en probow) en een bronvermelde prijs. Die voorwaarden zijn gecontroleerd in de test.
- **Merkprofiel:** het getal in de modelnaam is op de pagina's van Balance 55, Neo 25 en Evo 40 het carbonpercentage; bij sommige modellen noemt Balling ook de kromming in mm.
- **Bronadressen:** de echte adressen van de twee nieuwe pagina's staan in een adresbalk (`balance-55-probow-mauve`, `control-75-lowbow-frost-blue`). Die van de eerste drie (Neo 25, Evo 40, Power 97) zijn afgeleid van de titel; bij Control 75 blijkt de kleur in het adres anders te heten dan in de titel ("Frost" tegenover "frost-blue"), dus die drie kunnen afwijken. De eigenaar controleert ze.
- **Bewust niet:** de Latebow-sticks (nog geen latebow in de bow-lijst), Bloom 97 (geen carbonpercentage), een tekst over Balling-spelers (de site noemt ze, maar zegt niet dat het ambassadeurs zijn).
- **Betrokken bestanden:** `src/catalog/products/balling-{balance-55-probow,control-75-lowbow}.ts`, `src/catalog/{index,brandPageDefinitions}.ts`, `src/catalog/offers/{jumbo,jumboConfirmed}.ts`, `src/catalog/imported/jumbo.ts`, `src/content/brands.ts`.

## 2026-12-01 — Balling: het getal in de modelnaam is het carbonpercentage
**Opmerking eigenaar (2026-12-01):** "De getallen in de naam van de stick is het carbonpercentage. Pas de tekst hierop aan." De eigenaar gaf ook de adressen van drie Power 97-pagina's (Lowbow Frost Blue, Probow Aqua Green, Latebow Blush Violet).

- **Merkprofiel:** de zin dat de betekenis van de getallen niet bekend is, is vervangen door: dat getal is het carbonpercentage (Balance 55 is 55%, Control 75 75%, Power 97 97%).
- **Power 97 Probow:** het carbonpercentage staat nu als gegeven van het merk (modelnaam), niet meer als gegeven van de winkel. Jumbo Sports vermeldt ook 97%, en de Balling-pagina plaatst de stick in de categorie "100% Carbon"; beide staan bij de bron. Het bronadres is gecorrigeerd naar `power-97-probow-aqua-green` (het adres bevat dus een kleurnaam van twee woorden).
- **Control 75 Lowbow en Evo 40 Lowbow:** de bronvermelding bij het carbonpercentage noemt nu ook dat het getal in de modelnaam het percentage is.
- **Nog te controleren door de eigenaar:** de adressen van Neo 25 Lowbow en Evo 40 Lowbow. Ze zijn afgeleid van de titel; omdat de adressen een kleurnaam van twee woorden hebben ("aqua-green", "frost-blue"), kloppen ze waarschijnlijk niet.
- **Betrokken bestanden:** `src/content/brands.ts`, `src/catalog/products/balling-{power-97-probow,control-75-lowbow,evo-40-lowbow}.ts`.

## 2026-12-01 — Balling: bronadressen gecontroleerd
- **Door de eigenaar bevestigd** met de adressen uit de adresbalk: Neo 25 Lowbow (`neo-25-lowbow-glacier`, onze afgeleide versie klopte), Balance 55 Probow (`balance-55-probow-mauve`), Control 75 Lowbow (`control-75-lowbow-frost-blue`) en Power 97 Probow (`power-97-probow-aqua-green`).
- **Gecorrigeerd:** Evo 40 Lowbow van `evo-40-lowbow-frost` naar `evo-40-lowbow-frost-blue`.
- **Betrokken bestanden:** `src/catalog/products/balling-evo-40-lowbow.ts`.

## 2026-12-01 — Homepage: een rustiger hero (UX-review)
**Opdracht eigenaar (2026-12-01):** de bovenkant van de homepage is rommelig; bekijk hem als UX-designer. Besluiten van de eigenaar: bouwen met de nieuwe inleiding; de tekst "Of kies snel advies in 2 stappen" blijft; **de zin over de partnerwinkels blijft in de hero** (de zeven partnerwinkels moeten juist prominenter worden op de hele site; dat volgt als aparte opdracht).

- **Gevonden problemen:** negen tekstonderdelen onder elkaar, twee zinnen vóór de knop, het sterkste punt ("eerlijk waar je op inlevert") achteraan een zin van 46 woorden, knop en snelle route concurreren in één regel, vijf vinkjes met twee betekenissen (de drie voorbeeldchips onder de foto zeiden niets zonder stick erbij), drie accentkleuren, een alleenstaand "Binnen budget" op een tweede regel.
- **Wat er veranderd is** (\`src/components/home/Hero.tsx\`):
  - de inleiding begint met de belofte en houdt de zoekwoorden: "Beantwoord een paar vragen over lengte, ervaring en budget. Je krijgt maximaal drie sticks, met de redenen waarom ze passen en eerlijk waar je op inlevert."
  - één knop, met de snelle route als tekstlink eronder in plaats van ernaast;
  - één vertrouwensregel: "Winkelvergoedingen tellen niet mee in het advies. Zo werkt ons advies →" (was: twee vinkjes plus een link op een derde regel); "Bron bij elk gegeven" staat bij elke eigenschap in het advies en is uit de hero gehaald;
  - de drie voorbeeldchips onder de foto zijn weg.
- **Ongewijzigd:** de H1, de zin over de partnerwinkels met de prijs incl. verzending, alle drie de links (\`/stickwijzer\`, \`/stickwijzer?snel\`, \`/methodiek\`), de klikmetingen (\`home_block_click\`, blok "hero"), de foto en haar formaat. Titel en metabeschrijving staan elders (\`layout.tsx\`) en veranderen niet.
- **SEO:** geen verwacht effect (zie de analyse in de chat): H1, links en zoekwoorden blijven; de inleiding blijft binnen de eerste 80 woorden. Controle: Search Console voor de homepage (klikken, vertoningen, positie) een week voor en na, en de klikken op "Start de stickwijzer" per bezoek in PostHog.
- **Bewust niet:** een voorbeeldresultaat met een stick en prijs in de hero (zou verzonnen gegevens tonen), een andere foto, het prominenter maken van de partnerwinkels (aparte opdracht).
- **Test:** \`Hero.test.ts\` (één H1, zoekwoorden in de inleiding, de partnerwinkelzin, de drie links, één vertrouwensregel, geen chips).

## 2026-12-01 — Vergelijken: fase 0 (datacheck) en fase 1 (vier toestanden, kaarten, balk, meting)
**Opdracht eigenaar (2026-12-01):** vergelijken wordt een kernonderdeel van de belofte ("eerst de stick die bij je past, dan de winkel met de laagste totaalprijs"), maar alleen waar er echt iets te vergelijken valt. Winkels alleen als tekst, geen logo's (het Decathlon-contract verbiedt het aanpassen van hun logo; de logoregels van de andere programma's zijn nog niet nagekeken). De pagina `/vergelijken`, de hero-regel en de footer zijn fase 2.

**Fase 0, de datacheck** (818 sticks incl. feedsticks, actuele prijs = niet ouder dan 14 dagen, `isPriceFresh`):

| Winkels met een actuele prijs | Veld | Zaal |
|---|---|---|
| 0 | 7 | 13 |
| 1 | 431 | 104 |
| 2 | 161 | 23 |
| 3 of meer | 73 | 6 |

- **Te vergelijken (twee of meer winkels): 263 sticks, 234 veld en 29 zaal.** Dat is een derde van de catalogus; 535 sticks hebben maar één winkel met een actuele prijs. De belofte "vergelijken" geldt dus voor een deel van de sticks, en de site zegt dat nu waar het niet geldt.
- Sticks met een knop per winkel (met een actuele prijs): bol.com 81 (66), PassaHockey 485 (469), Plutosport 46 (46), HockeyCity 93 (93), Daka 227 (227), Decathlon 20 (20), Jumbo Sports 230 (230).
- Homepage, de drie uitgelichte sticks: Grays JB6 (2 winkels), Grays JB10 (4), Brabo Elite Five (2). Alle drie te vergelijken.

**Gebouwd:**
1. **Vier toestanden** (`offerState` in `src/catalog/offers/sort.ts`, op `isPriceFresh`): drie of meer, twee, één en geen winkels met een actuele prijs. Bij één winkel: "Alleen bij [winkel] gevonden." en de zin "We vergelijken alleen waar meerdere partnerwinkels dezelfde stick hebben." In het blok en in de advieskaart. Staan er andere winkels zonder actuele prijs bij, dan staat er "Alleen bij [winkel] een actuele prijs gevonden." en blijven alle winkelrijen staan: de tekst zegt wat we weten. Zonder actuele prijs blijft het zoals het was (de richtprijs met bron en datum, en de winkelknoppen).
2. **De badge heet "Laagste totaalprijs"** (was "Laagste prijs"): de prijs is inclusief verzending. De regel is ongewijzigd: alleen als de bovenste rij bekende verzendkosten heeft en strikt lager is dan alle andere; een gelijke prijs geeft niets. Dat staat in CLAUDE.md.
3. **Stickkaarten:** onder de prijs "Bij N winkels: [namen op alfabet]" (alleen winkels met een actuele prijs, vanaf twee). De knop naar de winkel met de laagste totaalprijs zegt "Laagste totaalprijs: [winkel]" alleen als die strikt de laagste is, anders "Direct naar [winkel]". Het label boven de prijs is "Prijs"; "Prijs incl. verzending" was niet waar bij onbekende verzendkosten. Onder de knoppen: "Partnerlink, de winkel is de verkoper". Geldt ook voor schoenkaarten (zelfde component).
4. **Balk met kerngetallen op de homepage:** "7 partnerwinkels naast elkaar" (`Object.keys(RETAILERS).length`, al zo) en nieuw "263 sticks bij 2 of meer winkels te vergelijken", geteld met dezelfde regel als het blok. Het vierde vak ("Wekelijks, prijzen bijgewerkt") is een regel onder de balk geworden: "Prijzen wekelijks bijgewerkt, laatst [datum]".
5. **Balk onderaan de stickpagina op een telefoon:** "Vergelijk N winkels", alleen bij twee of meer winkels met een actuele prijs, springt naar "Waar te koop" en verdwijnt zolang dat blok in beeld is. Geen cookie, geen opslag.
6. **Meting:** nieuwe plekken `compare_table` (de rijen op de stickpagina, was `productpagina`) en `card_chips` (de winkelknop op een kaart). Het verkooprapport kent ze (`productpagina` blijft als "oude plek"). Zie `docs/analytics.md`.
7. **Bovenaan de stickpagina** stond "vanaf €X bij N partnerwinkels" met het aantal alle winkels; dat is nu het aantal met een actuele prijs.

**Afgeweken van de opdracht, met reden:**
- **Geen plek `trust_bar`:** in de balk met kerngetallen staat geen winkellink, dus er is niets te meten; de plek zou alleen een lege rij in het verkooprapport geven.
- **"Prijs incl. verzending" als label boven de prijs** liet ik vallen (zie 3).
- **De datum in deze entry is 2026-12-01**, de datum van vandaag (de opdracht noemde 2026-12-02).

**Niet gecontroleerd:** hoe elke winkel verzending berekent boven de vaste bedragen in `SHIPPING` (bijvoorbeeld bij meerdere items of een ander land); de totaalprijs is voor één stick naar Nederland, volgens de openbare voorwaarden die in `src/lib/retailers.ts` staan. Bij Decathlon rekenen we €3,95 en niet de gratis verzending voor Members, dus de totaalprijs daar kan te hoog zijn. De logoregels van de andere winkelprogramma's.

**Bewust niet:** logo's, de pagina `/vergelijken`, de hero-regel, de footer, wijzigingen aan de privacyverklaring, `netlify.toml`, de adviesscore of `ruleSetVersion`, nieuwe verzoeken, cookies of opslag.

**Betrokken bestanden:** `src/catalog/offers/{sort,index}.ts`, `src/content/offers.ts`, `src/components/offers/{OfferCardSummary,WhereToBuy,StickyCompareBar}.tsx`, `src/components/catalog/ProductDetail.tsx`, `src/catalog/trustFacts.ts`, `src/components/trust/ProofFacts.tsx`, `src/lib/retailers.ts`, `src/analytics-report/sales.ts`, `CLAUDE.md`, `docs/{analytics,designsysteem}.md` en de tests.

## 2026-12-01 — Vergelijken, fase 2: de pagina /prijsvergelijker en de belofte in hero, footer en links
**Opdracht eigenaar (2026-12-01):** de belofte "eerst de stick die bij je past, dan de winkel met de laagste totaalprijs" terugbrengen in een uitlegpagina, de hero en de footer. **Besluit: de belofte staat vooraan en de winkels worden met namen genoemd, niet met logo's** (het Decathlon-contract verbiedt het aanpassen van hun logo; de logoregels van de andere programma's zijn niet nagekeken). Alleen waar iets te vergelijken valt wordt dat beloofd.

**Waar de belofte nu staat:**
1. **`/prijsvergelijker`** ("Zo vergelijken we hockeysticks"), in de sitemap met als `lastmod` de datum van de laatste feedlezing.
2. **Hero van de homepage:** onder de twee knoppen "Prijzen naast elkaar van [namen]. Zo vergelijken we →" (`hero_strip`).
3. **Footer:** een regel met dezelfde namen en een link "Zo vergelijken we", boven de ongewijzigde partnervermelding (`footer_strip`).
4. **Uitklapper "Hoe we vergelijken"** bij "Waar te koop" (`how_we_compare`).
5. **Balk met kerngetallen**, het label bij "7 partnerwinkels" (`facts_bar`).
6. **`/methodiek`**, met een verwijzing in plaats van een kopie (`methodiek`); de pagina is korter dan voorheen (test op 12.677 tekens).

**Hoe de pagina is gebouwd:** de tekst is die van de eigenaar (`src/content/vergelijken.ts`); elk getal, elke naam en elke datum komt uit data (`src/catalog/comparePage.ts`): het aantal winkels en de namen uit `src/lib/retailers.ts` (alfabetisch, hoofdletterongevoelig, `retailerNames()`), de sticks per winkel uit de aanbiedingen, het tarief en de bron en de controledatum uit `SHIPPING`, "X van de Y sticks" met dezelfde telling als de balk, "Laatste update" is de datum van de laatste feedlezing in de repository, nooit vandaag. Geen logo's, geen link naar een winkel (de bron van een tarief staat als tekst). Titel zonder het achtervoegsel van de site, omdat de titel anders langer dan 60 tekens wordt (dat doet `pageMetadata` vanzelf). Structured data: een WebPage met datums, zoals bij `/methodiek`.

**Afgeweken van de tekst, met reden** (elk met "Changed:" in de code):
1. **Kopjes in vraagvorm** ("Hoe werkt het?" in plaats van "Zo werkt het"), omdat de opdracht dat voor SEO vraagt; de woorden zijn die van de eigenaar.
2. **"Bij gelijke totaalprijs staan winkels alfabetisch"** is aangepast: bij gelijke totaalprijs staat de winkel waarvan we de prijs het laatst lazen bovenaan, daarna alfabetisch (`sortOffers`). Anders klopte de tekst niet met de pagina's.
3. **"in jouw lengte"** wordt "in jouw lengte voor zover de feed die noemt": niet elke feed noemt lengtes, en dan staat er "maat kiezen bij de winkel".
4. **"op EAN-code of op merk, model en modeljaar"** kreeg "of na handmatige controle": er zijn met de hand bevestigde koppelingen.
5. **Eén zin erbij over Daka, met het aantal uit data:** bij Daka koppelen we ook op merk en model als het modeljaar in de feed ontbreekt en er maar één kandidaat is (besluit eigenaar 2026-11-04, nu 8 sticks). Dat past niet bij "we gokken niet"; de zin zegt het eerlijk. **Besluit voor de eigenaar:** de uitzondering laten staan en benoemen, of afschaffen (dan vervallen die koppelingen).
6. **De test op verboden woorden** (beste prijs, korting, commissie, %) slaat het kopje "Wat doen we niet?" over, want de lijst noemt "beste prijs" en "kortingsbedragen" juist om ze uit te sluiten.
7. **Het adres `/interesse`** staat als link met de tekst "het contactformulier".

**Niet gecontroleerd:**
- **"We corrigeren het in de eerstvolgende weekupdate"** is een belofte die we niet kunnen waarmaken als een koppeling code vraagt: de sync draait woensdag en de eigenaar merget. De tekst staat er zoals gevraagd; overweeg "zo snel mogelijk, in elk geval in de eerstvolgende weekupdate".
- Hoe elke winkel verzending berekent buiten de vaste bedragen in `SHIPPING` (meerdere items, ander land). Bij Decathlon rekent de site €3,95 en niet de gratis verzending voor Members.
- De logoregels van de andere programma's.
- **Twee bijna gelijke adressen:** `/vergelijk` (sticks naast elkaar zetten) en `/prijsvergelijker` (deze uitleg). Voor bezoekers en zoekmachines kan dat verwarren; overweeg later een andere naam voor een van de twee.

**Meting:** `compare_page_click` met plek `hero_strip`, `footer_strip`, `how_we_compare`, `facts_bar` of `methodiek`, en `compare_page_view` met plek `vergelijken_page`. Alleen kliks naar de pagina; er staat geen winkellink op. Zie `docs/analytics.md`.

**Bewust niet:** logo's, artikelblokken, wijzigingen aan de privacyverklaring, `netlify.toml`, de adviesscore, `ruleSetVersion`, nieuwe verzoeken, cookies of opslag.

**Betrokken bestanden:** `src/app/prijsvergelijker/page.tsx`, `src/content/vergelijken.ts`, `src/catalog/comparePage.ts`, `src/lib/vergelijkenJsonLd.ts`, `src/components/compare/*`, `src/lib/retailers.ts`, `src/lib/analytics/events.ts`, `src/components/{home/Hero,layout/Footer,offers/WhereToBuy,trust/ProofFacts}.tsx`, `src/content/offers.ts`, `src/app/{methodiek/page.tsx,sitemap.ts}`, `src/seo/indexnow.ts`, `docs/analytics.md` en de tests.

**Besluiten eigenaar na de eerste PR (2026-12-01):**
1. De Daka-uitzondering (koppelen op merk en model zonder modeljaar bij één kandidaat) blijft staan en wordt op de pagina benoemd.
2. De zin in "Fout gezien?" is nu "We corrigeren het zo snel mogelijk." in plaats van een belofte voor de eerstvolgende weekupdate.
3. De pagina heet `/prijsvergelijker` (niet `/vergelijken`), om verwarring met `/vergelijk` te voorkomen. De pagina stond nog niet live, dus er is geen redirect nodig. De bestanden `src/content/vergelijken.ts`, `src/catalog/comparePage.ts` en de plekcode `vergelijken_page` behouden hun naam; de route staat in `src/app/prijsvergelijker/`.

**H1, titel en metabeschrijving van `/prijsvergelijker` (besluit eigenaar, 2026-12-01):** H1 "Hockeystick prijsvergelijker" (de vorige H1 hoorde bij `/vergelijk`). Titel "Hockeystick prijsvergelijker: zo vergelijken we winkels". Metabeschrijving: "Bekijk in één overzicht wat jouw favoriete hockeystick kost. Vergelijk prijzen en verzendkosten van 7 partnerwinkels, zonder invloed van vergoedingen." **Afgeweken van de tekst van de eigenaar:** "het goedkoopst is" werd "wat ... kost" (geen "goedkoopst"-claim, zie CLAUDE.md), en "levertijden" is weggelaten, omdat de feeds die niet betrouwbaar geven en de site ze niet vergelijkt. "Betrouwbare" is weggelaten omdat dat een oordeel is dat we niet kunnen onderbouwen.

**SEO-titel van `/prijsvergelijker` (besluit eigenaar, 2026-12-02):** "Hockeystick Prijzen Vergelijken bij Partnerwinkels". De eigenaar vroeg "Hockeystick Prijzen Vergelijken bij alle Aanbieders | JouwHockeystick". **Afgeweken:** "alle aanbieders" werd "Partnerwinkels", omdat we zeven partnerwinkels vergelijken en de pagina zelf zegt dat het een selectie is en niet de hele markt. Het achtervoegsel "| jouwhockeystick.nl" komt automatisch uit `pageMetadata` en valt weg bij titels die samen langer zijn dan 60 tekens; dat is hier het geval (50 + 20 tekens), dus de titel staat zonder achtervoegsel.

## 2026-12-02 — Prijsvergelijker: wit vlak onder de kop weg
Onder de kop van `/prijsvergelijker` stond een groot wit vlak: de eerste sectie had een eigen bovenmarge (`mt-10`) bovenop de opvulling van `PageBody`. De eerste sectie heeft die marge niet meer; de overige secties houden hem. Alleen opmaak, geen tekst of gegevens gewijzigd.

## 2026-12-02 — Homepage: foto in de hero omhoog
De foto in de hero stond verticaal gecentreerd en begon daardoor boven de regel "Eerlijk stickadvies op maat". Op schermen vanaf `md` staat de foto nu bovenaan de kolom, met 10 px marge, zodat de bovenrand op één lijn ligt met de bovenkant van die regel. Op mobiel (één kolom) niets veranderd. Alleen opmaak.

## 2026-12-02 — Homepage: volgorde in de hero
De knoppen "Start de stickwijzer" en "Of kies snel advies in 2 stappen" staan nu boven de tekst over de winkels. Die tekst is samengevoegd met de belofte om te vergelijken tot één alinea: "Per stick zie je bij welke van onze 7 partnerwinkels hij te koop is, met de prijs incl. verzending. Prijzen naast elkaar van [namen]. Zo vergelijken we →". Het aantal en de namen komen nog steeds uit data; de meting `hero_strip` blijft op de link. Alleen volgorde en opmaak, de tekst is niet veranderd.

## 2026-12-02 — Homepage: hero opnieuw ingedeeld (tweede ronde)
Besluiten van de eigenaar over de hero:
1. **Twee knoppen naast elkaar:** "Start de stickwijzer" (oranje) en "Snel advies in 2 stappen" (wit met blauwe rand, de bestaande secundaire knop, zodat de oranje knop de hoofdactie blijft). Op mobiel staan ze onder elkaar. De tekstlink "Of kies snel advies in 2 stappen" is daarmee vervallen; de link blijft naar `/stickwijzer?snel`.
2. **"Zo werkt ons advies →"** staat direct onder de knoppen.
3. **De zin "Winkelvergoedingen tellen niet mee in het advies." is uit de hero gehaald.** De uitleg staat nog op `/methodiek`, bij elke winkelknop (partnerlink-vermelding) en in de footer.
4. **De link heet "Zo vergelijken we prijzen →"** (was "Zo vergelijken we"), staat vóór de tekst en meet nog als `hero_strip`.
5. **De tekst "Per stick zie je ... Prijzen naast elkaar van [namen]." is smaller (maximaal 24 rem breed)**, zodat het blok vierkanter oogt.

**Hero, derde ronde (2026-12-02):** "Zo werkt ons advies →" heeft dezelfde lettergrootte als "Zo vergelijken we prijzen →" (beide `text-base`), zodat de twee tekstlinks gelijk ogen. De tekst "Per stick zie je ..." is breder (maximaal 33 rem) en staat op desktop en tablet op drie regels, zodat het blok boven de vouw blijft. Op mobiel loopt de tekst door op vijf regels omdat de breedte van het scherm beperkt is.

## 2026-12-03 — Homepage: vergelijken eerst, advies ernaast
**Opdracht eigenaar:** een bezoeker moet in enkele seconden zien dat je hier veldsticks en zaalsticks vergelijkt en dat de stickwijzer helpt bij twijfel, zonder de SEO te raken.

**Wat:**
- Knoppen in de hero: "Vergelijk veldsticks" (`/sticks`, oranje) en "Vergelijk zaalsticks" (`/zaalsticks`, wit met blauwe rand).
- Daaronder als tekstlinks: "Hulp nodig? Start de stickwijzer →" (`/stickwijzer`), "Snel advies in 2 stappen →" (`/stickwijzer?snel`, blijft zo bereikbaar) en "Zo werkt ons advies →".
- Introtekst: "Vergelijk hockeysticks van verschillende merken en winkels. Twijfel je? De stickwijzer kijkt naar lengte, ervaring en budget en geeft maximaal drie sticks, met redenen en eerlijk waar je op inlevert."
- Het blok "Zo vergelijken we prijzen", de H1, de foto (leidt nog naar de stickwijzer), titel, metabeschrijving, canonical, structured data, sitemap en navigatie zijn niet gewijzigd. Vergelijking van de gebouwde homepage voor en na: titel, beschrijving, canonical, robots, Open Graph, H1, H2's en JSON-LD gelijk; geen link verdwenen, `/sticks` en `/zaalsticks` er elk een keer bij.
- Meting: `homepage_hero_cta_click` (`cta_type` field, indoor of stickwijzer; `source` homepage_hero; `destination`), zie `docs/analytics.md`. Het Conversie-rapport toont hem in de tabel met homepage-blokken.

**Afgeweken van de opdracht:** "Stickwijzer" staat met een kleine letter, zoals overal op de site. Het woord "onafhankelijk" uit de voorbeeldtekst is niet gebruikt: de site krijgt een vergoeding van winkels en de uitleg daarover staat op `/methodiek` en bij elke winkelknop.

**Claim nagekeken (2026-12-03):** alle zeven winkels in `src/lib/retailers.ts` hebben aanbiedingen. "Met de prijs incl. verzending" klopt voor vrijwel alle rijen; bij bol.com hebben 15 van de 81 sticks geen actuele prijs (dan staat er alleen de knop) en 2 een prijs met onbekende verzendkosten (de stickpagina zegt dat erbij). De zin is niet gewijzigd.

## 2026-12-04 — Dagbericht: dagcijfers via de contents-API, één statusregel per run

**Wat:** de geplande taak Dagbericht haalt `dagcijfers.json` en `verkoop.json` niet meer met `git clone` van de branch `social-state`, maar via de contents-API (`gh api ...?ref=social-state`), zoals Publiceerder, Onderzoeker en Planner al doen. `docs/marketing/dagbericht.md` krijgt een verplichte statusregel: elke run eindigt met `OK: <dag>, ...` of `GESTOPT: <reden>`. De opgeslagen prompt verwijst naar dat document en wordt verkort; die wijziging volgt na het mergen van deze PR.

**Reden:** op 4 december 2026 weigerde de beveiliging van de sessie de clone van `social-state` ("Unauthorized Access"). De run stopte zonder data en registreerde als `SUCCEEDED`. De clone was de enige toegangsroute die alleen deze taak gebruikte.

**Belangrijke keuze:** de contents-API is niet getest in de cloudsessie. Mocht ook die geweigerd worden, dan stopt de run met de statusregel en een pushmelding; dat is het vangnet. Het overzicht van de scheduler blijft `SUCCEEDED` tonen bij een stop, dus pushmeldingen zijn de betrouwbare bron.

**Betrokken bestanden:** `docs/marketing/dagbericht.md`, `docs/decision-log.md`.

## 2026-12-03 — Homepage: hero rustiger
**Aanleiding (eigenaar):** vier tekstlinks van gelijk gewicht onder de knoppen zagen er rommelig uit.

**Wat:** drie niveaus met één ding per niveau.
1. De twee vergelijkknoppen, op een telefoon over de volle breedte.
2. Eén hulpregel: "Hulp nodig? Start de stickwijzer →".
3. Onder een dunne lijn: "Zo vergelijken we prijzen →" met de tekst over de partnerwinkels.

**Uit de hero:** "Snel advies in 2 stappen" (de stickwijzer begint zelf met de keuze tussen snel en uitgebreid; de artikelen linken nog naar `/stickwijzer?snel`) en "Zo werkt ons advies" (staat op de homepage nog bij de methode en in de footer, en op een telefoon in de bovenbalk). Dit herziet het besluit van 2026-12-02 om die link onder de knoppen te zetten.

**SEO:** titel, beschrijving, canonical, H1, H2's, Open Graph en JSON-LD gelijk. Op de homepage verdwijnt de link naar `/stickwijzer?snel` (een variant van `/stickwijzer`); `/methodiek` blijft er vier keer op staan.

**Test aangepast:** de sync van 2026-12-03 voegde Princess Hout Junior toe, met 22 inch. De test voor "geen stick in de geadviseerde maat" nam aan dat die maat niet bestaat en liet `main` falen; hij laat 22 inch nu zelf weg. De gegevens en de adviesregels zijn niet gewijzigd.

## 2026-12-03 — Veldsticks: de lengtelijst begint bij de volwassen maten
**Vraag eigenaar:** de keuzelijst "Lengte" op `/sticks` opent bij 18", terwijl veel bezoekers rond 36,5" zoeken.

**Wat:** "Alle lengtes" staat niet meer bovenaan, maar vlak voor 36,5". Het blijft de standaardkeuze. Een gewone keuzelijst scrolt naar de gekozen optie, dus korte lengtes staan erboven en lange eronder. Geen JavaScript, alle lengtes blijven in oplopende volgorde, de URL's en het filteren zijn niet gewijzigd.

**Niet gecontroleerd:** hoe ver elke browser de lijst precies doorscrolt; dat bepaalt de browser zelf.

**Herzien dezelfde dag (eigenaar):** het was niet duidelijk dat je ook omhoog en omlaag kunt kiezen, en "Alle lengtes" midden in de lijst wil niemand. "Alle lengtes" staat weer bovenaan. Zolang het formulier niet is gebruikt (geen enkel filterveld in het adres), staan 36,5" en "Tot €100" alvast geselecteerd, zodat de uitgeklapte lijst daar opent. De lijst op de pagina blijft ongefilterd tot "Toon sticks"; een regel onder het formulier zegt dat. **Gevolg:** wie alleen een merk kiest en op "Toon sticks" klikt, filtert ook op 36,5" en tot €100, tenzij die op "Alle lengtes" en "Elk budget" worden gezet. Na gebruik van het formulier tonen de velden precies wat gekozen is. Canonical, de ongefilterde pagina en de URL's van bestaande filters zijn niet gewijzigd. Alleen `/sticks`.

## 2026-12-03 — Datums als dd-mm-jjjj; auteursregel weg op /sticks
**Opdracht eigenaar:** de regel "Door Redactie jouwhockeystick.nl · gepubliceerd op ... · bijgewerkt op ..." op `/sticks` weg, en op de hele site de datumnotatie dd-mm-jjjj.

**Wat:**
- `src/lib/dates.ts`: `nlDate` (voor datums uit data) en `datesInText` (voor opgeslagen bronteksten met een datum erin). Alle zichtbare volledige datums, ook "3 dec" en "4 november 2026", staan als dd-mm-jjjj.
- Ongewijzigd (voor zoekmachines en data): `<time dateTime>`, structured data, sitemap, catalogusvelden en versiecodes zoals `adviesregels v15-2026-11-15`.
- Bewust niet omgezet: dagen zonder jaartal die geen gegeven zijn ("5 december" voor pakjesavond) en letterlijke citaten van een winkel ("Uiterlijk 24 november in huis").
- Op `/privacy` is alleen de weergave van de wijzigingsdatum veranderd, niet de tekst of de versie.
- `/sticks` toont geen auteur en bewerkdatum meer. "Aanbod en winkelprijzen gelezen ..." blijft. **Dit wijkt af van de GEO/SEO-regel in `CLAUDE.md`** (auteur en datum op inhoudelijke pagina's), op uitdrukkelijk verzoek en alleen voor `/sticks`; de sitemap houdt de bewerkdatum als `lastmod`.
- Het conversie- en contentoverzicht voor de eigenaar dat `formatDutchDate` gebruikt, schrijft datums nu ook zo.

**Gecontroleerd:** de 177 gebouwde pagina's doorzocht op andere datumnotaties.

## 2026-12-04 — Veldsticks: 39,5" in het lengtefilter werkt
De lijst "Lengte" op `/sticks` bood 39,5" aan, maar het filter nam hoogstens 39" aan: die keuze werd stil genegeerd. De bovengrens is nu 42". Een test controleert dat elke lengte die de lijst kan aanbieden ook wordt geaccepteerd. De feed-importen (die lengtes boven 39" overslaan) en de adviesregels zijn niet gewijzigd.

## 2026-12-03 — Hockeyschoenen: zaalregel breder en modellijnen
**Opdracht eigenaar** (PR 1 van het plan "hockeyschoenen als merkladder", akkoord 2026-12-03). `/hockeyschoenen` toont 15 gecontroleerde modellen; van de 237 feedmodellen hadden er 156 geen veld of zaal, en heren, dames, kids, kleuren en edities stonden als aparte modellen.

**Besluiten eigenaar:**
1. **Zaalregel:** een zaalschoen hoeft geen hockeyclaim te hebben. Elke indoor- of courtschoen telt als zaal (volleybal, handbal, badminton, squash, zaalvoetbal/futsal), ook zonder hockeyvermelding in de feed.
2. **Uitsluiten:** noppen/studs (voetbal FG/AG/SG/MG, rugby), hardlopen, wandelen, lifestyle-sneakers.
3. **Veld** blijft een veld- of hockeyclaim van de winkel nodig hebben. Een zaalschoen is nooit automatisch veld.

**Hoe gebouwd (`src/catalog/shoeFeed.ts`, `src/catalog/shoes/feedImport.ts`, de lezers van Daka, Decathlon, Jumbo Sports en HockeyCity):**
- Zaal bij een zaalhockeycategorie, een schoenencategorie van een andere zaal- of courtsport, of "indoor", "zaal", "court" of "futsal" in de naam. De bron is `partner-shop`, met de categorie of de productnaam in het bronlabel.
- `isHockeyShoe` laat schoenen uit zo'n zaalsportcategorie binnen. Komt een schoen alleen zo binnen (geen hockeycategorie, geen hockey in de naam), dan alleen met EAN; anders "zaalschoen zonder EAN" in het rapport. Andere sportschoenen komen niet binnen.
- Uitsluiten op naam en op de categorie die de schoen binnenliet; uitgesloten modellen staan met reden in het rapport, niet in de catalogus.
- Zegt de ene winkel (of dezelfde pagina) veld en de andere zaal: onbekend en in het rapport, zoals voorheen.
- Elk importrapport (`shoe-import.md` en de schoenendelen van de Daka-, Decathlon-, Jumbo- en HockeyCity-rapporten) toont per model welke regel besliste, de lijst "nieuw als zaal" en de uitgesloten modellen.

**Eigen keuzes binnen de besluiten (graag bevestigen):**
- **Basketbal** telt als courtsport en dus als zaal (Nike G.T. Cut, Giannis). **Tennis en padel** niet: hun "court" is meestal buiten. **Korfbal** niet: dat wordt half het jaar op het veld gespeeld (Mizuno Thunder Blade Outdoor staat in die categorie).
- "Court" telt ook als deel van een woord ("Upcourt", "Speedcourt").
- **Daka** heeft geen categorieën en bijna nooit een EAN: daar verandert alleen dat "court" en "futsal" in de naam zaal zeggen en dat de uitsluiting geldt; er komen geen nieuwe Daka-zaalschoenen binnen. **Jumbo Sports** neemt ook een omschrijving met "volleybalschoen", "handbalschoen" en dergelijke mee; die schoenen staan daar al in de hockeycategorie. **Decathlon** neemt ook een schoenencategorie van een andere zaalsport mee; niet lokaal getest, de feed vraagt een secret.

**Modellijnen (`src/catalog/shoes/lines.ts`, `getShoeLines()` in `src/catalog/shoes/index.ts`):** alleen weergave, geen koppeling tussen winkels (die blijft alleen op EAN). Lijnsleutel: merk plus modelnaam zonder geslacht, leeftijd, kleur, editie (Limited Edition), sluiting (velcro/klittenband) en woorden als "hockey" en "schoenen". Opvolgers blijven aparte lijnen ("Gel-Peake 3" is niet "Gel-Peake"); lijnen die alleen in een nummer verschillen staan als twijfel in het resultaat. Per lijn: versies (heren, dames, algemeen, junior), prijsrange en winkels over alle versies, en veld of zaal: één antwoord van de versies die het zeggen, bij twee verschillende antwoorden onbekend en in de lijst met conflicten. Pagina's veranderen nog niet (PR 2).

**Voor en na, lokaal gemeten op de feeds van 2026-12-03 zonder secret** (PassaHockey, Daka, HockeyCity, Jumbo Sports in één run; zonder Plutosport en Decathlon, zonder maten van HockeyCity en Jumbo; dus niet gelijk aan de 237 van de site):

| | Voor | Na |
|---|---|---|
| Feedmodellen | 215 | 234 |
| Veld / zaal / onbekend | 34 / 43 / 138 | 34 / 126 / 74 |
| Uitgesloten | – | 0 |
| Modellijnen | – | 141 (58 met meer dan één versie; 18 twijfels) |

**Niet gewijzigd:** de schoenenwijzer (`schoen-v1.0`), de pagina's, pasvorm- of andere claims, koppelen tussen winkels (alleen EAN), de privacytekst en de productieconfiguratie. De gegenereerde bestanden (`src/catalog/shoes/imported*.ts`) werken bij in de wekelijkse sync.

**Besluiten eigenaar op de keuzes (2026-12-04):** akkoord met alle vier: basketbal telt als courtsport (tennis, padel en korfbal niet); "court" telt ook als deel van een woord; Daka krijgt geen nieuwe zaalschoenen; Decathlon neemt ook schoenencategorieën van andere zaalsporten mee.

## 2026-12-04 — Hockeyschoenen: merkladder en merkpagina's
**Opdracht eigenaar** (PR 2 van het plan "hockeyschoenen als merkladder", akkoord 2026-12-03).

**Besluiten eigenaar:**
1. Een **prijssegment** is een prijsindeling, geen kwaliteitsoordeel; op de site heet het "prijssegment", nooit "beste".
2. Grenzen senior: instap onder €55, midden €55 tot €85, top vanaf €85. Junior: instap onder €40, midden €40 tot €60, top vanaf €60. Ze staan op één plek: `SEGMENT_LIMITS` in `src/catalog/shoes/segments.ts`.
3. Junior is een eigen ladder. Kinderen worden nooit naar top geleid: geen markering, volgorde of tekst die top aanraadt.
4. Merkpagina's worden geïndexeerd; de pagina's van feedmodellen blijven `noindex`.

**Hoe gebouwd:**
- **Prijsgeschiedenis:** `npm run shoes:history` schrijft per lijnsleutel en groep (senior: heren, dames, algemeen; junior) de mediaan van de laagste winkelprijs per versie, met datum, naar `src/catalog/shoes/priceHistory.ts` (laatste 8). Het segment is de mediaan van de laatste 4 momentopnamen, met minder de momentopnamen die er zijn, zonder momentopname de huidige prijzen. Een lijn met alleen junior staat alleen in de juniorladder.
- **Afgeweken van de opdracht:** de momentopname draait niet in `scripts/shoe-import.ts` maar als eigen stap na alle winkelimports in `passa-sync.yml`; anders zouden HockeyCity, Daka, Decathlon en Jumbo Sports ontbreken. De sync neemt `priceHistory.ts` mee in de PR (alleen als er ook andere wijzigingen zijn).
- **`/hockeyschoenen`:** na intro en filters een kaart per merk, daarna de gecontroleerde modellen met het label "Gecontroleerd". De knop met de lijst feedmodellen en `/data/aanbod-schoenen.json` zijn verwijderd.
- **`/hockeyschoenen/merk/[merk]`:** een pagina per merk met lijnen, in de sitemap en `llms.txt`; een onbekend merk geeft 404. Filters zijn gewone links, de canonical is de pagina zonder parameters; omdat de filters in het adres staan, wordt de pagina per verzoek opgebouwd. Onbekend veld of zaal staat niet in een gefilterde lijst. Kaarten: prijsrange zonder verzending en alleen uit prijzen van hooguit 14 dagen, de winkelknop met dezelfde regels als elders, en bij elke kaart de partnerlinkvermelding.
- **Meten:** `shoe_brand_card_click`, `shoe_brand_filter`, en `segment` en `group` op `retailer_click` van schoenen (`docs/analytics.md`).

**Aantallen op de feeddata van 2026-12-03** (van vóór de sync met de nieuwe zaalregel):

| Merk | Lijnen | Senior instap/midden/top | Junior instap/midden/top |
|---|---|---|---|
| adidas | 40 | 9 / 10 / 17 | 5 / 2 / 1 |
| ASICS | 22 | 6 / 8 / 5 | 2 / 2 / 1 |
| Brabo | 14 | 2 / 1 / 1 | 6 / 5 / 0 |
| Grays | 9 | 3 / 2 / 3 | 1 / 1 / 5 |
| Mizuno | 22 | 5 / 8 / 4 | 2 / 3 / 0 |
| Nike | 11 | 6 / 4 / 1 | 0 / 0 / 0 |
| Osaka | 17 | 6 / 6 / 5 | 1 / 0 / 0 |
| Puma | 1 | 1 / 0 / 0 | 1 / 0 / 0 |
| Reece | 1 | 0 / 0 / 0 | 0 / 1 / 0 |
| The Indian Maharadja | 11 | 2 / 6 / 2 | 0 / 2 / 0 |
| **Totaal** | 148 | 40 / 45 / 38 | 18 / 16 / 7 |

**Aandachtspunten:** het segment is de mediaan over versies; de kaart toont de goedkoopste versie, die daarom onder de grens van zijn segment kan vallen. Merken met één lijn (Puma, Reece) hebben een dunne pagina die toch geïndexeerd wordt (besluit 4).

**Niet gewijzigd:** schoenenwijzer (`schoen-v1.0`), privacytekst, productieconfiguratie; geen scores, "beste", kortingsclaims of koppeling op naam.

## 2026-12-04 — Hockeyschoenen: kiezen in stappen, segment op adviesprijs, rustige kop
**Opdracht eigenaar** (zelfde dag, na de eerste versie van de merkpagina's): duidelijker laten kiezen (voor wie, veld of zaal, budget, kleur, merk), de kop van de pagina's opknappen, en het segment niet op de actuele prijs maar op de adviesprijs.

**Besluiten eigenaar:**
1. **Segment op adviesprijs**, zodat een afgeprijsde topschoen top blijft. Senior: midden vanaf €75, top vanaf €125. Junior: midden vanaf €50, top vanaf €80. Dit vervangt de grenzen €55/€85 en €40/€60 van de vorige entry.
2. **Kleur als filter**, nu gebouwd.
3. **De keuzehulp** staat op `/hockeyschoenen` en op elke merkpagina.

**Adviesprijs:** de gewone prijs die een winkel in zijn feed zet: de "van"-prijs van PassaHockey en HockeyCity, de oude prijs van Daka en Jumbo Sports (als die hoger of gelijk is aan de verkoopprijs). Per model de mediaan over de winkels van de hoogste gewone prijs per winkel. Zonder adviesprijs telt de laagste winkelprijs. Plutosport noemt bewust geen oude prijs en Decathlon is niet meegenomen (feed met secret). De adviesprijs staat nergens op de site en er is nergens een korting of doorgestreepte prijs (Omnibus). Loopt de adviesprijs tussen winkels meer dan 25% uiteen, dan staat het model in het syncrapport. Gecontroleerde modellen gebruiken nu dezelfde winkelgegevens; een adviesprijs van de merksite is nog niet vastgelegd.

**Kleur:** de kleurtekst van de winkel ("Wit/Oranje") ingedeeld in twaalf hoofdkleuren; onbekende woorden vallen weg. Bron per EAN of winkelpagina in `src/catalog/shoes/attributes.ts` (`npm run shoes:attributes`, wekelijks in de sync, publieke feeds, geen secrets). Op 2026-12-04: 230 van 252 modellen met een adviesprijs, 206 met een kleur.

**Keuzehulp ("Vind je hockeyschoen"):** vijf stappen (op een merkpagina vier), elk met "iedereen/allebei/elk budget/alle kleuren/alle merken" als eerste keuze en per keuze het aantal schoenen dat overblijft; een keuze die nul oplevert kan niet. Op een telefoon staat steeds één vraag open, vanaf een breed scherm alle vragen. Een balk toont hoeveel stappen gekozen zijn, en bij vijf of minder schoenen staat er "Dit zijn jouw N schoenen" met een link naar de pascontrole. Geen punten, badges of "beste". Unisex ("Algemeen") telt bij heren en bij dames. Elke keuze is een gewone link; de canonical blijft de pagina zonder keuzes. Een merk kiezen op het overzicht opent de merkpagina met de andere keuzes. Bij junior en budget: "Voor een kind is instap vaak genoeg"; top wordt nooit aangeraden.

**Kop:** geen label meer boven de titel (de kruimel zegt al waar je bent), één zin onder de H1, vier tegels (modellen, veld, zaal, junior; op het overzicht modellen, merken, veld, zaal) en één regel met prijs, maten, winkels en datum.

**Meten:** `shoe_filter` vervangt `shoe_brand_filter` (`docs/analytics.md`).

**Aantallen per merk op adviesprijs** (feeddata van 03-12-2026):

| Merk | Lijnen | Heren en dames: instap / midden / top | Junior: instap / midden / top |
|---|---|---|---|
| adidas | 40 | 9 / 10 / 17 | 3 / 5 / 0 |
| ASICS | 22 | 2 / 11 / 6 | 1 / 4 / 0 |
| Brabo | 14 | 1 / 3 / 0 | 5 / 6 / 0 |
| Grays | 9 | 2 / 6 / 0 | 1 / 1 / 5 |
| Mizuno | 22 | 2 / 8 / 7 | 2 / 3 / 0 |
| Nike | 11 | 1 / 6 / 4 | 0 / 0 / 0 |
| Osaka | 17 | 5 / 7 / 5 | 0 / 1 / 0 |
| Puma | 1 | 1 / 0 / 0 | 1 / 0 / 0 |
| Reece | 1 | 0 / 0 / 0 | 0 / 1 / 0 |
| The Indian Maharadja | 11 | 1 / 5 / 4 | 0 / 2 / 0 |
| **Totaal** | 148 | 24 / 56 / 43 | 13 / 23 / 5 |

**Aandachtspunten:** bij Grays staan vijf juniorlijnen in top; mogelijk noemen winkels bij junior de adviesprijs van de volwassen versie. Het syncrapport toont dat soort verschillen niet automatisch; graag met de hand nalopen.

**Besluiten eigenaar op de aandachtspunten (2026-12-04):**
1. **Grays** is duur en heeft geen instapmodel; vijf juniorlijnen in top klopt. Niets aangepast.
2. **Adviesprijs van de merksite** gaat voor die van de winkels. Daarvoor is er een veld `listPriceEur` (bron `brand-website`, met datum) op een schoen. De merksites van Grays, Osaka en Brabo weigerden geautomatiseerde verzoeken (HTTP 429, botcontrole) en de Mizuno-pagina toont bij een uitverkochte schoen geen prijs; dat is niet omzeild. De bedragen voor de 15 gecontroleerde modellen worden met de hand ingevuld zodra de eigenaar ze aanlevert; tot dan telt de winkelprijs.
3. **De hoogste prijs** telt voor de indeling, niet de mediaan: de hoogste gewone prijs over de winkels per model, en de hoogste over de versies van een lijn. Een winkel die zijn van-prijs verlaagt, haalt een schoen zo niet naar beneden.

**Aantallen na deze wijziging:**

| Merk | Lijnen | Heren en dames: instap / midden / top | Junior: instap / midden / top |
|---|---|---|---|
| adidas | 40 | 9 / 9 / 18 | 2 / 6 / 0 |
| ASICS | 22 | 2 / 11 / 6 | 1 / 3 / 1 |
| Brabo | 14 | 1 / 3 / 0 | 4 / 7 / 0 |
| Grays | 9 | 1 / 7 / 0 | 1 / 1 / 5 |
| Mizuno | 22 | 2 / 7 / 8 | 2 / 3 / 0 |
| Nike | 11 | 1 / 6 / 4 | 0 / 0 / 0 |
| Osaka | 17 | 5 / 6 / 6 | 0 / 1 / 0 |
| Puma | 1 | 1 / 0 / 0 | 1 / 0 / 0 |
| Reece | 1 | 0 / 0 / 0 | 0 / 1 / 0 |
| The Indian Maharadja | 11 | 1 / 5 / 4 | 0 / 2 / 0 |
| **Totaal** | 148 | 23 / 54 / 46 | 11 / 24 / 6 |

**Besluit eigenaar (2026-12-04): onbekend veld of zaal telt als veld** in de keuzehulp, op de merkpagina's en in het merkraster. Uitgevoerd als zichtbare aanname: de kaart zegt "Veld (niet bevestigd)", en de tegels en merkkaarten noemen hoeveel daarvan niet bevestigd zijn. Nooit als zaal. **Bewust niet gewijzigd:** in de catalogus, op de modelpagina's, in de schoenenwijzer (`schoen-v1.0`) en in structured data blijft het "onbekend". Daar zou een zaalschoen anders als veldschoen worden aangeraden, en de schoenenwijzer mag een onbekende ondergrond niet als passend tellen (CLAUDE.md, Hockeyschoenen). Na de bredere zaalregel (#366) zijn de onbekende modellen vooral hockeyschoenen uit de algemene categorie van een winkel, meestal veldschoenen.

**Osaka Furo Court (2026-12-04):** adviesprijs €89,95, van de productpagina van een partnerwinkel (schermafdruk eigenaar), bron `partner-shop`. Het enige gecontroleerde model zonder adviesprijs; valt daarmee in midden. De eigenaar bevestigde de tabel per merk.

## 2026-12-04 — /hockeyschoenen: keuzehulp bovenaan, schoenwijzer in de kop
**Aanleiding (eigenaar):** de pagina leek over de schoenwijzer te gaan, terwijl de keuzehulp beter converteert.

**Wat:**
- **Kop van `/hockeyschoenen`:** H1, een korte intro die de hoofdvraag binnen 80 woorden beantwoordt, één feitenregel ("148 modellen van 10 merken · prijzen van 7 partnerwinkels, gelezen op …") en direct de keuzehulp. De tegels en de grote knop naar de schoenwijzer zijn weg; onder de keuzehulp staat "Twijfel je over maat of pasvorm? Doe de schoenwijzer →". Auteur en datums staan onderaan de pagina. H1, titel, metabeschrijving en canonical zijn niet gewijzigd.
- **Keuzehulp op een telefoon:** titel en aantal op één regel, zodat de eerste vraag in beeld komt.
- **Kop van de site:** op alle pagina's onder `/hockeyschoenen` is de hoofdknop rechtsboven een blauwe knop "Schoenwijzer" (naar `/hockeyschoenen/wijzer`) in plaats van de oranje Stickwijzer. Oranje blijft alleen voor de stickwijzer (designsysteem §2).
- **Naam:** "schoenenwijzer" heet overal op de site "schoenwijzer" (paginatitel, H1, kruimelpad, artikelen, llms.txt, deeltekst, verkooprapport). De URL `/hockeyschoenen/wijzer`, de mapnamen in de code en `ruleSetVersion` `schoen-v1.0` zijn niet gewijzigd.
- **Niet gewijzigd: de privacyverklaring.** Daar staat vier keer "schoenenwijzer"; tekst in de privacyverklaring verandert alleen op uitdrukkelijke opdracht (CLAUDE.md), en een wijziging vraagt een nieuwe versie. Besluit voor de eigenaar.

**Besluiten eigenaar (2026-12-04, vervolg):**
- **Privacyverklaring 1.10:** "schoenenwijzer" heet daar nu ook "schoenwijzer" (vier plekken). Alleen de naam; wat er met gegevens gebeurt, is niet veranderd. Datum 2026-12-04.
- **Osaka Ryu (zonder "Court", artikel FTW00049) is een veldschoen.** Vastgelegd in `src/catalog/shoes/categoryConfirmed.ts`, apart van de gegenereerde importbestanden zodat de sync het niet overschrijft; bron "redactie" (`editorial-estimate`). Alleen voor modellen die de feeds op onbekend laten; een categorie van de winkel gaat voor. Osaka Ryu Court wordt zaal via de naamregel van #366.

## 2026-12-04 — Wekelijkse sync: PR-tekst past weer, schoennamen in één lijn
**Wat ging mis:** de sync van 04-12-2026 (met de hand gestart) haalde alle importstappen, maar het openen van de pull request mislukte: de rapporttekst was langer dan de 65.536 tekens die GitHub toestaat, door de lijst "per model" in de schoenrapporten (#366). De PR (#370) is met de hand geopend.
**Fix:** de workflow zet de volledige rapporten in de samenvatting van de run en maakt de PR-tekst daarna passend (`scripts/fit-pr-body.ts`: eerst de ingeklapte lijsten weg, daarna afkappen met een verwijzing).
**Schoennamen:** Decathlon en Plutosport zetten sport, kleur en "voor volwassenen" in de naam, waardoor één model meerdere lijnen kreeg ("Volleybalschoenen Sky Elite Ff4 …"). Die woorden tellen niet meer mee in de lijnsleutel, en "Ff4" is hetzelfde als "FF 4". Alleen weergave; koppelen blijft op EAN.

## 2026-12-04 — Hockeyschoenen: geen basketbalschoenen meer
**Besluit eigenaar** (na de eerste sync met de bredere zaalregel): basketbalschoenen gaan er weer uit. Dit herziet het akkoord van 2026-12-04 op de keuze "basketbal telt als courtsport".
**Wat:** een basketbalcategorie maakt een schoen niet meer tot zaalschoen, en "basketbal" in de naam sluit uit (met reden in het rapport). Een schoen die een winkel ook onder hockey, volleybal, handbal of badminton zet, blijft, zoals PassaHockey doet met Nike G.T. Cut, Giannis Immortality en Precision 8. Handbal-, volleybal-, badminton- en squashschoenen die Decathlon onder basketbal zet, blijven zaal op hun naam. De bestanden van de laatste sync zijn niet aangepast; de catalogus verbergt de basketbalschoenen direct en de volgende sync laat ze weg.

## 2026-12-04 — /zaalsticks: dezelfde opzet als /sticks

**Opdracht eigenaar (2026-12-04):** `/zaalsticks` ombouwen naar de opzet van `/sticks`, zodat een bezoeker direct bovenaan filtert en vergelijkt, met meer doorklikken naar stickpagina's en partnerwinkels. Nu bouwen, niet wachten op de SEO-meting van 2026-12-09. Dit vervangt de keuzehulp van 2026-11-09 en de vergelijkingstabel van 2026-11-11.

**Wat er verandert:**
- **H1:** "Zaalhockeysticks vergelijken". SEO-titel, meta-beschrijving, URL en canonical zijn gelijk gebleven.
- **Volgorde:** datum van aanbod en winkelprijzen, korte intro met de partnerlinkvermelding, filterbox (niveau, lengte, budget, kromming, merk), "Weet je je maat niet?", "Zaalsticks per niveau", veelgestelde vragen (FAQPage), alle zaalsticks met merkknoppen, paginering en de knop voor de sticks uit de winkelfeeds. Daaronder spelregels en verschillen met FIH-bron, waar je op let, zo maken we deze pagina, bronnen, auteur en datums, en de link naar de zaalschoenen.
- **Filters:** hetzelfde formulier als op `/sticks`; anker en klaargezette waarden zijn nu een instelling per pagina. 36,5" en tot €100 staan alleen klaar als de zaallijst daar iets voor heeft. Het lengtefilter toont nooit een langere maat dan gekozen.
- **Volgorde van de lijst:** van laag naar hoog in prijs, zoals de zaalpagina al deed.
- **Weet je je maat niet:** de lichaamslengte geeft het lengteadvies van de stickwijzer en een link naar de lijst in die sticklengte. De lichaamslengte gaat niet naar het adres of de statistieken. Is de geadviseerde maat er niet, dan wijst de link naar één maat korter, nooit langer.
- **Eerlijk over de data:** onder de filters staat bij hoeveel sticks het niveau onze eigen inschatting is (bij het schrijven 123 van de 148) en hoeveel sticks geen bow-profiel hebben (32) en dus wegvallen bij een filter op kromming. Beide aantallen komen uit de catalogus; er is niets ingevuld.
- **Per niveau:** alleen met de hand nagekeken sticks. Daarin zit op dit moment geen stick voor ervaren spelers, dus die groep ontbreekt.
- **Vervallen:** de keuzehulp (drie vragen, kind of volwassene), de vergelijkingstabel, "Welke zaalstick past bij wie" (de veelgestelde vragen zeggen hetzelfde), de compacte kaart en `/data/zaal-index.json`. Oude adressen met `?voor=&maat=&budget=` tonen de pagina zonder die keuze.
- **Behouden:** de ankers `#zaal-selector-heading` (op de filterbox) en `#alle-zaalsticks`, de plek `zaalkeuze` bij winkelklikken, de structured data (Article, BreadcrumbList, FAQPage, ItemList) en geen sticks uit de winkelfeeds in de eerste HTML zonder filter (2026-10-24). Met een filter staan, zoals op `/sticks`, alle passende sticks op de pagina.
- **Meten:** `indoor_finder_start` en `indoor_selection` zijn weg. Nieuw is `catalog_filter` op `/sticks` en `/zaalsticks`, met alleen de filterwaarden. `product_card_click` blijft op `/zaalsticks`. In de KPI telt `catalog_filter` als vergelijkactie; `indoor_selection` blijft in die lijst voor de dagen van vóór vandaag. De privacytekst is niet gewijzigd.
- **Teksten:** verwijzingen naar "drie vragen" en de keuzehulp aangepast in de stickwijzer, vier artikelen, de reekspagina's, de merkpagina's en de Black Friday-pagina.

**Meetmomenten:** de SEO-meting van 2026-12-09 is voor `/zaalsticks` vervangen: conversie op 2026-12-18, SEO op 2027-01-05. De meting van 2026-12-09 voor de link van de stickwijzer naar de gids blijft staan.

## 2026-12-04 — Schrijftaal: één karakter, twee registers

**Besluit eigenaar:** de website klinkt als een redacteur die naast je staat, social als een hockeyvriend (beetje speels, hooguit twee emoji in het onderschrift). Ouders eerst. Vastgelegd in `docs/marketing/merkstem.md`; `docs/content-agent.md` verwijst ernaar.

**Ook:** "voor zover bekend" is vervangen door "is niet bekend", en "passend" blijft in de kernzin maar niet als los etiket.

**Bewust niet:** geen wijziging aan de harde regels, de redactiecontrole of bestaande teksten.

## 2026-12-04 — Tekstcontrole: batch 1, 2 en cadeaupagina

**Besluit eigenaar.** Hersteld: de productlinks in vijf kennisartikelen (haakje ontbrak in `stickListItem`), de Black Friday-pagina na afloop (omschrijving, winkelstatus, FAQ). Sjablonen: dubbele punt in bronregels, geen "Let op:", eenvoudiger woorden. De cadeaupagina richt zich op kerst; in november 2027 komt Sinterklaas terug. "Beste match" blijft als naam van een adviesrol.

**Ook `/zaalsticks`** (besluit eigenaar, dezelfde dag als de ombouw): kleine woordwijzigingen; H1, titel en URL gelijk. De meting van 2027-01-05 omvat dus ook deze tekst.

**Bewust niet:** privacytekst en teksten in losse productbestanden.

## 2026-12-04 — Toonronde 2: zaalartikelen, /sticks en JDH

**Besluit eigenaar.** Kleine toonwijzigingen in `zaalstick-voor-kinderen`, `zaalstick-budget`, de FAQ op `/sticks`, het JDH-profiel en een zin op alle merkpagina's. Titels, H1's en URL's gelijk. De meting van de merkpagina's (2027-01-03) omvat deze zin.

**Bewust niet:** `veldstick-zaalhockey`, bevroren tot het beslismoment van 2026-12-08. Daarna: "Onze ervaring vertaald naar een paar vuistregels" herschrijven, want we testen niet zelf.

## 2026-12-04 — Partnervermelding social noemt alle zeven winkels

**Besluit eigenaar.** Vaste vermelding: "Op de site staan partnerlinks naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Koop je via zo'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies." Een test controleert dat elke winkel uit `RETAILERS` erin staat, zodat een nieuwe partner niet wordt vergeten. Al geplaatste of ingeplande posts veranderen niet vanzelf.

## 2026-12-04 — Teksten stickwijzer in lijn met de werking

**Besluit eigenaar.** Teksten hersteld die niet klopten met de code: winkelprijzen, de reden voor een niveau hoger, "antwoorden blijven in je browser", budget, en de uitleg bij vragen die niet meetellen. Adviesregels en `ruleSetVersion` ongewijzigd. Privacytekst niet geraakt (die klopte al).

**Open:** of de vragen die niet meetellen geschrapt worden, na de uitvalcijfers.

De spec noemt positie "alleen verfijning"; de engine leest positie niet. De teksten (stickwijzer, methode, FAQ) volgen nu de engine.

## 2026-12-04 — Teksten schoenenwijzer

**Besluit eigenaar.** Melding bij geen resultaat noemt alle voorwaarden; uitleg bij "Goede onderbouwing" zegt dat voorkeuren onbekend kunnen zijn; datum in Nederlandse notatie.

**Afwijking van het keuzemodel (hockeyschoenen §8):** de kop "Mogelijk minder geschikt wanneer" is nu "Aandachtspunten voor jou", omdat de regels eronder er niet op aansloten. Inhoud en volgorde van de selectie zijn ongewijzigd; `ruleSetVersion` blijft gelijk.

## 2026-12-04 — Verkoop: geen "onbekend" meer bij Daka, Jumbo Sports en Decathlon

- **Opdracht eigenaar:** los "onbekend" op in het tabblad Verkoop.
- **Kliks:** uit PostHog (`retailer_click`, zelfde bezoekersfilter als de rapporten), apart veld `kliksSite`, in de tabel met een *. Niet opgeteld bij de netwerkkliks, omdat die anders meten (zie docs/analytics.md). Het tabblad KPI verandert niet.
- **Bedragen:** geeft een bron antwoord met nul orders, dan zijn orderwaarde en commissie € 0 (Plutosport, Daka, Jumbo Sports, Decathlon). Zijn er orders zonder bedrag, dan blijft het "onbekend". Het besluit van 2026-12-01 (geen Decathlon-bedragen bij verkopen) blijft.


## 2026-12-05 — Meetrust, weekcoördinatie en documentatie bijgewerkt

**Besluiten eigenaar:**
1. **Meetrust tot en met 2026-12-09:** geen inhoudelijke wijzigingen aan de lengtetabel, `/zaalsticks`, `/kennis/veldstick-zaalhockey` en `/stickwijzer`. SEO-kansen die deze pagina's raken wachten. De wekelijkse feedsyncs lopen door. De conversiemeting van `/zaalsticks` (2026-12-18) blijft staan.
2. **Weekcoördinatie:** proef van vier weken met een wekelijks overzicht door Claude (cijfers, wat vastzit, hooguit drie acties). De Orchestrator blijft zoals hij is. Evaluatie rond 2027-01-04.

**Documentatie:** `business-model.md` noemt nu zeven partnerwinkels. `dagbericht.md` beschermt een bestaand `bericht` en zet cijfers nooit op het document van een andere dag. De geplande taak Dagbericht is op 2026-12-05 ingekort en verwijst naar dat document.

## 2026-12-05 — Van kennisartikelen naar gefilterde productlijsten

**Opdracht eigenaar (2026-12-05):** vanuit kennisartikelen, de lengtetabel en een rekenhulp direct naar een passend, gefilterd aanbod.

**Meetrust:** de wijzigingen raken de lengtetabel, `/zaalsticks` en `/kennis/veldstick-zaalhockey`, waarvoor de meetrust tot en met 2026-12-09 gold. **Besluit eigenaar (2026-12-05): toch nu mergen.** Gevolg: de SEO-meting van 2026-12-09 is voor die drie pagina's niet zuiver, en de conversiemeting van `/zaalsticks` op 2026-12-18 krijgt er halverwege deze wijziging bij; lees die cijfers vanaf de datum van livegang apart. `/stickwijzer` is niet gewijzigd; de meting daarvan blijft zuiver.

**Wat:**
- **Twee nieuwe stickfilters** op `/sticks` en `/zaalsticks`: voor wie (`groep`: junior = alleen maten onder 36,5 inch; volwassen = vanaf 36,5) en carbon in bereiken (`carbon`: tot 30, 31 tot 69, 70 tot 84, 85 en meer, dezelfde grenzen als het carbonartikel). Alleen een percentage van een merk of winkel telt; onbekend valt buiten elk bereik. Geen exacte percentages als filter.
- **Actieve filters** staan boven de lijst en zijn los te verwijderen (gewone links). Bij een lengtefilter staat erbij dat het om de maten van het model gaat, niet om winkelvoorraad.
- **Productblok** in artikelen (`productLinks`): een rustige tekstlink naar de gefilterde lijst, met het aantal uit dezelfde filtercode. Bij een budgetfilter geen aantal, omdat dat van de dagprijs afhangt. Een link zonder resultaat wordt niet getoond.
- **Lengtetabel:** per geadviseerde maat een link naar de veldsticks in die lengte. De kolom "Kan ook" heeft geen links, om de tabel rustig te houden. De tabellen op leeftijd, `/clubs` en `/methodiek` hebben bewust geen productlinks.
- **Rekenhulp** onder de tabel, dezelfde onderdelen als "Weet je je maat niet?" op `/zaalsticks`, met de regels van de stickwijzer. De lichaamslengte blijft in de browser.
- **Niveau niet als filterlink:** bij ongeveer negen van de tien veldsticks is het niveau onze eigen inschatting. Beginnersartikelen linken daarom op maat en op genoemd carbon, en naar de stickwijzer.
- **Schoenen:** alleen links op junior, veld en zaal. Geen maatfilter: geen artikel noemt een maat, en een maatfilter op winkelvoorraad is een eigen besluit.
- **SEO:** titels, omschrijvingen, H1, canonicals en structured data zijn gelijk (vergeleken over alle 192 adressen in de sitemap). Gefilterde adressen houden de canonical van de lijst en staan niet in de sitemap. `updatedAt` van de aangepaste artikelen is 2026-12-05.
- **Meten:** `knowledge_to_product_click`, `length_table_click`, `length_calculator_used`, `length_calculator_product_click`, `filtered_product_view` (zie `docs/analytics.md`). De privacytekst is niet gewijzigd.
- **Hersteld:** het artikel voor kinderen en beginners noemde nog "drie vragen" bij de zaalsticks.

## 2026-12-05 — Opmaak van artikelen en blogs: bredere kolom en bredere tabellen

**Opdracht eigenaar (2026-12-05):** tekst en tabellen breder en leesbaarder, alleen opmaak.

**Wat:** de artikelkolom gaat van 768 naar 896 pixels. Op een breed scherm is de lopende tekst iets groter, en tabellen en de rekenhulp steken aan beide kanten uit tot ongeveer 975 pixels. Tabellen hebben meer witruimte, grotere letters en om en om een lichte achtergrond. In de lengtetabel staan maat, centimeters en links compacter. Op de telefoon verandert alleen de lichte achtergrond per rij. Geen wijziging in tekst, titels of structured data. Geldt voor alle kennisartikelen en blogs en gaat mee met de PR hierboven.

## 2026-12-06 — Seizoensagenda: nieuwe referentie-export met zaal- en schoentermen

**Wat:** twee Google Trends-exports van 2026-12-06 (Nederland, web, alle categorieën, 5 jaar). De eerste is geïmporteerd als referentie: `hockeystick`, `zaalhockeystick`, `zaalstick`, `hockeyschoenen` en `hockeyschoen`. Bestand: `data/trends/referentie-2026-12-06.json`. De seizoensagenda is opnieuw gemaakt met `npm run trends:agenda`, zonder handwerk.

**Gevolg voor de agenda:** de agenda neemt de nieuwste referentie als anker. De nieuwe export is anders bemonsterd dan die van 2026-11-25 (andere periode, andere schaal), dus het jaarpatroon van `hockeystick` verschuift licht: augustus stijgt met 67 punten (was 59), maart met 42 (was 37), september is geen aparte golf meer (was +15) en februari komt als nieuwe, grensgeval-golf binnen (+16, drempel 15). Die februari-golf is een rondingsverschil van één punt en geen nieuw seizoen; lees hem niet als aanleiding om content te verschuiven.

**Wat de termen laten zien (jaargemiddelde per maand uit 2022 tot en met 2025, index tegenover het eigen gemiddelde):**
- `zaalhockeystick` en `zaalstick`: nul van februari tot en met augustus, stijgen vanaf oktober en pieken in november (ongeveer 6 tot 8 keer het gemiddelde), december nog ruim 2,5 keer. Gelijkenis tussen jaren 0,98. Bevestigt het besluit van 2026-11-25: zaalcontent begin oktober live.
- `hockeyschoenen`: pieken in augustus (ongeveer 2,3 keer het gemiddelde) en september (1,7 keer), met een tweede, kleinere golf in maart (1,3 keer). Weinig vraag in december en januari. Gelijkenis 0,96, betrouwbaarheid goed. De schoenenvraag volgt dus het veldseizoen, niet de zaal- en cadeaupiek van november (`hockeystick` is dan het hoogst, `hockeyschoenen` ligt op het gemiddelde).
- `hockeyschoen` (enkelvoud) volgt hetzelfde patroon, klein (tot 12), alleen als richting.
- Groei: `hockeyschoenen` ongeveer +20 procent in 2025 tegenover 2022 (474 tegen 395, som van de maandindexen over het kalenderjaar); `hockeystick` ongeveer +14 procent (689 tegen 604).

**Schoenen als eigen thema:** tweede export van 2026-12-06 zonder `hockeystick` (`data/trends/schoenen-2026-12-06.json`, thema `schoenen`), zodat de agenda er een eigen thema en voorbereidingsvenster voor geeft. `hockeyschoenen grays` is overal 0 en is weggelaten.
- `hockeyschoenen` (goed, gelijkenis 0,96) piekt in maart en in augustus tot en met september. Voorbereiden: 4 jan t/m 1 feb (maart) en 6 jun t/m 4 jul (augustus).
- `hockeyschoenen adidas` en `hockeyschoenen asics` (richting) volgen dat patroon; adidas heeft ook een kleine juni-golf. `hockeyschoenen kind` (richting, gelijkenis 0,65) piekt in maart, mei, augustus en september. `hockeyschoenen nike` is te klein om te lezen.
- `zaalschoenen hockey` (richting, klein, hooguit 9) piekt in november en december: de schoenvraag voor zaal volgt de zaalstickpiek, maar is veel kleiner. Voorbereiden: 6 sep t/m 4 okt.
- Groei 2025 tegenover 2022 (som van de maandindexen): `hockeyschoenen` ongeveer +20 procent, `hockeyschoenen asics` ongeveer +43 procent, `hockeyschoenen adidas` ongeveer +7 procent. De termen met `kind` en `zaalschoenen` zijn te klein voor een groeicijfer.

**Bewust niet:** geen wijziging aan `marketing/sites/jouwhockeystick.json`, aan `docs/orchestrator.md` of aan `src/seo/`. Termen uit een referentie-export staan niet als thema in de agenda; daarom is de schoenenvraag apart geëxporteerd.

**Gecontroleerd:** `src/seo`-tests (205 geslaagd). De typecheck meldt alleen ontbrekende afbeeldingen die niets met deze wijziging te maken hebben.

## 2026-12-06 — PostHog: datakwaliteit, winkelklik en herkomst (opdracht 02 van de PostHog-audit)

**Opdracht eigenaar (2026-12-06), met addenda:** verbeter de betrouwbaarheid, privacy en commerciële bruikbaarheid van de bestaande PostHog-metingen, zonder nieuwe architectuur, nieuwe tooling of nieuwe persistente identificatie. Uitgangspunt: de audit (`docs/audits/posthog-2027-*.md`, audit-commit `bda5e6f`). Uitgebreid verslag: `docs/audits/posthog-2027-phase02-results.md`.

**Wat er verandert:**
- **Privacy:** de zoektekst (`/zoeken?q=…`) en de antwoorden in een gedeeld advies gaan niet meer naar PostHog: elke waarde van een event, ook geneste, wordt vlak vóór het versturen schoongemaakt. Geen autocapture op de zoekpagina. Test met synthetische zoektermen. Simple Analytics laat de waarde van parameters al weg (documentatie van de dienst); niets aan de site nodig. Historische events (72, van 5 dag-bezoekers, 2026-11-04 tot en met 2026-12-03) zijn niet verwijderd: beslisvoorstel in de resultaten. Geen vrije zoektekst in toekomstige SEO-meting. Privacyverklaring niet gewijzigd: de code doet nu wat het besluit van 2026-11-24 zegt.
- **Winkelklik (`retailer_click`)**: middenklik wordt gemeten (`onAuxClick`), met `clickType`; het contextmenu en lang drukken niet (de browser meldt niet dat de winkel opent). Nieuwe optionele velden: `network`, `page`, `clickType`, `productSlug`, `productType`, `checked`, `priceEur`, `shippingEur`, `shippingKnown`, `totalShownEur`, `isStrictlyLowest`, `lowestTied`. Onbekend is nooit nul of false; vier toestanden van "laagste prijs" (aantoonbaar laagste, gedeeld, aantoonbaar niet, onbekend). Geen wijziging aan de volgorde of de winkelrangschikking.
- **Herkomst in de partnerlink:** de winkelknop op een productkaart krijgt de pagina voor de plek: `zaalsticks_card_chips` (TradeTracker: `zaalsticks-card-chips`). Andere plekken blijven gelijk. Het verkooprapport leest nu ook de streepjesspelling van TradeTracker en de nieuwe waarden; oude waarden houden hun label, er wordt geen herkomst verzonnen. Maximale lengte en tekens per netwerk zijn niet uit de repository te controleren: controle na livegang.
- **KPI "Gebruik productvergelijker":** vanaf 2026-12-07 alleen actief gebruik van een vergelijkfunctie (`src/kpi/definitions.ts`): `compare_select`, `compare_open`, `advice_compare_click`, `offer_compare_click`. Een bezoek aan een vergelijkingspagina (`versus_view`, `compare_page_view`) telt niet; die events blijven. De oude lijst blijft voor de dagen ervoor. 2026-12-07 gaat uit van een livegang op 2026-12-06; de werkelijke ingangsdatum is de dag na de livegang en wordt in de handover vastgelegd. Het probleem was classificatie, geen dubbele telling van sessies. `catalog_block_click` en `shoe_filter` blijven bestaan. De reeks springt op 2026-12-07 omlaag.
- **Oude plekken lezen als één plek:** `productpagina` is `compare_table` en de oude kaartplekken zijn `card_chips` in de KPI-klikken en het Conversie-rapport. PostHog zelf wordt niet herschreven.
- **Verkeersgroepen:** vijf exclusieve groepen (`development`, `ai_agent`, `technical`, `outside`, `visitor`); transparante query. Twee kapotte filterregels hersteld: de bot-test las `$raw_user_agent`, dat PostHog na verwerking verwijdert (leest nu `$browser`); de dagcijfers lazen `$geoip_country_code`, dat in dit project niet bestaat (nu de tijdzone van de browser). **Geen** regel voor desktop-Chrome, ontbrekende verwijzer, UTC of korte sessies zonder bewijs; het segment direct desktop-Chrome (sinds 2026-12-05) valt al buiten de cijfers via de tijdzone, terwijl eerder hetzelfde type verkeer gewone bezoekers was.
- **Eigen automatisering:** een browser met `navigator.webdriver` of `jhs-intern` in de user agent telt als intern. Geen eigen proces in de repository opent de live site met JavaScript.
- **Autocapture:** blijft aan als controle en voor heatmaps, nooit een KPI; niet op de zoekpagina. Individuele vergelijking met `retailer_click`: 45 van 45 binnen 3 seconden bij hetzelfde id.
- **Kleine punten:** toegestane `placement`-waarden vastgelegd (`RETAILER_PLACEMENTS`), HockeyCity-actielink vervangt `_` in de referentie, eventregister-test, zes bestaande events in code getest, instructie voor eigen apparaten.
- **Eindbeoordeling (2026-12-06):** een winkel met onbekende verzendkosten is nooit `isStrictlyLowest: true`; waar een ontbrekende prijs of verzending de uitkomst kan veranderen, ontbreekt het veld. Nieuw naast de aantoonbaar laagste totaalprijs: `isLowestShown`, het laagste getoonde bedrag. Regressietests, ook over alle combinaties van prijzen en verzendkosten. De vergelijk-KPI telt alleen gebruik van een functie; een bezoek aan een vergelijkingspagina niet. Uitvoeringsvoorstel voor de 72 events: `docs/audits/posthog-2027-search-data-deletion-proposal.md` (niets uitgevoerd). Validatiequeries gecorrigeerd en getest, met een proefbezoek met een verzonnen zoekterm na de deploy en een vaste plek voor de werkelijke livegang in de handover.
- **Niet gedaan (buiten scope):** winkelvertoningen per winkel (opdracht 03), nieuwe klik-ID's, nieuwe dashboards, funnels, A/B-tests, session recordings, hernoeming van events.

**Besluiten die nog openstaan voor de eigenaar:** wat er met de 72 events met zoektekst gebeurt (laten staan of verwijderen via support; anonimiseren beschrijft PostHog niet); of de sub-ID met pagina voor alle netwerken goed aankomt (controle na livegang).

## 2026-12-06 — Artikel: zaalhockeyschoenen of gewone indoorschoenen (#131)

**Wat:** `/kennis/zaalhockeyschoenen-of-indoorschoenen` (slug uit de brief, `publishedAt` 2026-11-05), in het thema Hockeyschoenen. Beantwoordt of je een echte zaalhockeyschoen nodig hebt: de zool (indoor, non-marking) en de pasvorm tellen, niet de naam. Legt uit wat non-marking is, hoe je het nagaat (winkel en zaal) en wat de melding "niet bevestigd dat de zool non-marking is" betekent (onze inschatting op de foto, of onbekend). De aantallen komen uit `src/catalog/shoes`. De schoenpagina's en de schoenenwijzer linken vanzelf naar het artikel (`shoeArticles.ts`).

**Bewust niet:** geen "beste schoen", prijzen, maten, voorraad of modelclaims in vaste tekst; geen millimeterregel; geen zaalregels van bonden of zalen (alleen "kan per zaal verschillen"); geen advies bij pijn of blessure; geen herhaling van het stickartikel `veldstick-zaalhockey`, waar het artikel naar linkt.

## 2026-12-06 — Productie bouwt één keer per dag: uitgangspunt voor agents en voor het meten

**Besluit eigenaar (2026-12-06):** Netlify bouwt productie bewust één keer per dag om de kosten te beperken. Een deploy die na een merge niet meteen live staat is geen storing. Dit geldt als uitgangspunt en wordt zonder uitdrukkelijke toestemming van de eigenaar niet gewijzigd.

**Hoe het werkt (al bestaand, besluit 2026-11-08):** `DAILY_BUILD_ONLY=1` laat Netlify een push naar main overslaan; de workflow *Geplande publicatie* bouwt elke ochtend om 04:03 UTC via de build hook als er iets live moet (artikel dat verschijnt, siteaanpassingen op main, verlopen prijzen).

**Gevolgen:**
- Handmatige deploys, build hooks en het pollen van `version.txt` horen niet bij het werk van een agent. Na een merge: wacht op de eerstvolgende geplande build en controleer dan.
- Opdracht 02 (PR #389, merge 2026-12-06 18:48 UTC) staat live na de build van 2026-12-07 (verwacht rond 04:05 UTC). De werkelijke tijd wordt na die build vastgelegd in `docs/audits/posthog-2027-phase02-handover.md`, onderdeel 0.
- **Twee soorten wijzigingen met een verschillende ingangsdatum:** de KPI-definitie en andere rapportcode draaien vanaf de merge (de rapporten lezen main); die ingangsdatum is 2026-12-07 en blijft staan. De metingen in de browser (nieuwe velden op `retailer_click`, schoongemaakte zoek-URL, middenklik) gelden pas vanaf de build. De eerste volle dag met die metingen is **2026-12-08**; 2026-12-07 is een gemengde dag (oude code tot ongeveer 06:05 Nederlandse tijd). Voor validatie telt een dag na de build.
- Opdracht 03 (winkelvertoningen) wordt op een eigen branch gebouwd en getest en pas gemerged nadat opdracht 02 in productie is gevalideerd. Zo blijft de meetreeks per wijziging te dateren.
- IndexNow wacht op een push 25 minuten op `version.txt` en geeft dan op. Verbeterpunt, nog niet doorgevoerd: zie het voorstel in de pull request.

## 2026-12-06 — PostHog: winkelvertoningen per knop (opdracht 03)

**Besluit en bouw (gebouwd 2026-12-06, live na de eerste dagelijkse build na de merge; de merge volgt pas als opdracht 02 in productie is gevalideerd):** nieuw event `retailer_impression`: één winkelknop van één winkel is in beeld geweest. Overzicht: `docs/audits/posthog-2027-phase03-results.md` en `-handover.md`.

- **Definitie:** minstens 50% van de knop in beeld, minstens 500 ms aaneengesloten, tabblad op de voorgrond; één gedeelde IntersectionObserver, geen scroll-listener, geen polling. Voorgestelde drempels, geen standaard; `trigger: click` laat zien of ze te streng zijn.
- **Waar:** in `RetailerLink` en `ShopPromoLink`, de enige componenten die een winkelknop renderen. Zo zijn alle plekken gedekt zonder meting per pagina. Ingeklapte winkels zijn geen knop en tellen pas als ze open en in beeld zijn; een productkaart meldt alleen de getoonde winkel.
- **Eigenschappen:** dezelfde als `retailer_click`, gebouwd door één functie (`retailerContext`) en met de prijsfeiten uit `clickPriceFor` (opdracht 02); plus `trigger` (`visible` of `click`). Nieuw op beide events: `presentedCount` (gepresenteerde knoppen) en `pricedCount` (winkels met een actuele prijs), want `offerCount` blijft het aantal beschikbare winkels. Geen presentatie-ID: sessie, winkel, product, plek en positie volstaan.
- **Snelle klik:** een klik voor de 500 ms geeft één vertoning met `trigger: click` vlak vóór de klik, nooit dubbel.
- **Ontdubbeling:** per paginaweergave één vertoning per winkel, product, plek, positie en getoond bedrag, in het geheugen van de pagina; geen opslag, cookie of ID. Een ander bedrag of een andere positie na een maatkeuze is een nieuwe vertoning.
- **Bestemming:** alleen PostHog (`POSTHOG_ONLY_EVENTS` in `trackEvent`), niet naar Simple Analytics: geen dubbele registratie en geen extra Simple Analytics-events. In de wachtrij tijdens het laden van PostHog nemen vertoningen hoogstens 30 van de 50 plaatsen in, zodat ze `quiz_start` en klikken niet verdringen.
- **Schoenwijzer:** `offer_block_view` (plek `schoenwijzer`) ontbrak en staat er nu. De KPI "Prijsvergelijking bekeken" telt die blokken vanaf de livegang mee.
- **Verkeer:** dezelfde verkeersgroepen en hetzelfde bezoekersfilter op klik en vertoning; het filter is een rapportagefilter, geen bewijs dat elke sessie een mens is. Intern en eigen geautomatiseerd verkeer sturen geen vertoning.
- **Volume en kosten:** verwacht 1 tot 10 extra events per bezoek (3 als uitgangspunt). De eerste 1.000.000 events per maand zijn gratis bij PostHog (geverifieerd 2026-12-06); bij het verwachte scenario blijft het totaal daaronder tot ongeveer 100.000 bezoeken per maand. Geen extra kosten bij de huidige omvang; geen sampling.
- **Niet gewijzigd:** rangschikking en prijsvergelijking, SEO, deployment, PostHog-instellingen. De privacyverklaring wel, zie hieronder. Geen presentatie-ID, geen klik-ID, geen nieuwe afhankelijkheid.

**Eindreview en besluiten van de eigenaar (2026-12-06):**
- **Drempel en registratie:** 50% van de knop en 500 ms aanvaard; vertoningen via zichtbaarheid (`trigger: visible`) en via een klik (`trigger: click`) blijven apart geregistreerd en apart analyseerbaar. Elke verhouding in de queries heeft een eigen teller en noemer; nooit alle klikken gedeeld door alleen de zichtbare vertoningen.
- **Leesregels:** onder 100 vertoningen of onder 10 klikken is het indicatief; vanaf 100 en 10 voorlopig inzicht; vanaf 500 en 30 beter onderbouwd. Geen statistische significantie; kleine aantallen worden nooit verborgen.
- **Privacyverklaring, versie 1.11 (2026-12-06):** één zin erbij: "Om onze product- en prijsvergelijking te verbeteren, meten wij onder andere welke winkelaanbiedingen op het scherm zichtbaar zijn en welke links naar webwinkels worden aangeklikt." Geen claim van volledige anonimiteit. Opdracht van de eigenaar, dus geen overtreding van de regel "geen wijziging aan privacytekst zonder expliciete opdracht".
- **Ontdubbelingssleutel aangescherpt:** de sleutel bevat nu ook verzendkosten, bekende verzendkosten, prijsstand (`isStrictlyLowest`, `lowestTied`) en `pricedCount`. Reden: een zichtbare wijziging van de stand (bijvoorbeeld een nieuwe "laagste totaalprijs") telde eerst niet als nieuwe vertoning. `offerCount`, `presentedCount` en een wissel van lengte of maat zonder ander bedrag staan er bewust niet in. Geen extra events.
- **Browsertests:** complete stickwijzer- en schoenwijzerflow op de productiebuild met lokaal onderschepte analytics en geblokkeerde partnerhosts; zie `posthog-2027-phase03-results.md`, onderdeel 17. Een verborgen of ingeklapte rij was in die flows niet uitlokbaar (hoogstens twee winkels per advies; de uitklapknop wordt in de UI niet gebruikt).
- **IndexNow:** besluit van de eigenaar dat de trigger in een aparte PR wordt aangepast, niet in #391. Voorwaarden: IndexNow pas na een geslaagde publicatie van de gewijzigde pagina's, de dagelijkse deployfrequentie blijft gelijk, geen betaalde tooling, geen onnodige polling, geen verlies van indexeringsmeldingen en geen groene run wanneer de vereiste publicatie niet plaatsvond.
- **Merge:** pas na validatie van opdracht 02 in productie (eerstvolgende dagelijkse build, ongeveer 2026-12-07 04:05 UTC). De werkelijke livegang wordt pas daarna in de handover ingevuld.

## 2026-12-06 — IndexNow alleen na de geplande publicatie, en rood als er niet gepubliceerd is

**Besluit (eigenaar, 2026-12-06):** de trigger van `indexnow.yml` wordt aangepast in een aparte PR, los van de PostHog-opdrachten. De dagelijkse deployfrequentie (decision log 2026-11-08 en 2026-12-06) blijft ongewijzigd.

- **Probleem:** de workflow startte ook bij elke push naar main en wachtte dan tot 25 minuten (50 keer 30 seconden) op `version.txt`. Productie bouwt maar één keer per dag, dus die wachttijd was altijd verloren en eindigde in een melding of waarschuwing met een groene status. Dezelfde workflow eindigde ook groen als een geplande build niet live kwam, terwijl de vereiste publicatie niet had plaatsgevonden.
- **Nieuw:** alleen `workflow_dispatch`. "Geplande publicatie" start IndexNow na de build met de vorige live commit (uit `version.txt`) en de nieuwe commit. De pagina's die een merge wijzigde, worden zo bij de eerstvolgende geplande publicatie gemeld.
- **Alleen na een geslaagde publicatie:** staat de commit na 25 minuten niet live, dan faalt de run (rode status, foutmelding) en meldt niets. Eerder was dat een waarschuwing met groene status.
- **Geen verlies van meldingen:** de volgende geplande publicatie neemt als "vorige live commit" weer de nog oude commit uit `version.txt`, en meldt dus hetzelfde bereik opnieuw. Gaat het mis nadat de site wel live kwam (de run faalt bij het melden zelf), dan kan dat met de hand worden hersteld: *Run workflow* met `before` en `after` ingevuld.
- **Niet gewijzigd:** deployfrequentie, `netlify.toml`, `DAILY_BUILD_ONLY`, de publicatieworkflow, `scripts/indexnow.ts`, de handmatige modi `changed` en `all`. Geen betaalde tooling, geen nieuwe polling (de bestaande wachtlus draait alleen in de dagelijkse run), geen secrets.
- **Controle na de merge:** bij de eerstvolgende geplande publicatie die bouwt, moet de run *IndexNow* groen eindigen nadat de commit live staat. Een rode run betekent dat er niets is gemeld en dat de volgende dag dezelfde pagina's opnieuw worden aangeboden.
- **Betrokken bestanden:** `.github/workflows/indexnow.yml`, `docs/decision-log.md`.

## 2026-12-06 — PostHog: klant-, SEO- en managementinzicht (opdracht 04 van de PostHog-audit)

**Wat:** (1) `product_card_click` meet nu elke productkaart en elk adviesproduct dat zijn pagina opent (`/sticks`, `/zaalsticks`, `/hockeyschoenen`, `/zoeken`, stickwijzer, schoenwijzer), met `productSlug`, `productType`, `brand` en in een advies `adviceRole`; voorheen alleen `/zaalsticks`. (2) `catalog_filter` krijgt bij een formulier `changed`: de veldnamen die de bezoeker veranderde, zodat klaargezette waarden (sticklengte 36,5 en budget 100) niet als keuze tellen. (3) `advice_product_viewed` is een getoond product en geen productinteresse meer (`PRODUCT_INTEREST_EVENTS`); `quiz_*` is de canonieke meting van beide wijzers en `advice_*` nooit erbij op te tellen. (4) KPI-register (`src/kpi/registry.ts`), kanaalindeling en interpretatieniveau, zeven funnels en elf analyses (`src/kpi/intelligence.ts`), overdracht en ontwerp van het Intelligence Center (`docs/spec/marketing-studio-intelligence-center.md`).

**Reden:** de opdracht vroeg om alleen aantoonbare meetgaten te dichten en één definitie per KPI. De drie gaten zijn in de code aangetoond en met een browsertest bevestigd (onaangeroerd formulier: `changed` leeg).

**Belangrijke keuzes:** merkpagina's houden `brand_stick_click` (nooit dubbel); homepage, Black Friday en gerelateerde schoenen krijgen geen kaartklik (geen aantoonbaar gat). Reviews, commissies en strategie komen alleen privé terecht: de repository en de branch `social-state` zijn openbaar. Geen dashboard, geen deployment, geen wijziging aan rangschikking, advieslogica, SEO of privacyverklaring. De queries zijn niet tegen PostHog gedraaid (geen leessleutel); validatie na de eerste dagelijkse build staat in de resultaten.

**Betrokken bestanden:** `src/lib/analytics/{events,cardClick,changedFields}.ts`, `src/components/catalog/{CardClickTracking,FilterTracking,ProductGrid}.tsx`, `src/components/shoes/ShoeResults.tsx`, `src/components/{stickwijzer/QuizResult,schoenenwijzer/ShoeAdviceView}.tsx`, de pagina's `sticks`, `zoeken`, `hockeyschoenen`, `src/kpi/{definitions,registry,intelligence}.ts`, `docs/audits/posthog-2027-phase04-*.md`, `docs/spec/marketing-studio-intelligence-center.md`, `docs/analytics.md`.

## 2026-12-06 — Opdracht 04: aanvullende review van de analytische definities

**Wat:** (1) De funnels F1 tot F7 lezen volgorde strikt (gretige keten, gelijke tijdstempels in volgorde) en scheiden "bereikt na instap" van "strikt chronologische conversie"; ze bestaan als HogQL en als testbare referentie. (2) Q01 tot Q11 gecorrigeerd (kanaal bij UTM van Google en AI, productSlug, onbekende positie, adviesproduct versus aanbodblok, route alleen bij afronding, filtered_product_view geen bewijs van een keuze, directe versus ondersteunde zoekconversie, verband in tijd bij de lengtehulp, eerste waarneming per eigenschap, mogelijke meetafwijking). (3) Standaard-ingangsdatum voor vertoningen 2026-12-08. (4) Financiële definities: winkelomzet, eigen productverkopen, affiliatecommissie, eigen omzet, directe kosten en operationeel resultaat apart; AFF-04 vervangen. (5) Acht primaire management-KPI's (eigenaar). (6) De Studio wordt gericht uitgebreid in bestaande tabbladen; vertrouwelijke strategische acties blijven privé, GitHub-issues alleen voor technische taken; JSON-import blijft de voorkeur voor ChatGPT-reviews.

**Reden:** review van ChatGPT op de resultaten, handover en spec van opdracht 04. De eerste funnelversie liet een zoekactie met eigen resultaat en een gelijktijdige vertoning en klik uit de keten vallen, en las de volgorde van verplichte stappen niet.

**Belangrijke keuze:** geen live HogQL-validatie geclaimd; de queries zijn niet tegen PostHog gedraaid. Geen nieuwe tracking en geen brede refactoring.

**Betrokken bestanden:** `src/kpi/{intelligence,registry}.ts` en tests, `docs/audits/posthog-2027-phase04-{results,handover}.md`, `docs/spec/marketing-studio-intelligence-center.md`.

## 2026-12-07 — Marketingstudio: Management Overview, affiliatestatussen en weekanalyses (opdracht 05)

**Wat:** (1) Het tabblad KPI krijgt als Overzicht acht compacte rijen in twee groepen (Google-vertoningen, Google-klikken, relevante sessies, organische sessies; winkelklikken, commerciële sessieconversie, goedgekeurde affiliateverkopen en -commissies), met verschil, trend, bronactualiteit, kwaliteitslabels en verdieping, in de perioden 14, 30 en 90 dagen, maand, kwartaal en jaar. (2) `src/kpi/registry.ts` is de enige bron van de definities; de Studio leest ze uit een gegenereerd bestand en een test faalt bij afwijking. (3) Een validatiepoort: geen getal uit een bron die niet gevalideerd is; de statussen staan in het register en veranderen alleen in een gecontroleerde commit. (4) Een versleuteld transactieregister per affiliatetransactie met vier statussen, uitbetaald apart, 120 dagen terugkijken (instelbaar), één keer per dag naar de netwerken. (5) Private maandsnapshots met het origineel, de actuele stand en de correcties. (6) Wekelijkse analyses en zes SEO-kanscategorieën per pagina, versleuteld. (7) Een handmatige workflow *Querycontrole* die alleen aantallen rijen logt. (8) De opschoonworkflow controleert ook `seo.json` en `inzicht.json`.

**Reden:** de eigenaar wil één omgeving waarin hij in vijf minuten ziet hoe het gaat, zonder dat een nog niet gecontroleerde query als managementcijfer gaat gelden. Goedgekeurd is niet uitbetaald, en gedeeltelijke netwerkdekking is nooit een volledig resultaat.

**Belangrijke keuzes en afwijkingen van het ontwerp:** bol.com levert volgens zijn eigen documentatie wel een status per bestelregel (het ontwerp zei totalen); Odyssey (Decathlon) levert alleen totalen en blijft onbekend. Statustabel en paginatabel staan in KPI › Omzet en KPI › Traffic, niet in de tabbladen Verkoop en SEO. Geen nieuwe events, geen wijziging aan de site, SEO, rangschikking, advieslogica, Netlify of het deploymentbeleid. `COMPARISON_DEFINITION_FROM` is niet gewijzigd: de livegang is nog niet vastgesteld (productie draait op de build van 2026-12-05). Geen reviewimport of actieagenda (fase 06).

**Betrokken bestanden:** `src/kpi/{registry,studioRegistry,snapshots,insight,queryCheck,shopQueries,intelligence,data}.ts`, `src/affiliate/*`, `src/seo/pageOpportunities.ts`, `social/studio/{kpi-overview,kpi-registry,kpi,kpi-tab}.js` en `index.html`, `scripts/{daily-sales,daily-metrics,monthly-snapshot,weekly-insight,query-check,build-studio-registry}.ts`, `.github/workflows/{dagcijfers,inzicht,querycontrole}.yml`, `.github/scripts/social-state-check.mjs`.

## 2026-12-07 — Eindreview fase 05: validatiepoort, bestellingen, zegel en foutberichten

**Wat:** (1) `uitgevoerd` toont geen getal meer: alleen `gevalideerd` en `bestaand` zijn managementcijfers; technisch berekende resultaten staan alleen in een afgescheiden technische validatieweergave. De poort zit in de berekening zelf, dus ook in kaarten, trend, targets, SEO-kanslabels en financiële tabellen. (2) Een status geldt voor één definitieversie (`voorVersie`): bij een gewijzigde definitie is de KPI vanzelf niet gevalideerd. Daardoor zijn relevante sessies, winkelklikken en commerciële sessieconversie (verkeersfilter en middenklik van 2026-12-06) niet gevalideerd tot een persoon ze controleert. (3) Het transactieregister onderscheidt regels en bestellingen; een verkoop is een bestelling. bol.com's "goedgekeurd voor uitbetaling" is *betaalproces gestart* en geen uitbetaald; negatieve correcties tellen niet als verkoop. (4) Een netwerk dat uitvalt of dagen geleden slaagde geeft "niet volledig actueel" met zijn laatste succes; de vorige gegevens blijven staan. (5) Een onleesbaar vorig verkoopbestand wordt nooit vervangen door een leeg bestand (de run schrijft dan niets), en het origineel van een snapshot heeft een zegel. (6) Foutberichten in de nieuwe scripts bewaren alleen onze eigen tekst tot en met de HTTP-status.

**Reden:** eindreview van de eigenaar op PR #395. `uitgevoerd` met een getal wekte de indruk van een managementcijfer; de oude `bestaand`-status gold voor elke definitieversie; `approvedForPayment` was als uitbetaald gelezen; een foutbericht van een netwerk kon antwoordtekst in het openbare log zetten.

**Belangrijke keuze:** geen ingangsdata of meetmomenten aangenomen: productie draait nog op de build van 2026-12-05 en de meetmomenten blijven "nog niet vastgesteld". Op de dag van de livegang tonen daardoor maar twee van de acht rijen een getal (Google); dat is bedoeld.

**Betrokken bestanden:** `src/kpi/{registry,snapshots,studioRegistry}.ts`, `src/affiliate/{transactions,register,previous,safeError}.ts`, `social/studio/{kpi,kpi-overview,kpi-tab}.js`, `scripts/{daily-sales,daily-metrics,weekly-insight,monthly-snapshot}.ts`, `src/kpi/queryCheck.ts`, tests, `docs/audits/posthog-2027-phase05-{results,handover}.md`.

## 2026-12-07 — Ingebruikname fase 02 t/m 05: eerste echte runs

**Wat:** #394 en #395 zijn gemerged (08:40 en 08:45 UTC). Productie draait nog op de build van 2026-12-05: er is op 2026-12-07 nog geen run van *Geplande publicatie* geweest (de scheduler start hem op wisselende tijden). Daarom zijn de livegang, de eerste volle meetdag, `MEASUREMENT_MOMENTS` en `COMPARISON_DEFINITION_FROM` **niet gewijzigd**. De workflows *Dagcijfers* (twee keer), *Wekelijkse analyses* en *Querycontrole* zijn gedraaid. De eerste echte run vond drie fouten in onze eigen queries, alle HTTP 400 van PostHog: `substring` met twee argumenten in de kanaaluitdrukking (organische sessies, Q01, Q02), een niet-gegroepeerde kolom in Q11, en Q10 als zeventien losse scans die HTTP 504 gaven. Gecorrigeerd in een aparte PR: `substring(…, 5, 200)`, Q11 op de alias van de dag, Q10 als één scan die alleen de eerste en laatste dag toont, en de handmatige querycontrole toont bij HTTP 400 alleen het veld `detail` van PostHog.

**Reden:** een technisch geslaagde query is nog geen gevalideerde KPI; de validatiestatussen zijn niet gewijzigd. De funnels met `groupArrayIf` en lambda's, en de winkelanalyses, werden wel aanvaard.

**Belangrijke keuzes:** geen telling per netwerk in het openbare log (de inhoud van het transactieregister is alleen in de privé Studio te lezen); de back-up van de private Studio staat buiten de repository; de Studio is niet gepubliceerd. Rapport: `docs/audits/posthog-2027-ingebruikname.md`.

**Betrokken bestanden:** `src/kpi/{intelligence,queryCheck}.ts` en tests, `scripts/query-check.ts`, `docs/audits/posthog-2027-phase04-handover.md`, `docs/audits/posthog-2027-ingebruikname.md`.

## 2026-12-07 — acceptatietest Marketingstudio: periode, targets, validatiepoort en bronactualiteit

**Wat:** Eén periodedefinitie voor de hele KPI-tab (14, 30, 90 dagen, maand, vorige maand, kwartaal, vorig kwartaal, jaar); targets per periode uit de maandtargets (absoluut tijdsevenredig, percentage nooit verlaagd); kolommen Werkelijk, Target, Vorige periode, Ontwikkeling, Realisatie en Status; per kaart één oorzaak in plaats van "Niet beoordeeld"; de vier engagement-KPI's (ENG-01 t/m ENG-04) in het register als niet gevalideerd; Google CTR (SEO-07) apart van de gemiddelde positie (SEO-08); positie per dag in de dagcijfers; tabel "Stand van de data" met laatste meetdag, bestand en Studio-kopie; vaste KPI-balk onder de hoofdnavigatie.

**Reden:** De eerste acceptatietest liet zien dat 14, 30 en 90 dagen in de oudere kaarten stil "Deze maand" rekenden, dat "Verschil" ontwikkeling en targetrealisatie door elkaar liet lopen, en dat de poort niet gold voor KPI's zonder registerregel. Zie `docs/audits/marketing-studio-acceptatie-2026-12-07.md`.

**Belangrijke keuze:** SEO-07 (CTR) staat als bestaand voor v1, net als SEO-02 en SEO-06, omdat de formule sinds KPI Performance ongewijzigd is. Dat is een voorstel aan de eigenaar, geen nieuwe controle. Geen enkele andere status is gewijzigd. De top 10 en top 3 van relevante zoektermen zijn niet gebouwd: de woordenlijst en drempel moet de eigenaar vaststellen.

## 2026-12-07 — zoektermen in de top 3, 10 en 20 (definitie zoekterm-v1)

**Wat:** Wekelijkse analyse uit Search Console van relevante zoektermen in de top 3, 10 en 20 (laatste 28 beschikbare dagen, minimaal 5 vertoningen, elke term één keer, cumulatief, plus positiegroepen), met eigen merk apart, clusters die niet optellen, een lijst van maximaal 25 onbekende termen ter beoordeling, dekking en afkapping, en een historie die alleen met dezelfde definitie en drempel vergelijkt. Nieuwe registerregels SEO-09, SEO-10 en SEO-11 (niet gevalideerd) en een kaart op het tabblad Traffic.

**Reden:** De top 10 en top 3 stonden sinds de vorige opdracht als "nog niet gemeten". Relevantie is aangetoond via hockeywoorden, hockeymerken en catalogusmodellen; algemene merken (adidas, nike) en dubbelzinnige plaatsnamen (osaka) tellen niet zonder hockeycontext.

**Belangrijke keuzes:** De targets voor top 3 en top 10 zijn niet gewijzigd en er is geen target voor top 20; er is geen nulmeting tot de eerste run. De poort is niet versoepeld. Geen nieuwe tooling, database, events of deploys. Details: `docs/audits/zoektermen-top-posities-2026-12-07.md`.

**Betrokken bestanden:** `src/seo/{queryPositions,seoConfig}.ts` en test, `scripts/weekly-insight.ts`, `.github/workflows/inzicht.yml`, `src/kpi/{insight,registry}.ts`, `social/studio/{kpi,kpi-tab,kpi-registry}.js`, `scripts/studio-browser-test.mjs`.

## 2026-12-07 — fase 06: AI Management Review en actiemanagement in de Marketingstudio

**Wat:** In KPI, Overzicht: pakket voor ChatGPT samenstellen (alleen vrijgegeven, geaggregeerde gegevens, preview, handmatig kopiëren), JSON-review importeren met validatie en preview, reviews en acties opslaan in de Studio-database (collecties `reviews` en `acties`), actielijst met negen statussen, evaluatievoorstel dat de eigenaar bevestigt, eerdere reviews terugleesbaar en een eenvoudig managementritme. Bestanden: `social/studio/kpi-review.js` en `kpi-review-tab.js`.

**Reden:** De eigenaar wil een doorlopende managementcyclus met bestaande abonnementen (ChatGPT, Claude) zonder nieuwe tooling, AI-API, database, events, agents of deployments. Handmatige overdracht is bewust gekozen; automatisering is niet aantoonbaar eenvoudiger of goedkoper.

**Belangrijke keuzes:** Reviewmodel versie 1 behouden, alleen optionele velden toegevoegd. Eén browservalidator in plaats van Zod. Eerst acties, daarna de review schrijven (geen transacties beschikbaar). De validatiepoort is niet omzeild en geen status gewijzigd. De collectie `ideeen` is niet hergebruikt. Socialmedia-informatie is niet opgenomen. De declaratie van de pagina moet bij de publicatie worden uitgebreid met `reviews` en `acties` (lezen admin, schrijven owner). Details: `docs/spec/marketing-studio-ai-management-review.md`.

**Betrokken bestanden:** `social/studio/{kpi-review,kpi-review-tab,kpi-tab}.js`, `social/studio/index.html`, `src/kpi/studioReview.test.ts`, `scripts/studio-browser-test.mjs`, `docs/spec/marketing-studio-ai-management-review.md`, `docs/audits/posthog-2027-phase06-{results,handover}.md`.

## 2026-12-07 — WIN-02 Winkelklikken gevalideerd voor v2

**Besluit (eigenaar):** WIN-02 krijgt de status `gevalideerd` voor definitieversie v2 (middenklik en bezoekersfilter van 2026-12-06).

**Controle door de eigenaar:** een PostHog-telling van `retailer_click` met hetzelfde bezoekersfilter (tijdzone Amsterdam, zelfde query als `src/kpi/data.ts`) naast de Studio. 22 nov t/m 5 dec: 25 in beide; 8 nov t/m 21 nov: 19 in beide. Het getal blijft een ondergrens (blokkers en het contextmenu worden niet gemeten) en zegt niets over aankopen.

**Gevolg:** WIN-02 toont een getal in het Overzicht en komt in het managementpakket. Alleen WIN-02 is gewijzigd; CON-01 en de overige KPI's blijven `niet_gevalideerd` tot hun eigen controle. Een latere wijziging van de definitie zet de status vanzelf terug. De Studio toont de wijziging pas na een nieuwe publicatie van `kpi-registry.js`.

**Betrokken bestanden:** `src/kpi/registry.ts`, `social/studio/kpi-registry.js` (gegenereerd), `src/kpi/studioOverview.test.ts`.

## 2026-12-07 — Dagcijfers op logischer momenten en een waarschuwing bij oude cijfers

**Aanleiding:** de geplande runs van Dagcijfers kwamen te laat of werden door GitHub overgeslagen (6 dec: geen ochtendrun; 7 dec: eerste geplande run om 15:53 UTC). Daardoor stond er in de Studio een kopie van de avond ervoor, met PostHog twee dagen achter. Er was geen enkele geplande run mislukt.

**Besluit (eigenaar):** geen extra moment erbij, maar logischer tijden. De workflow draait nu om 03:17 en 13:17 UTC (04:17 of 05:17 en 14:17 of 15:17 Amsterdamse tijd), ruim vóór de kopieën van Dagbericht om 07:03 en 17:03, en niet op de drukke hele en halve uren. De drie oude tijden (04:31, 14:31, 15:31 UTC) vervallen. De ochtendrun blijft degene die ook de affiliateregister bijwerkt (`AFFILIATE_REGISTER`).

**Waarschuwing:** bovenaan het tabblad KPI toont de Studio een duidelijke melding als het bestand ouder is dan 20 uur of de kopie ouder dan 16 uur (het langste normale gat is de nacht). De melding noemt wanneer het bestand en de kopie zijn gemaakt en dat de laatste dagen kunnen ontbreken. Ontbreekt de tijd van het bestand, dan waarschuwt de Studio ook; een onbekende kopie alleen niet.

**Gevolg:** geen extra runs, geen extra kosten, geen wijziging in de cijfers of validatiestatussen. De Studio toont de melding pas na een nieuwe publicatie van `kpi.js`, `kpi-tab.js` en `index.html`. De workflow-tijden gelden direct na de merge.

**Betrokken bestanden:** `.github/workflows/dagcijfers.yml`, `social/studio/{kpi,kpi-tab}.js`, `social/studio/index.html`, `src/kpi/studioAcceptance.test.ts`, `src/affiliate/workflow.test.ts`, `scripts/studio-browser-test.mjs`, `docs/marketing/dagbericht.md`.

## 2026-12-07 — GRO-01, CON-01 en SEO-01 gevalideerd, Brave als zoekmachine, livegang vastgelegd

**Besluit (eigenaar):** GRO-01 (v3), CON-01 (v2) en SEO-01 (v2) krijgen de status `gevalideerd`. De eigenaar bevestigde Google-klikken en gemiddelde positie (SEO-06, SEO-08) tegen Search Console; de overige controlegetallen zijn op 2026-12-07 uit PostHog gelezen in een sessie met toegang, en door de eigenaar goedgekeurd met het openen van deze pull request.

**Controlegetallen (22 nov t/m 5 dec, Amsterdamse dagen, groep visitor):**
- GRO-01: 107 relevante sessies. Een onafhankelijke telling (`uniqIf` over de pageviews) en de som van de dagen uit `src/kpi/data.ts` geven hetzelfde getal.
- CON-01: 16 van de 107 sessies hebben een winkelklik (15,0%). De 25 winkelklikken in die periode zijn gelijk aan de controle van WIN-02.
- SEO-01: onafhankelijk Google 35, DuckDuckGo, Ecosia, Yahoo en Brave samen 6, Bing 0, samen 41. De bestaande query gaf 40, omdat Brave niet als zoekmachine werd herkend.

**Brave:** `OTHER_SEARCH` in `src/kpi/intelligence.ts` en de kanaalindeling in `src/analytics-report/conversion.ts` herkennen nu ook `brave`. De definitie van SEO-01 is daarmee v2 (de status is voor v2 gegeven). Het verschil is één sessie in twee weken.

**Livegang:** `version.txt` toonde op 2026-12-07 de commit `de3f30d`, gebouwd om 13:38 UTC. Die bevat #389, #391 en #393. De eerste volle meetdag is 2026-12-08. `COMPARISON_DEFINITION_FROM` staat daarom op 2026-12-08 (was 2026-12-07) en de meetmomenten van fase 02, 03 en 04 zijn ingevuld met livegang 2026-12-07T13:38:06Z. Een eerste waargenomen event is er nog niet: `compare_select`, `compare_open`, `advice_compare_click` en `retailer_impression` kwamen op 2026-12-07 om 15:15 UTC nog niet voor in PostHog.

**Niet gewijzigd:** ENG-01 t/m ENG-04 blijven `niet_gevalideerd` (te weinig data: 5 gestarte wijzers in twee weken, en de nieuwe events zijn nog niet waargenomen). Ook SEO-08 t/m SEO-11, AFF-01 en AFF-02 en alle analysequeries blijven zoals ze waren.

**Open punt:** het register noemt voor ENG-02 en ENG-03 de events `quiz_start` en `quiz_complete`, de dagquery in `src/kpi/data.ts` telt `advice_started` en `advice_completed`. In de gecontroleerde periode zijn de aantallen gelijk. De afwijking moet worden rechtgezet vóór ENG-02 en ENG-03 worden gevalideerd.

**Betrokken bestanden:** `src/kpi/{registry,intelligence,definitions}.ts`, `src/kpi/intelligence.test.ts`, `src/analytics-report/conversion.ts`, `social/studio/kpi-registry.js` (gegenereerd).

## 2026-12-07 — handboeken op zeven partnerwinkels gezet

**Aanleiding:** een audit van de agent-handboeken (AI-skillsonderzoek) vond handboeken die nog vijf of twee winkels noemden, terwijl `src/lib/retailers.ts` en CLAUDE.md er zeven kennen. De review-agent en de content-agent gebruiken die lijsten.

**Wijziging:** alleen documentatie. `review-agent.md`, `content-agent.md`, `orchestrator.md`, `analytics.md` en `README.md` noemen nu alle zeven winkels (bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon, Jumbo Sports). De rij over de prijsvergelijking in `README.md` zegt niet meer "nog niet gebouwd".

**Niet aangepast:** `marketing/winterplan-veldseizoen.md` (planningsdocument, noemt "vijf winkels") en `marketing/dagbericht.md` (klopt met de code: Jumbo Sports staat daar nog niet in de dagcijfers).

**Betrokken bestanden:** `docs/{review-agent,content-agent,orchestrator,analytics,README,decision-log}.md`.

## 2026-12-08 — pdp-herontwerp gearchiveerd

**Besluit (eigenaar):** het voorstel `pdp-herontwerp.md` (2026-11-22, stickpagina: sectievolgorde, sticky balk, gedeelde maatkeuze) is niet besloten en wordt gearchiveerd in `docs/archief/`. De rij in `docs/README.md` is vervangen door een verwijzing in het archiefoverzicht. Het bestand stond eerder alleen lokaal en was nooit op main.

**Betrokken bestanden:** `docs/archief/pdp-herontwerp.md`, `docs/README.md`.

## 2026-12-06 — Artikel "Wanneer zijn je hockeyschoenen versleten?" (#132)

- **Wat:** kennisartikel `hockeyschoenen-versleten` (publicatiedatum 2026-11-06 uit de brief), geregistreerd in `src/content/index.ts` en het thema Hockeyschoenen. De schoenpagina's linken er via `shoeArticles.ts` automatisch naartoe.
- **Waarom:** de hoofdvraag is een veelgestelde vervolgvraag na het kiezen van schoenen en botst niet met een bestaande pagina.
- **Bron:** er is geen merk- of testbron voor slijtage. Het artikel is daarom uitdrukkelijk onze eigen tip (redactioneel uitgangspunt) over wat je zelf kunt zien en voelen, en zegt dat ook.
- **Bewust niet:** levensduur in maanden of uren, slijtagescores of merk- en modelclaims, prijzen en maten in vaste tekst, een millimeterregel, diagnose of een schoenkeuze bij pijn of blessure.

## 2026-12-08 — PostHog nam geen enkel event meer aan (timestamp werd `{}`)

**Aanleiding:** PostHog toonde op 2026-12-08 0 bezoekers, 0 pageviews en 0 events, terwijl Simple Analytics wel bezoekers telde.

**Oorzaak (bewezen met een echte Chrome tegen de live site):** sinds `a12f2f5` (2026-12-06) maakt `before_send` de hele event schoon met `cleanValue`. De SDK geeft in dat event een `timestamp` mee die een `Date` is. `cleanValue` bouwde elk object opnieuw op, en een `Date` heeft geen eigen velden: hij werd `{}`. PostHog weigerde elke batch met HTTP 400 ("failed to hydrate events from request"). Dezelfde body met een geldige ISO-datum gaf HTTP 200. De proxy, de sleutel, de omgeving, `navigator.webdriver` en de cookieless instellingen waren in orde.

**Besluit:** een `Date` blijft ongewijzigd in `cleanValue` (hij bevat geen tekst om schoon te maken). Verder niets aangepast: geen privacy-instelling, geen filterregel, geen SEO.

**Gevolg:** nieuwe tests dekken de vorm van het echte event af (`timestamp` blijft een `Date`, wordt een ISO-tekst en de zoektekst blijft er toch uit). Events die tussen de eerste live build met `a12f2f5` en deze fix zijn verstuurd zijn niet binnengekomen en komen niet terug. De fix werkt pas na de eerstvolgende productiebuild (CLAUDE.md: één build per dag).

**Betrokken bestanden:** `src/lib/analytics/sensitiveUrls.ts`, `src/lib/analytics/sensitiveUrls.test.ts`, `docs/decision-log.md`.

## 2026-12-09 — Simple Analytics-badge in de footer

**Aanleiding:** het gratis abonnement van Simple Analytics vraagt een zichtbare badge in de footer, uiterlijk 22 december 2026. Zonder badge gaan dashboard, API en exports op slot (het meten loopt door). Voorwaarden gelezen op 2026-12-09: https://docs.simpleanalytics.com/free-plan-badge en https://www.simpleanalytics.com/badges.

**Besluit (eigenaar):** de badge staat onderaan de footer naast de copyrightregel. Het kleinste officiële formaat (168 × 40), geen bezoekersteller, de kleuren van de footer. Het plaatje is een ongewijzigde kopie van hun badge op ons eigen domein (`public/badges/simple-analytics.svg`), dus geen extra verzoek naar derden en geen wijziging aan de CSP of de privacytekst. De link is precies de hunne; daaraan herkennen ze de badge.

**Niet aangepast:** de meting van Simple Analytics en PostHog.

**Betrokken bestanden:** `src/components/layout/Footer.tsx`, `Footer.test.ts`, `public/badges/simple-analytics.svg`, `docs/decision-log.md`.

## 2026-12-10 — Rustiger opmaak op de startpagina; geen kopje boven de titel van de stickpagina's

**Aanleiding (eigenaar):** het deel onder de knoppen op de startpagina oogde rommelig (uitlijning, witruimte), en op /zaalsticks stond "zaal" drie keer bovenaan. Het kopje "Catalogus" op /sticks zei niets.

**Besluit:** de tekst over de partnerwinkels blijft woord voor woord gelijk, met de link bovenaan; het blok is nu even breed als de tekst erboven en een maat kleiner. Het zaalblok is één lichtblauwe kaart, even breed als het zoekblok, met een kleinere afstand daartussen. Op /sticks en /zaalsticks is het kopje boven de titel weg; kruimelpad en titel blijven.

**Witruimte (eigenaar, zelfde dag):** de secties op de startpagina gaan van 80/112 px (mobiel/desktop) naar 48/64 px boven en onder; het slotblok van 64 naar 48 px. `docs/designsysteem.md` noemde twee verschillende maten en noemt nu deze.

**SEO/GEO:** paginatitels, omschrijvingen, H1, interne links en structured data zijn niet veranderd.

**Betrokken bestanden:** `src/components/home/{Hero,SeasonBand,QuickFind}.tsx`, `src/components/home/{StickwijzerExplainer,MethodBand,WhyUs,FeaturedProducts,ClosingCta}.tsx`, `src/app/{sticks,zaalsticks}/page.tsx`, `docs/designsysteem.md`, `docs/decision-log.md`.

## 2026-12-10 — SEO-controle: schoenmerkpagina's, stickgegevens en een drempel voor dunne merkpagina's

**Aanleiding:** Search Console meldde vijf commerciële pagina's als "gecrawld, momenteel niet geïndexeerd". Technisch waren ze in orde (200, canonical, sitemap, geen `noindex`). Wel stonden er tegenstrijdige gegevens op, kregen ze weinig interne links en was één merkpagina gevuld met badmintonschoenen.

**Besluit eigenaar (2026-12-10):** alle drie de voorgestelde acties bouwen.

1. **Schoenmerkpagina's.** Kleurnamen met een streepje ("White-Raspberry") en "Fluorescent" en "Transformative" tellen als kleur, zodat ze een model niet meer splitsen (Osaka van 16 naar 13 modellen; andere merken ongewijzigd). Op een kaart met meer uitvoeringen staat "Alle uitvoeringen:" bij de prijsrange en "Deze uitvoering alleen bij [winkel] gevonden" onder de knop. `/merken` en `/merken/[merk]` linken naar de schoenen van hetzelfde merk, als die pagina geïndexeerd wordt.
2. **Stickpagina's.** Heeft een winkel een lengte op voorraad die niet in onze productgegevens staat, dan staat die in de specificaties en de metabeschrijving, met de winkel en de leesdatum. Alleen weergave: de productgegevens en de adviesengine veranderen niet. Is een stick overal uitverkocht, dan tonen we de oude "Voorraadstatus: Beschikbaar" niet meer. Teksten als "Alleen in 35 inch gevonden" zijn verwijderd. De richtprijs heeft een komma in plaats van een punt.
3. **Drempel voor schoenmerkpagina's.** Een merkpagina wordt geïndexeerd en staat in sitemap en `llms.txt` bij minstens 3 modellen die niet uitsluitend als schoen voor een andere sport worden verkocht. Nu vallen Allsix, Babolat, Cruyff, Hummel, Kipsta, Kuikma, Puma, Reece en Yonex af (`noindex, follow`). De pagina's blijven bereikbaar; komt er aanbod bij, dan keren ze vanzelf terug. Dit vervangt voor deze pagina's "merkpagina's worden geïndexeerd" (2026-12-04).

**Bewust niet:** geen extra SEO-tekst, geen wijziging aan canonicals of robots.txt, geen indexeringsverzoeken.

**Betrokken bestanden:** `src/catalog/shoes/{brands,lines}.ts`, `src/catalog/offers/shopLengths.ts`, `src/catalog/metaDescription.ts`, `src/components/{brand/ShoeBrandCrossLink,catalog/ProductDetail,catalog/ProductSpecTable,offers/OfferCardSummary,shoes/ShoeLineCard}.tsx`, `src/app/{sitemap.ts,llms.txt/route.ts,merken/page.tsx,merken/[merk]/page.tsx,hockeyschoenen/merk/[merk]/page.tsx}`, zeven stickbestanden en de tests.

## 2026-12-10 — Geïndexeerde schoenmerken staan vast; neutrale winkeltekst op schoenkaarten

**Opdracht eigenaar (2026-12-10),** aanvulling op de SEO-controle hierboven, vóór die live ging.

1. **Vaste keuze per merk, geen drempel.** De drempel van 3 modellen vervalt. Geïndexeerd (en in sitemap, `llms.txt` en de links vanaf de stickmerken) zijn: adidas, ASICS, Brabo, Grays, Mizuno, Nike, Osaka en The Indian Maharadja (`INDEXED_SHOE_BRANDS` in `src/catalog/shoes/brands.ts`). Alle andere merkpagina's zijn bereikbaar met `noindex, follow`, ook een merk dat nieuw uit een feed komt. **Waarom:** een feedupdate kon een pagina zonder besluit in of uit Google zetten. **Herzien** op hockeyrelevantie, wat de pagina biedt en zoekvraag.
2. **Winkeltekst.** De kaart vergeleek het aantal winkels van alle uitvoeringen met het aantal aanbiedingen van de getoonde uitvoering. Een schoenkaart met één aanbieding zegt nu "Deze uitvoering gevonden bij [winkel]". "Alleen bij" kunnen we bij schoenen niet aantonen, omdat we winkels alleen op EAN koppelen. Stickkaarten en het blok "Waar te koop" zijn niet gewijzigd.

## 2026-12-10 — Schoenpagina met één winkel: dezelfde neutrale zin als op de kaart

**Opdracht eigenaar.** In "Waar te koop" op een schoenpagina met één winkel staat nu "Deze uitvoering gevonden bij [winkel]", net als op de schoenkaart. Het schoenblok maakte geen exclusiviteitsclaim, maar zei ook niets over die ene winkel. De overige schoenonderdelen zijn nagekeken: geen "Alleen bij". Sticks, prijzen, links, tracking en voorraad zijn niet gewijzigd.

## 2026-12-10 — Kennisartikel: wanneer moet je je hockeystick vervangen?

**Wat.** Nieuw artikel `/kennis/hockeystick-vervangen` in het thema "Een stick kiezen", met de door de eigenaar goedgekeurde tekst en drie kleine correcties na de broncontrole. Publicatiedatum 2026-12-10: de eigenaar besloot het direct te publiceren in plaats van op 2027-01-26. Het kinderartikel krijgt één zin met een link ernaartoe. In het carbonartikel staat niets over levensduur of slijtage, dus daar is geen link gezet.

**Waarom.** Geen bestaande pagina beantwoordt wanneer een stick op is; `hockeyschoenen-versleten` gaat alleen over schoenen.

**Bronnen.** Field Hockey Shack (twee pagina's), Longstreth, Sports Unlimited, Hockey Factory Shop, ACM ConsuWijzer (garantie) en een redactioneel uitgangspunt. De vier winkels krijgen een gewone bronlink: een tijdelijke uitzondering op de `nofollow`-regel (besluit eigenaar 2026-12-10, `docs/source-policy.md` §8). Een breder besluit over het linkbeleid volgt apart; de rest van de lijst is niet gewijzigd.

**Bewust niet:** geen termijnen voor levensduur of garantie, Daka, Jumbo Sports en Sportloaded niet als bron, en niet het blok met drie knoppen (aparte klus).

**Betrokken bestanden:** `src/content/articles/{hockeystick-vervangen,hockeystick-kinderen-en-beginners}.ts`, `src/content/{index,kennisThemes,linkPolicy}.ts`, `docs/{source-policy,content-agent,review-agent}.md`.

## 2026-12-10 — /zaalsticks: H1 en intro sluiten aan op de zoekterm "zaalhockeystick"

**Aanleiding.** Search Console-hermeting van 2026-12-10: `/zaalsticks` zakte van positie 12 (12-14 november) naar 40 tot 48 in december; "zaalhockeystick" staat aanhoudend boven 25 (31 tot 33). De daling is breed (ook lengtetabel, veldstick-zaalhockey en home), dus dit is een kleine, goedkope poging en geen oplossing voor de brede daling. Besluit eigenaar (2026-12-10): voorstel uitwerken als pull request.

**Wat.**
- **H1** (`ZAAL.title`): van "Zaalhockeysticks vergelijken" naar "Zaalhockeystick kiezen: zaalsticks vergeleken". Dit is ook de kop in de Article-markup en in `llms.txt`.
- **Intro** (`ZAAL.intro`): opent nu met de term "zaalhockeystick" en één zin over waarvoor een zaalstick gemaakt is (pushen, balcontrole, snelle acties), binnen dezelfde maximale eisen als een veldstick. Dat staat zo ook in de uitleg verderop op de pagina. De partnerlink-vermelding, de weekprijzen en de link naar het artikel over veldsticks blijven.
- `updatedAt` 2026-12-10 (zichtbare datum en `dateModified`).

**Bewust niet.** Title en meta description (de kopterm staat er al in), de filters, de lijst, de adviesregels, de FAQ en de tracking. Niet overgenomen uit het concept: "korter en lichter gebouwd", omdat de regels voor beide sticks dezelfde maximale lengte en hetzelfde gewicht stellen.

**Meten.** 14 dagen na livegang: dagpositie van "zaalhockeystick" en van `/zaalsticks` (nulmeting 31 tot 33 op de term, 45 tot 48 op de pagina). Overlapt met de ombouw van 2026-12-05 (zie de conversiemeting van 2026-12-18); lees cijfers vanaf de livegang apart. Alternatief was wachten tot 2026-12-17.

**Betrokken bestanden:** `src/content/zaal.ts`, `src/content/zaal.test.ts`.

## 2026-12-10: uitlijning van de vergelijkpagina

**Aanleiding.** Op `/vergelijk` verschoven prijs en knoppen als de ene stick een regel meer had (bijvoorbeeld "Bij 4 winkels"), stonden foto's en namen niet boven hun eigen kolom in de tabel, en liepen drie sticks op een telefoon door elkaar.

**Besluit.** De sticks delen hun rijen (subgrid), de knoppen staan onderaan op één lijn en vanaf tablet is de eerste kolom even breed als de labelkolom van de tabel. Drie sticks staan onder de 768 pixels onder elkaar; twee sticks blijven altijd naast elkaar. Teksten, links, volgorde en tracking zijn niet gewijzigd.

**Betrokken bestanden:** `src/app/vergelijk/page.tsx`, `src/components/offers/OfferCardSummary.tsx`, `src/components/offers/WhereToBuy.tsx`.

## 2026-12-10: H1 van /zaalsticks niet meer dubbel

**Aanleiding (eigenaar).** "Zaalhockeystick kiezen: zaalsticks vergeleken" leest als twee keer hetzelfde.

**Besluit.** De H1 (`ZAAL.title`, ook in de Article-markup en `llms.txt`) wordt "Zaalhockeystick kiezen en vergelijken". De zoekterm blijft vooraan. De paginatitel voor Google (`seoTitle`), de intro en de rest zijn niet gewijzigd. De meting uit de vorige beslissing blijft staan.

**Betrokken bestanden:** `src/content/zaal.ts`, `src/content/zaal.test.ts`.

## 2026-12-10: kennisbank, nieuwe introductie en twee startkaarten

**Opdracht (eigenaar).** De kennisbank moet beter aansluiten bij het platform voor kiezen en vergelijken van sticks en schoenen.

**Besluit.** Nieuwe subtitel en intro op `/kennis`, opgemaakt als op `/sticks`: zonder bovenregel (de gevraagde regel "Kennis & onafhankelijk advies" is na het bekijken weer geschrapt, omdat kennisbank dan drie keer onder elkaar stond); de thema's heten Hockeysticks, Zaalhockey, Hockeyschoenen en Kopen & vergelijken (zelfde id's en ankers), met nieuwe introzinnen. Boven de artikelen staan twee kaarten: het keuzeartikel en de stickwijzer (die links stonden eerst in de intro). Paginatitel "Kennisbank: hockeysticks & hockeyschoenen | JouwHockeystick.nl" (62 tekens, boven de eigen grens van 60, op verzoek letterlijk) en een nieuwe meta description. Klikken op de kaarten tellen als `catalog_block_click` met `page: 'kennis'`, `block: 'advies'`.

**Betrokken bestanden:** `src/app/kennis/page.tsx`, `src/app/kennis/page.test.ts`, `src/content/kennisThemes.ts`, `src/components/catalog/TrackedBlock.tsx`, `src/lib/analytics/events.ts`.

## 2026-12-12: winkelprijzen in de stickwijzer via de server

**Aanleiding (code review 2026-12-12).** De stickwijzer haalde de hele catalogus en alle winkelfeeds naar de browser, ruim 3 MB JavaScript. Door de bundler kwam dat bestand ook mee op de homepage, `/sticks` en de artikelen.

**Besluit.** De server action van de stickwijzer en de pagina van een gedeeld advies zoeken de winkelprijzen van de getoonde sticks op (`offersForAdvice`) en geven ze mee. `WhereToBuy` krijgt de aanbiedingen als verplichte prop `offers` en gebruikt alleen de sorteerregels uit `catalog/offers/sort.ts`; `OfferSummary` staat in een eigen bestand. `adviceLevel` staat los van de adviesregels in `src/advice-engine/adviceLevel.ts`. Een bundeltest bewaakt dat de catalogus en de feeds niet terugkomen in de browser. Adviesregels, scores, sortering, badge, 14-dagenregel en `ruleSetVersion` zijn ongewijzigd. Gemeten op een lokale build: `/stickwijzer` van 390 naar 249 KB gecomprimeerd (3,2 naar 0,75 MB code).

**Betrokken bestanden:** `src/app/stickwijzer/actions.ts`, `src/app/stickwijzer/advies/page.tsx`, `src/catalog/offers/forAdvice.ts`, `src/catalog/offers/sort.ts`, `src/components/offers/WhereToBuy.tsx`, `src/components/offers/OfferSummary.tsx`, `src/advice-engine/adviceLevel.ts`, `src/components/stickwijzer/*`, `src/components/stickwijzer/QuizForm.bundle.test.ts`.

## 2026-12-12: Content-Security-Policy afgedwongen

**Aanleiding (technisch advies 2026-12-12, punt 5).** De volledige CSP stond sinds 2026-11-13 op alleen melden.

**Controle.** Live (ingebouwde browser) en op een lokale productiebuild met Playwright op `/`, `/stickwijzer`, `/sticks`, `/zaalsticks`, `/hockeyschoenen`, `/hockeyschoenen/wijzer`, `/interesse`, `/kennis`, een kennisartikel, `/vergelijk`, `/zoeken`, `/prijsvergelijker` en een stickpagina. De enige melding op elke pagina was `script-src` eval uit Zod 4: Zod test met `new Function('')` of het snelle parsers mag bouwen.

**Besluit.** Zod draait zonder JIT (`config({ jitless: true })` in `src/lib/zodSetup.ts`, als eerste import in elke module met een schema die in de browser kan komen; een test bewaakt dat). Daarna nul meldingen op dezelfde pagina's, ook met de policy afgedwongen. `next.config.ts` zet nu `Content-Security-Policy` met de volledige policy (inclusief `frame-ancestors 'self'`); de report-only-header is weg. Policy zelf ongewijzigd: `unsafe-inline` blijft (Next.js zonder nonce), PostHog via `/p8k`, Simple Analytics, afbeeldingen van elk https-adres. ZAP-regels 10038 en 10055 blijven op IGNORE met bijgewerkte reden.

**Risico.** Een nieuwe externe dienst die niet in `csp.ts` staat, wordt voortaan geblokkeerd. Controleer op de Netlify-preview de stickwijzer, het interesseformulier en de zoekbalk.

**Betrokken bestanden:** `next.config.ts`, `src/security/csp.ts`, `src/security/csp.test.ts`, `src/lib/zodSetup.ts`, modules met Zod-schema's (eerste import), `.zap/rules.tsv`, `docs/beveiliging.md`.

## 2026-12-12: code uit een pull request draait zonder schrijfrechten

**Aanleiding (code review 2026-12-12).** `social-render.yml` (`contents: write`) en `technical-seo.yml` (`issues: write`, `pull-requests: write`) draaiden bij een pull request de code uit die PR met een token dat kan schrijven. PR's uit een fork krijgen van GitHub al geen schrijftoken; het risico zat bij branches in de eigen repo, vóór de merge door de eigenaar.

**Besluit.** Code uit een PR draait alleen nog met leesrechten. `social-render.yml` heeft twee jobs: `proof` (pull request) rendert de testpost met `RENDER_ONLY=true` en bewaart de bestanden als artefact, zonder upload naar de release; `render` (alleen handmatig gestart, door de Publiceerder) houdt `contents: write`. `technical-seo.yml` crawlt in de job `crawl` met leesrechten; de job `report` zet het rapport op de PR of in het issue, zonder checkout, en draait dus geen code uit de branch. Rapport, issue en schema blijven gelijk.

**Betrokken bestanden:** `.github/workflows/social-render.yml`, `.github/workflows/technical-seo.yml`, `video/studio/social-render.mjs`.

## 2026-12-12: omvangsbudget in de Kwaliteitscontrole

**Aanleiding (technisch advies 2026-12-12, punt 3).** Dat de catalogus (3,2 MB code) op de artikelpagina's in de browser terechtkwam, bleek pas uit een handmatige code review.

**Besluit.** Na `npm run build` draait de Kwaliteitscontrole `npm run perf:budget` (`scripts/bundle-budget.ts`, regels in `src/perf/budget.ts`). Die meet per vooraf gebouwde pagina de JavaScript die direct laadt en de HTML, en elk los JavaScript-bestand, allemaal gzip. Budget: 300 KB JavaScript en 120 KB HTML per pagina, 200 KB per los bestand. Het grootste nu: 242 KB JavaScript (`/hockeyschoenen/wijzer`) en 98 KB HTML (`/sticks`). Boven het budget faalt de controle, met een tabel in de samenvatting van de run. Getest op de stand van vóór PR #430 en #432 (commit 0c65d41): de controle faalt daar 21 keer, op 379 KB JavaScript per artikelpagina. Pagina's die alleen op aanvraag worden gebouwd, zitten niet in de meting.

**Budget aanpassen** is een bewuste keuze in een PR, met reden in deze log.

**Betrokken bestanden:** `src/perf/budget.ts` (+ test), `scripts/bundle-budget.ts`, `package.json`, `.github/workflows/ci.yml`.

## 2026-12-12: catalogpagina's statisch, filters via een aparte route

**Aanleiding (technisch advies 2026-12-12, punt 1).** `/sticks`, `/zaalsticks`, `/hockeyschoenen` en de schoenmerkpagina's lazen de filters uit het adres en werden daardoor bij elk bezoek opnieuw op de server opgebouwd. Live gemeten op 12-12: 0,5 tot 1,3 s per verzoek (cache-status `fwd=bypass`), tegen 0,26 s voor statische pagina's. De Technical SEO-agent mat 5,4 s voor `/zaalsticks`, de pagina die in Google het hardst zakt.

**Besluit.** Zonder filter in het adres is elke pagina statisch: gebouwd bij de deploy, elke dag opnieuw (`revalidate` 1 dag, zoals de homepage) en geserveerd vanuit de CDN. Met een filter stuurt een rewrite (`beforeFiles`, `src/lib/filterRoutes.ts`) hetzelfde adres naar de dynamische route `…/gefilterd`, die dezelfde weergave met de filters toont. Het adres in de browser en voor Google blijft gelijk, de canonical ook. Een direct bezoek aan `…/gefilterd` gaat met een 308 naar het openbare adres. Omdat de CDN van Netlify de querystring standaard niet in de cachesleutel neemt (de preview toonde bij elke keuze de pagina zonder filter), krijgen deze pagina's `Netlify-Vary: query=<filtersleutels>`: één kopie per filterkeuze, en `utm_*` deelt de gewone kopie. Verder ziet de router in de browser achter een filteradres de statische pagina en haalt die zonder de query op. Een klik op een filterlink (`FilterLinkNavigation` in de layout) en een gekozen zoekresultaat openen zo'n adres daarom als gewone paginalading (`needsFullNavigation`); het filterformulier deed dat al. Andere parameters (zoals `utm_source`) krijgen de statische pagina. De inhoud van de pagina's is ongewijzigd: de code staat nu in `SticksView.tsx`, `ZaalsticksView.tsx`, `HockeyschoenenView.tsx` en `ShoeBrandView.tsx`. Een test bewaakt dat de lijst met filtersleutels gelijk loopt met de filters.

**Niet gewijzigd.** `netlify.toml`, de dagelijkse build en de publicatieworkflow. De dagelijkse herbouw van een pagina is geen deploy en kost geen buildminuten.

**Betrokken bestanden:** `next.config.ts`, `src/lib/filterRoutes.ts` (+ test), `src/catalog/filters.ts`, `src/app/{sticks,zaalsticks,hockeyschoenen,hockeyschoenen/merk/[merk]}/page.tsx` en hun `gefilterd/page.tsx` en `*View.tsx`, tests die de pagina's renderen.

## 2026-12-12: Beveiliging-workflow in drie jobs

**Aanleiding (beveiligingscheck 2026-12-12).** `security.yml` draaide `npm update` en daarna installatie, tests en build in één job die code mocht pushen, PR's mocht openen en workflows mocht starten. Een gehackte nieuwe versie van een npm-pakket kreeg zo een schrijf-token.

**Besluit.** Drie jobs, zoals bij de catalogus-agents. `check` draait de controle en het rapport met leesrechten (plus issues) op de vastgelegde versies van main. `update` draait `npm update`, `npm audit fix`, lint, typecheck, tests en build zonder schrijfrechten, zonder secrets en zonder npm-cache, en geeft alleen `package.json` en `package-lock.json` door. `pr` draait niets uit de update: hij controleert dat alleen versienummers veranderen (zelfde velden, scripts en pakketnamen) en dat elk pakket van registry.npmjs.org komt, en opent dan de PR. Een test (`src/security/securityWorkflow.test.ts`) bewaakt deze indeling.

**Betrokken bestanden:** `.github/workflows/security.yml`, `src/security/securityWorkflow.test.ts`, `docs/beveiliging.md`.

## 2026-12-12: "hockeystick kopen": rollen van blog en keuzeartikel gescheiden

**Aanleiding (Search Console-rapport 2026-12-12).** `/blog/hockeystick-kopen` kreeg in drie maanden 290 vertoningen (positie 58, 0 klikken), vooral op "hockeystick kopen tips" en "welke hockeystick kopen". Die laatste vraag is sinds 2026-11-14 van `/kennis/hoe-kies-je-de-juiste-hockeystick` (126 vertoningen, positie 36). Google ziet twee pagina's voor dezelfde vraag.

**Besluit (eigenaar, optie A).** De kleine variant. Adressen, titels, metabeschrijvingen, canonicals en de sitemap blijven gelijk; er komt geen nieuwe pagina en geen doorverwijzing. De blog blijft over uitproberen en controleren voor je koopt. De intro eindigt nu met één zin voor wie nog moet kiezen, met een link naar het keuzeartikel (linktekst "welke hockeystick kopen?"). Gecontroleerd: alle interne links met de linktekst "welke hockeystick kopen" of "hoe kies je" wijzen al naar het keuzeartikel, en alle links naar de blog gaan over uitproberen. Een test bewaakt de nieuwe zin en de grens van 80 woorden. Meten rond 2026-12-24 in Search Console.

**Betrokken bestanden:** `src/content/blogPosts/hockeystick-kopen.ts`, `src/content/buyingGuide.test.ts`.

## 2026-12-12: social-ritme 1 post en 3 video's, en wat social oplevert in de Marketingstudio

**Aanleiding.** Advies aan de eigenaar over social en de Marketingstudio. Metricool, 12 november t/m 11 december 2026: Instagram van 13 naar 15 volgers, ongeveer 26 posts en Reels, Reels gemiddeld zo'n 110 weergaven en feedposts veel minder, opslaan en delen vrijwel nul. Facebook: 0 volgers, wel ongeveer 1.000 weergaven. PostHog: 7 bezoekers-dagen uit social in 28 dagen (met het bezoekersfilter). De studio mat social tot nu toe alleen op likes en reacties.

**Besluit eigenaar (optie "Lichte upgrade").**
- **Ritme:** 1 post (dinsdag, Kiezen of Bewaren) en 3 video's (woensdag kennis met YouTube-video, donderdag zaal of veld, vrijdag lijstje of algemene hockey). Was 2 posts en 2 video's (2026-11-10). De contentlijn houdt de dinsdagpost en de woensdagvideo. Ongeveer 13 Metricool-posts per week, binnen de eigen grens van 100 per maand.
- **Studio, Social, Cijfers:** accountcijfers uit Metricool (alleen lezen) en een nieuw deel `social` in de versleutelde dagcijfers: bezoekers uit social, stickwijzer-starts en winkelklikken per dag, kanaal en campagne. Per post alleen waar de link het id van het item draagt (YouTube); Instagram, Facebook en TikTok tellen per kanaal via de link in bio.
- **Geen aparte bio-UTM:** Instagram zet zelf `utm_source=ig` op de bio-link en de rapporten tellen dat al als Instagram (`UTM_SOURCE_ALIASES`).

**Niet gedaan.** Geen nieuw tabblad, geen nieuwe capability of databaseregel, geen Pinterest (staat op later), geen winnaar per hooktype (te weinig weergaven om iets te zeggen).

**Na het mergen.** De Social-planner en de handboeken lezen het nieuwe ritme direct van main. De studio toont de nieuwe Cijfers na het opnieuw publiceren van `social/studio/index.html`, de sitecijfers na de eerstvolgende run van Dagcijfers.

**Betrokken bestanden:** `marketing/sites/jouwhockeystick.json`, `src/marketing/{socialVisits,dailyMetrics}.ts` (+ `socialVisits.test.ts`, `contentlijn.test.ts`), `scripts/daily-metrics.ts`, `social/studio/{index.html,README.md}`, `docs/instagram.md`, `docs/video.md`, `docs/marketing/{social-planner,merkplatform,contentlijn-welke-hockeystick-kopen,dagbericht}.md`.

## 2026-12-12: Pinterest klaargezet via Metricool

**Besluit eigenaar (optie "Pinterest klaarzetten").** Pinterest wordt een kanaal voor de start van het veldseizoen: organisch, als zoekmachine voor de lange termijn. De keten staat klaar maar staat uit tot er een bord in de configuratie staat.

**Hoe.** Elke goedgekeurde post krijgt ook een pin: `video/studio/social-pin.mjs` (zonder dependencies, met `social-pin.test.mjs`) maakt titel, beschrijving, link en beeld uit het studio-item. Beeld: de openingsslide. Link: rechtstreeks naar de pagina met `utm_source=pinterest&utm_medium=social&utm_campaign=<id>`, zodat de Marketingstudio de bezoeken per pin telt (`src/marketing/socialVisits.ts` herkent `pinterest` al). De partnervermelding staat altijd heel aan het eind. De Publiceerder plant de pin om 20:30. Video's gaan voorlopig niet naar Pinterest.

**Aan- en uitzetten.** `pinterest.bord` in `marketing/sites/jouwhockeystick.json` (optioneel in het schema). Leeg is uit. Sinds 2026-12-12 aan: de eigenaar maakte het zakelijke account en het bord "Hockeystick kiezen" en koppelde Pinterest in Metricool; Metricool zet de bordnaam zelf om in het bord-id.

**Wat de eigenaar doet.** Zakelijk Pinterest-account, website claimen, een bord maken, het account koppelen in Metricool, en het bord-id of de exacte bordnaam doorgeven (dan volgt een kleine PR). Stappen in `docs/instagram.md` §11.

**Niet.** Geen promoted pins, geen Pinterest-tag op de site, geen pins die rechtstreeks naar een winkel linken. De studio toont Pinterest nog niet als kanaal op de kaarten; dat volgt als de keten aanstaat.

**Betrokken bestanden:** `video/studio/social-pin.mjs` (+ test), `marketing/sites/jouwhockeystick.json`, `src/marketing/siteConfigSchema.ts`, `docs/marketing/publiceerder.md`, `docs/instagram.md`.

## 2026-12-12: decision log per maand, winkeldetails uit CLAUDE.md

**Aanleiding (beveiligingscheck en technical debt 2026-12-12, punt T1).** De decision log was 627 KB en CLAUDE.md bijna 20 KB. Elke agent leest CLAUDE.md helemaal en zoekt in de decision log; dat kost bij elke run tokens.

**Besluit (akkoord eigenaar 2026-12-12).** `docs/decision-log.md` bevat de lopende maand; september, oktober en november staan ongewijzigd in `docs/decision-log/2026-09.md`, `2026-10.md` en `2026-11.md`. Aan het begin van een maand gaat de vorige maand naar het archief. De details per partnerwinkel (programma's, ID's, klikadressen, koppelregels en bestanden) staan ongewijzigd in `docs/winkels.md`; CLAUDE.md houdt de regels in het kort en verwijst ernaar. Geen enkele regel is veranderd. De KPI-test die een datum in de decision log zoekt, leest nu ook het archief.

**Betrokken bestanden:** `CLAUDE.md`, `docs/winkels.md`, `docs/decision-log.md`, `docs/decision-log/`, `docs/README.md`, `src/kpi/definitions.test.ts`.

## 2026-12-13: Markt & Trends met SerpApi (maandelijkse Google Trends-analyse)

**Aanleiding.** Opdracht van de eigenaar: een volledig automatische maandelijkse Google Trends-analyse in de Marketingstudio, met zo veel mogelijk hergebruik van Studio, KPI's, managementreview en validatiepoort.

**Besluit.** Het besluit van 2026-11-25 (geen onofficiële Trends-koppeling) vervalt voor dit doel. SerpApi Google Trends API wordt de bron, zolang de gratis versie (250 zoekopdrachten per maand, gecontroleerd 2026-12-13) volstaat. Eigen plafond: 200 verzoeken per maand, nieuwe pogingen en handmatige runs inbegrepen. Geen automatische upgrade, geen betaalde AI. Een run kost 23 verzoeken (15 groepen van maximaal 5 zoekwoorden plus 8 gerelateerde zoekopdrachten). Kosten: €0.

**Hoe.** Een providerlaag (`src/market/provider.ts`) met SerpApi, een stub voor de officiële Google Trends API en een CSV-terugval. Resultaten staan versleuteld in één bestand op `social-state` (zelfde patroon als de dagcijfers) en worden in de Studio onder SEO en op het KPI-overzicht getoond. De managementreview krijgt het onderdeel `marktEnTrends` in hetzelfde analysepakket; het importschema en de validatiepoort zijn ongewijzigd. Voorstellen voor nieuwe zoekwoorden komen nooit automatisch in de monitoring. De sleutel staat alleen als GitHub-secret `SERPAPI_API_KEY`.

**Privacy.** Marktgegevens en budgetstand blijven privé (versleuteld, niet in de repository, build of logs). Scripts printen één statusregel zonder cijfers.

**Betrokken bestanden:** `src/market/`, `scripts/market-trends.ts`, `data/markt-trends/zoekwoorden.json`, `.github/workflows/markt-trends.yml`, `social/studio/markt.js`, `docs/markt-trends.md`.

## 2026-12-12: winkelprijzen elke nacht verversen zonder merge (meeliften + vangnet)

**Aanleiding.** Alle winkelprijzen hingen aan de wekelijkse merge van de PassaHockey-sync. Twee weken niet mergen betekende dat de bedragen verdwenen (14-dagenregel).

**Besluit eigenaar (optie "Meeliften + vangnet", 2026-12-12).** Prijzen, voorraad, lengtes en maten van bestaande koppelingen worden elke nacht ververst en gaan live zonder PR. De verse prijzen rijden mee met de dagelijkse build die er toch al is; alleen als de live prijzen 10 dagen oud zijn en er nieuwere klaarstaan, start de publicatie een eigen build (reden d). Afgewezen: elke nacht een eigen build (tot ongeveer 450 credits per maand).

**Hoe.** Workflow *Prijzen verversen* (`.github/workflows/prijzen.yml`) draait de feedscripts op main en zet de uitkomst als data op de branch `prijzen` (`scripts/prices-snapshot.ts`). De productiebuild past die toe met de regels in `src/catalog/offers/refresh.ts` (`scripts/prices-overlay.ts`, npm `prebuild`). `version.txt` krijgt regel 3: de nacht van de live prijzen. Zie `docs/spec/prijsvergelijking.md` §4, optie D.

**Grenzen.** Nieuwe koppelingen, nieuwe sticks, een andere productpagina en alle productgegevens behalve prijs, voorraad, lengte en maat blijven via de wekelijkse sync-PR gaan, die de eigenaar merget. Een bestand dat op main sinds de nacht veranderde, of waarvan de feed meer dan de helft van de koppelingen mist, blijft zoals main het heeft. HockeyCity en Jumbo Sports, waarvan we productpagina's lezen, ververst de nachtrun alleen op woensdag, zoals de wekelijkse sync. Een prijs die meer dan 50% afwijkt van die op main gaat niet zonder PR live (`MAX_PRICE_CHANGE_SHARE`): een stick zonder eigen datum verliest dan tot de sync-PR zijn bedrag bij die winkel, een stick of schoen met eigen datum houdt de prijs van main. Geen nieuwe secrets, geen Netlify-instelling; `netlify.toml` en `DAILY_BUILD_ONLY` ongewijzigd. De publicatieworkflow kreeg reden d op uitdrukkelijke opdracht van de eigenaar.

**Betrokken bestanden:** `.github/workflows/{prijzen,publicatie}.yml`, `scripts/{prices-snapshot,prices-overlay,price-expiry}.ts`, `src/catalog/offers/{refresh,priceRefresh}.ts` (+ `refresh.test.ts`), `src/app/version.txt/route.ts`, `package.json`, `CLAUDE.md`, `docs/spec/prijsvergelijking.md`, `docs/winkels.md`.

## 2026-12-12: Winkelscore per partner in de Marketingstudio

**Opdracht eigenaar.** Per partnerwinkel in het marketingdashboard: aantal sticks, hoe vaak de laagste prijs, klikken en conversie waar die er is.

**Hoe.** Tabblad Verkoop, kaart "Winkelscore" onder "Per partner". Per winkel: sticks met een actuele prijs, hoe vaak de winkel de badge "Laagste totaalprijs" heeft (dezelfde regel als op de site, `isStrictlyLowest`, van de sticks die ook elders een actuele prijs hebben), sticks die alleen daar een actuele prijs hebben, winkelklikken op de site (PostHog `retailer_click`, alle zeven winkels gelijk gemeten) en orders per klik (orders van het netwerk). De catalogus telt met de nachtelijke prijzen, zoals de live site. Berekening `src/affiliate/shopScore.ts` (+ test), in `scripts/daily-sales.ts`, versleuteld in `verkoop.json` zoals de rest van Verkoop.

**Grenzen.** Geen commissie of commissiepercentage in code of tekst. Alleen voor de eigenaar; geen cijfer stuurt sortering, badge, winkelkeuze of adviesscore.

**Na het mergen.** De cijfers komen met de eerstvolgende run van Dagcijfers; de kaart verschijnt na het opnieuw publiceren van `social/studio/index.html`.

**Betrokken bestanden:** `src/affiliate/shopScore.ts` (+ test), `scripts/daily-sales.ts`, `.github/workflows/dagcijfers.yml`, `social/studio/{index.html,README.md}`, `docs/marketing/dagbericht.md`.


## 2026-12-13: Pinterest in Cijfers en het Weekrapport

**Besluit eigenaar (opdracht in de thread).** Pinterest staat nu ook in de Marketingstudio (tabblad Cijfers, blok Accounts) en in het Weekrapport. Bron: Metricool (netwerk `pinterest`, velden PIEV01 vertoningen, PIEV06 uitgaande klikken, PIEV07 bewaard, PIEV09 volgers), alleen lezen. Bezoek uit Pinterest naar de site stond al in "Van social naar de site".

**Afbakening.** In het Weekrapport staat Pinterest als contextregel onder de trechter en telt niet mee in Bereik of in het gemiddelde van 4 weken: het kanaal bestaat sinds 2026-12-12 en meet vertoningen, geen bereik. Geen nieuw tabblad, geen nieuwe databron, geen wijziging aan `WeekNumbers`.

## 2026-12-13: Studio leest de dagcijfers uit een bestand

**Aanleiding.** Sinds de verhuizing naar dit project heeft de taak Dagbericht geen schrijfroute vanuit een bestand (`file_path`) naar de Studio-database meer. De taak stopte terecht (versleutelde tekst met de hand overtypen is te riskant) en de Studio bleef op de cijfers van 10 december staan: Markt & Trends, Pinterest en Winkelscore bleven leeg.

**Besluit (keuze eigenaar op keuzekaart).** De taak publiceert `dagcijfers.json` en `verkoop.json` ongewijzigd als bestanden van de Studio (`publish_files`, modus `patch`, bytes via schijf). `social/studio/bestand.js` leest ze en gebruikt ze als ze nieuwer zijn dan de databasekopie; het bericht van Noor blijft in de database. De bestanden blijven versleuteld, de sleutel blijft in de browser van de eigenaar.

**Gevolg.** Een dag die alleen uit een bestand komt heeft geen Noor-bericht (dat schrijft alleen naar een bestaand databasedocument). Elke publicatie maakt een nieuwe versie van de pagina. Of de pagina haar eigen bestanden kan ophalen is na de eerste publicatie te zien in de Studio; lukt dat niet, dan valt alles terug op de database.

**Betrokken bestanden:** `social/studio/bestand.js`, `social/studio/index.html`, `docs/marketing/dagbericht.md`, `social/studio/README.md`, `src/marketing/studioBestand.test.ts`.

## 2026-12-13: Markt & Trends als input voor de socialposts

**Aanleiding.** De eigenaar wil de maandelijkse Markt & Trends gebruiken bij het opstellen van de posts (Instagram, Facebook, Pinterest). Het rapport is versleuteld en alleen de Studio in de browser van de eigenaar opent het; de Social-planner is een cloudtaak zonder sleutel.

**Besluit (eigenaar).** De maandelijkse workflow maakt naast het versleutelde rapport een klein openbaar signaalbestand (`video/studio/state/markt-social.json` op `social-state`) met alleen woorden en data: richting per thema, voorbereidingsvensters, zoekvraag zonder pagina. De eigenaar vindt openbaar goed. De planner leest het in stap 0d en gebruikt het alleen voor de keuze van live pagina en moment bij lege dagen en in het kwartaalplan.

**Grenzen.** Geen cijfers in het bestand (test en workflowcontrole), geen eigen Search Console- of PostHog-gegevens, geen merken. Het signaal komt nooit in de tekst van een post of video. De contentlijn, nieuwe pagina's en aangevinkte voorstellen gaan vóór; ritme, zes-wekenregel, partnervermelding en redactiecontrole blijven. Verouderd (45 dagen) of onleesbaar: genegeerd.

**Betrokken bestanden:** `src/market/socialSignals.ts` (+ test), `scripts/market-trends.ts`, `scripts/marketing-research.ts`, `.github/workflows/markt-trends.yml`, `docs/marketing/social-planner.md`, `docs/instagram.md`, `docs/markt-trends.md`.

## 2026-12-13: Marktsignaal sneller bruikbaar (drempels)

**Aanleiding.** Het eerste signaalbestand was leeg: geen richting per thema, geen golf. Veel specifieke termen zijn klein of spreken elkaar tegen, en één afwijkende term maakte een thema onleesbaar.

**Besluit (eigenaar: "ja, doe dat").** De regel voor een richting per thema is verruimd: één leesbare term (middel of hoog) is genoeg, bij meer termen minstens tweederde dezelfde kant op. Zaal en veld lezen ook `zaalhockey` en `veldhockey` mee. Een thema zonder richting krijgt een reden in woorden in het bestand (`geenSignaal`). Kosten: geen extra aanvragen (23 van 200 deze maand). De zoekwoordenlijst blijft ongewijzigd tot de reden per thema bekend is; een extra groep kost 1 aanvraag per maand.

**Betrokken bestanden:** `src/market/socialSignals.ts` (+ test), `docs/markt-trends.md`.

## 2026-12-14: Openbare kant van de kennisomgeving: een exportbestand met een integriteitscontrole

**Aanleiding.** De marketingroutines draaien in een cloudsessie en lezen alleen deze openbare repo. Vertrouwelijke marketingkennis staat in de privérepo `marketing-motor` (PR 3 daar). Een routine kan die privérepo zelf koppelen en het is niet bewezen dat zijn token alleen kan lezen; toegang weigeren is dus geen slot.

**Besluit (eigenaar, 2026-12-14).** Alleen door de eigenaar vrijgegeven instructies komen hier, als één gegenereerd bestand `docs/marketing/optimalisatie.md`. De eigenaar keurt de exacte tekst goed met zijn merge in de privérepo, vóór hij in een PR hier staat. De Kwaliteitscontrole (`src/marketing/optimalisatie.test.ts`, in `npm test`) controleert alleen het bestand zelf: vaste opbouw, aantal en hashes, geen privé-id, sleutel, persoonsgegeven, percentage, bedrag of getal zonder eenheid. De CI heeft geen toegang tot de privérepo nodig. Het bestand is nu leeg (aantal 0).

**Grenzen.** De controles zijn extra lagen en geen garantie tegen informatielekken. Geen routine, prompt of workflow is gewijzigd en er zijn geen rechten toegevoegd. Of en wanneer een routine het bestand gebruikt, is een apart besluit van de eigenaar.

**Betrokken bestanden:** `docs/marketing/optimalisatie.md`, `src/marketing/optimalisatie.ts` (+ test), `docs/beveiliging.md`, `docs/marketing/README.md`.

## 2026-12-14: Scope-tag verplicht in de openbare controle van de optimalisatie-instructies

**Aanleiding.** Een instructie mag alleen gebruikt worden voor het merk, kanaal en formaat waarvoor ze is vrijgegeven. De export uit `marketing-motor` zet daarom die scope vooraan elke regel. De openbare controle eiste dat nog niet.

**Besluit (eigenaar, 2026-12-14).** `src/marketing/optimalisatie.test.ts` en `src/marketing/optimalisatie.ts` eisen voor elke regel een geldige tag `[merk | kanalen | formaten]`. Een ontbrekende of ongeldige tag, `alle` gecombineerd met een genoemde waarde, een dubbele waarde en de scope van een ander concept (Helder Nalaten, het boek) falen; die laatste hoort niet in deze openbare repo. De term "4P" mag in de tekst staan. Het bestand zelf blijft nu leeg: de vier goedgekeurde regels komen in een aparte PR nadat de eigenaar de vrijgave-PR in `marketing-motor` heeft gemerged.

**Grenzen.** Een extra laag en geen garantie. Geen routine of prompt is gewijzigd en geen routine gebruikt het bestand.

**Betrokken bestanden:** `src/marketing/optimalisatie.ts` (+ test), `docs/beveiliging.md`.

## 2026-12-14: Publiceerder: structureel geen dubbele posts meer (voorstel, wacht op akkoord eigenaar)

**Aanleiding.** Op 6 december liepen minstens drie Publiceerder-runs tegelijk (zes goedkeuringen binnen 90 seconden). De beveiliging was een momentopname ("bestaat al" in Metricool) en een "bezig"-markering die pas na de patch-workflow (tot 3 minuten) zichtbaar is. Een run schreef het hele itemrecord terug, waarbij de laatste schrijfactie won. Het eigen maandmaximum (100) telde alleen posts met een uuid en liep achter.

**Besluit (PR, nog niet gemerged).** Alleen bestaande infrastructuur: `social-state.mjs` en `social-state.yml` (die al één wijziging tegelijk toepast), plus een nieuw script zonder afhankelijkheden, `video/studio/social-guard.mjs`. Geen nieuwe database, dienst, dashboard of agent.
- **Slot.** `social-state.mjs slot take <run-id>`: een lease in de stand, 30 minuten na de laatste geaccepteerde wijziging. De workflow past wijzigingen in volgorde toe, dus precies één run krijgt het slot; de rest stopt. Een wijziging van een run zonder slot wordt geweigerd (fencing), ook van een run die te laat wakker wordt na een time-out.
- **Idempotentie.** Een wijziging-id wordt één keer verwerkt; opnieuw verzenden van hetzelfde bestand verandert niets. Een kanaal met een uuid raakt dat nooit kwijt aan een latere schrijfactie, en media blijft behouden.
- **Beslissing in code.** `social-guard.mjs decide` bepaalt per kanaal: klaar, adopteer, herstel, dubbel, te-laat, wacht, onzeker, tegoed-op of plan-in. Vóór het aanmaken: slot, markering "bezig" (met run-id en moment), de kalender opnieuw lezen en opnieuw beslissen. Na het aanmaken: `social-guard.mjs after` telt de posts voor datum, netwerk en tekst; meer dan één is een duplicaat dat wordt gemeld, nooit verwijderd.
- **Herstel.** Een post die wel in Metricool staat maar niet in de stand (afgebroken run) wordt overgenomen. Een oude "bezig" zonder post in Metricool blijft "onzeker": er wordt niets aangemaakt (de regel van de eigenaar blijft). Een ingetrokken post die niet in de kalender wordt gevonden, wordt ook nooit opnieuw aangemaakt.
- **Maandmaximum.** De telling neemt ook mee: kanalen met alleen een id (oudere records), kanalen die nog "bezig" zijn (jonger dan 24 uur, met moment) en wat de run zelf al aanmaakte (`run` in de invoer van `metricool-budget.ts`). Dat kan een post dubbel tellen; te hoog is de veilige kant van een grens.

**Aanscherping na onafhankelijke review (2026-12-14, eigenaar).**
- Een ingetrokken post krijgt `ingetrokken` (moment). Alleen een post die wij introkken, en die de eigenaar daarna opnieuw goedkeurde, wordt weer aangezet. Een concept in Metricool dat niet van ons is (of waarvan het intrekmoment ontbreekt) wordt nooit aangezet.
- Na een time-out of onduidelijk antwoord van Metricool blijft de markering "bezig" staan (`social-guard.mjs create-result`); alleen een duidelijke afwijzing haalt haar weg.
- Een uuid in de stand die niet in Metricool staat telt niet als ingepland: bij een toekomstig moment is het "onzeker", na het moment wordt aangenomen dat de post is geplaatst (getScheduledPosts toont alleen nog niet geplaatste posts).
- `slot check` vlak vóór elke schrijfactie naar Metricool (minstens 10 minuten over). Wijzigingen van `items`, `laatsteRun` en `tegoed` zonder houder worden geweigerd; resultaten en onderzoek van andere agents blijven zonder slot mogelijk.
- Matching houdt rekening met het posttype (Short tegenover lange video, Reel tegenover carrouselpost); bij gelijke posts geldt de oudste als bestaande. Een afwijkende tekst of een ander aantal beelden wordt gemeld, niet aangepast.

**Grenzen.** De routine zelf is een geplande taak die `docs/marketing/publiceerder.md` van `main` leest; de wijziging werkt dus pas na het mergen en is te herstellen door de PR terug te draaien. De slot-bewaking werkt alleen als de run de stappen volgt. Productiegegevens zijn niet aangeraakt.

**Betrokken bestanden:** `video/studio/social-state.mjs`, `video/studio/social-guard.mjs` (+ tests), `scripts/metricool-budget.ts`, `src/marketing/metricoolBudget.test.ts`, `docs/marketing/publiceerder.md`.

## 2026-12-14: Hotfix Publiceerder: `create-result` en concept met bekende uuid

**Aanleiding.** Onafhankelijke controle van PR 453: het commando `create-result` stond in de instructie maar ontbrak in de CLI van `social-guard.mjs`, en een bekende uuid die in Metricool als concept staat werd als bevestigd ingepland gezien.

**Besluit.** `create-result` toegevoegd aan de CLI. Een bekende uuid die in Metricool een concept is (en geen proef), geeft nu "onzeker": een concept gaat niet vanzelf online. De tests starten de echte CLI en controleren dat elk commando uit `docs/marketing/publiceerder.md` bestaat. De gesplitste Facebook- en Instagram-posts zijn bewust en blijven; de waarschuwingen daarover in de stand horen bij het werkpakket synchronisatie.

**Betrokken bestanden:** `video/studio/social-guard.mjs` (+ test), `docs/decision-log.md`.

## 2026-12-14: Meetbetrouwbaarheid: gemeten nul, ontbrekend, onvolledig en niet van toepassing

**Aanleiding.** Het goedgekeurde standaardinzicht zegt: onderscheid gemeten nul van ontbrekende data. Het Weekrapport zette een ontbrekend cijfer nog op 0 en de Onderzoeker kende geen regel voor een post zonder bereik. Een nul die eigenlijk ontbreekt geeft een schijndaling en drukt de mediaan waarmee lessen rekenen.

**Besluit (eigenaar, 2026-12-14, hoge prioriteit).** `WeekNumbers` kent `null` voor ontbrekend en `meetstatus` (`onvolledig`, `nvt`); `kpis` en `weekComparison` geven per cijfer een `status` en nemen alleen gemeten weken mee in het gemiddelde. Een onvolledige week wordt getoond en niet vergeleken. `Result` in `learning.ts` kent `waarde: null` en `meting`; een nul telt alleen met `meting: "gemeten"`. Oudere resultaten met een nul zijn onbevestigd en blijven uit de basislijn en de lessen; `marketing:research -- controle` laat zien hoeveel dat er zijn. Deelmetingen (`bewaard`, `gedeeld`, `blijven`) blijven bewaard. Vijf posts per variant en 20% verschil blijven een signaleringsgrens: een les heet `niveau: "signaal"` en is geen gevalideerd inzicht.

**Grenzen.** Oude weekrapporten waarin een ontbrekend cijfer 0 werd, zijn niet meer te herkennen; zulke nullen blijven in oude weekcijfers staan. Het KPI-dashboard is een claude.ai-pagina buiten deze repo en moet nulls en `status` kunnen tonen (zie het Weekrapport, Dashboard, punt 5). De opdrachtwijzigingen in `weekrapport.md` en `onderzoeker.md` gelden voor de routines zodra deze PR op `main` staat.

**Betrokken bestanden:** `src/marketing/kpi.ts`, `src/marketing/learning.ts`, `src/marketing/voorstellenIssue.ts`, `scripts/marketing-research.ts`, `docs/marketing/weekrapport.md`, `docs/marketing/onderzoeker.md` (+ tests).

## 2026-12-15: Meetbetrouwbaarheid aangescherpt (PR B)

**Besluit (eigenaar, 2026-12-15).** (1) Weekcijfers krijgen `meetversie: 2`; een 0 uit een week zonder `meetversie` is `onbevestigd` en blijft buiten gemiddelde en vergelijking, zodat oude nullen de nieuwe vergelijkingen niet vertekenen. (2) Eerder ontbrekende of onvolledige resultaten worden later aangevuld met `marketing:research -- vervolledig`: een gemeten resultaat vervangt een zwakker, nooit andersom. (3) Een gepaarde test wordt alleen beslist als beide posts een telbaar resultaat met basislijn hebben (`paarresultaat`); anders blijft hij open met de reden. (4) Het KPI-dashboard staat in de Agent-regiekamer op `gepland`: er is geen pagina die de weekcijfers leest, dus er is nu niets dat `null` of `status` verkeerd verwerkt.

**Grenzen.** Een echte nul uit een oud rapport is niet te onderscheiden van een ontbrekend cijfer en blijft daarom buiten de vergelijking. Lessen blijven signalen.

**Betrokken bestanden:** `src/marketing/kpi.ts`, `src/marketing/learning.ts`, `scripts/marketing-research.ts`, `docs/marketing/weekrapport.md`, `docs/marketing/onderzoeker.md` (+ tests).

## 2026-12-14: Vier vrijgegeven optimalisatie-instructies overgenomen

**Besluit (eigenaar, 2026-12-14).** De eigenaar heeft in `marketing-motor` (PR 5) vier instructies vrijgegeven door te mergen. `docs/marketing/optimalisatie.md` bevat nu die vier regels, byte voor byte de gegenereerde export (hash van het bestand `4d307c46...ecf01` in de voettekst). De openbare controle (`src/marketing/optimalisatie.test.ts`) keurt opbouw, hashes en scope-tags goed.

**Grenzen.** Geen routine of prompt is gewijzigd en geen routine gebruikt het bestand al. Het bestand wijzigen kan alleen via een nieuwe export uit `marketing-motor`.

**Betrokken bestanden:** `docs/marketing/optimalisatie.md`, `docs/marketing/README.md`.

## 2026-12-14: Kennis zelfstandig toepassen: selectie, Learning Gate en controles (PR A)

**Besluit (eigenaar, 2026-12-14).** Leren is het optimaliseren van volgende uitingen. Er zijn drie soorten kennis: operationele feedback (zelfstandig te verwerken), experimentele kennis (hypotheses, nooit vrijgegeven) en permanente kennis (alleen de vrijgegeven export). Nieuwe permanente standaarden, strategische wijzigingen en publicaties blijven bij de eigenaar. `src/marketing/toepassing.ts` selecteert instructies op merk, kanaal en formaat en toetst de Learning Gate op het Studio-item, met drie statussen (voorgenomen, toegepast, gecontroleerd in de gerenderde uiting). Geen nieuw geheugen, geen nieuwe agent, database, dashboard of renderer.

**Grenzen.** De controle bewijst dekking per kanaal, een bestaande verwijzing en een paar mechanische regels, niet de creatieve kwaliteit. Controleerbare productdata, aantallen en bronfeiten mogen in een uiting met bron; verzonnen getallen en prestatieclaims niet. Uitingen zonder Learning Gate worden niet geblokkeerd. Geen routine of opdracht is in deze PR gewijzigd en geen routine gebruikt de code.

**Betrokken bestanden:** `src/marketing/toepassing.ts` (+ test), `scripts/marketing-research.ts`, `docs/marketing/toepassing.md`, `docs/marketing/README.md`.

## 2026-12-14: Social-planner en Content-agent lezen de vrijgegeven instructies (PR C)

**Besluit (eigenaar, 2026-12-14).** De opdracht van de Social-planner (`social-planner.md`) krijgt stap 0e (instructies selecteren uit `docs/marketing/optimalisatie.md`), de regel LEARNING GATE (veld `leerpoort`, status `toegepast` maar nooit `gecontroleerd`) en een controle met `marketing:research -- toepassing` bij de redactiecontrole. Het handboek van de Content-agent krijgt §6: de regels met een passende scope-tag toepassen en in de PR-beschrijving vermelden, zonder npm-commando's (beveiligingsreview 2026-11-13). Routines lezen alleen het openbare exportbestand; een test bewaakt dat geen opdracht naar de privérepo of een privé-id verwijst.

**Grenzen.** Een wijziging in deze opdrachten gaat voor de routines gelden zodra ze op `main` staat: mergen is akkoord. De Publiceerder, Onderzoeker en het Weekrapport zijn in deze PR niet inhoudelijk gewijzigd. In een verse kloon moet `npm ci --ignore-scripts` eerst draaien (15 seconden); de opdracht zegt dat.

**Betrokken bestanden:** `docs/marketing/social-planner.md`, `docs/content-agent.md`, `src/marketing/opdrachten.test.ts`.

## 2026-12-15: Learning Gate verplicht voor nieuwe uitingen, optioneel voor bestaande (aanscherping PR A)

**Besluit (eigenaar, 2026-12-15).** Bestaande uitingen houden de Learning Gate optioneel; nieuwe uitingen (aangemaakt op of na `leerpoortVerplichtVanaf` in `marketing/sites/jouwhockeystick.json`, nu `null` en dus nog uit) hebben hem nodig. Een ontbrekende gate, een ontbrekende of mislukte kennisselectie of een gewijzigd exportbestand blokkeert een nieuwe uiting vanaf goedkeuring. De commando's `selecteer` en `toepassing` zitten in `npm run kennis` (geen geïnstalleerde pakketten nodig), draaien eerst de integriteitscontrole van het exportbestand en falen gesloten (exit 4). De Learning Gate wordt zonder Zod gelezen, zodat dit in een routine zonder installatie werkt.

**Grenzen.** Het datumveld zet alleen de eigenaar; tot dan blokkeert niets. De controle van de gerenderde uiting (`leerpoortControle`) komt van de eigenaar bij goedkeuren in de Studio; dat vraagt een aanpassing van de Studio-pagina die alleen na zijn akkoord live gaat (PR C).

**Betrokken bestanden:** `src/marketing/toepassing.ts`, `scripts/kennis.ts`, `src/marketing/siteConfigSchema.ts`, `marketing/sites/jouwhockeystick.json`, `package.json`, `docs/marketing/toepassing.md`.


## 2026-12-14: Meetbetrouwbaarheid: gemeten nul, ontbrekend, onvolledig en niet van toepassing

**Aanleiding.** Het goedgekeurde standaardinzicht zegt: onderscheid gemeten nul van ontbrekende data. Het Weekrapport zette een ontbrekend cijfer nog op 0 en de Onderzoeker kende geen regel voor een post zonder bereik. Een nul die eigenlijk ontbreekt geeft een schijndaling en drukt de mediaan waarmee lessen rekenen.

**Besluit (eigenaar, 2026-12-14, hoge prioriteit).** `WeekNumbers` kent `null` voor ontbrekend en `meetstatus` (`onvolledig`, `nvt`); `kpis` en `weekComparison` geven per cijfer een `status` en nemen alleen gemeten weken mee in het gemiddelde. Een onvolledige week wordt getoond en niet vergeleken. `Result` in `learning.ts` kent `waarde: null` en `meting`; een nul telt alleen met `meting: "gemeten"`. Oudere resultaten met een nul zijn onbevestigd en blijven uit de basislijn en de lessen; `marketing:research -- controle` laat zien hoeveel dat er zijn. Deelmetingen (`bewaard`, `gedeeld`, `blijven`) blijven bewaard. Vijf posts per variant en 20% verschil blijven een signaleringsgrens: een les heet `niveau: "signaal"` en is geen gevalideerd inzicht.

**Grenzen.** Oude weekrapporten waarin een ontbrekend cijfer 0 werd, zijn niet meer te herkennen; zulke nullen blijven in oude weekcijfers staan. Het KPI-dashboard is een claude.ai-pagina buiten deze repo en moet nulls en `status` kunnen tonen (zie het Weekrapport, Dashboard, punt 5). De opdrachtwijzigingen in `weekrapport.md` en `onderzoeker.md` gelden voor de routines zodra deze PR op `main` staat.

**Betrokken bestanden:** `src/marketing/kpi.ts`, `src/marketing/learning.ts`, `src/marketing/voorstellenIssue.ts`, `scripts/marketing-research.ts`, `docs/marketing/weekrapport.md`, `docs/marketing/onderzoeker.md` (+ tests).

## 2026-12-15: Meetbetrouwbaarheid aangescherpt (PR B)

**Besluit (eigenaar, 2026-12-15).** (1) Weekcijfers krijgen `meetversie: 2`; een 0 uit een week zonder `meetversie` is `onbevestigd` en blijft buiten gemiddelde en vergelijking, zodat oude nullen de nieuwe vergelijkingen niet vertekenen. (2) Eerder ontbrekende of onvolledige resultaten worden later aangevuld met `marketing:research -- vervolledig`: een gemeten resultaat vervangt een zwakker, nooit andersom. (3) Een gepaarde test wordt alleen beslist als beide posts een telbaar resultaat met basislijn hebben (`paarresultaat`); anders blijft hij open met de reden. (4) Het KPI-dashboard staat in de Agent-regiekamer op `gepland`: er is geen pagina die de weekcijfers leest, dus er is nu niets dat `null` of `status` verkeerd verwerkt.

**Grenzen.** Een echte nul uit een oud rapport is niet te onderscheiden van een ontbrekend cijfer en blijft daarom buiten de vergelijking. Lessen blijven signalen.

**Betrokken bestanden:** `src/marketing/kpi.ts`, `src/marketing/learning.ts`, `scripts/marketing-research.ts`, `docs/marketing/weekrapport.md`, `docs/marketing/onderzoeker.md` (+ tests).


## 2026-12-14: Vier vrijgegeven optimalisatie-instructies overgenomen

## 2026-12-15: Aansluiting op goedkeuren en publiceren, en pakkettencontrole (PR C)

**Besluit (eigenaar, 2026-12-15).** (1) Elke routine die `marketing:research` gebruikt (Social-planner, Onderzoeker, Weekrapport) controleert eerst of de pakketten er zijn en meldt anders dat ze stappen overslaat. De kennis-commando's (`npm run kennis`) en `marketing:budget` hebben geen pakketten nodig. (2) De Publiceerder krijgt STAP 1b: een nieuwe uiting die de Learning Gate-controle niet haalt wordt niet ingepland. (3) De controle van de gerenderde uiting doet de eigenaar bij Goedkeuren in de Marketingstudio en staat als `leerpoortControle` op het item. Een test bewaakt dat elk genoemd commando bestaat, ook die van PR B en A.

**Grenzen.** De Studio-pagina is nog niet aangepast; het voorstel staat als `studio-leerpoort.diff` en gaat alleen live na akkoord van de eigenaar. `leerpoortVerplichtVanaf` blijft `null` tot de Studio is aangepast; tot dan blokkeert niets.

**Betrokken bestanden:** `docs/marketing/social-planner.md`, `publiceerder.md`, `onderzoeker.md`, `weekrapport.md`, `docs/marketing/toepassing.md`, `scripts/kennis.ts`, `src/marketing/opdrachten.test.ts`.

**Betrokken bestanden:** `docs/marketing/optimalisatie.md`, `docs/marketing/README.md`.

## 2026-12-17 — Maatadvies voor clubouders

Onder de printbare tabel op /clubs staat één link naar de uitgebreide lengtetabel voor ouders die twijfelen tussen maten of merken. De afdruk, maatadviezen en kennisartikelen blijven gelijk.

## 2026-12-17 — Stickwijzer en zaaladvies voor kinderen

De titel en metabeschrijving van de Stickwijzer vermelden nu welke hulp je krijgt. Het kinderartikel verwijst voor het verschil tussen veld- en zaalsticks naar de uitleg over die vraag. De adviesroutes en de overige categorielinks blijven gelijk.

## 2026-12-21 — Tokenverbruik geplande taken

- Besluit eigenaar: Publiceerder draait 3x per dag (07:07, 13:07, 19:07) in plaats van elk uur, en na Goedkeuren direct. Met een voorcontrole in de routine-tekst: is er niets te doen, dan stopt hij zonder `docs/marketing/publiceerder.md` te lezen.
- Reactie-wachter en Dagbericht draaien weer in een nieuwe sessie per run (doorlopende sessies werden per run zwaarder). De oude taken staan uit.
- Het model van die twee volgt het projectmodel; per taak instellen kan niet via de beheertools.

## 2026-12-21 — Verkeersmonitor fase 1 (dagelijkse controle van het verkeer)

**Aanleiding.** Botverkeer op 2026-12-21 (Go-scanner met webshell-paden, Reflectionbot) en de wens om verdachte activiteit, beschikbaarheid en crawlergedrag dagelijks te controleren zonder veel tokens. Onderzoek en fase 0 staan in de projectthread "Ontwerp Security & Traffic Monitor".

**Besluit (eigenaar).** Eén dagelijkse geplande Claude-taak met de Netlify MCP (Sonnet, 08:00 Europe/Amsterdam). Vaste regels in het script `scripts/traffic-check.ts` bepalen groen, oranje of rood; AI analyseert alleen afwijkingen. Een onafhankelijke workflow (`verkeer-waakhond.yml`, 13:17 UTC) controleert dat de laatste geslaagde hartslag maximaal 30 uur oud is en maakt of sluit één issue met label `beveiliging`. De norm van 20.000 tokens per run vervalt voor deze route (gemeten circa 0,26 USD per run).

**Afgewezen: ophalen vanuit GitHub Actions.** Netlify documenteert geen programmatische toegang tot Observability. Het endpoint dat de MCP gebruikt (`api.netlify.com/api/v1/sites/{id}/observability/query/{query}`) gaf met de bestaande persoonlijke token HTTP 401, terwijl dezelfde token voor projectgegevens werkt. Netlify heeft geen read-only tokens: elke token heeft de rechten van het account. Er is geen nieuwe token aangemaakt.

**Grenzen.** Alleen lezen, geen blokkades, geen wijzigingen aan WAF, robots.txt, Netlify of deployments. Geen IP-adressen, volledige URL's of user-agents in GitHub; de hartslag bevat alleen codes en aantallen; de privacytekst blijft ongewijzigd. De geplande taak krijgt schrijftoegang tot de repo voor één comment per dag (push-niveau; niet te beperken tot issues). Netlify bewaart 24 uur aan gegevens op dit plan; gebruik nooit dagbuckets voor vergelijkingen (de eerste dag telt de hele kalenderdag mee).

**Aanpassing aan bestaand werk.** `security.yml` zoekt het wekelijkse issue nu op titel ("Beveiligingscontrole") in plaats van het eerste issue met label `beveiliging`.

**Betrokken bestanden:** `docs/verkeersmonitor.md`, `src/security/trafficRules.ts`, `src/security/trafficHeartbeat.ts`, `scripts/traffic-check.ts`, `scripts/traffic-watchdog.ts`, `.github/workflows/verkeer-waakhond.yml`, `.github/workflows/security.yml`, `docs/beveiliging.md`, `docs/README.md`. De geplande taak zelf wordt pas aangemaakt na akkoord op de PR en de prompt.


## 2026-12-22: Kennis en feedback aantoonbaar toepassen (praktijkproef en leerlus)

**Aanleiding.** Praktijkproef met de bow-video (low bow of mid bow) en een controle van de leerlus. De Social-planner maakte zelfstandig een verbeterd concept, verwerkte feedback van de eigenaar en vond die bij een volgende, afzonderlijke uiting terug zonder dat ze in de opdracht stond. Drie schakels waren zwak of ontbraken.

**Besluit (voorstel, wacht op akkoord van de eigenaar via de PR).**
1. De controle van de gerenderde uiting bewaart een vingerafdruk van de inhoud (`leerpoortControle.inhoud`, `social/studio/leerpoort.js` en `inhoudsHash` in `toepassing.ts`). Een wijziging na goedkeuring wordt nu ook gezien als de wijzigingsdatum niet verandert; schrijven op kanaalvelden telt niet als wijziging. Eerdere controles zonder vingerafdruk vallen terug op de datum.
2. De Studio-aanpassing (voorstel van 2026-12-14, uitgebreid) toont per uiting welke kennis, feedback en hypothese zijn toegepast en waar, en waarschuwt bij een wijziging na de controle. Publiceren blijft een besluit van de eigenaar.
3. Resultaten krijgen `item` en `herkomst`. `marketing:research -- hypothesen` vergelijkt een uiting met het origineel waar de hypothese over gaat (paartest) en geeft `open` (met reden) of `aanwijzing`, nooit `bewezen`. Proefresultaten (`herkomst: "proef"`) tellen nergens mee. De Onderzoeker bewaart de uitkomsten in `state.onderzoek.hypothesen`, het Weekrapport toont ze, de Social-planner gebruikt ze als operationele kennis.
4. De Social-planner bewaart feedback van de eigenaar in `state/feedback` (bestaande collectie `state`) en leest die bij elke nieuwe uiting; opdrachten met onbewaarde feedback worden niet opgeruimd.
5. Publiceerder-instructie: de zin over `social-guard.mjs channels` liet de test "every command named in publiceerder.md exists" falen en daarmee de workflow Social renderen sinds 2026-12-15. Alleen de zinsvolgorde is aangepast.

**Grenzen.** `leerpoortVerplichtVanaf` blijft `null`. Geen automatische promotie van hypotheses of feedback naar permanente kennis; elke uitkomst is een aanwijzing. De videotekenaar kan geen twee sticks naast elkaar, geen grotere stick en geen tekening in de opening: dat vraagt een aanpassing van `video/studio/videoart.js` en een besluit van de eigenaar.

**Betrokken bestanden:** `src/marketing/toepassing.ts`, `src/marketing/learning.ts`, `scripts/marketing-research.ts`, `social/studio/leerpoort.js`, `social/studio/index.html`, `social/studio/README.md`, `docs/marketing/{social-planner,onderzoeker,weekrapport,toepassing,publiceerder}.md` (+ tests).


## 2026-12-22: Learning Gate verplicht vanaf 28 december 2026 (voorbereiding)

**Besluit eigenaar.** Beoogde activering 28 december 2026, uitsluitend na succesvolle publicatie en validatie van de Studio. Peak valt buiten de operationele pilot. Weekrapport verhuist naar dinsdag.

**Voorwaarde vóór merge.** De eigenaar keurt één echte uiting goed in de gepubliceerde Studio en controleert dat `leerpoortControle` met `inhoud` is bewaard. Merge deze PR pas daarna, en uiterlijk voor 28 december. Wordt de datum niet gehaald, pas dan alleen `leerpoortVerplichtVanaf` aan.

**Bescherming.** Uitingen die vóór 28 december zijn goedgekeurd blijven publiceerbaar: bij ontbrekende of verouderde gate is de bevinding een advies, geen blokkade (zie de PR over gate-bescherming). Nieuwe uitingen na de datum kennen een volledige gate; een ontbrekende gate blokkeert dan.

**Betrokken bestanden:** `marketing/sites/jouwhockeystick.json`.

## 2026-12-22: Negen kwaliteitsstandaarden voor video en beeld in de openbare export

**Besluit (eigenaar, 2026-12-22).** De eigenaar heeft in `marketing-motor` (PR 6) negen kwaliteitsstandaarden vrijgegeven door te mergen: vijf voor alle merken (creativiteit in het concept, authenticiteit boven spektakel, realistische en correcte productvisualisaties, beweging ondersteunt de boodschap, sterke elementen bewust behouden) en vier voor jouwhockeystick (professioneel en betrouwbaar, herkenbare huisstijl met vrije opbouw, geen overdreven effecten of onrealistische sticks, echte productbeelden alleen met schriftelijk geregelde rechten). Het zijn keuzes voor vakmanschap en geen bewezen prestatieverbeteringen. `docs/marketing/optimalisatie.md` is byte voor byte de nieuwe export (dertien regels, hash `e47ea6df...2210`). Geen routine gebruikt de export automatisch; de Social-planner leest hem via `npm run --silent kennis -- selecteer`.


## 2026-12-22: Exitcode van de gate-controle voor bestaande uitingen

**Aanleiding.** Door de uitbreiding van het exportbestand van 4 naar 13 instructies (19:42 UTC) gaf `kennis toepassing` voor alle bestaande, al goedgekeurde uitingen exitcode 3, ook zonder dat de gate verplicht is. De Publiceerder kon die uitingen daardoor laten liggen, terwijl `docs/marketing/publiceerder.md` zegt dat bestaande uitingen blijven werken (exit 4).

**Besluit (voorstel, wacht op akkoord van de eigenaar via de PR).** Exit 3 stopt een nieuwe uiting bij elke blokkerende bevinding. Een oudere uiting stopt alleen op een harde kwaliteitscontrole (prestatieclaim, tegenstrijdige kennis, ongeldige verwijzing, mechanische regel, wijziging na de controle); bij alleen een onvolledige gate is het exit 4: melden en doorgaan. `exitCodeVoor` in `src/marketing/toepassing.ts`.

**Betrokken bestanden:** `src/marketing/toepassing.ts`, `scripts/kennis.ts`, `src/marketing/toepassing.test.ts`.


## 2026-12-23: Het Dagbericht start Dagcijfers zelf

**Aanleiding.** Geplande GitHub-workflows starten 4 tot 10 uur te laat (Dagcijfers gemiddeld rond 10:00 en 19:30 UTC in plaats van 03:17 en 13:17). De kopie van het Dagbericht (07:03 en 17:03) pakte daardoor een oud bestand en de middagupdate kwam nooit dezelfde dag in de Studio. Onderzoek: `docs/spec/dagcijfers-eigen-klok.md`.

**Besluit (eigenaar, 2026-12-23: "Ja, pas aan").** De geplande taak Dagbericht start de workflow Dagcijfers zelf (`workflow_dispatch`), wacht tot die klaar is en kopieert daarna. Hij mag daarvoor `buursinkhans/jouwhockeystick` toevoegen met push-toegang, en start alleen deze workflow. De cron blijft als vangnet. `dagcijfers.yml` kreeg een invoer `register` (standaard waar): de ochtendstart vraagt de netwerken om het transactieregister, de middagstart niet. De Studio meldt hoeveel uur geleden "Vandaag tot HH:MM" was bij meer dan 4 uur. `GSC_LAG_DAYS` blijft 3.

**Betrokken bestanden:** `docs/marketing/dagbericht.md`, `.github/workflows/dagcijfers.yml`, `src/affiliate/workflow.test.ts`, `social/studio/index.html`, `docs/spec/dagcijfers-eigen-klok.md`.


## 2026-12-23: Interne links naar de nieuwe schoenpagina's en schoenartikelen

**Aanleiding.** Search Console (export 23-12) toont 39 pagina's op "Gevonden - momenteel niet geïndexeerd" (was 8): Google heeft ze nog nooit gecrawld. Het zijn bijna alle pagina's die op 9 en 10 december zijn toegevoegd (29 stickpagina's, 7 schoenmerkpagina's, 2 schoenartikelen, `/merken/balling`). Dat is een crawlachterstand, geen kwaliteitsoordeel.

**Besluit (eigenaar, 2026-12-23: "zet de interne links erin").** Alleen interne links, geen wijziging aan indexering, sitemap of de lijst `INDEXED_SHOE_BRANDS`. De twee nieuwe schoenartikelen kregen een inhoudelijke link vanuit `welke-hockeyschoenen-heb-je-nodig`, `hockeyschoenen-kinderen-maat` en `veldstick-zaalhockey`. De acht geïndexeerde schoenmerkpagina's staan nu in één zin onder "Welke modellen kijken we naar?" van `welke-hockeyschoenen-heb-je-nodig`. De linkcontrole in `articles.test.ts` kent nu ook `/hockeyschoenen/merk/<merk>` en laat alleen geïndexeerde merken toe. De 29 stickpagina's en `/merken/balling` zijn al bereikbaar via `/merken`, de stickpagina's zelf en de sitemap; daar is niets toegevoegd. Herbeoordelen over 3 tot 4 weken: pagina's die dan "gecrawld, niet geïndexeerd" zijn, zijn dun en worden verrijkt.

**Betrokken bestanden:** `src/content/articles/{welke-hockeyschoenen-heb-je-nodig,hockeyschoenen-kinderen-maat,veldstick-zaalhockey}.ts`, `src/content/articles.test.ts`.


## 2026-12-23: Maat- en lengtevragen bundelen op de lengtetabel

**Aanleiding.** Search Console (3 maanden t/m 21-12) toont de grootste onbenutte vraag bij de maat: "hockeystick junior maat" (185 vertoningen, pos. 46), "hockeystick maat" (169, pos. 67), "hockeystick maat kind" (159, pos. 45), "hockeystick maat tabel" (106, pos. 33), samen ±700 vertoningen zonder klik. De lengtetabel zelf staat op andere termen op pos. 14,5 (1.887 vertoningen, 15 klikken).

**Besluit (eigenaar, 2026-12-23: "akkoord").** Die vragen worden op `/kennis/hockeystick-lengte-tabel` beantwoord, zonder nieuwe pagina en zonder wijziging van titel, intro of URL (rankingsignalen blijven). Toegevoegd: een sectie "Hockeystick maat voor kinderen en junioren" en drie veelgestelde vragen (kind, hoe lang, junior naar senior). De getallen komen uit `LENGTH_GUIDE` (`ADULT_MIN_CM`), dus ze kunnen niet afwijken van de tabel of de stickwijzer. De bestaande interne links naar de tabel (kennisartikelen, blog, stickpagina's) blijven ongewijzigd.

**Meetmoment.** 14 dagen na livegang: posities en vertoningen van de vier maat-zoektermen in Search Console (basislijn hierboven), plus de klikken op de lengtetabel.

**Betrokken bestanden:** `src/content/articles/hockeystick-lengte-tabel.ts`, `src/content/lengthTable.test.ts`.


## 2026-12-24: Deelbare maatkaart onder de rekenhulp

**Aanleiding.** De maat- en lengtevragen vormen de grootste zoekkans (besluit 2026-12-23). Een ouder die de maat heeft gevonden, wil die vaak delen met het team of een andere ouder. Zo komt verkeer binnen buiten Google om, naar dezelfde lengtetabel.

**Besluit.** Onder het advies van de rekenhulp op `/kennis/hockeystick-lengte-tabel` staat een blok "Deel de maat met je team": een afbeelding (1080 x 1350, PNG) met de maat, de eventuele tweede maat, de lengtegroep uit de tabel (bijvoorbeeld "128 tot en met 132 cm") en de link naar de lengtetabel. Geen nieuwe pagina, dus geen concurrentie met de tabel in Google. De maten komen uit `LENGTH_GUIDE` en `getSizeAdvice`, dezelfde bron als tabel en stickwijzer.

**Privacy (kindergegevens).** De afbeelding wordt in de browser getekend en gaat nergens heen tot de bezoeker deelt of bewaart. Op de kaart staat de lengtegroep en nooit de ingevulde lengte; er is geen naam. De lengte staat niet in de URL, de afbeelding of een event. Er is geen server, geen opslag en geen nieuwe verwerking, dus de privacytekst is niet aangepast.

**Analytics.** Nieuw event `size_card_share` (`sourcePage`, `lengthInch`, `method`: `share` of `download`). Een gesloten deelmenu telt niet. Zie `docs/analytics.md`.

**Meetmoment.** 14 dagen na livegang: aantal `size_card_share` per `length_calculator_used`, en of er verkeer binnenkomt op de lengtetabel via de gedeelde link (verwijzers).

**Betrokken bestanden:** `src/components/length/{SizeCardShare.tsx,sizeCard.ts,sizeCard.test.ts,HeightAdvice.tsx,LengthCalculator.tsx}`, `src/lib/analytics/events.ts`, `docs/analytics.md`.

## 2026-12-24: Pinterest-pins met eigen zoektitel (voorstel, nog niet gemerged)

**Aanleiding.** Opdracht van de eigenaar: Pinterest zwaarder inzetten, met een werkende link naar de site. Controle van de 3 bestaande pins: de link staat er en draagt `utm_source=pinterest`. Het knelpunt is volume en vindbaarheid (3 pins in 12 dagen, titels zijn Instagram-hooks).

**Wat.** `social-pin.mjs` leest een optioneel veld `pin: {titel, tekst}` op een post. Dat vervangt pintitel en beschrijving; link, bord, beeld en partnervermelding blijven zoals ze waren. Zonder het veld verandert niets.

**Niet.** Geen wijziging aan de goedkeuringsketen, de Publiceerder of de planning; er wordt niets geplaatst zonder goedkeuring van de eigenaar.

## 2026-12-24: Checklist "Van zaal naar veld"

**Wat.** Nieuw kennisartikel `/kennis/van-zaal-naar-veld` (thema Zaalhockey): vier vragen voor de terugkeer op het veld, met links naar bestaande artikelen, de stickwijzer en de schoenwijzer. Zes bestaande artikelen en de FAQ van `/zaalsticks` krijgen één zin met een link naar de checklist.

**Waarom.** Seizoensmoment met een duidelijke vraag, bijna volledig hergebruik van bestaande uitleg, en meer interne links naar een trage crawl van nieuwe pagina's.

**Bewust niet.** `hockeystick-lengte-tabel` en `hoe-kies-je-de-juiste-hockeystick` zijn niet aangepast en het artikel richt zich niet op hun zoektermen (meting 4 januari). Er staat geen startdatum van de veldcompetitie in de tekst: die verschilt per district en leeftijdsgroep, en het artikel verwijst naar de KNHB-speeldagenkalender. In de conceptkalender 2026-2027 hervatten senioren in Noord-Holland en Midden op 7 maart 2027; jeugd is niet gecontroleerd.

**Meten.** Bezoeken aan de checklist, doorkliks naar de stickwijzer en `retailer_click` vanaf de pagina. De socialplanning is een voorstel en staat niet ingepland.

## 2026-12-24: Tweedehands hockeymateriaal voor kinderen en clubs

**Wat.** Nieuw kennisartikel `/kennis/tweedehands-hockeymateriaal-kinderen` (thema Kopen & vergelijken) voor ouders, en een clubpagina `/clubs/ruilen` met draaiboek voor een ruildag en een printbaar labelblad. `/clubs` linkt ernaar.

**Waarom.** Kinderen groeien snel uit sticks, schoenen en tenue, in de zaalperiode extra. Een eigen marktplaats is er niet gekomen: dat zou accounts, gegevens van kinderen en moderatie vragen en past niet bij de afspraak geen eigen verkoop. SWOP ON en ClubHub staan neutraal als opties, zonder partnerlink, met bron en leesdatum. Het onderzoek zit in de projectbestanden (`onderzoek/tweedehands-hockey-per-club-2026-12-24.md`), niet in de repository.

**Bewust niet.** Geen platform, geen gegevensopslag, geen outreach naar clubs of diensten, geen nieuw analytics-event. De controlepunten bij stick en schoen komen uit onze bestaande artikelen (`hockeystick-vervangen`, `hockeyschoenen-versleten`, `hockeyschoenen-kinderen-maat`, `zaalhockeyschoenen-of-indoorschoenen`).

**Meten.** Bezoeken aan beide pagina's en doorkliks vanaf het artikel naar de stickwijzer. Of een club het draaiboek gebruikt, meten we nu niet.

## 2026-12-24: Proef van vier weken "minder zenden, meer vragen" in de openbare export

**Besluit (eigenaar, 2026-12-24).** De eigenaar heeft in `marketing-motor` (PR 7) een werkafspraak voor een proef van vier weken vrijgegeven door te mergen: bij nieuwe uitingen op Instagram, Facebook, TikTok en YouTube, waar het inhoudelijk past, een echte vraag aan de kijker. Het is geen bewezen verbetering; de toets op reacties volgt rond 2027-01-25 en zonder nieuw besluit vervalt de afspraak. Goedgekeurde uitingen blijven ongemoeid. `docs/marketing/optimalisatie.md` is byte voor byte de nieuwe export (veertien regels, hash `8bbf51ed...2680`).

## 2026-12-25: merkpagina zonder schoenen verwijst door

Een schoenmerk verliest zijn pagina als de feed het laatste model schrapt (Cruyff bij de sync van 2026-12-23), waarna het oude adres een 404 gaf. Zo'n adres verwijst nu tijdelijk (307) door naar `/hockeyschoenen`. De lijst komt uit de prijshistorie (hoogstens 8 weken terug, `src/catalog/shoes/formerBrands.ts`); komt het merk terug, dan komt de pagina terug.

## 2026-12-26 — Botverkeer: zelfde bezoekersfilter in PostHog en KPI betrokken sessies

**Aanleiding.** Van de 2.527 sessies van 1 tot en met 25 december kwamen er 2.311 van een geautomatiseerde golf (browsertaal `zh-CN`, een pagina per sessie). De rapporten filterden die al weg (`visitorFilter.ts`), de schermen in PostHog niet. Het ingebouwde botfilter van PostHog werkt niet bij cookieloos meten.

**Besluit eigenaar.** De tijdzoneregel staat sinds 26 december in het testaccountfilter van het PostHog-project (instelling, geen events gewijzigd of verwijderd; terug te draaien door de regel te verwijderen). Gecontroleerd: 105 sessies met het filter aan, 2.527 uit. Nieuwe KPI GRO-02 "Betrokken sessies" (detail, niet gevalideerd). Geen wijziging aan tracking, privacytekst of robots.txt.

**Controlegetal (PostHog, 1 t/m 25 december, Amsterdamse dagen):** 102 sessies, 54 betrokken, 30 organisch, 14 organisch betrokken.

## 2026-12-26 — GRO-02 Betrokken sessies gevalideerd

**Besluit eigenaar.** Het controlegetal voor 1 t/m 25 december (54 betrokken sessies van 102, waarvan 14 organisch) is akkoord. De dagquery uit `src/kpi/data.ts`, in PostHog uitgevoerd, gaf dezelfde uitkomst. GRO-02 (definitie v1) staat op gevalideerd en mag als cijfer in de Marketingstudio.

## 2026-12-26 — Bing: nooit gemelde pagina's alsnog melden, en belangrijke pagina's controleren

**Aanleiding.** Een groot deel van de sitemap staat niet in de index van Bing, /sticks was op 14 december geblokkeerd volgens Bing, en tot 6 december gingen IndexNow-meldingen verloren.

- **IndexNow** houdt een lijst bij van gemelde pagina's (artifact `indexnow-gemeld`, 90 dagen). Elke run meldt naast de gewijzigde pagina's ook sitemappagina's die niet op de lijst staan. Na een mislukte melding blijft de lijst gelijk, dus de volgende run probeert opnieuw. Zonder lijst gaat de hele sitemap eenmaal mee.
- **Bing-rapport** toont voor acht belangrijke pagina's of ze nu indexeerbaar zijn (status en noindex) en wanneer Bing ze crawlde. Een blokkade maakt de run rood. De API zegt niet of een pagina geïndexeerd is; dat blijft een controle in URL Inspection.
- **Niet gewijzigd:** de publicatieworkflow, `netlify.toml`, de deployfrequentie en de site zelf.

## 2026-12-26 — Indexatie meten, storingen melden en "klaar" pas na een resultaatcheck

**Besluit (eigenaar, 2026-12-26).** Aanleiding: we controleerden of het melden aan Bing gebouwd was, niet of het resultaat opleverde.

- **Indexatiecontrole** (`indexatie.yml`, wekelijks): Google per sitemappagina via de URL Inspection API, Bing als aantal via GetCrawlStats plus de acht belangrijkste pagina's. Alarm onder 80% van de sitemap of bij een belangrijke pagina die ontbreekt of geblokkeerd is. Het issue bevat alleen aantallen en openbare adressen.
- **Storingsmelder** (`storingen.yml`, twee keer per dag): de laatste run op main van elke workflow; PR-controles tellen niet mee. Ook een door GitHub uitgezette planning wordt gemeld.
- **Werkregel** in `CLAUDE.md`: klaar is pas klaar na een resultaatcheck 1 tot 2 weken na livegang.

## 2026-12-26 — /vergelijk lichter, parameterlinks op nofollow

**Aanleiding.** Onderzoek naar de Bing-melding "HTML size is too long" (26-12). `/vergelijk` was 660 KB, waarvan het grootste deel 2.430 keuzeopties: alle sticks, drie keer. De sitemappagina's linkten naar 575 adressen `/vergelijk?a=…`, die per verzoek worden opgebouwd.

**Besluit (eigenaar).** Verkleinen zonder functie te verliezen.

- De drie lijsten bevatten in de HTML alleen de met de hand nagekeken sticks en de gekozen sticks. De browser voegt de feedsticks toe uit `/data/vergelijk-sticks.json` (statisch, `noindex`). Zonder JavaScript, of als laden mislukt, vraagt de link "Toon alle sticks in de lijsten" (`?alle=1`) de volledige lijsten van de server.
- Interne links naar `/vergelijk?…` op stickpagina's, in het stickadvies en op `/vergelijk` krijgen `rel="nofollow"`. De adressen zelf en hun canonical (`/vergelijk`) blijven gelijk.
- **Bewust niet:** geen `Disallow` in robots.txt. Een geblokkeerd adres kan niet meer worden gelezen, ook niet de canonical, en we kunnen niet aantonen dat er niets verloren gaat. Opnieuw bekijken als bots de parameteradressen na een paar weken nog veel opvragen.

**Resultaatcheck.** Twee weken na livegang in het Netlify-logboek: het aantal verzoeken van Bingbot en Googlebot op `/vergelijk?` (nulmeting ongeveer 18 per dag) en de responstijd van `/vergelijk`. Verwacht: beide lager.

## 2026-12-26 — Productkaarten: opmaak als eigen klassen, iconen in CSS

**Aanleiding.** Bing meldde "HTML size is too long" voor /sticks (1,4 MB). Een groot deel was opmaak: elke kaart herhaalde dezelfde lange klassenreeksen en iconen, en alles staat er door de React-gegevens twee keer in.

- De kaartopmaak staat als klassen `pc-*` in `src/app/cards.css` (dezelfde regels, één keer geschreven). Geldt voor stick- en schoenkaarten.
- De vinkjes, uitroeptekens en pijlen op de kaarten zijn CSS-maskers in plaats van SVG-elementen. Beeld is gelijk; inhoud, links, structured data en tracking zijn niet gewijzigd.
- `npm run perf:budget` heeft een extra grens: geen pagina boven 1.200 KB ongecomprimeerde HTML.

**Verwacht resultaat.** /sticks ongeveer 830 KB en de Bing-melding kleiner of weg. Controle 1 tot 2 weken na livegang in Bing Webmaster Tools → URL Inspection → /sticks. Bing noemt zelf rond 125 KB als grens; dat halen we niet zonder producten van de pagina te halen, dus de melding kan blijven staan.

## 2026-12-26 — Linkpagina's pas ophalen bij aanwijzen

**Aanleiding.** next/link haalde van elke link die in beeld kwam de doelpagina alvast op. Wie over `/sticks` scrolde, deed 145 extra verzoeken (ongeveer 1 MB), tegen 80 KB voor de pagina zelf. Netlify rekent per verzoek en per GB.

**Besluit (eigenaar beoordeelt de PR).** Interne links gebruiken `@/components/ui/Link` (geen ophalen in beeld, door ESLint afgedwongen). `PrefetchOnIntent` haalt een pagina op als de muis of de toetsenbordfocus 100 ms op de link blijft. Op aanraakschermen halen we niets vooraf op: een veeg begint ook op een link, en bij een tik liep het ophalen naast de navigatie (vier verzoeken in plaats van één). Nadeel: op een traag mobiel netwerk opent een eerste tik ongeveer 1 seconde later dan voorheen. Adressen met een query (filters, vergelijken, zoeken, interesse) worden nooit vooraf opgehaald. De HTML, links, structured data en eigen events zijn gelijk.

**Resultaatcheck.** 1 tot 2 weken na livegang in Netlify → Logs & metrics: verzoeken met inhoudstype `text/x-component` per dag en bandbreedte. Verwacht: duidelijk lager.

## 2026-12-27 — Facebook en Pinterest in footer en sameAs

**Aanleiding.** De GEO-check liet zien dat de Organization-JSON-LD alleen Instagram noemt. De eigenaar gaf de adressen van de Facebookpagina en het Pinterest-profiel door.

**Besluit (eigenaar beoordeelt de PR).** De footer krijgt de links "Volg ons op Facebook" en "Volg ons op Pinterest" en `sameAs` noemt dezelfde adressen, zodat de structured data alleen beschrijft wat zichtbaar is. Er komt geen script of pixel van deze platforms op de site, dus de privacytekst verandert niet.

**Resultaatcheck.** Na livegang: op de homepage staan de links in de footer en in de JSON-LD staan drie adressen onder `sameAs`. De adressen staan in `src/content/social.ts`; verandert een gebruikersnaam, dan moet dat bestand mee.

## 2026-12-29: GEO-rapportage in de Marketingstudio

- Opdracht van de eigenaar. Het tabblad SEO krijgt bovenaan een GEO-deel met de generatieve AI-cijfers uit Search Console (`scope: "generativeAi"`), en het analysepakket voor de managementreview krijgt een deel `geo`. Zie `docs/marketing/geo.md`.
- Geen nieuwe infrastructuur: de dagcijfers lezen elke run de hele historie opnieuw en sturen die versleuteld mee.
- De lekcontrole van het analysepakket laat lange paginapaden van de eigen site door (kleine letters met `/` en `-`), zodat productpagina's het pakket niet blokkeren.
- Niet in het KPI-register: GEO heeft geen targets of vrijgave per KPI.

## 2026-12-29 — Social Performance Intelligence, stap 1 (herstellen)

- Akkoord eigenaar op vier stappen (Herstellen, Meten, Tonen, Leren), elk pas na validatie en vrijgave van de vorige. Voorwaarden onder meer: geen niet-openbare socialcijfers onversleuteld in de openbare repo, geen extra kosten, niets mergen of deployen zonder akkoord.
- Het Conversie-rapport telt een bezoek als social bij `utm_medium=social`, en bij `utm_medium=video` van YouTube. De links zelf zijn niet aangepast. Pinterest geldt in de kanaalindeling nu ook als social.
- Een bereik van 0 bij Facebook en TikTok is "niet gemeld". Zulke resultaten tellen niet mee in basislijnen en lessen, ook niet als ze eerder als gemeten zijn opgeslagen.
- Kijktijd en skip rate staan alleen in de Marketingstudio (privé), niet in het openbare Weekrapport-issue.
- Aanvulling vóór de merge (eigenaar 2026-12-29): routines schrijven geen nieuwe socialcijfers meer naar de openbare repo. `social-state.mjs` haalt ze uit elke wijziging, het Weekrapport en de voorstellen gaan langs `marketing:research -- openbaar`, en lessen noemen geen percentages meer. De eerder opgeslagen cijfers verhuizen in stap 2.
- De weekreeks van de noordstergrafiek komt uit het Conversie-rapport, met dezelfde social-regel als de rest van het rapport.

## 2026-12-29: homepagevideo in de hero

- Opdracht van de eigenaar: de twee wisselende hero-foto's vervangen door een goedgekeurde stille montage van 15,9 seconden (`public/video/`, 640 px voor desktop, 480 px voor mobiel, niet bewerkt). Dit vervangt het besluit van 2026-10-19 over de fotowissel.
- De foto blijft de eerste weergave en de fallback. De video wordt pas opgevraagd na het laden van de pagina en als het beeld minstens half zichtbaar is; niet bij minder beweging, databesparing of 2g/3g. De montage herhaalt zich (eigenaar 2026-12-29, was: één keer afspelen), pauze buiten beeld en op een inactief tabblad, pauzeknop buiten de herolink.
- Het beeld is nu vierkant (was 4:5), zodat de montage niet wordt afgesneden.
- Geen VideoObject-markup: de video is decoratie. Geen nieuwe events.
- De tweede foto (`hero-speelster-slag.jpg`) is verwijderd.
