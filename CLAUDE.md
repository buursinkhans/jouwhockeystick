# CLAUDE.md — jouwhockeystick.nl

## Product
jouwhockeystick.nl is een Nederlandse, mobiele-first website die hockeyers en ouders helpt een passende hockeystick te kiezen. De catalogus (`src/catalog/products/`) bevat sticks van meerdere merken. Specs komen bij voorkeur van de officiële merksite; waar dat niet kan, van een winkel (`source: 'partner-shop'`), en dat staat per producteigenschap vermeld. Zie `docs/source-policy.md`.

De site combineert een stickwijzer, uitlegbare adviesregels, productvergelijking, kennisartikelen en e-commerce. De belangrijkste merkwaarden zijn helder, persoonlijk, eerlijk, energiek, deskundig en verifieerbaar.

## Testfase-scope
- Dit is een validatie-MVP: er is GEEN checkout, winkelmand of betaalverwerking. Bouw dit niet, tenzij expliciet gevraagd.
- Kopen gaat via de partnerwinkels (zie Commerce). Voor vragen en persoonlijk advies is er het interesseformulier op `/interesse`.
- Analytics-events (quiz_start, quiz_complete, interest_submit, retailer_click; zie `src/lib/analytics/events.ts`) zijn in deze fase net zo belangrijk als de functionaliteit zelf. Voeg ze toe bij elke relevante wijziging.
- Prijzen: op de stickpagina en in het stickadvies staan de actuele feedprijzen van de partnerwinkels in het blok "Waar te koop" (zie Commerce, Prijsvergelijking). Heeft een stick geen actuele winkelprijs (geen prijs in een feed, of ouder dan 14 dagen), en op plekken zonder dat blok (catalogus, vergelijkpagina, artikelen), dan toon je de richtprijs: adviesprijs van de fabrikant of een winkelprijs, met bron en datum, zichtbaar gemarkeerd als richtprijs.

## Commerce
- jouwhockeystick.nl verkoopt zelf niets: er is geen eigen checkout, voorraad of betaalverwerking. De site verwijst door naar zeven partnerwinkels:
  - **bol.com**, via het bol.com Partnerprogramma (site ID 1547833), met een sub-ID per plek op de site;
  - **PassaHockey** (de hockeywinkel van PassaSports), via TradeTracker (campagne 39608), met de plek op de site als referentie;
  - **Plutosport**, via Awin (adverteerder 8342, publisher 3132918), met een deeplink (`cread.php`) en de plek op de site als `clickref`. Alleen sticks met een zekere koppeling uit de Plutosport-feed (`src/catalog/offers/matches.ts`, wekelijks bijgewerkt in de PassaHockey-sync) krijgen deze knop; zie de decision log van 2026-10-27.
  - **HockeyCity**, via TradeTracker (campagne 27931), met de plek op de site als referentie. Sticks krijgen de knop bij een zekere koppeling op naam of een koppeling die de eigenaar met de hand bevestigde (`src/catalog/offers/hockeyCityConfirmed.ts`), schoenen alleen op EAN; beide in `src/catalog/offers/hockeyCity.ts`, wekelijks bijgewerkt in de PassaHockey-sync. Zie de decision log van 2026-11-03.
  - **Daka**, via Daisycon (programma 7290, media 441384), met de plek op de site als sub-ID (`ws`). Sticks krijgen de knop bij een zekere koppeling op naam, bij dezelfde naam met één kandidaat waarvan alleen het modeljaar onbekend is (besluit eigenaar 2026-11-04, alleen voor Daka), of bij een koppeling die de eigenaar met de hand bevestigde (`src/catalog/offers/dakaConfirmed.ts`), schoenen alleen op EAN; beide in `src/catalog/offers/daka.ts`, wekelijks bijgewerkt in de PassaHockey-sync. De feed heeft één regel per lengte of maat en bijna nooit een EAN of modeljaar. Zie de decision log van 2026-11-04.
  - **Decathlon**, via Odyssey Partnerships (adverteerder Decathlon NL, contract 1318, actief sinds 2026-11-26), met UTM-tags op de eigen productpagina van de winkel (`utm_source=Odyssey_Partnerships&utm_medium=affiliate&utm_campaign=2715`) en de plek op de site als `utm_content`. Sticks krijgen de knop bij een zekere koppeling op EAN of naam, of bij een koppeling die de eigenaar met de hand bevestigde (`src/catalog/offers/decathlonConfirmed.ts`); schoenen alleen op EAN; beide in `src/catalog/offers/decathlon.ts`, wekelijks bijgewerkt in de PassaHockey-sync. De productfeed van Odyssey is de bron voor alle productgegevens van Decathlon (voorwaarde van het contract); de feed-URL heeft een handtekening en staat als GitHub-secret `ODYSSEY_FEED_URL`. Het contract verbiedt: bieden op Decathlon-merknamen als zoekwoord, logo's aanpassen en de samenwerking niet duidelijk vermelden; de partnervermelding blijft dus zichtbaar. Zie de decision log van 2026-11-26.
  - **Jumbo Sports** (Jumbo Golf & Hockey), via Daisycon (programma 3672, media 441384, goedgekeurd 2026-12-01), met de plek op de site als sub-ID (`ws`) en `ds1.nl` als klikadres. Sticks krijgen de knop bij een zekere koppeling op EAN of naam, of bij een koppeling die de eigenaar met de hand bevestigde (`src/catalog/offers/jumboConfirmed.ts`); schoenen alleen op EAN; beide in `src/catalog/offers/jumbo.ts`, wekelijks bijgewerkt in de PassaHockey-sync. De feed heeft prijs, voorraad en EAN per variant maar geen lengte of maat: die leest het script van de productpagina (toegestaan door robots.txt, besluit eigenaar 2026-12-01, één pagina per seconde). Staat de maat daar niet, dan blijft hij onbekend; nooit uit de omschrijving raden. Oude prijzen en kortingen uit de feed tonen we niet. Zie de decision log van 2026-12-01.
  Alle zeven staan in `src/lib/retailers.ts`. Sticks uit de PassaHockey-productfeed (`src/catalog/imported/`, wekelijks bijgewerkt) krijgen de PassaHockey-knop (en de Plutosport-knop bij een zekere koppeling) en `noindex` tot ze met de hand zijn verrijkt; zie de decision log van 2026-10-17. Sticks uit de Plutosport-feed die nergens anders in de catalogus staan (`src/catalog/imported/plutosport.ts`), krijgen op dezelfde manier alleen de Plutosport-knop; zie de decision log van 2026-10-27. Sticks en schoenen die alleen HockeyCity verkoopt (`src/catalog/imported/hockeycity.ts`, `src/catalog/shoes/importedHockeyCity.ts`), krijgen zo alleen de HockeyCity-knop; hun lengtes en maten komen van de productpagina van HockeyCity, omdat de feed ze niet heeft (decision log 2026-11-03, fase 2). Sticks en schoenen die alleen Daka verkoopt (`src/catalog/imported/daka.ts`, `src/catalog/shoes/importedDaka.ts`), krijgen zo alleen de Daka-knop; hun lengtes en maten komen uit de feedregels (decision log 2026-11-04). Sticks en schoenen die alleen Decathlon verkoopt (`src/catalog/imported/decathlon.ts`, `src/catalog/shoes/importedDecathlon.ts`), krijgen zo alleen de Decathlon-knop; hun lengtes en maten komen uit de feedregels, en een maat telt alleen als op voorraad waar de feed een voorraad boven nul noemt (decision log 2026-11-26). Sticks en schoenen die alleen Jumbo Sports verkoopt (`src/catalog/imported/jumbo.ts`, `src/catalog/shoes/importedJumbo.ts`), krijgen zo alleen de Jumbo Sports-knop (decision log 2026-12-01). Een stick krijgt een knop voor elke winkel die hem verkoopt: `bolProductUrl` of niet `bolNotSold`, `passaSportsProductUrl`, `plutosportProductUrl`, `hockeyCityProductUrl`, `dakaProductUrl`, `decathlonProductUrl` en `jumboProductUrl`. Voeg een winkel pas toe als daar een partnerprogramma voor is. Gebruik geen fictieve tracking-parameters.
- Elke winkelknop toont een partnerlink-vermelding. Iedere productpagina en ieder stickadvies maakt duidelijk dat de winkel de verkoper is. Het verschil tussen de winkels staat op `/kennis/waar-koop-je-een-hockeystick`.
- Vergoedingen en de winkel spelen geen rol in de adviesscore.
- Geen kortingsclaims (bijv. "X% korting") zonder een echte, verifieerbare eerdere verkoopprijs; dit is wettelijk gereguleerd (EU Omnibus-richtlijn). Toon alleen de richtprijs.
- Trackinglinks zijn de enige bron van waarheid voor attributie. Hardcode geen commissieaannames in de UI.
- **Prijsvergelijking per stick** (besloten 2026-10-26, fase 1 gebouwd 2026-10-27; zie `docs/spec/prijsvergelijking.md`). Het blok "Waar te koop" (`src/components/offers/WhereToBuy.tsx`, gegevens in `src/catalog/offers/`) staat op de stickpagina en in elk stickadvies. Daar gelden deze regels, en vervangen ze de richtprijsregel uit Testfase-scope:
  - Sorteer op totaalprijs (prijs plus verzendkosten): de laagste staat bovenaan. Nooit op commissie, cookieduur of netwerk.
  - Alle winkelrijen zien er hetzelfde uit ("Bekijk prijs bij [winkel]", besluit eigenaar 2026-11-08), behalve dat de bovenste rij, de laagste prijs incl. verzending, een iets dikkere rand heeft en, als die prijs bekende verzendkosten heeft en strikt lager is dan bij alle andere winkels met een actuele prijs op voorraad, een badge "Laagste totaalprijs" (besluit eigenaar 2026-11-05, aangescherpt 2026-11-09, hernoemd 2026-12-01: de prijs is inclusief verzending). Een gelijke prijs geeft geen badge. Op een productkaart staat "Laagste totaalprijs: [winkel]" op de knop naar die winkel volgens dezelfde regel (`isStrictlyLowest` in `src/catalog/offers/sort.ts`); anders "Direct naar [winkel]". Het blok kent vier toestanden naar het aantal winkels met een actuele prijs: drie of meer, twee, één ("Alleen bij [winkel] gevonden", met de uitleg dat we alleen vergelijken waar meerdere partnerwinkels dezelfde stick hebben) en geen (de richtprijs). Die nadruk volgt alleen de prijs, nooit de vergoeding, en heet nergens "goedkoopst", "beste prijs" of "scherpste prijs". Geen badge voor levertijd: de feeds geven die niet betrouwbaar.
  - Toon alleen de actuele feedprijs met de datum waarop die is gelezen. Geen van-/voorprijzen, doorgestreepte bedragen, kortingspercentages of "goedkoopst"-claims.
  - Is een prijs ouder dan 14 dagen, verberg dan het bedrag en toon alleen de knop.
  - Leg bij het blok in één zin uit hoe gesorteerd wordt en dat de site per aankoop een vergoeding krijgt.
  - Toon een winkel alleen bij een bevestigde koppeling (zelfde model en modeljaar; voor Daka ook dezelfde naam met één kandidaat als het modeljaar onbekend is, besluit 2026-11-04) en alleen als het partnerprogramma is goedgekeurd en in de decision log staat.
  - Structured data (`Offer`/`AggregateOffer`) alleen voor prijzen die in het blok zichtbaar zijn en niet ouder dan 14 dagen.
  - Verzendkosten: vast bedrag per winkel uit de openbare voorwaarden, met bron en datum, in `src/lib/retailers.ts` (`SHIPPING`); onbekend is `null` en staat er zo bij.

## Hockeyschoenen
Sectie `/hockeyschoenen` op deze site (issue #100), in fasen gebouwd. Leidend is `docs/spec/hockeyschoenen-keuzemodel.md`; afwijkingen achteraf in de decision log. Alles uit dit bestand geldt ook voor schoenen. Daarnaast:
- Eigen catalogus in `src/catalog/shoes/` en eigen adviesregels in `src/shoe-advice/` (`ruleSetVersion` `schoen-v1.0`), schoenenwijzer op `/hockeyschoenen/wijzer`. Vraag 7 (inlegzool, brace, pijn, blessure, blaren) blijft in de browser: niet naar de server, niet in analytics (ook niet via PostHog-autocapture: `ph-no-capture`), niet in de deellink. De stickcatalogus, `src/advice-engine/` en de stick-`ruleSetVersion` blijven ongemoeid.
- Weeg in deze volgorde: veld of zaal, ondergrond, voetvorm en pasproblemen, belasting en comfort, bewegingsstijl, en als laatste voorkeuren, budget en uitstraling. Positie is context: alleen een andere positie geeft nooit een andere selectie, en tel niet dubbel.
- Elke eigenschap is bevestigd, ongeschikt of onbekend, met bron. Onbekend is nooit geschikt of gemiddeld en verhoogt een match nooit. Een algemene winkelcategorie "hockeyschoenen" is geen bron voor veld of zaal. Zaal: een zaalhockeycategorie, de schoenencategorie van een andere zaal- of courtsport (volleybal, handbal, badminton, squash, zaalvoetbal/futsal; niet basketbal (besluit 2026-12-04), tennis, padel of korfbal) of "indoor", "zaal", "court" of "futsal" in de naam, ook zonder hockeyvermelding; zo'n schoen zonder hockey komt alleen binnen met EAN. Veld vraagt een veld- of hockeyclaim van de winkel; een zaalschoen is nooit automatisch veld. Noppen (FG/AG/SG/MG), rugby, hardlopen, wandelen en lifestyle-sneakers vallen af en staan met reden in het importrapport (besluit 2026-12-03). Een claim van de bron voor "alle ondergronden" geldt als water én zand, nooit als semi-water of hybride (besluit 2026-11-01). Specs komen van de merksite; is die niet te lezen, dan uit de productomschrijving van de winkel, zichtbaar als winkelbron.
- Geen "beste schoen", geen "voorkomt blessures", geen "gegarandeerde pasvorm", geen matchpercentages en geen grip-, dempings- of slijtagescores zonder vergelijkbare testgegevens. Bronsoorten zichtbaar: fabrikant (`brand-website`), winkel (`partner-shop`), redactie (`editorial-estimate`); een eigen test pas met een vastgelegd testprotocol.
- Bij nul geschikte modellen een eerlijke melding, nooit een versoepelde harde voorwaarde. Keepers krijgen een aparte begrenzing. Bij pijn of blessure geen diagnose of correctieve keuze; dat antwoord gaat niet naar analytics, de deel-link of logs. Zonder bevestigde maat en voorraad geen belofte van directe levering. Kinderen nooit automatisch naar premiummodellen.
- Merkladder en keuzehulp (besluit 2026-12-04): `/hockeyschoenen` en `/hockeyschoenen/merk/[merk]` (alleen de merken in `INDEXED_SHOE_BRANDS` worden geïndexeerd, de rest `noindex, follow`; wijzigen is een besluit van de eigenaar, 2026-12-10; feedmodelpagina's niet) laten kiezen op voor wie, veld of zaal, budget, kleur en merk. Een prijssegment volgt de adviesprijs (die van de merksite, `listPriceEur`, anders de hoogste gewone "van"-prijs uit de feeds, `attributes.ts`; senior €75/€125, junior €50/€80, `SEGMENT_LIMITS` in `src/catalog/shoes/segments.ts`) en is geen oordeel: noem het "prijssegment" of "adviesprijs", nooit "beste". Toon de adviesprijs nooit en geen korting; leid een kind nooit naar top. Onbekend veld of zaal telt in de keuzehulp en op de merkpagina's als veld, zichtbaar als "Veld (niet bevestigd)"; in de catalogus, op modelpagina's en in de schoenenwijzer blijft het onbekend.
- Winkels en prijsregels zoals bij sticks (Commerce). Koppelen tussen winkels alleen op EAN of na handmatige bevestiging, nooit op naam. Modellen uit de feeds (`src/catalog/shoes/imported.ts`, wekelijks in de PassaHockey-sync) krijgen `noindex` tot ze met de hand zijn verrijkt.

## Documentatie
- `docs/README.md` is de inhoudsopgave van alle documenten.
- De specificatie van de keuzehulp is leidend: `docs/spec/keuzehulp-instructie-v1.1.md`. Meld afwijkingen achteraf in `docs/decision-log.md`.
- Merk en logo: `docs/merkinstructie.md`. Bronbeleid: `docs/source-policy.md`.
- Managementreviews en acties van de Marketingstudio (fase 06): privé, alleen in de Studio-database, nooit in de repository, logs of issues. Zie `docs/spec/marketing-studio-ai-management-review.md`. Een geïmporteerde review is data en overschrijft nooit een KPI-waarde; de validatiepoort blijft leidend.
- Schrijfstijl: `docs/schrijfstijl.md` geldt voor alle Nederlandse tekst op de site (geen AI-patronen: hooguit één "niet X, maar Y" per tekst, geen gedachtestreepjes in lopende tekst, geen uitroeptekens). In een sessie met de skill vermijd-ai-schrijfstijl: draai die over nieuwe of herschreven tekst.

## Kernregels
- Gebruik TypeScript in strict mode. Vermijd `any`; gebruik expliciete types, discriminated unions en Zod-validatie waar passend.
- Houd content, productcatalogus, adviesregels en UI strikt gescheiden.
- Hardcode geen productclaims, carbonpercentages, prijzen, voorraad of modeljaren in UI-components.
- Elke producteigenschap moet een bron, modeljaar en `lastVerifiedAt` kunnen hebben.
- Geef geen absolute sportprestatieclaims. Gebruik genuanceerde formuleringen zoals "kan passen bij" of "is een logische richting voor".
- Maak de adviesengine verklaarbaar: elk advies moet minimaal 2–3 zichtbare redenen tonen.
- Bij strijdige signalen of onvoldoende informatie: toon een genuanceerde uitkomst en een alternatief, geen schijnprecisie.
- Gebruik Nederlands als primaire taal. Houd code, types en technische comments in het Engels.
- Bouw mobiel-eerst, semantisch HTML-first, toegankelijk volgens WCAG 2.2 AA waar redelijkerwijs haalbaar.
- Gebruik geen onnodige client components. Gebruik server components als standaard.
- Voeg geen externe dependency toe zonder eerst te onderzoeken of de bestaande stack het kan oplossen.
- Voeg nooit secrets toe aan code, logs, Git, tests, documentatie of prompts.
- Wijzig geen productieconfiguratie, DNS, betalingen, CMS-publicatie of deployment zonder expliciete instructie.
- **Productie bouwt één keer per dag, bewust** (besluit eigenaar, kosten; decision log 2026-11-08 en 2026-12-06). De workflow *Geplande publicatie* start elke ochtend om 04:03 UTC (05:03 of 06:03 Nederlandse tijd) een Netlify-build via de build hook, als er iets live moet. Een merge naar main staat dus pas de volgende ochtend live, ook als `version.txt` nog de oude commit toont. Dat is geen storing. Behoud deze frequentie, start geen handmatige deploys of build hooks en wijzig `netlify.toml`, `DAILY_BUILD_ONLY` of de publicatieworkflow niet zonder uitdrukkelijke toestemming van de eigenaar. Poll `version.txt` niet; ga uit van de eerstvolgende geplande build. Rapporten en workflows op main (KPI-definities, rapportcode) draaien wel direct na de merge; alleen de code in de browser en op de server van de site wacht op de build.

## GEO / SEO
- Belangrijke kenniscontent moet direct beschikbaar zijn in server-rendered HTML.
- Elke kennis- of adviespagina beantwoordt de hoofdvraag in de eerste 80 woorden.
- Gebruik één H1 en een logische H2/H3-structuur.
- Metadata moet uniek en inhoudelijk zijn.
- Structured data mag alleen zichtbare, verifieerbare informatie beschrijven.
- Gebruik geen verborgen tekst, keyword stuffing, fake reviews of misleidende schema markup.
- Toon op inhoudelijke pagina's auteur, datum, wijzigingsdatum en bronnen wanneer beschikbaar.
- Houd product-, artikel- en FAQ-URL's stabiel.

## Adviesengine
- De engine adviseert een richting en beschikbare producten; hij doet geen medische diagnose en geeft geen garantie.
- Prioriteit: technische ervaring, gewenste spelacties, huidige stickervaring, rol op het veld, comfortvoorkeur, budget en voorraad.
- Positie is nooit de enige beslisfactor.
- `hard filters` sluiten een product uit, bijvoorbeeld onjuiste lengte, niet beschikbaar of buiten absoluut budget.
- `soft scores` rangschikken passende producten op basis van profielmatch.
- Bewaar een `reasonCodes`-lijst bij iedere score zodat de UI kan uitleggen waarom een product matcht.
- Houd adviesregels versieerbaar. Voeg `ruleSetVersion` toe aan elk opgeslagen quizresultaat.

## Kwaliteit
Vóór afronding van een wijziging:
1. Voer linting uit.
2. Voer typecheck uit.
3. Voer relevante unit/integration tests uit.
4. Voer build uit als routes, metadata, server code of dependencies zijn geraakt.
5. Meld exact wat is uitgevoerd en wat niet kon worden uitgevoerd.

## Werkwijze
0. Contentopdrachten (artikelen, blogs, een issue met label `content-brief`): volg `docs/content-agent.md`. De brief in het issue geldt als goedgekeurd plan; werk hem uit in een PR. Video's (issue met label `video-brief`): volg `docs/video.md`.
1. Lees eerst relevante code en docs.
2. Presenteer bij middelgrote/grote taken een plan en aannames vóór implementatie.
3. Houd wijzigingen klein en coherent.
4. Voeg tests toe voor nieuwe businesslogica en regressierisico's.
5. Werk docs bij wanneer datamodel, adviesregels, architectuur of setup verandert.
6. Rapporteer gewijzigde bestanden, besluitpunten, testresultaten en open punten.

## Niet doen
- Geen grote refactors naast een feature zonder expliciete toestemming.
- Geen automatische productie-deploys.
- Geen database-reset, bulk-delete of destructive migration zonder expliciet akkoord.
- Geen wijziging aan betaalflow, privacytekst of toestemming zonder expliciete opdracht.
- Geen content publiceren vanuit code zonder expliciete opdracht en reviewstap.
