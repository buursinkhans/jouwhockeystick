# Decision log — adviesregels

Vastlegging van wijzigingen aan de adviesengine (hard filters, scoring, `ruleSetVersion`), conform `docs/source-policy.md` §7.

## 2026-09-22 — introductie `ruleSetVersion v1-2026-09-22`

**Wat:** Initiële adviesengine voor de MVP-skelet-bouw: hard filters (lengte, beschikbaarheid, absoluut budget, verificatiestatus) en soft scoring (ervaring, spelstijl/bow-profiel, comfort, budget-headroom, positie, upgrade-pad, voorraad), met een `reasonCodes`-lijst per score en `isUncertain`-markering bij te weinig of tegenstrijdige signalen.

**Reden:** Eerste implementatie van de stickwijzer; er was nog geen eerdere versie om tegen te vergelijken.

**Belangrijke keuze:** Het gewicht van positie is gemaximeerd op ten hoogste 15% van de maximale score, zodat positie nooit de enige beslisfactor kan zijn (CLAUDE.md — Adviesengine).

**Betrokken bestanden:** `src/advice-engine/*`.

## 2026-09-26 — `ruleSetVersion v2-2026-09-26`: echte productdata + bol.com

**Wat:**
1. De volledige productcatalogus is vervangen door 8 producten (Grays, Brabo, JDH, Princess) met specs die rechtstreeks van de officiële merksites zijn gehaald (`dataStatus: 'verified'`, `source: 'brand-website'`, echte `sourceUrl`). De eerdere fictieve MVP-testdata is verwijderd.
2. `bowProfile` en `carbonPercentage` zijn optioneel gemaakt op `Product`, omdat niet elk merk deze publiceert (bijv. Grays vermeldt geen carbonpercentage) — nooit geschat waar de brand niets zegt. Nieuw optioneel veld `weightGrams` toegevoegd.
3. De scoringlogica (`PLAYSTYLE_MATCH`) en cautions (carbon-gerelateerd) slaan de betreffende check over wanneer de spec ontbreekt, i.p.v. te gokken of te crashen.
4. Het commerciële model is overgestapt van een fictieve "partnerwinkel" naar bol.com als affiliate-bestemming (bevestigd: bol.com verkoopt daadwerkelijk sticks van alle 5 merken via marketplace-verkopers). Er is nog geen bol.com Partnerprogramma-account, dus de links zijn vooralsnog generieke zoeklinks (`src/lib/bolcom.ts`), geen echte affiliate-tracking.
5. **adidas** is tijdelijk uit de catalogus gehaald: adidas.nl blokkeert geautomatiseerde toegang (bot-bescherming), waardoor specs en prijs niet te verifiëren waren. Geen specs verzonnen om dit gat te vullen.

**Reden:** Expliciete opdracht om herleidbaarheid naar concurrenten te voorkomen, specs zo volledig en écht mogelijk te maken (bron: de merken zelf), en over te stappen op bol.com als verkoopkanaal i.p.v. een fictieve winkel.

**Belangrijke keuze:** Er is bewust géén "10% korting t.o.v. adviesprijs"-claim toegevoegd — alleen de adviesprijs zelf, om een ongefundeerde kortingsclaim (EU Omnibus-richtlijn) te voorkomen.

**Betrokken bestanden:** `src/catalog/types.ts`, `src/catalog/products/*.ts`, `src/catalog/index.ts`, `src/advice-engine/scoring.ts`, `src/advice-engine/cautions.ts`, `src/lib/bolcom.ts`.

## 2026-09-26 — bugfix: onterechte "lengte en budget spraken elkaar tegen"-melding

**Wat:** `applyHardFilters` gaf alleen een lege productlijst terug zonder reden; de UI toonde daarom altijd dezelfde (verzonnen) verklaring "lengte en budget spraken elkaar mogelijk tegen", ook als in werkelijkheid maar één filter (vaak alleen budget, of alleen lengte) alles uitsloot. `applyHardFilters` rapporteert nu welke stap (`verification | length | availability | budget`) de kandidatenlijst als eerste leegmaakte, en `QuizResult` toont een melding die bij die specifieke oorzaak past. Geen wijziging aan de filterregels zelf — alleen aan de diagnose/melding, dus geen `ruleSetVersion`-ophoging.

**Onderliggende oorzaak destijds:** de nieuwe, echte catalogus (zie hierboven) bevat alleen volwassen sticks vanaf 36,5" en vanaf €130 — een gebruiker met een kortere lichaamslengte of een bescheiden budget kreeg daardoor voorheen ten onrechte de melding dat lengte én budget tegenstrijdig waren, terwijl het gewoon een catalogus-dekkingsgat is (geen juniorsticks/instapmodellen onder €130 meer in de catalogus).

**Tevens gefixt:** bol.com-zoeklink bevat nu altijd het woord "hockeystick" naast de modelnaam (een kale modelnaam als "JDH X93 Pro Bow" kon op bol.com matchen met ongerelateerde producten, bijv. koptelefoons).

**Betrokken bestanden:** `src/advice-engine/hardFilters.ts`, `src/advice-engine/types.ts`, `src/advice-engine/engine.ts`, `src/components/stickwijzer/QuizResult.tsx`, `src/lib/bolcom.ts`.

## 2026-09-26 — juniorsticks toegevoegd (5 nieuwe producten)

**Wat:** 5 echte juniorsticks toegevoegd, rechtstreeks gesourced van de officiële merksites: Grays Aura GT Junior (€30, lengtes 26"–35"), JDH Junior Mid Bow (€85, composiet zonder carbon), Brabo G-Force Elite X One LB JR (€119,99, 40% carbon), Princess Competition JR 3K 10 STAR (€99,99, 30% carbon) en Princess Premium JR 4K 10 STAR (€129,99, 40% carbon). Een zesde gevonden Brabo-juniormodel (Traditional Carbon 80 JR) is bewust niet toegevoegd omdat de merksite meldde dat deze momenteel niet leverbaar is.

**Reden:** De catalogus bevatte tot nu toe alleen volwassen sticks (36,5"+, vanaf €130), wat direct de oorzaak was van de eerdere bugfix hierboven (onterecht "geen match"-scherm bij kortere lengtes/lagere budgetten). Met deze toevoeging dekt de catalogus nu 26"–38,5" en €30–€350.

**Betrokken bestanden:** `src/catalog/products/grays-aura-gt-junior.ts`, `jdh-junior-mid-bow.ts`, `brabo-gforce-elite-x-one-lb-jr.ts`, `princess-competition-jr-3k-10-star.ts`, `princess-premium-jr-4k-10-star.ts`, `src/catalog/index.ts`.

## 2026-09-27 — `ruleSetVersion v3-2026-09-27`: scoring-bias tegen Grays gecorrigeerd + Grays uitgebreid

**Wat:**
1. **Scoring-fix:** `scoreComfort` gaf voorheen 0 punten wanneer `carbonPercentage` ontbreekt (bijv. bij Grays, die geen carbonpercentage publiceert). Dat behandelde "onbekend" feitelijk hetzelfde als "bevestigd geen match", wat merken met onvolledige specs structureel benadeelde in de ranking — een gat in gepubliceerde data werd zo een verkapt kwaliteitsoordeel. Onbekend carbonpercentage krijgt nu dezelfde neutrale score als "geen voorkeur" (helft van `comfortMatch`), maar claimt nooit de `COMFORT_MATCH`-reasonCode (die blijft alleen verschijnen bij een daadwerkelijk geverifieerde match).
2. **Grays uitgebreid met 3 topmodellen** (JB 12+, PB 11+, DB 10+ — allemaal met echte specs/foto's van grays-hockey.eu), waarmee Grays van 3 naar 6 producten gaat — nu het merk met de meeste producten in de catalogus.
3. **Onderzoek bevestigde:** Grays sponsort via "Team Grays" meerdere Nederlandse internationals, waaronder olympisch kampioenen (Parijs 2024) — zie de nieuwe `/merken`-pagina hieronder.

**Reden:** Gebruiker merkte terecht op dat Grays zelden in adviezen verscheen, ondanks brede naamsbekendheid bij (top)spelers. Onderzoek wees twee oorzaken aan: te weinig Grays-producten in de catalogus, en een scoring-bug die Grays structureel benadeelde omdat het merk geen carbonpercentage publiceert.

**Betrokken bestanden:** `src/advice-engine/scoring.ts`, `src/advice-engine/ruleSetVersion.ts`, `src/catalog/products/grays-jb12-plus-composite.ts`, `grays-pb11-plus-composite.ts`, `grays-db10-plus-composite.ts`, `src/catalog/index.ts`.

## 2026-09-27 — echte productfoto's, merkenpagina en kleinere fixes

**Wat:**
- Alle 16 producten tonen nu de echte productfoto van de officiële merkpagina (`imageUrl`/`imageSourceUrl` op `Product`), met de bestaande SVG-illustratie als fallback wanneer die ontbreekt. Bewust géén bol.com-foto's (geen bevestigd Partnerprogramma, en marketplace-voorraad bleek eerder al te fluctueren) en geen Next/Image-optimalisatie (voorkomt het beheren van remote-patterns voor meerdere externe hostnamen).
- Nieuwe pagina `/merken`: per merk (Grays, Brabo, JDH, Princess, adidas) officieel logo, korte kenmerken en — alleen waar op een officiële bron te bevestigen — Nederlandse hockeyinternationals die het merk sponsoren, inclusief twee echte, woordelijk overgenomen citaten van Brabo-atletenpagina's (Thierry Brinkman, Pien Sanders) en één van een Nederlands international-keeper over Grays. Geen enkel citaat is verzonnen; waar geen citaat gevonden kon worden, is dat expliciet zo vermeld i.p.v. iets te verzinnen.
- Knoptekst "Bekijk op bol.com" overal aangepast naar "Bekijk en koop op bol.com".

**Betrokken bestanden:** `src/catalog/types.ts`, `src/components/catalog/ProductImage.tsx` (nieuw), `src/content/brands.ts` (nieuw), `src/app/merken/page.tsx` (nieuw), diverse productbestanden (`imageUrl`/`imageSourceUrl`).

## 2026-09-27 — adidas toegevoegd via bol.com als bron

**Wat:** 2 echte adidas-sticks toegevoegd — adidas Estro .4 (€179, mid-bow, 70% carbon, 650g) en adidas Estro .75 LE 26/27 (€229,95, carbon materiaal zonder vermeld percentage). Specs, prijs en voorraadstatus komen van bol.com-listings (`source: 'partner-shop'`), niet van adidas zelf — adidas.nl blokkeert nog altijd geautomatiseerde toegang. Een derde gevonden model (adidas X24 Compo 3, 30% carbon) is bewust niet toegevoegd: bol.com toonde deze als "niet leverbaar" zonder zichtbare prijs, en we verzinnen geen prijs voor een echt, met naam genoemd product.

**Belangrijk verschil met de andere merken:** bij Grays/Brabo/JDH/Princess is `priceIndicativeEur` de officiële adviesprijs van het merk zelf. Bij deze twee adidas-producten is het een momentopname van de actuele bol.com-verkoopprijs (expliciet zo gelabeld in `sourceLabel`) — dat is een ander soort getal, en de generieke `ProductNotice`-tekst is daarom aangepast van "Adviesprijs (fabrikant)" naar het neutralere "Richtprijs", zodat er geen onterechte fabrikantsclaim ontstaat voor deze twee producten.

**Reden:** Expliciete opdracht om adidas via bol.com te sourcen nu adidas.nl niet te raadplegen is. bol.com is voor dit project al de aangewezen verkooppartner, en `partner-shop` is een bestaand, toegestaan brontype in het schema (docs/source-policy.md §2) — dit is dus geen nieuwe categorie, alleen de eerste keer dat we hem voor specs gebruiken i.p.v. alleen voor prijs.

**Betrokken bestanden:** `src/catalog/products/adidas-estro-4.ts`, `adidas-estro-75-le.ts`, `src/catalog/index.ts`, `src/components/ui/ProductNotice.tsx`, `src/content/brands.ts`.

## 2026-10-01 — `ruleSetVersion v4-2026-10-01`: keuzehulp v1.1 met drie adviesroutes

**Leidend document:** `complete-instructie-hockeystick-keuzehulp-claude-code.md` (implementatiespecificatie v1.1, in de bovenliggende projectmap). Op expliciete opdracht is de stickwijzer volgens die specificatie herbouwd.

**Wat:**
1. **Drie routes** (START / ONTWIKKEL / PRESTATIE). De gebruiker kiest zelf de situatie; op basis van leeftijdsgroep en ervaring stellen we een andere route voor als die logischer is, maar de eigen keuze beslist (`src/advice-engine/route.ts`, `answers.ts`).
2. **Vragenlijst per route** met de vraag-id's uit de specificatie, data-gedreven (`src/content/stickwijzer/questions.ts`). START heeft zes schermen; voortgang staat in `sessionStorage`.
3. **Lengteadvies** volgens de maatguide uit de specificatie, met een tweede maat op een grens (`sizeAdvice.ts`). Vanaf 163 cm is het advies 36,5"; 37,5"/38,5" worden niet meer geadviseerd.
4. **Bow-profielen** omgezet naar `ultrabow | midbow | dynabow | probow | lowbow | extreme_lowbow`. Waar het merk zelf een profielnaam voert, is die overgenomen (Grays DB 10+ → dynabow, Grays PB 11+ → probow, JDH X93 Pro Bow → probow, Princess Competition 1 Star PROBOW → probow op basis van de modelnaam). Grays Aura GT Junior ("Classic bow, straighter curve") is redactioneel ingedeeld als ultrabow; dat stond eerder ten onrechte als low-bow.
5. **Harde filters** (§6.1): maat, ervaringsband, START-uitsluitingen, eerste aanname versus ~85%+ carbon, dragflickspecialist zonder dragflickrol, budget, "alleen direct leverbaar", en de publicatieblokkades uit §11 (ontbrekend bow-profiel, ontbrekende bron, onbekend modeljaar, niet leverbaar, onlogische startermarkering).
6. **Scoring per route** met de gewichten uit §6.2 en maximaal drie rollen: beste match (minimaal 70/100), veilige keuze, ambitieuze keuze.
7. **Bronnen en claims**: `SourceRecord`/`ContentClaim` met validatieregels (`src/sources/`), bronregel per adviesreden, "Bronnen en methode" per stick en een publieke pagina `/methodiek`.
8. **Analytics**: `advice_started`, `route_selected`, `question_answered`, `advice_completed`, `advice_product_viewed`, `advice_feedback_submitted`, naast de bestaande `quiz_start`/`quiz_complete`.

**Eigen keuzes waar de specificatie niets of iets tegenstrijdigs zegt:**
- De adviesregels per product (`adviceRules` in de specificatie) worden **afgeleid** uit de bestaande, bronvermelde productdata (`productRules.ts`) in plaats van per product ingetypt, zodat een markering nooit de eigen specs kan tegenspreken.
- De PRESTATIE-gewichten in de specificatie tellen op tot 97; de resterende 3 punten gaan naar beschikbaarheid.
- De leeftijdsgroep 11–12 telt mee als "≤ 11" bij het routevoorstel.
- Scoort de beste stick onder de 70, dan heet hij "dichtstbijzijnde optie" in plaats van "beste match".
- Bestaat de geadviseerde maat niet in de catalogus, dan tonen we geen match, maar apart en met waarschuwing hooguit één maat **korter** (nooit langer). De catalogus heeft geen 27", 29", 31" en 33".
- Hercontrole blijft 12 maanden (strenger dan de 18 maanden uit de specificatie).
- De samenhang doel ↔ bow-profiel (`BOW_GOAL_SUPPORT`) is een redactionele adviesregel, geen meting.

**Bewust niet gebouwd (zie open punten in de oplevering):** adminlaag, API-endpoints en auditlog (§11/§13 — vragen een database en login), e-mail van het advies en opt-in opvolging (privacy/toestemming), de events voor winkelmand en aankoop (er is geen checkout), vrije tekstvelden (`medical_or_adaptation`, `notes`, `current_stick_brand_model`), `need_accessories` en `sustainability_preference` (geen productdata), en de wetenschappelijke passage uit §8.2 (er is nog geen geverifieerde onafhankelijke bron). `marginBand` is niet in het datamodel opgenomen.

**Gevolg voor de catalogus:** beide adidas-modellen worden niet meer geadviseerd (geen modeljaar bij de bron; de Estro .75 LE ook geen bow-profiel). Ze blijven zichtbaar op `/sticks`.

**Betrokken bestanden:** `src/advice-engine/*`, `src/sources/*`, `src/content/stickwijzer/*`, `src/content/methodiek.ts`, `src/components/stickwijzer/*`, `src/app/stickwijzer/*`, `src/app/methodiek/page.tsx`, `src/catalog/types.ts`, `src/catalog/labels.ts`, `src/catalog/modelYear.ts`, `src/catalog/index.ts`, productbestanden (bow-profiel), `src/lib/analytics/events.ts`, `src/components/layout/Footer.tsx`.

## 2026-10-06 — bol.com Partnerprogramma gekoppeld

**Wat:** bol.com-knoppen gebruiken nu partnerlinks (`partner.bol.com/click/click`, site ID 1547833, tekstlink-formaat `f=TXL`) met een sub-ID per plek: `stickwijzer`, `productpagina`, `catalogus`, `vergelijk`. Het site ID staat als standaardwaarde in `src/lib/retailers.ts` en kan per omgeving worden overschreven met `NEXT_PUBLIC_BOL_PARTNER_SITE_ID`. Onder elke winkelknop staat een korte partnerlink-vermelding met een link naar de nieuwe sectie "Partnerlinks" op `/methodiek`; de privacyverklaring (v1.1) noemt de toeschrijving door bol.com.

**Geen wijziging aan de adviesregels:** de score heeft geen invoer voor vergoeding, marge of sponsoring; `ruleSetVersion` blijft gelijk.

**Betrokken bestanden:** `src/lib/retailers.ts`, `src/components/ui/RetailerLink(s).tsx`, aanroepen van `RetailerLinks`, `src/content/methodiek.ts`, `src/app/methodiek/page.tsx`, `src/content/privacy.ts`, `src/lib/analytics/events.ts`.

## 2026-10-06 — PassaSports verwijderd

**Wat:** de PassaSports-knoppen zijn van de site gehaald; bol.com (via het Partnerprogramma) is voorlopig de enige winkel. Reden: er is nu geen partnerprogramma voor PassaSports beschikbaar voor deze site. Methodiek en privacyverklaring zijn daarop aangepast.

**Betrokken bestanden:** `src/lib/retailers.ts`, `src/lib/retailers.test.ts`, `src/components/ui/RetailerLinks.tsx`, `src/content/methodiek.ts`, `src/content/privacy.ts`, `CLAUDE.md`.

## 2026-10-05 — Zaalsticks-sectie (nog niet live)

**Wat:** nieuw veld `discipline` (`veld` | `zaal`) op `Product`, met bron; producten zonder dit veld zijn veldsticks. Vijf echte zaalsticks toegevoegd (Grays PB10Xi, JB8Xi, DB7Xi, PB9i en Princess Competition JR 10 STAR Indoor), met specs van de merksites. Nieuwe pagina `/zaalsticks` met de spelregelverschillen uit de FIH Rules of Indoor Hockey (2023) en de stickeisen uit beide FIH-regelboeken, een redactionele keuzehulp in tekst en de zaalsticks uit de catalogus. `/sticks` toont nu alleen veldsticks, met een verwijzing naar de zaalsticks.

**Adviesregels:** de stickwijzer adviseert alleen veldsticks (`passesData` sluit zaalsticks uit). Er is geen zaal-route en geen zaal-scoring; `ruleSetVersion` blijft gelijk, omdat de uitkomst voor veldsticks niet verandert.

**Bekend gat:** de Princess-zaalstick heeft geen modeljaar bij de bron; dat is pas een probleem als zaalsticks ooit in een advies komen.

**Betrokken bestanden:** `src/catalog/types.ts`, `src/catalog/discipline.ts`, `src/catalog/index.ts`, `src/catalog/labels.ts`, `src/catalog/compare.ts`, vijf nieuwe productbestanden, `src/advice-engine/hardFilters.ts`, `src/content/zaal.ts`, `src/app/zaalsticks/page.tsx`, `src/app/sticks/page.tsx`, `src/app/sticks/[slug]/page.tsx`, `src/components/catalog/ProductSpecTable.tsx`, `src/components/layout/Header.tsx`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`.

## 2026-10-05 — Zaalsticks aangevuld via bol.com (nog niet live)

**Wat:** zes zaalsticks toegevoegd op basis van bol.com-listings (`source: 'partner-shop'`): Grays 4i en 6i Dynabow, Scoop Indoor Mid Bow 20% Carbon, Scoop WDN Junior, The Indian Maharadja Arctic Wood en TK 3 Control Bow Junior. Daarmee komen er instapprijzen (vanaf €24,99) en juniormaten bij. Nieuwe merken in het model: Scoop, The Indian Maharadja en TK (alleen in het zaalassortiment; nog zonder merkprofiel op `/merken`).

**Bewust niet overgenomen:** het "verpakkingsgewicht" uit de listings (niet het stickgewicht) en bij de Grays 4i/6i de doelgroep "Kinderen", die botst met de titel "Senior" en de maten 36,5"/37,5". Prijzen zijn verkoopprijzen op bol.com op de controledatum, geen adviesprijzen.

**Geen wijziging aan de adviesregels:** zaalsticks blijven buiten de stickwijzer.

## 2026-10-05 — Veldsticks aangevuld via bol.com; kortere maat in de zaalkeuzehulp (nog niet live)

**Wat:** twaalf veldsticks toegevoegd op basis van bol.com-listings (`source: 'partner-shop'`), vooral junior (27", 28", 30"–36") en instapprijzen vanaf €19,99; nieuwe merken Osaka, Stag en Ritual. Tegenstrijdige of onbruikbare listinggegevens zijn weggelaten en per veld toegelicht (verpakkingsgewicht, "van"-prijzen, "Carbon" met 0% carbon, doelgroep "Kinderen" bij seniormaten, ontbrekend bow-type).

**Gevolg voor de stickwijzer:** alleen de twee listings met een seizoen in de titel (adidas Fabela .30 en Estro .60, 26/27) kunnen in een advies komen. De overige tien missen een modeljaar of bow-type en worden volgens §11 niet geadviseerd; ze staan wel in de catalogus en bij vergelijken. Geen wijziging aan de adviesregels zelf.

**Zaalkeuzehulp:** bestaat de geadviseerde maat voor een kind niet, dan toont de keuzehulp apart sticks die één maat korter zijn, met een waarschuwing — dezelfde regel als in de stickwijzer. Nooit langer.

## 2026-10-05 — `ruleSetVersion v5-2026-10-05`: onbekend modeljaar sluit niet meer uit

**Wat:** `unknown_model_year` is geen publicatieblokkade meer. Sticks zonder bevestigd modeljaar (vooral bol.com-listings) worden meegewogen en aangeboden zoals elke andere stick, met het aandachtspunt "Het modeljaar is niet bevestigd…" (`MODEL_YEAR_UNCONFIRMED`) en "Modeljaar: Niet bevestigd" op de kaart. De methodiekpagina is aangepast.

**Reden:** expliciete keuze van de eigenaar. Zonder deze wijziging bleef het gat in juniormaten (27"–33") in de stickwijzer bestaan, terwijl er passende sticks in de catalogus staan.

**Afwijking van de specificatie:** §11 noemt "onbekend modeljaar" als blokkade; dat volgen we hier bewust niet. Ontbrekend bow-profiel, ontbrekende bron, niet leverbaar en onlogische startermarkering blijven wel blokkades.

## 2026-10-06 — PostHog voor klikgedrag, funnels en heatmaps

**Wat:** PostHog (EU-cloud, Frankfurt; gratis plan, één project) naast Simple Analytics. Draait cookieloos (`cookieless_mode: 'always'`): geen cookies of browseropslag, geen sessie-opnames, geen persoonsprofielen. Legt paginaweergaven, kliks (autocapture), heatmaps en dead clicks vast, plus alle eigen events via `trackEvent`. Uit op localhost. Privacyverklaring bijgewerkt naar v1.2.

**Bewust niet:** sessie-opnames, omdat die toestemming en een banner vereisen. Pas overwegen als funnels en heatmaps een probleem tonen dat ze niet verklaren.

**In PostHog ingesteld door de eigenaar:** cookieless server hash mode, IP-adressen niet bewaren, autorisatie van het domein voor de toolbar.

## 2026-10-06 — Tweede blog en rijkere artikelopmaak

**Wat:** blog "Hockeystick kopen? Zo kies je een stick die bij je past" (`/blog/hockeystick-kopen`) toegevoegd als tweede blog. Artikelsecties ondersteunen nu naast alinea's ook lijsten, tabellen en een slotnotitie, plus inline **vet**, *cursief* en bronlinks (alleen http/https). Bestaande artikelen werken ongewijzigd. De blogoverzichtspagina toont de volgorde die de redactie kiest in plaats van nieuwste eerst.

**Redactioneel:** tekst van de eigenaar overgenomen. Alleen de opmaak is gelijkgetrokken: alle bowprofielen en alle vijf teststappen hebben nu een vetgedrukt label. Alle inline bronnen staan ook in de bronnenlijst onder het artikel.

## 2026-10-08 — SEO-verbeteringen: rolverdeling content, vergelijkbare sticks, nieuwe kennispagina's

**Aanleiding:** een SEO-review van de live site (stickpagina's dun en sjabloonmatig, kannibalisatie tussen drie artikelen over "hockeystick kiezen/kopen", geen stickwijzerlinks in de tekst, ontbrekende pagina's met eigen zoekintentie).

**Wat:**
- **Rolverdeling:** `/blog/hockeystick-kopen` is de hoofdpagina voor "hockeystick kopen/kiezen". `/kennis/hoe-kies-je-de-juiste-hockeystick` is nu "Hockeystick-begrippen uitgelegd" en `/blog/hockeystick-kiezen-praktische-tips` is nu "Zes veelgemaakte fouten". Beide linken naar de hoofdpagina. De URL's zijn bewust gelijk gebleven.
- **Nieuwe kennispagina's:** `/kennis/hockeystick-lengte-tabel` (tabel gegenereerd uit `LENGTH_GUIDE`, dezelfde bron als de stickwijzer), `/kennis/hockeystick-kinderen-en-beginners` en `/kennis/low-bow-vs-mid-bow`. Productlijsten en prijsbereiken in deze pagina's komen uit de catalogus, niet uit tekst. Nieuw overzicht `/kennis`; "Kennisbank" in het menu wijst daarheen.
- **Interne links:** elk artikel linkt in de tekst naar de stickwijzer en naar verwante pagina's. Een test bewaakt dat elke interne link naar een bestaande pagina wijst.
- **Vergelijkbare sticks** (`src/catalog/similar.ts`): elke stickpagina toont 2–3 sticks uit dezelfde discipline en maatgroep (junior/volwassen), gerangschikt op niveau, richtprijs, gedeelde lengtes en bow-profiel. De vergelijkingszin komt alleen uit catalogusdata; een ontbrekend gegeven wordt weggelaten, niet geschat.
- **Titels stickpagina's:** "[naam]: specs en advies".
- **Structured data:** Product kreeg merk als Brand, categorie, URL en afbeelding. Article en BlogPosting kregen publisher en mainEntityOfPage; de kennisauteur is nu Organization (was ten onrechte Person). Breadcrumbs van kennispagina's lopen via "Kennisbank".
- `/zaalsticks` gebruikt als title "Zaalsticks: zo kies je een hockeystick voor de zaal" in plaats van een aparte pagina "zaalhockeystick kiezen", om nieuwe kannibalisatie te voorkomen.

**Bewust afgeweken van het SEO-advies:**
- Geen "review" in de titel van stickpagina's: we testen de sticks niet zelf, dus dat zou misleidend zijn.
- Geen `offers` of prijs in de Product-markup: de prijs is een richtprijs en de verkoop gebeurt bij de partnerwinkel. Geen Review- of Rating-markup.
- De handgeschreven vergelijkende alinea per stick is nog niet gedaan. Die wacht op data uit Search Console over welke sticks impressies krijgen.

## 2026-10-08 — Blog "Met welke stick speelt Oranje?"

**Wat:** blog op basis van `oranje-dames-stickmerken.md` en `oranje-heren-stickmerken.md` van de eigenaar, als één verhaal over dames en heren (`/blog/met-welke-stick-speelt-oranje`). Elke vermelding staat erbij met hoe zeker die is (speelt met het merk / ambassadeur / medeontwikkelaar / historisch). Er worden geen exacte wedstrijdmodellen genoemd, geen foto's van spelers gebruikt en geen citaten opgenomen. Er staat ook nadrukkelijk bij dat de spelers de site niet aanbevelen. Het blok "Deze merken in onze catalogus" wordt uit de catalogus gegenereerd en zegt expliciet dat het niet de wedstrijdsticks van de spelers zijn.

**Linkbeleid (aangepast op verzoek van de eigenaar):** deze pagina bevat geen externe links. Bronnen staan alleen als tekst in de bronnenlijst onderaan, en PassaSports wordt niet in de lopende tekst genoemd. De tabellen tonen alleen het merk, plus een eigen collectie of medeontwikkeling als die er is. Informatie van vóór 2025 nemen we niet op (daarom staat Jip Janssen, met een vermelding uit 2020/2021, er niet in). PassaSports, Jumbo Sports en De Hockeywinkel staan voor andere pagina's wel op de `nofollow`-lijst.

## 2026-10-08 — Wekelijkse catalogus-controle en kwaliteitscontrole per PR

**Aanleiding:** eerste stap naar een agent-gedreven werkwijze. Agents doen voorstellen via pull requests; de eigenaar beoordeelt en merget.

**Wat:**
- `src/catalog/health.ts` controleert elke stick op: kwartaalcontrole nodig (een `lastVerifiedAt` ouder dan 3 maanden, bronbeleid §3), verborgen op de site (ouder dan 12 maanden, via `isProductActive`), ongeldige datum, testdata en ontbrekende productfoto. Alleen lezen; wijzigt geen data.
- `npm run catalog:health` drukt het rapport af. Het script draait op Node's eigen TypeScript-ondersteuning met een kleine resolve-hook (`scripts/ts-resolve.mjs`), zonder extra dependency zoals tsx.
- `.github/workflows/catalog-health.yml` draait elke maandag en houdt één GitHub-issue "Catalogus-controle" bij.
- `.github/workflows/ci.yml` draait lint, typecheck, tests en build bij elke PR. Dit is de kwaliteitspoort voor alle agent-PR's.
- `getCatalogProducts()` in `src/catalog/index.ts` geeft ook inactieve producten terug, alleen voor interne controles.

**Bewust niet:** controle op directe bol.com-productlinks. Alle sticks gebruiken nu bewust een zoeklink; dat pakt de feed-agent op zodra er toegang tot de bol.com Partner-API is.

## 2026-10-08 — Directe bol.com-productlinks

**Wat:** nieuw optioneel veld `bolProductUrl` per stick (alleen `https://www.bol.com/nl/nl/p/…`). Winkelknoppen linken via het Partnerprogramma direct naar die productpagina; zonder dit veld blijft het een zoekopdracht. Ingevuld voor de 20 sticks waarvan de bol.com-productpagina al als bron in de catalogus stond. Het event `retailer_click` heeft nu `linkType` (`product` of `search`), zodat we de conversie van beide kunnen vergelijken. De catalogus-controle meldt sticks die nog een zoeklink hebben.

**Let op:** een paar bol.com-pagina's zijn een specifieke maat (bijv. Brabo O'geez 28", Indian Maharadja Arctic Wood 36,5", Stag Magic 33", Scoop Indoor 36,5"). Op bol.com kan de bezoeker daar van maat wisselen; de feed-agent controleert straks of de pagina's nog bestaan.

## 2026-10-08 — bol.com feed-agent, testrun

**Wat:** `scripts/bol-feed-check.ts` (`npm run bol:feed-check`) zoekt elke stick op in de bol.com Marketing Catalog API (`https://api.bol.com/marketing/catalog/v1`, client-credentials via `login.bol.com`). Sticks met `bolProductUrl`: product-ID → EAN → titel, bol.com-prijs en aanbod. Sticks zonder: de drie beste zoekresultaten als kandidaten. De workflow "bol.com feed (testrun)" draait alleen handmatig en zet het rapport in één issue.

**Bewust niet:** de agent wijzigt niets. Kandidaten worden nooit automatisch gekoppeld en `priceIndicativeEur` blijft de adviesprijs van de fabrikant (CLAUDE.md, Testfase-scope). Of de site live bol.com-prijzen gaat tonen, is een apart besluit van de eigenaar.

**Sleutels:** `BOL_CLIENT_ID` en `BOL_CLIENT_SECRET` staan alleen als GitHub Secret; de site zelf heeft ze niet nodig.

## 2026-10-08 — Directe bol.com-links, tweede reeks (9 sticks)

**Wat:** `bolProductUrl` voor 9 sticks die de feed-testrun (issue #5) eenduidig bij bol.com vond: Grays JB 6, JB 10, PB 11+, Aura GT Junior, DB7Xi Indoor; Brabo Elite Five WTB LB, G-Force Elite X One LB JR; Princess Competition JR 3K 10 STAR, Premium JR 4K 10 STAR. Door de eigenaar goedgekeurd. Waar bol.com meerdere maten als aparte pagina heeft, is de eerste gekozen; op bol.com kan de bezoeker van maat wisselen. Daarmee hebben 29 van de 41 sticks een directe link.

**Open:** Brabo Elite X One LB en Grays PB9i Indoor (twijfelachtige match) en 9 sticks die bol.com niet verkoopt. Besluit van de eigenaar volgt.

## 2026-10-08 — "Niet verkrijgbaar bij bol.com"

**Aanleiding:** de feed-testrun (issue #5) vond 10 sticks niet bij bol.com. Hun winkelknop leidde naar een zoekopdracht met andere producten.

**Wat (besluit eigenaar):** nieuw optioneel veld `bolNotSold: { checkedAt }`. Voor die sticks toont de site "Niet verkrijgbaar bij bol.com" in plaats van een winkelknop, en de prijsvermelding wordt "Richtprijs · niet verkrijgbaar bij bol.com". Gezet voor: JDH X01, X93 en Junior Mid Bow; Princess Competition 1 Star Probow, Premium 4K 10 Star (senior), Competition JR 10 Star Indoor; Grays JB 12+, DB 10+, PB10Xi, JB8Xi. De catalogus-controle meldt ze apart. De feed-testrun blijft ze opzoeken, zodat zichtbaar wordt als bol.com ze alsnog gaat verkopen.

**Bewust niet:** de stickwijzer adviseert deze sticks nog steeds. Of ze uit de adviezen moeten, is een apart besluit.

## 2026-10-08 — Laatste twee bol.com-twijfelgevallen

**Besluit eigenaar:** Brabo Elite X One LB is dezelfde stick als "Brabo Elite X One Forged Carbon LB Bl/Or Senior" op bol.com en krijgt een directe link. Grays PB9i Indoor is niet dezelfde stick als "Grays 9i Probow Indoor" en wordt "niet verkrijgbaar bij bol.com". Sticks die bol.com niet verkoopt, blijven bewust in de stickwijzer-adviezen. Daarmee: 30 directe links, 11 niet verkrijgbaar, 0 zoeklinks.

## 2026-10-08 — Wekelijkse Search Console-agent

**Wat:** `src/seo/searchConsole.ts` analyseert Search Analytics-rijen (zoekwoord × pagina) van de laatste 28 dagen tegen de 28 daarvoor: totalen, "bijna pagina 1" (positie 5–20), "goed zichtbaar, weinig kliks" (top 5, CTR < 2%), nieuwe zoekwoorden en vertoningen per stickpagina. `scripts/search-console-report.ts` (`npm run seo:report`) haalt de data op als Google-service-account; de JWT wordt met Node's eigen crypto ondertekend, zonder Google-library. De workflow "Search Console-rapport" draait elke maandag en houdt één issue bij.

**Toegang:** secret `GSC_SERVICE_ACCOUNT_JSON`; het service-account heeft in Search Console alleen rechten "Beperkt" (lezen). Property: eerst `sc-domain:jouwhockeystick.nl`, anders `https://jouwhockeystick.nl/`; vast te zetten met de repository-variabele `GSC_SITE_URL`.

**Bewust niet:** de agent past geen titels of content aan. Hij levert de data voor de handgeschreven vergelijkende alinea's per stick (zie 2026-10-08, SEO-verbeteringen) en voor latere content-PR's.

## 2026-10-09 — Content-agent en artikel "Zaalstick voor kinderen"

**Content-agent:** `docs/content-agent.md` is het handboek voor alle content (agent en redactie): brief via een issue met label `content-brief`, eerst controleren op botsing met bestaande pagina's, catalogusdata in plaats van vaste tekst, bron per claim, en de controles vóór de PR. De agent draait als Claude Code GitHub Action (`.github/workflows/claude.yml`) op het Claude-abonnement van de eigenaar (secret `CLAUDE_CODE_OAUTH_TOKEN`), reageert op `@claude` in issues en PR's, en merget nooit zelf.

**Artikel:** `/kennis/zaalstick-voor-kinderen`, gekozen door de eigenaar met het oog op het zaalseizoen. Eigen zoekintentie (zaalstick voor een kind) naast `/zaalsticks` (zaalstick kiezen in het algemeen) en `/kennis/hockeystick-kinderen-en-beginners` (veldstick). Spelregelclaims komen uit dezelfde FIH-bronnen als `/zaalsticks`; de lijst juniorzaalsticks, prijsrange en lengtebereik worden uit de catalogus gegenereerd.

**Correctie:** in `/kennis/hockeystick-kinderen-en-beginners` stond "Een zaalstick is lichter en dunner dan een veldstick", zonder bron en in strijd met `/zaalsticks` (dezelfde maximale eisen). Vervangen door een verwijzing naar het nieuwe artikel.

**Bewust niet:** geen "beste zaalstick"-claims; het aanbod juniorzaalsticks is klein (3 sticks, 32–36 inch) en dat staat er eerlijk bij.
## 2026-10-09 — Agent-regiekamer (dashboard)

**Wat:** een dashboard in claude.ai dat laat zien welke agents er zijn (gebouwd en gepland), hoe vaak ze draaiden en met welke uitkomst, welke PR's ze maakten en wat de resultaten zijn (catalogus, Google). `scripts/agent-dashboard-data.ts` (`npm run dashboard:data -- <map>`) verzamelt de cijfers uit GitHub en de catalogus als JSON. Een geplande taak ververst het dashboard elke maandagochtend.

**Bewust niet:** het resterende Claude-tegoed van het abonnement; dat is niet uit te lezen. Het dashboard toont in plaats daarvan het aantal AI-runs en hun duur, en verwijst naar Instellingen → Gebruik in claude.ai.

## 2026-10-09 — Merkprofielen voor alle merken in de catalogus

**Wat:** /merken heeft nu een profiel voor alle 11 merken. Nieuw zijn Osaka, The Indian Maharadja, TK, Ritual, Scoop en Stag. De feiten komen van de eigen sites van de merken: de About-pagina's van Osaka, The Indian Maharadja en Ritual, het persbericht van TK Sports en de atletenpagina van Yibbi Jansen bij Osaka.

**Scoop en Stag:** voor deze twee merken vonden we geen officiële merkwebsite. Het profiel zegt dat eerlijk, verwijst naar de bol.com-listing als bron van de productgegevens en bevat geen achtergrond over het merk.

**Pagina:**
- De intro en de metadata noemen de merken nu dynamisch, in plaats van "vijf merken".
- Merken met alleen zaalsticks (Scoop) linken naar /zaalsticks, omdat het merkfilter op /sticks alleen veldsticks toont.
- Zonder logo staat de merknaam niet meer twee keer op de pagina.
- Een test bewaakt dat elk merk in de catalogus een profiel heeft.

## 2026-10-10 — Assortiment uitgebreid naar 73 sticks en 16 merken; PassaSports tijdelijk zonder koppeling

**Wat:** 32 sticks toegevoegd (`CATALOG_VERSION 2026-10-10`), gericht op de gaten in het assortiment:
- veldsticks in 24", 29" en 31";
- zaalsticks voor kinderen van 26" tot 30";
- veldsticks voor volwassen beginners onder €100;
- gevorderde sticks tussen €50 en €125;
- ervaren junioren.

**Merken:** Y1, Reece, Ravi, Csign en Malik zijn nieuw. Y1 en Reece hebben een merkprofiel van hun eigen site. Voor Ravi, Csign en Malik hebben we geen officiële merksite gevonden; hun profiel zegt dat eerlijk.

**Bronnen:**
- 26 sticks komen van bol.com-listings, elk met een directe partnerlink naar de productpagina.
- 6 sticks komen van PassaSports-productpagina's, omdat bol.com ze niet verkoopt. Dat is per stick nagezocht.
- Velden die elkaar in een listing tegenspreken, zijn weggelaten en uitgelegd in het sourceLabel, bijvoorbeeld een titel met "Pro bow" terwijl de specificaties "Mid bow" noemen.
- Bij PassaSports-sticks zonder niveau-vermelding is het niveau een redactionele inschatting, met de reden erbij.
- Bij PassaSports-sticks zijn geen productfoto's overgenomen, omdat er nog geen partnerschap is.

**PassaSports (tijdelijk):** de eigenaar regelt een affiliatekoppeling met PassaSports, naar verwachting op maandag 12 oktober.
- Tot die tijd heeft een stick die alleen PassaSports verkoopt (`bolNotSold` + `passaSportsProductUrl`, zie `isPassaSportsOnly`) geen koopknop, maar de melding "Te koop bij PassaSports — koppeling volgt".
- Zulke sticks worden in de stickwijzer gewoon meegewogen en kunnen als beste keuze uitkomen.
- Sticks die bol.com én PassaSports verkopen, houden hun bol.com-knop; de PassaSports-URL staat al klaar voor de koppeling.

**Test aangepast:** de enginetest voor "een maat korter" ging ervan uit dat er geen 31"-beginnersstick in de catalogus stond. Hij gebruikt nu een eigen gefilterde catalogus, zodat de test niet meer afhangt van het assortiment.

## 2026-10-10 — UX-ronde met UI/UX Pro Max

**Werkwijze:** de site is doorgelicht met de regels van de skill UI/UX Pro Max (v2.13.0). Daarbij is per pagina geautomatiseerd gemeten:
- schermbreedtes 375, 768, 1024 en 1440;
- tikdoelen, contrast en focus;
- koppen en horizontaal scrollen.

Het kleur- en lettertypeadvies van de skill (paars, Barlow) is niet overgenomen: de merkinstructie gaat voor.

**Aangepast:**
- **Toegankelijkheid:**
  - een duidelijke focusring in veldblauw, wit op de blauwe footer;
  - een skiplink "Direct naar de inhoud";
  - `prefers-reduced-motion` wordt gerespecteerd;
  - handcursor op knoppen, die Tailwind v4 standaard weghaalt.
- **Navigatie:**
  - op mobiel een menuknop met een lijst van 44 px-tikdoelen, in plaats van twee rijen kleine links van 20 px hoog (onder de WCAG-ondergrens van 24 px);
  - de huidige pagina is gemarkeerd (`aria-current`).
- **Tikdoelen van minimaal 44 px:**
  - merkfilters op /sticks;
  - formuliervelden en de toestemmings-checkbox op /interesse;
  - de keuzelijsten op /vergelijk;
  - de bronlinks op /merken (minimaal 24 px).
- **Structuur:** /sticks heeft een H2 boven de lijst, zodat er geen kopniveau meer wordt overgeslagen. Op mobiel staat het woordmerk niet meer dubbel boven de vouw (header én hero).

**Afwijking van de merkinstructie:** op mobiel is het header-icoon 26 px in plaats van 32 px, zodat logo, Stickwijzer-knop en menuknop tot 360 px op één rij passen. Het woordmerk is daardoor 138 px breed, 2 px onder het minimum van 140 px uit §4.1.

## 2026-10-11 — Artikel "Kun je met een veldstick zaalhockeyen?"

**Wat:** `/kennis/veldstick-zaalhockey` (issue #16). Eigen zoekintentie: mag en kan een veldstick in de zaal, voor alle spelers. Botst niet met `/zaalsticks` (zaalstick kiezen in het algemeen) en `/kennis/zaalstick-voor-kinderen` (kinderen); beide zijn in de tekst gelinkt. Spelregelclaims komen uit dezelfde FIH-bronnen; de zaalstickprijs komt uit de catalogus.

**Bewust niet:** de brief had geen ingevulde hoofdvraag of doelgroep; de titel is als hoofdvraag gebruikt. Geen uitspraken over club- of competitieregels (niet te verifiëren; verwezen naar de club) en geen prestatieclaims over zaal- versus veldsticks.
## 2026-10-11 — Technical SEO-agent

**Wat:** `src/seo/technicalSeo.ts` (pure functies, met tests) en `scripts/technical-seo.ts` (`npm run seo:technical`) controleren elke pagina uit de live sitemap: status 200, doorverwijzingen, noindex, title en meta description (aanwezig, lengte, uniek), canonical gelijk aan de URL, precies één H1, afbeeldingen zonder alt-tekst en laadtijd. Daarna worden alle interne links op die pagina's gecontroleerd op kapotte bestemmingen. Workflow "Technical SEO" draait elke maandag en houdt één issue bij; wijzigt een PR de controle zelf, dan zet hij het rapport op die PR.

**Waarom nu:** Google heeft de site nog niet geïndexeerd; technische fouten (noindex, verkeerde canonical, kapotte links) zijn dan het eerste om uit te sluiten.

**Bewust niet:** externe links (bol.com en bronnen) worden niet gecontroleerd; partnerlinks en merksites blokkeren of beperken geautomatiseerde verzoeken. Geen Core Web Vitals; de laadtijd is alleen die van de HTML.

## 2026-10-11 — Orchestrator

**Wat:** `.github/workflows/orchestrator.yml` draait elke maandag na de rapporten (Claude Code GitHub Action, abonnement van de eigenaar). Hij volgt `docs/orchestrator.md`: leest de rapporten, lopend werk, bestaande content, catalogus en eerdere besluiten; zet maximaal 2 content-briefs uit (labels `content-brief` + `voorstel`) en één issue "Weekplanning". Hij mag alleen lezen en issues maken, sluiten en becommentariëren.

**Goedkeuring:** briefs bevatten geen `@claude`. De eigenaar keurt een brief goed met de reactie `@claude akkoord`; pas dan schrijft de content-agent. Dat houdt kwaliteit en Claude-tegoed in de hand, en voorkomt dat agents elkaar eindeloos aansturen.

## 2026-10-11 — E-mail en nieuwsbrief: Brevo (later)

**Besluit eigenaar:** EU-proof werken; als het zover is wordt het **Brevo** (Frans, data in de EU volgens Brevo; let op een Amerikaanse subverwerker, te controleren in de verwerkersovereenkomst). Resend viel af (VS). Plan, in deze volgorde: aanmeldformulier met dubbele opt-in en aanpassing privacyverklaring (expliciete opdracht eigenaar nodig), lijst-bewaker (script), nieuwsbrief-agent vanaf ±50 inschrijvers (concept in Brevo, eigenaar verstuurt), inbox-agent via Brevo Inbound Parsing op een apart subdomein zodat `info@` ongemoeid blijft. Beide AI-agents staan als "Gepland" in de Agent-regiekamer.

**Optie n8n (besproken 2026-10-11, geparkeerd):** nu niet toevoegen; GitHub Actions + Claude dekken plannen, rapporten en PR's, en een tweede platform kost alleen onderhoud. Heroverwegen in de Brevo-fase, voor het koppelen van losse apps (interesseformulier → Brevo/sheet, binnenkomende mail → agent, eventueel social). Eerst kijken of de automatiseringen van Brevo volstaan; zo niet, dan n8n in een EU-variant (zelf gehost in de EU of n8n Cloud; hostinglocatie dan controleren).

## 2026-10-11 — Artikel "Zaalstick: wat krijg je voor een klein of ruim budget?"

**Wat:** `/kennis/zaalstick-budget` (issue #20). Legt per prijsniveau (onder €50, €50–100, vanaf €100) uit wat de catalogus noemt aan carbon, bow-profiel en maten; alle cijfers en lijsten worden uit de catalogus gegenereerd. Botst niet met `/zaalsticks` (spelregels, lengte, selectie) en `/kennis/zaalstick-voor-kinderen` (kinderen); beide zijn gelinkt. Zaalsticks die niet bij bol.com te koop zijn staan erbij vermeld.

**Bewust niet:** geen "beste"-lijst, geen kortingsclaims, geen claim dat een duurdere stick beter speelt, geen herhaling van spelregels en lengte. Ontbreekt een gegeven in de bron, dan staat dat er zo en wordt het niet geraden.

## 2026-10-11 — Marktverkenner

**Wat:** elke maandag (vóór de Orchestrator) leest `scripts/market-scan.ts` (`npm run market:scan`) de openbare sitemaps van PassaSports, Daka en Vrijbuiter (alleen pagina's met "hockey" in het pad) en de 50 populairste resultaten voor "hockeystick" en "zaalhockeystick" via de bol.com-API. Hij vergelijkt met vorige week (bewaard op de branch `data/marktverkenning`, zonder deploy) en zet het rapport in één issue met label `marktverkenning`. Bij wijzigingen plaatst Claude een korte duiding (max. 5 punten) als reactie. De Orchestrator leest dit mee.

**Concurrenten (keuze eigenaar):** bol.com, PassaSports, Daka, Vrijbuiter.

**Netjes scrapen:** alleen sitemaps en robots.txt, één site tegelijk, 2 seconden tussen verzoeken (de crawl-delay van PassaSports), eigen user-agent met contact-URL, maximaal 80 sitemapbestanden per site, één keer per week. Geen productpagina's of prijzen van concurrenten ophalen.

**Bewust niet:** het GEO-scorebord (AI-zichtbaarheid via OpenRouter) staat op de plank tot de eigenaar het vraagt.

## 2026-10-11 — Homepage: zaalseizoensband, compactere hero en logo-animatie

**Aanleiding:**
- De homepage had niets voor zaalbezoekers, terwijl de stickwijzer alleen veldsticks adviseert.
- Op een 14"-laptop stond alles onder de hero onder de vouw.

**Wat:**
- **Seizoensband (versie A, live):** "Het zaalseizoen komt eraan", direct onder de hero. De knop gaat naar de zaalkeuze (`/zaalsticks`), met een tekstlink naar *Zaalstick voor kinderen*.
  - De band staat er alleen van oktober tot en met februari. De homepage wordt dagelijks opnieuw opgebouwd (`revalidate`), dus de band gaat vanzelf aan en uit.
  - De knop is veldblauw: oranje blijft voor de stickwijzer (merkinstructie).
- **Versie B** ("Een goede stick begint bij jouw spel", met de zaalstick als bijzondere stick) staat klaar in de code. Wisselen kan met `HOME_INTRO_VARIANT` in `src/content/home.ts`.
- **Meten:** `home_block_click` (block, target), om in PostHog te zien wat de band toevoegt naast `quiz_start`.
- **Hero compacter:** het grote icoon is 176 px (was 256, nog boven het minimum van 128 px voor boog en grip uit §3.2). Het woordmerk met pay-off blijft (§5), maar kleiner. Op 1440×780 staat de band volledig in beeld; op 1366×650 de titel en de knop.
- **Logo-animatie:** de stick schept de bal uit de krul naar zijn plek als punt van de j.
  - Eén vloeiende, gesamplede curve en één keer afgespeeld, in ongeveer 1,7 s.
  - De stick draait nooit (§4.2); het eindbeeld is precies het logo.
  - Bij "minder beweging" wordt de animatie niet afgespeeld.

## 2026-10-11 — Content inplannen met een publicatiedatum

**Besluit eigenaar:** content moet vooruit gemaakt kunnen worden en op een gekozen datum live gaan.

**Hoe:** `publishedAt` (JJJJ-MM-DD, Nederlandse tijd) is de publicatiedatum. Daarvóór staat een pagina niet op de live site: niet als pagina, niet in overzichten, sitemap of `llms.txt` (`src/content/schedule.ts`). Op Netlify-previews is hij wel te zien, met de melding "Gepland voor …". De workflow *Geplande publicatie* kijkt elke ochtend (±06:00) of er iets live moet en laat Netlify dan opnieuw bouwen via de build hook (secret `NETLIFY_BUILD_HOOK`; 15 credits per publicatiedag). De planning staat in een issue met label `publicatieplanning` en op de Agent-bediening onder *Gepland*.

**Datum meegeven:** veld *Publicatiedatum* in het brief-sjabloon en in het formulier op de bediening; in een open PR met `@claude zet de publicatiedatum op JJJJ-MM-DD`.

**Regel:** een live pagina linkt niet naar een geplande pagina (test).

## 2026-10-11 — Catalogus-aanvuller

**Wat:** elke dinsdag (na de Marktverkenner) zoekt `npm run catalog:gaps` populaire sticks uit de bol.com-toplijsten die niet in de catalogus staan, met productgegevens uit de bol.com-API. Claude voegt er maximaal 2 toe volgens `docs/catalogus-aanvuller.md` (merksite eerst, anders bol.com als `partner-shop`; specs alleen met bron) en de workflow opent één PR (`catalogus/<datum>`). Eén catalogus-PR tegelijk: staat er nog een open, dan slaat hij de week over. De eigenaar merget.

**Waarom:** een stick die niet in de catalogus staat, kan de stickwijzer niet adviseren en levert dus geen klik naar bol.com op. De Marktverkenner liet zien dat o.a. de Grays DB 5 (#1 op bol.com) ontbrak.

**Techniek:** PR's die met het workflow-token worden geopend starten zelf geen andere workflows; de workflow start daarom de Kwaliteitscontrole (`ci.yml`, nu ook `workflow_dispatch`) zelf op de branch.

## 2026-10-12 — Clubpagina en Club-outreach

**Besluit eigenaar:** inzetten op organische groei, geen advertenties. Hockeyclubs zijn de grootste hefboom: zij krijgen elk seizoen de vraag "welke stick moet mijn kind hebben?".

**Wat:** pagina `/clubs` ("Stickadvies voor nieuwe leden van jouw hockeyclub") met een printbare lengtetabel (uit `LENGTH_GUIDE`, dus gelijk aan de stickwijzer), een tekst voor de nieuwsbrief en eerlijke uitleg over de bol.com-vergoeding. Header en footer verdwijnen bij printen. Link in de footer; in de sitemap.

**Club-outreach-agent:** geplande taak (dinsdag, of op verzoek) die volgens `docs/club-outreach.md` per run max. 5 clubs zoekt via de KNHB-clubfinder en per club een persoonlijke mail klaarzet op de privépagina *Club-outreach*. Alleen algemene rol-adressen van de club, geen namen van personen, afmeldzin in elke mail, één herinnering na 14 dagen. **De eigenaar verstuurt elke mail zelf**; de agent verstuurt niets. De clublijst staat in de privé-database van die pagina, niet in deze (openbare) repo.

## 2026-10-12 — Instagram-studio

**Besluit eigenaar:** organisch groeien via Instagram (en Facebook, zakelijk), twee weken vooruit gepland, met een kwartaalplan voor de grote thema's. De eigenaar plaatst zelf (of plant in via Meta Business Suite).

**Hoe:** een aparte pagina *Instagram-studio* (claude.ai-artifact, naast de Agent-bediening) met de planning van de komende 14 dagen, het kwartaalplan, nieuwe modellen van de merken en losse posts. Een geplande taak (de Instagram-planner) vult elke vrijdag de lege dagen (di Kiezen, do Zaal/Veld, za Bewaren) en houdt het kwartaalplan 3 maanden vooruit bij, volgens `docs/instagram.md`. De studio tekent de slides zelf in de huisstijl (1080 × 1350, met een marge die ook een vierkante uitsnede overleeft) en biedt ze aan om te downloaden.

**Bewust niet:** automatisch plaatsen (vraagt een goedgekeurde Meta-app), de Meta Pixel op de site (vraagt cookietoestemming en een aangepaste privacyverklaring), prijzen of voorraad in posts (een geplaatste post wordt niet bijgewerkt), spelers en citaten, verzonnen groeidoelen. Meten gaat via de UTM-link in PostHog en Simple Analytics.

## 2026-10-12 — Instagram (@jouwhockeystick): link en postsblok

**Wat:**
- **Link:** "Volg ons op Instagram @jouwhockeystick" staat in de footer. De Organization-JSON-LD heeft `sameAs` met het profiel; die link is ook zichtbaar op de pagina.
- **Postsblok op de homepage** (`InstagramFeed`), onder de uitgelichte sticks. Het toont de laatste 6 posts, met een link naar de post zelf.
  - Het blok verschijnt pas als er posts zijn én een toegangstoken is ingesteld; daarvoor toont de site niets.
  - Bij een fout (bijvoorbeeld een verlopen token) verdwijnt het blok stil; de pagina breekt nooit.

**Hoe:**
- De officiële Instagram API with Instagram Login (`graph.instagram.com`, `/me/media`). Daarvoor zijn een professioneel Instagram-account en een Meta-app van het type Business nodig.
- Het token staat alleen als omgevingsvariabele `INSTAGRAM_ACCESS_TOKEN` in Netlify, nooit in de code.
- De lijst wordt elk uur opnieuw opgehaald, omdat de afbeeldings-URL's van Instagram verlopen.

**Privacy:** de afbeeldingen lopen via de eigen afbeeldingsoptimalisatie van de site (`next/image`, alleen `*.cdninstagram.com` en `*.fbcdn.net` zijn toegestaan). Bezoekers laden daardoor niets rechtstreeks van Meta, en er komen geen scripts of cookies van Instagram op de site. De privacyverklaring hoeft daarom niet te veranderen. Er is bewust geen Instagram-embedscript gebruikt: dat laadt code en cookies van Meta.

**Openstaand:** het token verloopt na 60 dagen. Het moet daarvóór worden ververst (handmatig, of later met een geplande GitHub-workflow die het via de Netlify-API bijwerkt).

## 2026-10-12 — Marktverkenner volgt ook nieuwe modellen bij de merken

**Wat:** de Marktverkenner leest naast de winkels nu ook de openbare sitemaps van de eigen webshops van Grays, Princess, Brabo en JDH. Daarvan bewaart hij alleen productpagina's die waarschijnlijk een stick zijn (geen ballen, tassen, schoenen, kleding of bescherming; `brandProductUrls`). Nieuwe productpagina's verschijnen in het wekelijkse rapport onder "Nieuw bij <merk> (merk)". De eerste week is een nulmeting.

**Waarom:** nieuwe modellen (bijv. de collectie voor het volgende seizoen) zo vroeg mogelijk zien, voor de catalogus en voor Instagram ("nieuw in de catalogus").

**Netjes scrapen:** dezelfde regels als voor de winkels: alleen robots.txt en sitemaps, één site tegelijk, 2 seconden tussen verzoeken, één keer per week. adidas.nl blokkeert geautomatiseerde toegang en wordt niet gelezen.

## 2026-10-12 — `ruleSetVersion v6-2026-10-12`: vraag over linkshandige stick verwijderd; startscherm compacter

**Wat:**
- De vraag "Is een linkshandige (omgekeerde) stick nodig?" is uit alle drie de routes gehaald, met alles wat eraan hing:
  - de verwijsregel in de engine (bij "ja" geen sticks maar een doorverwijzing naar persoonlijke hulp);
  - het veld `referral` in het adviesresultaat;
  - de tekst en het resultaatscherm voor die doorverwijzing.
  - Oude antwoorden die nog in de sessie staan, worden door het schema genegeerd.
- **Startscherm:** de routeblokken tonen alleen naam en aantal stappen; "Voor wie", "Waar we op letten" en "Wat je krijgt" staan in een uitklapper. De uitleg over de route staat nu boven de blokken, zodat de knop "Start" (was "Volgende") direct onder de blokken staat.

**Reden:** keuze van de eigenaar; de vraag is voor de doelgroep niet relevant.

**Afwijking van de specificatie:** de complete-instructie noemt linkshandigheid als uitzondering met doorverwijzing. Die volgen we hier bewust niet meer. Elke stick in de catalogus is een reguliere (rechtse) stick.

## 2026-10-12 — Nieuwe schrijfstijl: vriendelijker, en bronnen alleen onderaan

**Wat:** alle 3 blogs en 7 kennisbankartikelen zijn herschreven in een vriendelijkere, persoonlijkere en levendigere toon.
- Bronvermeldingen in de lopende tekst ("[Bron: …]", "volgens een hockeywinkel …", "in de bron") zijn weg; de onderbouwing staat alleen nog in de bronnenlijst onder het artikel.
- Feiten, interne links, catalogusdata en de hoofdvraag in de eerste 80 woorden zijn gebleven.
- Ook de automatisch gegenereerde zinnen in *Zaalstick: wat krijg je voor een klein of ruim budget?* zijn aangepast.

**Huisstijl:** `docs/content-agent.md` §3 beschrijft de nieuwe toon met voorbeelden, en de regel "bronnen onderaan, niet in de tekst". Een test (`src/content/articles.test.ts`) bewaakt dat er geen externe links of "[Bron:" in de tekst staan en dat elk artikel bronnen heeft.

**Reden:** keuze van de eigenaar; de teksten waren te zakelijk.

## 2026-10-12 — `ruleSetVersion v7-2026-10-12`: merk van de huidige stick en merkvoorkeur

**Wat:** twee nieuwe, optionele vragen op het scherm "Huidige stick", in alle routes. Ze verschijnen alleen als de speler al een stick heeft.
- "Van welk merk is de huidige stick?" — de merken uit de catalogus, plus "Ander merk" en "Weet ik niet".
- "Wil je bij hetzelfde merk blijven?" — "Ja, liefst hetzelfde merk" of "Maakt niet uit". Deze vraag verschijnt alleen als het merk bekend is.

**Regel (keuze eigenaar: zwaar meewegen, maar altijd een alternatief):**
- Bij "Ja, liefst hetzelfde merk" krijgen sticks van dat merk +12 punten (`BRAND_PREFERENCE_POINTS`, `brandFit` in de score). Het totaal blijft maximaal 100. De reden `BRAND_PREFERENCE` staat zichtbaar bij de stick.
- De best passende stick van dat merk staat altijd in het advies als hij redelijk past (≥ 60 punten). Haalt hij de top niet op eigen kracht, dan krijgt hij de rol "Van je huidige merk".
- Zijn alle getoonde sticks van dat merk, dan komt de best passende stick van een ander merk erbij als "Alternatief van een ander merk".
- Past geen enkele stick van het merk, dan zegt het advies dat eerlijk en toont het andere merken.
- Bij "Maakt niet uit", "Ander merk", "Weet ik niet" of zonder huidige stick verandert er niets.

De methodiekpagina is bijgewerkt met de nieuwe rollen.

**Onderzocht: waarom Grays zelden de beste match is** (simulatie met 435 antwoordcombinaties):
- Grays is het grootste merk bij de kandidaten en komt het vaakst voor in het advies, maar is maar in 10% van de gevallen de beste match.
- Oorzaak 1, assortiment: onze Grays-veldsticks zitten aan de twee uitersten (goedkope beginnerssticks voor junioren, en sticks van €350–450 voor ervaren spelers). In 104 scenario's komt geen enkele Grays door de filters.
- Oorzaak 2: Grays vermeldt geen carbonpercentages. Daardoor scoort "stickgevoel" neutraal (0,5), wat in de prestatieroute gemiddeld 6 punten scheelt.
- Getest en verworpen: het gevoel afleiden uit het niveau maakt het voor Grays slechter, want veel Grays-sticks zijn voor ervaren spelers en worden dan als "direct" gelezen.
- De prijs is geen oorzaak: de beste match is in 19% van de gevallen de goedkoopste kandidaat. Prijs telt alleen mee bij een gelijke score.

## 2026-10-13 — catalogus `2026-10-13`: 11 Grays-veldsticks in het middensegment

**Wat:** de gaten in het Grays-assortiment zijn gevuld met DB 6, DB 8, DB 10, JB 8, PB 8, MB 7, MB 8, AC500, AC600, AC700 en AC800 (€125–350). Er is geen merkbonus en de adviesregels zijn niet gewijzigd. Grays moet het halen op passende sticks, niet op voorrang.

**Bronnen, per gegeven:**
- Bow, maten, adviesprijs, afbeelding en (waar Grays het noemt) niveau komen van de productpagina's van Grays. Noemt Grays geen niveau, dan staat er een gelabelde redactionele inschatting met de reden erbij.
- Carbon komt uit het bronnenoverzicht van de eigenaar (Grays_hockeysticks_Claude.pdf). Alleen expliciet genoemde waarden zijn ingevuld: DB 8 en JB 8 (70%). Beperkt bevestigde, tegenstrijdige of onbekende waarden zijn bewust leeg gelaten, met de reden als comment in het productbestand. Niets is afgeleid uit de naam of uit een buurmodel.
- bol.com geldt alleen voor de leverbaarheid en de link. De Grays-listings op bol.com tonen standaardwaarden ("Beginner", "0% carbon", "Kinderen") die Grays en speciaalzaken tegenspreken.
- Niet opgenomen: PB 7+ (bol.com noemt "PB 7+", Grays "PB 7"; mogelijk een ander model) en JB 9 (niet leverbaar bij bol.com).

**Effect** (dezelfde simulatie met 435 combinaties):
- Grays als beste match: van 44 naar 54. Grays staat nu op de vierde plek, het was de zesde.
- Grays in het advies: van 238 naar 294 plaatsen.
- Achterstand van de beste Grays op de beste match: van 8,2 naar 7,6 punten.
- Nog open: in de prestatieroute kost het onbekende carbonpercentage een Grays-stick gemiddeld 7,5 punten op stickgevoel. De grootste volgende winst is het verifiëren van carbonpercentages bij Grays zelf, en niet een aanpassing aan de regels.

## 2026-10-13 — `ruleSetVersion v8-2026-10-13`: nieuwe lengtetabel

**Aanleiding:** we hebben onze tabel vergeleken met de maattabel van Grays en met een tweede tabel die de eigenaar vond (bron onbekend, alleen als controle gebruikt). Bij kinderen adviseert Grays 1–2 inch langer dan wij, en de tweede tabel ongeveer 1 inch korter. Onze tabel zit ertussen en blijft daarom het uitgangspunt. Voor lange spelers adviseren beide bronnen 37,5 en 38,5 inch, terwijl wij altijd 36,5 adviseerden.

**Wat:**
- Nieuwe rijen: 37,5 inch vanaf 185 cm en 38,5 inch vanaf 193 cm. Die grenzen volgen ongeveer Grays (184/193). De tweede tabel legt de grenzen lager (179/189); dat vangen we op met het alternatief.
- Elke rij met één maat noemt nu ook een maat die kan passen:
  - Kinderen (tot 163 cm): altijd de kortere buurmaat, nooit een langere. Zo blijft "niet op de groei kopen" overeind.
  - Volwassenen: de buurmaat aan de dichtstbijzijnde kant, dus 35 of 37,5 bij 36,5.
- Merken die alleen even maten maken, zoals de Grays Aura (26/28/30/32/34), vallen zo niet meer weg op één inch.
- De onzekerheid stijgt niet door deze buurmaat. Alleen op de onderste grens van een rij blijft de melding "op de grens tussen twee maten" staan.
- De tabel op /kennis/hockeystick-lengte-tabel komt uit dezelfde bron (`LENGTH_GUIDE` en `alsoFitsInch`) en heeft een kolom "Kan ook passen". Grays staat als bron onderaan.

**Gevolg:** de aparte "een maat korter"-fallback wordt bij kinderen bijna nooit meer gebruikt, omdat de kortere maat nu gewoon meetelt. Een stick in de buurmaat scoort wel lager op maat dan een stick in de hoofdmaat.

## 2026-10-13 — melding als er geen ambitieuze keuze is

**Wat:** heeft het advies geen "ambitieuze keuze", dan staat onder de sticks waarom niet (`noAmbitiousReason` in het adviesresultaat):
- `no_step_up`: in deze maat en dit budget is er geen stick die een verantwoorde stap verder gaat dan de beste match.
- `weak_fit`: zulke sticks zijn er wel, maar ze scoren onder de 60 punten.
- `brand_preference`: de plek is gebruikt voor een stick van het huidige merk of van een ander merk.

De adviesregels zelf zijn niet veranderd.

**Reden:** keuze van de eigenaar. Een ontbrekende derde stick moet niet lijken op een fout.

**Onderzocht: komt Brabo te vaak als beste uit?** Over alle profielen niet (54 van 426). Bij ervaren volwassenen met een budget vanaf €125 wint de Brabo Elite Five WTB LB wel in 33–64% van de gevallen. De reden: Brabo noemt hem zelf "for experienced players" en vermeldt expliciet 50% carbon. Daarmee is hij een van de weinige sticks in €125–250 met een bevestigd niveau "ervaren" én een bekend carbonpercentage. Concurrenten met een onbekend carbonpercentage krijgen de helft van de punten voor stickgevoel. Dit is niet aangepast: de data klopt, en een correctie per merk zou het advies sturen. De hefboom is meer geverifieerde carbonpercentages bij andere merken.

## 2026-10-13 — Conversie-rapport en Review-agent

**Conversie-rapport:** `src/analytics-report/conversion.ts` (pure functies, met tests) en `scripts/conversion-report.ts` (`npm run analytics:report`) halen elke maandag vóór de Orchestrator via de PostHog Query API (EU) de laatste 7 volle dagen op, naast de 7 daarvoor. Het rapport toont de stickwijzer-trechter, het afhaken per vraag (verplichte vragen in alle routes, in de volgorde van de START-route), de uitkomst van het advies (match of de reden van geen match), kliks naar bol.com per plek, linktype, stick en pagina, de homepage-blokken en dead en rage clicks. Bovenaan staan automatische signalen met lage drempels, omdat de site jong is. De workflow "Conversie-rapport" houdt één issue bij met label `conversie`; de Orchestrator leest het mee en zet signalen onder *Voor jou*.

**Meten zonder cookies:** PostHog draait cookieloos met een server-hash die elke dag wisselt. Een bezoeker is daardoor binnen een dag te volgen, niet over meerdere dagen; de trechter telt "bezoeker-dagen". Bewust geen cookies: een toestemmingsbanner maakt de data bij weinig verkeer kleiner en scheef, en de verkoop telt bol.com zelf. Heroverwegen bij ±1.000 stickwijzer-starts per maand en een vraag die alleen data over meerdere dagen beantwoordt. In cookieloze modus draait het botfilter van PostHog niet; het rapport filtert zelf bekende bot-user-agents en alle adressen behalve jouwhockeystick.nl (zoals Netlify-previews).

**Toegang:** secret `POSTHOG_PERSONAL_API_KEY` (personal API key met alleen "Query Read"), variabele `POSTHOG_PROJECT_ID`.

**Review-agent:** `.github/workflows/review.yml` beoordeelt elke PR die `src/content/` of `src/catalog/` raakt volgens `docs/review-agent.md`: brief, botsing met bestaande pagina's, bron per claim, geen vaste productcijfers in tekst, verboden taal, linkbeleid, en bij catalogus-PR's een steekproef van de specs tegen de bron (WebFetch). Hij zet één reactie in de PR (✅ of ⚠️ met genummerde punten) en werkt die bij een volgende run bij. Opnieuw beoordelen: label `herbeoordeel`. De Catalogus-aanvuller start de review zelf, omdat zijn PR's geen andere workflows starten.

**Bewust niet:** de review-agent wijzigt niets, keurt niets goed en schrijft nooit `@claude` (de workflow haalt het ook weg), zodat agents elkaar niet eindeloos aansturen. De eigenaar beslist of de content-agent de punten oplost. Geen review op pure code-PR's en niet op PR's uit forks.

## 2026-10-13 — Distributie via de Instagram-planner

**Besluit eigenaar:** geen aparte distributie-agent. De Instagram-planner (geplande Claude-taak, elke vrijdag; zie 2026-10-12 — Instagram-studio) doet de distributie. Een /kennis- of /blog-pagina waarvan `publishedAt` in de afgelopen 7 dagen valt en die nog geen post heeft, krijgt de eerstvolgende lege postdag (di, do of za); hooguit twee per run. De zes-weken-regel geldt daar niet. Daarna vult de planner de overige lege dagen zoals voorheen.

**Dashboard:** de rij "Distributie" in de Agent-regiekamer heet nu "Instagram-planner (distributie)" met status *Actief*. De taak draait niet in GitHub Actions, dus het dashboard toont geen runs voor deze rij.

**Bewust niet (nog):** Pinterest (staat op "later"), de nieuwsbrief (wacht op Brevo) en clubs (outreach staat op pauze). De eigenaar plaatst posts zelf; er gaat niets automatisch online.

## 2026-10-13 — Bow-profielvisual in "Low bow of mid bow"

**Wat:** een interactieve, schematische figuur op `/kennis/low-bow-vs-mid-bow`: kies een profiel (standaard, mid bow, pro bow/dynabow, low bow, extreme low bow) en zie waar het diepste punt van de kromming ongeveer ligt, met de andere profielen vaag ter vergelijking en de FIH-grens van 25 mm als lijn. Inline SVG, geen nieuwe dependency. Event `figure_interaction` om te zien of bezoekers de figuur gebruiken.

**Waarom zo:** naar aanleiding van de vraag of we sticks in 3D kunnen tonen (img2threejs). Een 3D-model per stick, nagetekend uit een productfoto, zou het bow-profiel raden en is dan een productclaim zonder bron; daarnaast beeldrechten en extra gewicht op mobiel. Een generieke uitleg zonder productkoppeling heeft die bezwaren niet.

**Bewust niet:** geen koppeling aan specifieke sticks en geen millimeters per profiel. De plek van het diepste punt is een redactionele weergave die het artikel volgt, geen meting; elk profiel is even diep getekend. Dat staat onder de figuur.

## 2026-10-14 — TikTok als test, met kort adres `/tiktok`

**Besluit eigenaar:** TikTok krijgt geen eigen strategie, maar een test van zes weken: de Reels voor Instagram gaan op dezelfde dag ook op TikTok (@jouwhockeystick). Evaluatie eind januari op sitebezoek per Reel uit TikTok tegenover Instagram; zie `docs/instagram.md` §9.

**Waarom niet meer:** de doelgroep (ouders van jeugdspelers) zit vooral op Instagram en Facebook; TikTok-gebruikers in Nederland zijn overwegend jonger dan 35, en jeugdspelers zijn een gevoelige doelgroep voor affiliate-content. Een eigen kanaal kost de eigenaar extra handwerk. Hergebruik van Reels kost vrijwel niets.

**Kort adres:** het account is persoonlijk (de zakelijke variant vraagt bedrijfsverificatie) en heeft geen klikbare link. De bio noemt daarom `jouwhockeystick.nl/tiktok`; dat adres stuurt tijdelijk (307) door naar `/stickwijzer` met UTM-tags voor TikTok (`next.config.ts`), zodat het bezoek in PostHog te herkennen is.

**Bewust niet:** de TikTok-pixel of een koppeling met TikTok Business (vraagt cookietoestemming en een andere privacyverklaring), promoten, bedrijfsverificatie.

## 2026-10-14 — Catalogus-hercontroleur

**Aanleiding:** de catalogus-controle meldt sticks die aan hun kwartaalcontrole toe zijn (bronbeleid §3), maar niemand voerde die uit. Bijna de hele catalogus (±87 sticks, gecontroleerd tussen 26 september en 13 oktober) valt tussen 26 december en 13 januari tegelijk aan.

**Wat:** `src/catalog/recheck.ts` (met tests) en `npm run catalog:recheck` kiezen elke week de sticks waarvan de kwartaalcontrole binnen 28 dagen valt, oudste eerst, hooguit 12. De workflow "Catalogus-hercontrole" draait elke donderdag; Claude controleert ze opnieuw bij de bron volgens `docs/catalogus-hercontroleur.md` en de workflow opent één PR (`hercontrole/<datum>`). Eén hercontrole-PR tegelijk; staat er nog een open, dan slaat hij de week over. Door de horizon van 28 dagen is de eerste run op donderdag 3 december. Bij 12 per week is de laatste groep (gecontroleerd 10–13 oktober) eind januari klaar, een paar weken na de vervaldatum; dat is zonder gevolg voor de site (verbergen gebeurt pas na 12 maanden). Sneller kan door `RECHECK_BATCH_SIZE` te verhogen.

**Gaten vullen:** per stick noemt de lijst welke gegevens ontbreken (carbonpercentage, bow-profiel, modeljaar). Noemt de bron ze nu wel, dan vult de hercontroleur ze in. Dat raakt het punt van 13 oktober: een onbekend carbonpercentage kost vooral Grays-sticks punten in het advies.

**Bewust niet:** sticks toevoegen of verwijderen, `bolNotSold`/`bolProductUrl` aanpassen, waarden schatten. Een onbereikbare of tegenstrijdige bron laat het veld en de datum ongemoeid en komt onder *Voor jou*.

## 2026-10-14 — Instagram-community: feedback ophalen en een volglijst van clubs

**Besluit eigenaar:** een agent voor de juiste volgers op Instagram. Eerst Instagram; de komende weken vooral **feedback ophalen**. Samenwerkingen met creators pas over ongeveer vier weken, na zijn sein.

**Wat:** de geplande taak *Instagram-community* (woensdag, of met de knop op de studio) volgt `docs/instagram-community.md`. Elke run:
- verwerkt de feedback die de eigenaar in de Instagram-studio noteert (zonder namen) tot hooguit 5 thema's met een voorstel;
- zet hooguit 3 story-vragen (poll, vraagsticker, quiz, slider) klaar, gekoppeld aan de posts van die week en het Conversie-rapport;
- stelt hooguit 5 clubaccounts voor om te volgen, alleen accounts die de club zelf op haar website noemt (via de KNHB-clubfinder).

Alles staat op de tab *Community* van de Instagram-studio; de eigenaar doet zelf het volgen, reageren en plaatsen.

**Bewust niet:**
- automatisch volgen, liken, reageren of DM'en (verboden door Meta, risico op een ban, en de doelgroep is voor een deel minderjarig);
- de Meta-API of instagram.com lezen (handboek Instagram §10);
- personen op de volglijst (alleen organisaties), winkels of merken;
- DM's of samenwerkingsvoorstellen aan clubs (club-outreach staat op pauze);
- Vlaanderen en TikTok-community (later, na een besluit van de eigenaar).

## 2026-10-14 — `ruleSetVersion v9-2026-10-14`: merk van de huidige stick altijd tonen als het kan

**Aanleiding:** de eigenaar koos "bij hetzelfde merk blijven" (Grays) en zag geen Grays in het advies. Uit metingen bleek dat het puntenminimum (60) daar niet de oorzaak was. Het lag aan de harde filters: binnen het budget, of op het juiste niveau in de geadviseerde maat, was er geen Grays.

**Wat:**
1. De best passende stick van het merk die door de filters komt, staat altijd in het advies. Het minimum van 60 punten vervalt.
2. Komt geen enkele stick van het merk binnen het budget, dan tonen we de best passende stick die aan alle andere filters voldoet (maat, niveau, veiligheid, leverbaarheid). Daarbij staat de melding `ABOVE_BUDGET`. Alleen de stick van het eigen merk kan zo boven budget komen.
3. Kan het echt niet, dan zegt het advies waarom (`missReason`): geen stick in deze maat, niet op dit niveau, te stijf voor de opgegeven techniek of niet leverbaar.

Er blijft altijd minstens één stick van een ander merk staan.

**Effect** (180 profielen die bij Grays willen blijven): Grays staat nu in 140 van de 148 adviezen, eerst in 136. De overige 8 zijn spelers van 158 cm in de prestatieroute: in 35 inch heeft Grays bij ons alleen een beginnersstick, en dat zegt het advies nu ook.

**Ook:** overal staat nu "aerial/scoopen" in plaats van "aerial(s)". Dat is opgenomen in de huisstijl (`docs/content-agent.md` §3).

## 2026-10-14 — optionele vragen dichtgeklapt

**Wat:** op elk scherm van de stickwijzer staan de optionele vragen samen in één dichtgeklapt blok: "Advies nog preciezer maken? · N extra vragen, optioneel: …". Dat blok staat onder de verplichte vragen. Heeft een van die vragen al een antwoord, bijvoorbeeld als je terugbladert, dan staat het blok open. Het openen wordt gemeten met het event `optional_questions_open` (met de scherm-id), zodat we zien of bezoekers de extra vragen gebruiken.

De vragen en de adviesregels zelf zijn niet veranderd. De vragen over het merk van de huidige stick zitten ook in dit blok.

**Reden:** keuze van de eigenaar. De vragenlijst was voor de gemiddelde bezoeker te overweldigend.

## 2026-10-14 — `ruleSetVersion v10-2026-10-14`: eigen merk altijd eerste keuze; merkvraag verplicht

**Wat (keuze eigenaar):**
- **Merkvragen verplicht.** "Van welk merk is de huidige stick?" is verplicht zodra iemand een huidige stick heeft. "Wil je bij hetzelfde merk blijven?" is verplicht zodra het merk bekend is. Beide staan dus niet meer in het blok met extra vragen. "Wat bevalt" en "wat moet anders" blijven extra vragen.
- **Eigen merk altijd eerst.** Kiest iemand "Ja, liefst hetzelfde merk", dan bestaat het advies uit twee sticks:
  1. "Eerste keuze: jouw merk", met de tekst "Je wilt bij Grays blijven. Daarom adviseren we de Grays X."
  2. "Kijk ook eens naar", met de best passende stick van een ander merk.
- **Filters versoepeld voor het eigen merk.** Dat geldt alleen voor de stick van dat merk, in deze volgorde: eerst het budget, dan het niveau. Er staat dan een zichtbare melding bij (`ABOVE_BUDGET`, `LEVEL_MISMATCH`). Maat, gegevens, veiligheid en leverbaarheid worden nooit versoepeld. Heeft het merk geen stick in de geadviseerde maat, dan zegt het advies dat.
- **Eerlijk bij een minder goede match.** Scoort de stick van het eigen merk onder de 70, dan staat er dat hij op een paar punten minder goed past. Het advies krijgt dan ook de melding "minder zeker".
- **Melding over de ambitieuze keuze** wordt bij merkvoorkeur niet getoond.
- **Extra-vragenblok:** het woord "optioneel" is weg uit de samenvatting.

**Afweging:** de eigenaar wil dat een merkvoorkeur altijd terugkomt in het advies. Daar staat tegenover dat de eerste keuze niet altijd de best passende stick is. Dat maken we zichtbaar met de meldingen en met het alternatief van een ander merk. Een test bewaakt dat een speler die bij Grays wil blijven altijd een Grays als eerste keuze krijgt, zolang Grays in die maat een stick heeft.

## 2026-10-14 — "Waarom zoek je nu een nieuwe stick?" alleen bij een huidige stick

**Wat (keuze eigenaar):** deze vraag verschijnt alleen als de speler al een stick heeft, en is dan verplicht. Zonder stick is het altijd een eerste stick, dus de vraag zegt dan niets. De optie "Eerste stick" is uit de antwoorden gehaald. De waarde `first_stick` blijft in het schema, zodat oude opgeslagen antwoorden geldig blijven. De adviesregels gebruiken deze vraag niet; alleen de uitleg verandert.

## 2026-10-14 — `ruleSetVersion v11-2026-10-14`: eerst de stick, dan de maat; niveau uit de antwoorden

**Aanleiding:** de eigenaar zag dat de stickwijzer kinderen in een selectieteam, met 4 of meer seizoenen, vaak een beginnersstick adviseerde. Een doorrekening van 702 scenario's (3 spelertypes × 13 lengtes × 3 routes × 6 budgetten) bevestigde dat:
- Het niveau kwam alleen uit de gekozen route. Speelniveau, seizoenen, trainingen en techniekcijfers telden niet mee.
- Maat leverde iedere stick die door het filter kwam dezelfde 20–30 punten op.
- Een beginnersstick verloor bij een gevorderde speler maar 8 punten en heette dan nog "beste match".
- In de prestatieroute gaf de stickwijzer voor kinderen tot 33 inch geen advies, omdat er in die maten alleen beginnerssticks zijn.

**Wat (keuze eigenaar):**
- **Niveau uit de antwoorden.** De route bepaalt alleen nog welke vragen we stellen (`derivePlayerBand` in `playerContext.ts`).
  - Minder dan één seizoen: beginner.
  - Jeugd tot en met 15: de leeftijd is het uitgangspunt. Onder 11 jaar beginner, 11–15 jaar gevorderd.
  - Vanaf 16: gevorderd.
  - Eén niveau hoger bij een prestatiesignaal: de prestatieroute, selectie-, competitief of topniveau, of 4+ seizoenen met een zekere aanname. Niet als de speler de aanname of de basis nog leert.
  - Kinderen onder 11 zonder voorkeur voor stickgevoel krijgen "zacht", tenzij er een prestatiesignaal is.
- **Maat is geen score meer, maar de laatste controle.** De engine kiest eerst op de stick zelf (niveau, doelen, bow-profiel, gevoel, budget) en kijkt daarna of de stick er in de geadviseerde maat is. De maatpunten zijn verdeeld over de kenmerken:

  | Onderdeel | Start | Ontwikkel | Prestatie |
  |---|---|---|---|
  | Ervaring / controle | 35 | 30 | 20 |
  | Doel / acties | 20 | 25 | 30 |
  | Bow-profiel | 15 | 20 | 20 |
  | Stickgevoel | 15 | 15 | 20 |
  | Budget | 15 | 10 | 7 |
  | Beschikbaarheid | 0 | 0 | 3 |

  Bij een gelijke score gaat de geadviseerde maat voor de tweede maat. Een langere stick dan geadviseerd blijft bij kinderen uitgesloten.
- **Te simpel kost punten, te moeilijk blijft een filter.**
  - Op niveau 100% van de ervaringspunten, één niveau eenvoudiger 50%, twee niveaus eenvoudiger 10%.
  - Een stick buiten het niveaubereik naar beneden (een beginnersstick voor een ervaren speler) valt niet meer weg, maar is nooit "beste match". Hij heet dan "dichtstbijzijnde optie", met de melding `BELOW_LEVEL`.
  - De beste match is de hoogst scorende stick binnen het niveaubereik die minstens 70 haalt.
  - Een stick boven het niveau van de speler blijft uitgesloten, net als de veiligheidsregels.
- **Eerlijk als de beste stick niet in de maat bestaat** (`bestModelOtherSize`). Past een stick qua niveau beter, of scoort hij minstens 10 punten hoger, maar bestaat hij niet in de geadviseerde maat, dan noemt het resultaat hem. Het gaat om sticks met een maat binnen 2 inch van het advies. Bij kinderen staat erbij dat ze geen langere maat moeten kiezen.
- **Veel te goedkoop telt mee.** Kost een stick minder dan de helft van de onderkant van het budget, dan krijgt hij 40% van de budgetpunten (was 80%).
- **Merkbonus.**
  - De +12 geldt alleen voor sticks binnen het niveaubereik van de speler.
  - Er wordt gerangschikt op de score zonder plafond. Het plafond van 100 maakte sticks van het eigen merk vaak gelijk, waarna de goedkoopste won in plaats van de best passende.
  - Bij merkvoorkeur gaat een stick van dat merk op niveau (desnoods boven budget) voor een stick van dat merk die te simpel is.
- **Resultaat:** het resultaat noemt nu voor welk niveau we adviseren, en waarom.
- **Methodiek:** de methodiekpagina is bijgewerkt.

**Afwijking van de specificatie:** §6.2 geeft maat 20–30 punten. Dat volgen we bewust niet meer (zie hierboven).

**Effect** (dezelfde 702 scenario's, met de catalogus van vandaag):
- Selectiekind tot 158 cm, route "Volgende stick": een beginnersstick als "beste match" in 1 van de 60 gevallen (was 50). Zijn er in die maat alleen beginnerssticks (tot en met 33 inch), dan heet de stick nu "dichtstbijzijnde optie", met de melding erbij.
- Prestatieroute voor kinderen tot 158 cm: altijd een advies (was 50 van de 60 keer geen advies).
- Beginner (minder dan één seizoen) in de prestatieroute: beginnerssticks (was: sticks voor gevorderden).
- Volwassen ervaren speler, route "Volgende stick": in 13 van de 18 gevallen een stick voor ervaren spelers (was 0).

**Nog open:** het gat in de catalogus (geen gevorderde juniorsticks tot en met 33 inch). Dit is een aparte opdracht voor de Catalogus-aanvuller.

## 2026-10-16 — Video-pilot: explainers met Remotion

**Besluit eigenaar:** explainer-video's voor YouTube en Reels, als pilot van zes weken met één onderwerp (*Welke lengte hockeystick?*). De eigenaar uploadt zelf.

**Wat:**
- Map `video/` met een los Remotion-project (video in code, React). Eigen `package.json`, buiten de site-build, lint en typecheck van de root. De video's importeren `LENGTH_GUIDE`, de huisstijlkleuren en de lettertypen uit de repo, dus ze kloppen na een nieuwe render altijd met de site.
- Twee video's en een thumbnail: een Short (9:16, ±31 s) voor YouTube Shorts, Instagram/Facebook Reels en TikTok, en een uitleg (16:9, ±55 s) met de hele tabel voor YouTube.
- Workflow *Video renderen* rendert bij elke PR die `video/` raakt en zet de bestanden als download bij de run.
- Kort adres `/youtube` (307) naar de stickwijzer met `utm_source=youtube&utm_medium=video`, zoals `/tiktok`.
- Handboek `docs/video.md`, uploadteksten in `video/teksten/`, sjabloon *Video-brief*.

**Waarom Remotion:** het past in de bestaande stack (TypeScript, React), Claude kan het schrijven en de cijfers komen uit dezelfde bron als de site. Gratis voor een individu of een bedrijf tot 3 medewerkers; bij groei is een licentie nodig.

**Bewust niet:** voice-over (de eigenaar kan die zelf inspreken), muziek, mensen in beeld, AI-avatars, automatisch uploaden of een YouTube-API, YouTube-embeds op de site (cookies). Nog geen wekelijkse video-agent: eerst de evaluatie eind november.

## 2026-10-16 — Video's levendiger, met eigen muziek

**Besluit eigenaar:** de pilotvideo was te rustig; meer tempo en een standaard muziekje eronder.

**Wat:** eigen house-nummer (≈128 BPM, Am–F–C–G) en geluidseffecten, in code gemaakt met `video/audio/genereer.py` en opgeslagen in `assets/video/`. Scènes duren een heel aantal beats, met overgangen op de beat, tekst die woord voor woord binnenkomt, tellers, sticks die invallen, een voortgangsbalk en een openingsslag met de bal. De Short is ingekort tot ±24 s, de uitleg tot ±46 s. Er komt ook een Short *zonder muziek* voor wie in Instagram of TikTok zelf een nummer kiest.

**Waarom eigen muziek:** geen licentie, geen naamsvermelding en geen kans op copyright-claims, op elk platform. Een eerste versie met een pentatonische melodie klonk volgens de eigenaar "Chinees"; die melodie is vervangen door akkoorden en een arpeggio.

## 2026-10-16 — PassaSports-partnerlinks via TradeTracker

**Wat:** het affiliateprogramma van PassaSports is goedgekeurd. Het loopt via TradeTracker: campagne "Passasports.nl", met deeplinking en referentietracking.
- **Koopknop:** sticks die alleen PassaSports verkoopt (`isPassaSportsOnly`) krijgen nu een knop "Bekijk en koop bij PassaSports". Die vervangt de melding "koppeling volgt".
- **Linkformaat:** overgenomen van een link die op 2026-10-16 met de linkgenerator in TradeTracker is gemaakt: `https://www.passasports.nl/tt/passa-nl/?tt=39608_12_517408_<referentie>&r=<pad>`. Een test bewaakt dat de site precies die link maakt.
- **Referentie:** de plek op de site (stickwijzer, productpagina, catalogus, vergelijk, zaalkeuze), net als de sub-ID bij bol.com. Zo zie je in TradeTracker waar verkopen vandaan komen.
- **Alleen productlinks:** zonder productpagina is er geen knop. We linken nooit naar een zoekpagina van PassaSports.
- **Linkattributen:** de knop krijgt `rel="noopener noreferrer sponsored"`. Bronlinks naar passasports.nl blijven `nofollow`.
- **Vermelding:** de partnerlinkzin noemt nu bol.com én PassaSports. Bij de knop staat "Niet te koop bij bol.com, wel bij PassaSports. PassaSports is dan de verkoper." De methodiekpagina legt het uit.
- **Bij bol.com én PassaSports:** zo'n stick houdt alleen de bol.com-knop.
- **Commissie:** wordt nergens in de code of tekst aangenomen.

**Nog open:** de privacytekst noemt alleen het bol.com Partnerprogramma. Die passen we alleen aan op uitdrukkelijke opdracht van de eigenaar.

## 2026-10-16 — twee koopknoppen als bol.com én PassaSports de stick verkopen; privacytekst bijgewerkt

**Wat (keuze eigenaar):**
- **Koopknoppen:** een stick krijgt een knop voor elke winkel die hem verkoopt.
  - Bij beide winkels: "Bekijk en koop op bol.com" (gevulde knop) en "Bekijk en koop bij PassaSports" (omlijnde knop).
  - Bij één winkel: alleen die knop.
  - De prijsregel wordt dan "bekijk actuele prijs bij bol.com of PassaSports".
- **Sticks gekoppeld:** 17 sticks uit de catalogus die PassaSports ook verkoopt, hebben nu een `passaSportsProductUrl`, gecontroleerd op 2026-10-16: pagina bestaat, juiste model, leverbaar. Het gaat om:
  - Grays: 4i, 6i, AC500, AC600, AC700, AC800, DB 10, JB 10, JB3Xi en PB 11+;
  - adidas Fabela .30;
  - Osaka Pro Tour 40 2.0 Lowbow;
  - Princess Competition 10 Star LowBow Indoor Junior;
  - Reece Noxx 600, Ritual Specialist 55, TK Maxi Junior en Y1 LB X.2.
- **Bewust niet gekoppeld (twijfel):**
  - Indian Maharadja Blade 10: PassaSports verkoopt de ProBow, wij hebben de midbow.
  - Indian Maharadja Pro 10 Junior en JDH X93 Pro Bow: meerdere jaargangen of uitvoeringen.
  - Osaka Pro Tour GF 2.0 Junior: PassaSports noemt een "Grow Bow", wij een midbow.
  - TK 3 Control Bow Junior Indoor: modelnaam niet eenduidig.
  - Princess Premium 4K 10 Star: bij PassaSports alleen als zaalstick.
- **TK Maxi Junior:** de link gaat naar de roze uitvoering. PassaSports heeft een aparte pagina per kleur.
- **Privacytekst** (in opdracht van de eigenaar): een alinea erbij over PassaSports en TradeTracker, die na een klik cookies kunnen plaatsen voor de toeschrijving. De doorklikzin noemt nu ook PassaSports.

## 2026-10-16 — PassaHockey-knop in eigen rood; pagina "Waar koop je een hockeystick?"

**Wat (keuze eigenaar):**
- **Knop:** "Bekijk en koop bij PassaHockey". De link landt in de hockeywinkel van PassaSports, die zichzelf PassaHockey noemt.
- **Kleur:** het rood van PassaHockey, `#ED003B` (token `passa`, knopvariant `passa`). Witte tekst haalt daarop een contrast van 4,5:1 (WCAG AA). Bij hover wordt het donkerder (`#C40031`).
- **Teksten:** zichtbare winkelteksten noemen nu PassaHockey: de partnerlinkzin, de prijsregel, de privacytekst, de methodiekpagina, de footer en "Over ons". Waar het om de verkoper gaat, staat "PassaHockey (PassaSports)".
- **Nieuwe pagina** `/kennis/waar-koop-je-een-hockeystick`:
  - Een stick koop je overal; via de site kun je bestellen bij bol.com of PassaHockey.
  - Een vergelijkingstabel met: soort winkel, wie verkoopt, verzendkosten, retourneren en bezorging. Gecontroleerd op 2026-10-16, met bronnen onderaan.
  - Een korte uitleg dat we via partnerlinks een klein bedrag verdienen, dat jij hetzelfde betaalt, en dat het advies er niet door verandert.
  - Aantallen sticks per winkel, berekend uit de catalogus.
  - Link vanuit de footer en de methodiekpagina.
- **Huisstijl:** de regel "bol.com is de enige winkel" in `docs/content-agent.md` is vervangen door "partnerwinkels bol.com en PassaHockey".

## 2026-10-16 — "sleeppush" in plaats van "dragflick"

**Wat (keuze eigenaar):** overal waar bezoekers het zien, staat nu "sleeppush": in de vragen en antwoordopties van de stickwijzer, de schermtitel, de uitleg bij het advies, de methodiekpagina en de sterke punten van de Ritual Specialist 55. Letterlijke citaten van merken en winkels ("drag flicking") blijven staan. De interne codes (`dragflick`, `skill_dragflick`) zijn niet veranderd, zodat opgeslagen antwoorden en analytics blijven werken. De regel staat ook in de huisstijl (`docs/content-agent.md` §3).

## 2026-10-17 — PassaHockey-productfeed: koppelen, aanvullen en controleren

**Wat (opdracht eigenaar: "verwerk naast bol.com ook de sticks via PassaSports in de catalogus"):**
- **Bron:** de productfeed "PassaHockey" (#2490853) van de TradeTracker-campagne Passasports.nl, in XML, elke nacht bijgewerkt. Per maat en kleur één regel (ca. 23.500), waarvan ca. 800 stickpagina's. De feed-URL bevat alleen ons site-ID (517408, staat ook in elke partnerlink) en het feed-ID; hij is geen geheim en staat in `src/catalog/passaFeed.ts`. Geen scrapen: de sitemap van PassaSports weigert automatische toegang (HTTP 403).
- **`npm run passa:feed`** (alleen lezen) legt de feed naast de catalogus en maakt een rapport met drie delen: onze PassaHockey-links die uitverkocht of verdwenen zijn, koppelvoorstellen (onze stick zonder link, zelfde merk/model/junior-senior/veld-zaal in de feed) en leverbare sticks die we nog niet hebben.
- **Matchen:** op modelnaam, niet op EAN (de catalogus heeft geen EAN's). Schrijfwijzen worden gelijkgetrokken ("DB 8" = "DB8" = "Dynabow 8", "JB 12+" = "JB+ 12", "Pro Bow" = "ProBow", "LB" = "LowBow"). Een voorstel is nooit automatisch een koppeling: de Catalogus-aanvuller controleert model, bow en jaargang.
- **Catalogus-aanvuller (dinsdag):** krijgt naast `gaps.md` (bol.com) nu `passa.md`. Per PR maximaal 10 koppelingen en, zoals voorheen, maximaal 2 nieuwe sticks, nu ook uit het assortiment van PassaHockey. Een nieuwe stick die bol.com niet verkoopt, krijgt `bolNotSold` en alleen de PassaHockey-knop. Draait ook als de marktmeting ontbreekt; valt de feed uit, dan gaat het bol.com-deel gewoon door.
- **Catalogus-controle (maandag):** het issue krijgt een blok "Onze PassaHockey-links" met uitverkochte en verdwenen links.
- **Marktverkenner:** leest PassaSports voortaan uit de feed (stickpagina's) in plaats van de sitemap. De eerste week is voor PassaSports een nulmeting.
- **Nu gekoppeld (12 sticks):** alleen voorstellen met precies één PassaHockey-pagina én een "van"-prijs die binnen €5 van onze adviesprijs ligt (zelfde jaargang). Grays JB 6, JB 12+, DB 5, JB 8, PB 8, MB 8, MB 7, PB10Xi en DB2Xi; Princess Competition 1 Star ProBow; Brabo G-Force Elite X One LB JR; Reece Alpha JR. De overige voorstellen (o.a. JDH X93/X1, Brabo Elite Five en X One, Grays DB 6/DB 8/DB 10+) laten we aan de wekelijkse controle met de hand.
- **Geen kortingen:** de feed bevat een "van"-prijs. Die gebruiken we alleen om jaargangen te vergelijken, nooit als doorgestreepte prijs of besparing op de site (Omnibus-richtlijn).
- **Foto's uit de feed (keuze eigenaar):** toegestaan, met `imageSourceUrl` naar de PassaHockey-pagina. Volgorde bij een nieuwe stick: merkfoto, dan bol.com, dan PassaHockey. Nu toegevoegd bij de zes sticks die alleen PassaHockey verkoopt en nog geen foto hadden: Malik LowBow 2 en LowBow 4 Junior, Osaka Midbow Hout Indoor Junior en Probow GF Indoor Junior, Y1 Indoor Mid Bow W1 en Y1 Indoor Low Bow C50.
- **Y1 Indoor Low Bow C50 (keuze eigenaar):** de 2026/2027-uitvoering staat niet meer in de feed. De stick wijst nu naar de 2025/2026-uitvoering "Y1 Indoor IL.C50", met maat (37,5 inch), prijs (€124,95) en modeljaar 2025 uit de feed.

## 2026-10-17 — Social-studio: één kalender voor alle kanalen, wekelijkse video

**Besluit eigenaar:** zo veel mogelijk door een agent laten doen, één keer per week vooruit plannen, en alles in één kalender zien.

**Wat:**
- De *Instagram-studio* heet nu **Social-studio**: dezelfde pagina en database, plus een weekkalender met alle kanalen. Dat zijn Instagram + Facebook (post), Reel, YouTube Shorts, YouTube en TikTok. Per kanaal staat de status *klaar*, *ingepland* of *geplaatst*. Een blok *Plan de week in* laat per programma (Meta Business Suite, YouTube Studio, TikTok Studio) zien wat nog ingepland moet worden.
- **Woensdag = video.** De *Social-planner* (voorheen Instagram-planner, elke vrijdag) schrijft voor elke woensdag een videoscript met de teksten per kanaal (collection `videos`). De studio animeert het in de browser in de huisstijl, met onze eigen muziek, en de eigenaar downloadt een MP4 (Short 9:16 en YouTube 16:9) plus de thumbnail. Regels: `docs/video.md` §7.
- Ingeplande items springen na het geplande moment vanzelf op *geplaatst*. Zo hoeft de eigenaar alleen in het weekend te klikken.

**Waarom in de browser en niet via GitHub:** geen PR, merge of render-run per video. De planner schrijft alleen data, net als bij de posts. Remotion in `video/` blijft er voor video's met een eigen animatie.

**Bewust niet:** automatisch plaatsen of een koppeling met de API's van Meta, YouTube of TikTok. Plannen doet de eigenaar zelf, in de eigen programma's van de platforms.
## 2026-10-17 — Bulkimport van het PassaHockey-assortiment

**Wat (keuze eigenaar):** alle sticks die PassaHockey levert en die nog niet in de catalogus staan, komen in één keer op de site. Doel: de stickwijzer en de catalogus adviseren uit het hele aanbod in plaats van uit 87 sticks.
- **Wat erin komt:** leverbare stickmodellen (kleuren samengenomen) van merken in onze catalogus, plus Nike en Yibbi. Niet: keepersticks, accessoires, babysticks, sticks met alleen een artikelcode als naam, sticks waarvan veld/zaal onbekend is, en sticks met een bekend modeljaar vóór 2025.
- **Modeljaar:** de feed heeft geen modeljaar. Alleen bij Y1, Ritual en Indian Maharadja staat het jaar betrouwbaar in de artikelcode; daar vullen we `modelYear` in en vallen oudere collecties af. Bij de andere merken blijft het jaar leeg (nooit gokken); "nu leverbaar" is daar de maatstaf.
- **Specs uit de feed:** kromming uit "Type kromming" in de omschrijving, anders uit de naam; spreken die elkaar tegen, of is het een kromming die we niet kennen (late bow, control bow), dan blijft het leeg. Carbonpercentage uit "Carbonpercentage"/"Percentage carbon". Lengtes, prijs (laagste verkoopprijs), voorraad, veld/zaal, junior/senior en foto uit de losse velden. Bron overal: de PassaHockey-pagina (`partner-shop`).
- **Eigen inschattingen (gelabeld):** niveau uit carbon en prijs (≥70% carbon of ≥ €200: ervaren; ≥30% of ≥ €80: gevorderd; anders beginner); positie uit de kromming; sterke en aandachtspunten uit vaste, genuanceerde zinnen. Elke stick meldt dat de gegevens van PassaHockey komen en nog niet met het merk zijn vergeleken.
- **Koopknop:** alleen PassaHockey. bol.com is voor deze sticks niet gecontroleerd; daarom geen bol.com-knop (een zoeklink kan op een ander product landen) en ook geen tekst "niet te koop bij bol.com", maar "PassaHockey (PassaSports) is de verkoper".
- **Google:** pagina's van geïmporteerde sticks krijgen `noindex` en staan niet in de sitemap, omdat ze sjabloonteksten hebben en de site al pagina's op "Gevonden – niet geïndexeerd" heeft. Ze tellen pas mee als een stick met de hand is verrijkt (dan verdwijnt `feedImport`).
- **Waar ze verschijnen:** stickwijzer, `/sticks` (met merkfilter), de lijst op `/zaalsticks`, `/vergelijk`, vergelijkbare sticks en hun eigen productpagina. Niet in kennisartikelen, op de homepage, in de zaalkeuzehulp (die draait in de browser; klein houden) en in de sitemap.
- **Bijhouden:** `npm run passa:import` schrijft `src/catalog/imported/passahockey.ts`. De workflow PassaHockey-sync draait elke woensdag en opent een PR als prijzen, voorraad of het assortiment veranderen; de eigenaar merget (15 Netlify-credits per merge). Breekt de feed af (minder dan 200 sticks), dan stopt de import en blijft de catalogus staan.
- **Eerste import (17 oktober):** 545 sticks (412 veld, 133 zaal; kromming bekend bij 422, carbon bij 354, foto bij alle). Niet opgenomen: 24 (18 met een modeljaar vóór 2025, 6 met alleen een artikelcode als naam).
- **Live gezet zonder preview-review**, op uitdrukkelijke opdracht van de eigenaar ("push direct naar Netlify"), na een groene kwaliteitscontrole.

## 2026-10-18 — documentatie opgeruimd

**Wat (opdracht eigenaar):**
- **`docs/README.md` is de inhoudsopgave.** De `README.md` in de root beschrijft nu het project in plaats van de standaardtekst van Next.js.
- **Spec in de repo:** de leidende specificatie staat nu in de repo als `docs/spec/keuzehulp-instructie-v1.1.md`. Eerst stond ze alleen lokaal, buiten git, waardoor de agents op GitHub haar niet konden lezen. Het oude addendum over bronverwijzingen zit volledig in v1.1 (hoofdstuk 9) en staat daarom niet in de repo.
- **Merkinstructie in de repo:** `docs/merkinstructie.md`, eerst alleen lokaal.
- **Verplaatst naar `docs/`:** `docs/source-policy.md` en `docs/business-model.md` uit de root, en `docs/archief/partner-pitch.md` naar `docs/archief/`. Alle verwijzingen zijn bijgewerkt, ook in de agent-prompts van de workflows.
- **`CLAUDE.md` bijgewerkt naar de werkelijkheid:**
  - twee partnerwinkels (bol.com en PassaHockey);
  - het event `retailer_click`;
  - richtprijzen uit merk- of winkelbron;
  - geen verwijzing meer naar het niet-bestaande `docs/test-mvp-scope.md`;
  - een nieuwe sectie "Documentatie".
- **`docs/business-model.md`:** een sectie "Huidige situatie: twee partnerwinkels" vervangt het verouderde plan met het mailto-formulier.

## 2026-10-18 — Instagram-token automatisch verversen

**Wat (opdracht eigenaar):** de workflow "Instagram-token verversen" draait op de 1e van elke maand. Zo verloopt het token niet meer na 60 dagen, wat anders rond 11 december was gebeurd. De workflow:
1. leest het token voor productie uit Netlify (`INSTAGRAM_ACCESS_TOKEN`);
2. vraagt Instagram om een nieuw token (`refresh_access_token`);
3. zet het nieuwe token terug in Netlify;
4. start een nieuwe deploy.

**Hoe het veilig blijft:**
- Het token komt nooit in een log of in de code.
- Benodigd: de GitHub Secrets `NETLIFY_AUTH_TOKEN` en `NETLIFY_SITE_ID`.
- Mislukt het, bijvoorbeeld omdat het token al verlopen is of omdat de variabele in Netlify als geheim gemarkeerd staat, dan faalt de workflow en mailt GitHub de eigenaar.

**Kosten:** één extra deploy per maand.

## 2026-10-18 — "Hoe denkt dit merk over sticks?" op /merken

**Wat (opdracht eigenaar):** elk merkprofiel kan een onderwerp "Hoe denkt [merk] over sticks?" hebben (`philosophy` in `src/content/brands.ts`).
- **Bron:** alleen de eigen website van het merk, gecontroleerd op 2026-10-18. De tekst zegt steeds wat het merk zelf beweert ("volgens Grays …"). Het is geen oordeel van ons en geen bewezen effect. De bronnen staan per merk eronder.
- **Ingevuld:**

  | Merk | Waar het over gaat |
  |---|---|
  | Grays | vorm eerst, elf bows, geschiedenis en AeroCore |
  | Brabo | praktijkervaring, stijfheidsschaal 1–10 |
  | Princess | carbon, curve, details en star rating |
  | Ritual | een stick per speelstijl, klein assortiment, prototypes |
  | Y1 | samen met spelers ontwikkeld, klimaatneutraal volgens het merk |
  | Osaka | design als startpunt |
  | The Indian Maharadja | design en kwaliteit; techniek legt het merk niet uit |
  | Yibbi | zelfvertrouwen, stick getest op gevoel en balans |

- **Leeg (geen uitleg op de eigen site):**

  | Merk | Reden |
  |---|---|
  | adidas | site blokkeert bezoek |
  | JDH | site gaat over sportkleding |
  | Reece | site gaat over teamkleding |
  | TK | alleen productbeschrijvingen |
  | Malik, Nike | niets gevonden over hun sticks |
  | Scoop, Stag, Ravi, Csign | geen eigen website |

- **Test:** `src/content/brandPhilosophy.test.ts` bewaakt dat de bronnen geen winkel of derde partij zijn.

## 2026-10-18 — Verkooprapport (alleen aantallen)

**Wat:** de workflow "Verkooprapport" draait op maandag, vóór de orchestrator. Het rapport komt in één issue met het label `verkoop`.
- **Bronnen:** de bol.com Affiliate Reporting API (`promotion-report`) en het referentierapport van TradeTracker (`getReportReference`, campagne 39608, site 517408).
- **Inhoud:**
  - kliks en bestellingen per plek op de site (sub-ID of referentie);
  - de tien meest aangeklikte sticks bij bol.com;
  - de vergelijking met de week ervoor.
- **Geen bedragen (keuze eigenaar):** de repository is openbaar, dus omzet en commissie staan er niet in. Een test bewaakt dat. De bedragen zie je in de portalen zelf.
- **Als een bron faalt:** dat staat in het rapport, en het andere deel gaat gewoon door. De sleutels komen nooit in het rapport of in een log.
- **Plek per klik:** links die geen bekende plek meesturen, zoals de testlink uit het bol-dashboard, staan onder "Overig".
- **PassaHockey per stick:** TradeTracker toont niet per stick, omdat onze links alleen de plek meesturen.
- **Ongetest:** het formaat van de TradeTracker-respons is gebouwd volgens de WSDL, maar nog niet met echte gegevens geprobeerd. De eerste run laat zien of het klopt.

## 2026-10-19 — Test: explainer-video met AI-presentator (Colossyan)

**Besluit eigenaar:** naast de animatievideo's één explainer met een AI-presentator testen, over de kromming van de stick (`/kennis/low-bow-vs-mid-bow`). Kromming gekozen boven carbon: er staat al een pagina live, het onderwerp is goed in beeld te brengen, en veel merken noemen geen carbonpercentage.

**Tool:** Colossyan (Europees bedrijf, goedkope instap, PowerPoint-import waarbij de sprekersnotities de tekst van de avatar worden). HeyGen viel af omdat het een Amerikaans bedrijf is; een avatar is biometrische data. Claude zelf maakt geen realistische mensen of stemmen.

**Regels:** zie `docs/video.md` §9. Stock-avatar of de eigenaar zelf, AI-vermelding in beeld en in de gesproken tekst, AI-label op elk platform (EU AI Act art. 50, van toepassing sinds 2 augustus 2026). De eigenaar maakt en uploadt zelf.

**Afwijking:** `docs/video.md` §3 sloot AI-avatars en mensen in beeld uit; voor deze ene test geldt een uitzondering. Evaluatie eind november, samen met de video-pilot.

## 2026-10-19 — carbonpercentages van Grays uit de PassaHockey-feed

**Aanleiding (eigenaar):** Grays is een veelgebruikt merk, maar kwam weinig als advies uit de stickwijzer. Een belangrijke oorzaak (zie 2026-10-12 en 2026-10-13): bij de meeste Grays-sticks ontbrak het carbonpercentage, waardoor ze voor stickgevoel maar de helft van de punten kregen.

**Wat:** 15 handmatig beheerde Grays-veldsticks hebben nu een carbonpercentage uit de productfeed van PassaHockey (`source: 'partner-shop'`, gecontroleerd op 2026-10-19).

| Stick | Carbon |
|---|---|
| DB 5 | 30% |
| DB 6, JB 6 | 40% |
| AC500, MB 7 | 50% |
| AC600 | 60% |
| AC700, MB 8, PB 8 | 70% |
| AC800 | 80% |
| DB 10, DB 10+, JB 10, JB 12+, PB 11+ | 95% |

Bij DB 8 en JB 8 (al 70% van twee winkels) bevestigt de feed die waarde.

**Waarom de feed en niet bol.com:**
- De feed is compleet en volgt een vast patroon in de nummering van Grays (4 = 20%, 5 = 30%, 6 = 40%, 7 = 50%, 8 = 70%, 9 = 90%, 10 = 95%).
- Hij komt overeen met de waarden die het bronnenoverzicht van de eigenaar als expliciet noemde (DB 8 en JB 8: 70%).
- bol.com toont bij 9 van de 15 sticks 0%, een standaardwaarde die niet kan kloppen voor een composietstick. Bij de overige wijkt bol.com af: DB 5 50%, JB 6 60%, en 100% bij DB 10, JB 10 en PB 11+. Het label van elke stick vermeldt de afwijkende bol-waarde.
- Eén feedwaarde is bewust niet gebruikt: Midbow 7 Junior 5%, een kennelijke fout. Die stick staat ook niet in onze handmatige catalogus.

Het aandachtspunt "carbonpercentage niet vermeld" is vervangen door "Grays vermeldt het carbonpercentage zelf niet; het komt van PassaHockey".

**Effect** (simulatie met 435 antwoordcombinaties, zelfde engine):

| | Voor | Na |
|---|---|---|
| Grays als beste match | 81 | 123 |
| Grays in het advies (alle plekken) | 229 | 297 |

Geen merkbonus en geen wijziging in de adviesregels; alleen de data is vollediger.

**Tests:** twee tests gebruikten de JB 6 als voorbeeld van een stick zonder carbonpercentage. Ze gebruiken nu een variant zonder carbon.

## 2026-10-19 — homepage: foto's in de hero

**Wat (keuze eigenaar):** de hero toont twee foto's van een jeugdspeelster: de dochter van de eigenaar, gepubliceerd met toestemming.
- **Foto's:** beide vierkant bijgesneden. Alle metadata (EXIF) is verwijderd.
- **Wisselen:** om de 10 seconden met een zachte overgang, zonder knoppen. Het doel is dat er iets beweegt op de homepage.
- **Labels:** de drie redenen-labels staan op desktop linksboven op de foto, op mobiel eronder, zodat ze stick en bal niet bedekken.
- **Logo-embleem:** het geanimeerde logo zit niet meer in de hero. De code blijft bestaan.

**Afwijking WCAG 2.2.2 (keuze eigenaar):** bij beeld dat langer dan 5 seconden vanzelf beweegt, vraagt de norm een pauzeknop. Die is er bewust niet. Ter compensatie:
- de wissel pauzeert zolang de muis op de foto staat;
- na drie rondes (een minuut) stopt het wisselen;
- bij "minder beweging" (`prefers-reduced-motion`) staat de foto stil.

## 2026-10-19 — geïmporteerde sticks: correcties en wekelijkse verrijking

**Aanleiding:** een meting met 950 profielen, op dezelfde manier als de live stickwijzer, laat zien dat geïmporteerde PassaHockey-sticks in 846 adviezen voorkomen en in 645 de beste match zijn. Hun gegevens bepalen dus grotendeels het advies.

Ter correctie van eerdere metingen: die van 2026-10-19 (Grays-carbon) rekende zonder de geïmporteerde sticks. Met alles erbij is Grays in 174 van de 950 adviezen de beste match: tweede, na Brabo (205).

**1. Correcties voor alle geïmporteerde sticks tegelijk** (regels in `src/catalog/feedImport.ts`, zodat de wekelijkse synchronisatie ze toepast):
- **Grays-kromming uit de familienaam.** Jumbow/JB = low bow, Dynabow/DB = dynabow, Probow/PB = probow, Midbow/MB = mid bow. Het "Type kromming" van PassaHockey klopte voor Grays vaak niet; zo stond de JB 10 als "MidBow". Dit corrigeert 31 sticks.
- **Een juniorstick wordt nooit als "ervaren" ingeschat.** Dat gold voor 5 sticks.
- **Een onwaarschijnlijk carbonpercentage valt weg:** 80% of meer bij minder dan €80. Bijvoorbeeld "100%" bij een juniorstick van €49 (2 sticks). Het staat dan als aandachtspunt bij de stick.
- **Keepersticks worden overgeslagen.** Er was er één doorgeglipt.
- **Resultaat:** de import opnieuw gedraaid op de feed van 2026-10-19 geeft 537 sticks (was 545), met 0 Grays-krommingsfouten, 0 juniorsticks als "ervaren" en 0 keepersticks.

**2. Wekelijkse verrijking (keuze eigenaar):** de nieuwe workflow "Catalogus-verrijker" draait elke donderdag.
- **Wat hij doet:** hij verrijkt de 20 populairste geïmporteerde sticks. Hij controleert de gegevens bij het merk, schrijft een eigen tekst, kijkt of bol.com de stick verkoopt, en maakt er een handmatig beheerde stick van. Die mag Google indexeren.
- **Werkwijze:** `docs/catalogus-verrijker.md`. De eigenaar merget; de agent merget nooit zelf.
- **Populariteit:** hoe vaak de stickwijzer een stick adviseert, plus of hij bij de populairste sticks op bol.com staat (`npm run catalog:enrich-list`).
- **Waarom niet de voorraad van PassaHockey:** de feed toont alleen óf een maat leverbaar is (altijd "1"), geen aantallen. PassaHockey kan zijn assortiment ook niet sorteren op populariteit.
- **Waarom niet allemaal tegelijk vrijgeven:** honderden gelijkende pagina's in één keer kunnen de hele site bij Google schaden. 20 per week, met een eigen tekst, is een tempo dat Google vertrouwt.

## 2026-10-19 — `ruleSetVersion v12-2026-10-19`: actuele PassaHockey-prijs, zekerheid van gegevens telt mee

**Aanleiding (eigenaar):** Grays komt weinig uit de stickwijzer, en de prijzen op de site liggen soms ver boven die van PassaHockey. Een voorbeeld: Grays JB 10 met een adviesprijs van €350 en €290,95 bij PassaHockey.

Een analyse met 570 profielen en de volledige catalogus liet twee oorzaken zien:
1. **Gelijke stand.** Grays scoorde vaak precies even hoog als de winnaar. Bij gelijke stand won dan de goedkoopste stick, en Grays is meestal net iets duurder.
2. **Geschat niveau.** Geïmporteerde concurrenten met alleen een geschat niveau, op basis van prijs en carbon, wonnen van sticks met gegevens van het merk.

**Wat:**
- **Actuele prijs.** Verkoopt PassaHockey een van onze eigen sticks, dan gebruiken site en stickwijzer de laagste leverbare prijs uit de PassaHockey-feed. De eerder vastgelegde adviesprijs staat alleen nog in het bronlabel, nooit als korting of doorgestreepte prijs.
  - Code: `src/catalog/livePrice.ts`; de prijzen staan in `src/catalog/imported/passaPrices.ts`.
  - De wekelijkse PassaHockey-synchronisatie werkt ze bij.
  - Nu: 37 sticks.
- **Bij gelijke stand telt eerst de betrouwbaarheid van de gegevens.** De stick waarvan meer kerngegevens van het merk zelf komen (niveau, kromming, carbon, lengtes) wint. Daarna pas eenvoud, dan prijs.
- **Aftrek bij alleen een geschat niveau.** Een stick waarvan we niets van het merk weten en waarvan we het niveau alleen zelf hebben ingeschat, krijgt 3 punten aftrek (`dataFit`). Bij die stick staat de melding `LEVEL_ESTIMATED`: "Voor welk niveau deze stick is, hebben we zelf ingeschat …".

Beide regels belonen betrouwbare gegevens, geen merk.

**Effect** (570 profielen, volledige catalogus inclusief import):

| Groep | Grays als beste match vóór | na |
|---|---|---|
| Totaal | 113 (20%) | **171 (30%)**, nu het vaakst van alle merken |
| Volwassenen die doorgroeien | 35 | 77 |
| Volwassenen, prestatie | 39 | 64 |
| Jeugd die doorgroeit | 36 | 29 |

De daling bij de jeugd komt doordat juniorsticks met gegevens van het merk (bijvoorbeeld Princess) nu winnen van geïmporteerde Grays-juniorsticks waarvan we het niveau alleen geschat hebben.

**Nog open:** de Yibbi Midbow GF wint nog vaak bij de jeugd, met een niveau dat alleen op de prijs is geschat. De Catalogus-verrijker neemt deze stick in zijn eerste ronde mee (nummer 2 op de lijst).

## 2026-10-19 — methodiekpagina bijgewerkt (v12)

De methodiekpagina legt nu uit:
- dat we met de actuele PassaHockey-prijs rekenen als PassaHockey de stick verkoopt;
- dat bij gelijke score de stick met meer gegevens van het merk voorgaat;
- dat een stick met alleen een geschat niveau, en zonder gegevens van het merk, 3 punten aftrek krijgt.

Gecorrigeerd: de zin "sticks waarvan kerngegevens alleen bij een winkel bekend zijn, nemen we niet op in een advies" klopte niet meer sinds de import van 17 oktober.

## 2026-10-19 — Kennisartikel "Is een hockeystick met meer carbon altijd beter?" (#58)

**Wat:** `/kennis/meer-carbon-hockeystick-beter`, over het carbonpercentage binnen composietsticks (stijfheid, vergevingsgezindheid, niveau, overstappen). De tabel met bereiken per niveau wordt uit de catalogus gegenereerd; een ontbrekend percentage is "niet vermeld" en telt niet mee. Linkt naar de bestaande pagina's over begrippen, veelgemaakte fouten, low bow/mid bow, kinderen en zaalsticks.

**Bewust niet:** vaste percentages per niveau als norm, merk- of modelnamen als aanbeveling, prestatieclaims. De afbakening met brief #36 (materiaal) staat in de tekst zonder link; die link volgt zodra #36 live is.

## 2026-10-19 — "Deel dit advies"

**Wat (opdracht eigenaar):** onder het advies van de stickwijzer staat een knop "Deel dit advies". Op een telefoon opent het deelmenu (WhatsApp, Berichten, Mail …); op een computer wordt de link gekopieerd.

**Hoe het werkt:**
- **Het advies zit in de link.** Er wordt niets opgeslagen, er is geen account nodig en er wordt geen e-mailadres gevraagd. De link (`/stickwijzer/advies?a=…&s=…`) bevat de antwoorden uit de stickwijzer en de geadviseerde sticks, maar geen naam of contactgegevens.
- **De ontvanger ziet het advies opnieuw berekend,** met de prijzen en voorraad van dat moment, en de winkelknoppen met onze partnerlinks.
- **Als er iets veranderd is:** is een geadviseerde stick niet meer leverbaar, of past een andere nu beter, dan staat dat in een melding boven het advies.
- **Niet in Google:** de pagina is `noindex` en staat niet in de sitemap.
- **Kapotte link:** dan volgt een vriendelijke melding met een knop naar de stickwijzer.
- **Meten:** `advice_shared` (deelmenu of gekopieerd) en `shared_advice_opened` (met `changed`).

## 2026-10-19 — juiste aantal sticks op de homepage; "passen er X" in het advies

**Aanleiding (advies van buiten):** de homepage zei dat de stickwijzer 87 sticks vergelijkt, terwijl de catalogus 469 veldsticks toont.

**Wat klopte:** 469. De stickwijzer adviseert uit alle veldsticks, inclusief de PassaHockey-import. De 87 was een oude telling van alleen de handmatig beheerde sticks, en daarbij ook de zaalsticks. Het voorgestelde onderscheid ("87 in de stickwijzer") zou dus niet kloppen.

**Wat:**
- De homepage telt nu precies de sticks waaruit de stickwijzer kiest: alle veldsticks, inclusief de import. De tekst luidt "vergelijkt je antwoorden met alle … veldsticks in onze catalogus".
- Het advies zegt nu hoeveel sticks bij de maat, het niveau en het budget passen (`candidateCount`), en dat daaruit de best passende worden getoond.

## 2026-10-19 — vertrouwen zichtbaar bovenaan de homepage

**Aanleiding (advies van buiten, eigenaar akkoord):** laat al in het eerste scherm zien waarom bezoekers het advies kunnen vertrouwen.

**Wat:** onder de knop "Start de stickwijzer" staat één regel met vinkjes:
- "<aantal> veldsticks van <aantal> merken" (automatisch geteld, zoals de stickwijzer ze gebruikt);
- "Bron bij elk gegeven";
- "Vergoedingen tellen niet mee in het advies";
- de link "Zo werkt ons advies →" naar /methodiek.

Bewust níet het woord "onafhankelijk", omdat de site partnerlinks heeft. "Geen account nodig · 6 tot 11 korte stappen" is weg uit de hero; op de stickwijzer-pagina staat al dat je geen account nodig hebt. Op 1366×768 en 390×844 staat de regel boven de vouw.

**Aanpassing 2026-10-19 (keuze eigenaar):** "Vergoedingen tellen niet mee in het advies" is bovenaan vervangen door "Onafhankelijk advies". Dat is verdedigbaar, want de score kent geen invoer voor vergoeding, winkel of merk. De partnerlinks blijven bij elke winkelknop vermeld, en /methodiek legt uit hoe het zit.

## 2026-10-21 — content-agent alleen voor de eigenaar en medewerkers

**Aanleiding (eigenaar):** voorkomen dat anderen het Claude-abonnement van de eigenaar gebruiken.

**Risico:** de repository is openbaar. De content-agent (`claude.yml`) startte op elke "@claude" in een issue of reactie, en dat kan iedereen met een GitHub-account typen. De Claude-actie controleert zelf al op schrijfrechten, maar de workflow startte wel.

**Wat:** de workflow start nu alleen als de schrijver van het issue, de reactie of de review `OWNER`, `MEMBER` of `COLLABORATOR` is. Het label `akkoord` vraagt al schrijfrechten en blijft werken.

**Wat al zo was:**
- Geheime sleutels zijn in GitHub na het opslaan niet meer te lezen en worden in logs weggestreept.
- Pull requests van buitenstaanders krijgen geen sleutels.
- Geen enkele agent zet zelf "@claude" neer.

## 2026-10-21 — beveiligingscontrole

**Gecontroleerd en in orde:**
- HTTPS met HSTS en doorverwijzing naar https://jouwhockeystick.nl.
- Geen sleutels in de code of de git-geschiedenis; `.env`-bestanden staan in `.gitignore`.
- In de browser alleen openbare waarden: het site-ID van bol.com en de projectsleutel van PostHog.
- De invoer van stickwijzer en interesseformulier wordt gecontroleerd met Zod. Netlify filtert spam, met een honeypot-veld.
- Geen database, dus geen Row Level Security nodig.
- De workflows hebben beperkte rechten, gebruiken geen `pull_request_target` en zetten geen issuetekst ongecontroleerd in een opdracht.

**Opgelost:**
- **JSON-LD veilig weggeschreven.** De gestructureerde gegevens werden met `JSON.stringify` in een `<script>`-tag gezet. Een naam met `</script>`, bijvoorbeeld uit de PassaHockey-feed, had daarmee code kunnen uitvoeren. Nu loopt het via `jsonLdHtml` (`src/lib/jsonLd.ts`), die `<`, `>` en `&` escapet.
- **Beveiligingsheaders erbij:** `frame-ancestors 'self'` en `X-Frame-Options` (tegen clickjacking), `Referrer-Policy` en `Permissions-Policy`. De header `X-Powered-By` staat uit.
- **Pakketten bijgewerkt.** Next.js 16.3.6 → 16.4.2 (een cache-probleem), plus `sharp` en `source-map-js` via `npm audit fix`. Voor wat live draait, meldt `npm audit` nu 0 kwetsbaarheden.

**Bewust niet:**
- Een volledige Content-Security-Policy. Die vraagt een nonce-opzet voor de inline scripts van Next.js en de analytics, met een risico dat de site breekt; dat is een apart traject.
- De overgebleven meldingen in de lint-tooling (alleen ontwikkeling). De voorgestelde "fix" is een oude major versie.

## 2026-10-21 — wekelijkse Beveiligingscontrole

**Wat:** Een nieuwe workflow `security.yml` (maandag 05:29 UTC, vóór de Orchestrator). Hij controleert de live site (headers, doorverwijzingen, certificaat), draait `npm audit` en `npm outdated` en zoekt naar sleutels in de code. Het rapport komt in het issue met label `beveiliging`, dat de Orchestrator meeleest. Zijn er updates binnen de huidige versiegrenzen (`npm update` en `npm audit fix`, nooit met `--force`), dan opent hij één PR, maar alleen als lint, typecheck, tests en build slagen.

**Reden:** Verzoek van de eigenaar om de beveiliging en de onderliggende software elke week te laten controleren.

**Belangrijke keuzes:**
- Grote versies (major, bijv. TypeScript 7 en ESLint 10) gaan nooit automatisch; die staan in het rapport en vragen handwerk.
- De agent merget nooit. Een merge zet de updates live.
- Het rapport noemt bij een gevonden sleutel alleen het bestand en de soort, nooit de waarde: de repo is openbaar.
- Accounts (tweestapsverificatie) kan de agent niet controleren; dat staat in het rapport als werk voor de eigenaar.

**Betrokken bestanden:** `src/security/securityReport.ts`, `scripts/security-check.ts`, `.github/workflows/security.yml`, `docs/beveiliging.md`, `docs/orchestrator.md`.

## 2026-10-22 — Verbeteringen na de eerste Search Console- en conversiecijfers

**Aanleiding:** advies aan de eigenaar op basis van het Search Console-rapport (19 september t/m 16 oktober: 410 vertoningen, gemiddelde positie 24,7) en het conversierapport (12 t/m 18 oktober). De eigenaar vroeg alle adviezen te verwerken.

**Wat:**
- **/zaalsticks op "zaalhockeystick":** de pagina stond op positie 8–15 voor acht varianten van die zoekterm. De titel is nu "Zaalhockeystick kiezen: waar let je op in de zaal?" en de eerste zin noemt het woord. Er is een blok met veelgestelde vragen bijgekomen; de prijsvraag wordt uit de catalogus berekend. De ankerteksten op de homepage en in drie zaalartikelen zeggen nu "zaalhockeystick kiezen". De zin "een zaalstick is lichter en dunner dan een veldstick" op de homepage is vervangen: volgens de spelregels gelden dezelfde maximale eisen (zie de pagina zelf). Er is geen nieuwe pagina gemaakt; het besluit van 2026-10-08 tegen kannibalisatie blijft staan.
- **Dead clicks:** de knop "Volgende/Bekijk advies" in de stickwijzer was grijs en deed niets zolang een vraag openstond. Hij is nu altijd klikbaar; een klik met een open vraag noemt die vraag en springt ernaartoe. Op de homepage zagen de drie labels bij de foto eruit als knoppen. De foto met de labels leidt nu naar de stickwijzer (event `home_block_click` met `block: 'hero'`). Hij is voor schermlezers en het toetsenbord verborgen, omdat de hoofdknop er al staat.
- **Uitslag van de stickwijzer:** de winkelknoppen staan nu direct na de redenen en de aandachtspunten, vóór "Bronnen en methode". Op een telefoon hoef je dus minder ver te scrollen; de aandachtspunten blijven vóór de knop staan.
- **Krommingsfamilies van Grays:** elke curated Grays-stick met een JB- of DB-familie toont een tabel "De Jumbow-lijn van Grays" (of Dynabow) met carbon, niveau en richtprijs per model, uit de catalogus (`src/catalog/family.ts`). Dit is de "eigen vergelijkende alinea" van 2026-10-08. Hij heeft geen vaste prijzen in de tekst, zodat hij niet veroudert. Alleen curated sticks, want hun gegevens zijn met de hand gecontroleerd.
- **Blog en lengtetabel:** de blog blijft de hoofdpagina voor "hockeystick kiezen/kopen" (besluit 2026-10-08). De link naar de lengtetabel noemt nu "welke maat hockeystick", voor de zoekvraag "hockeystick maat".
- **Conversierapport:** de labels zeggen nu "winkel" in plaats van "bol.com", want de kliks naar PassaHockey telden al mee. Er zijn twee tabellen bijgekomen: kliks per winkel en dead clicks per element (pagina, element en tekst). Sticknamen staan er niet meer dubbel in ("Grays Grays JB 10"). Kan PostHog de elementen niet leveren, dan blijft die tabel leeg en draait de rest gewoon door.

**Niet in code:** links van andere sites (clubs, nieuwsbrieven, social bio's). Dat is werk voor de eigenaar.

**Betrokken bestanden:** `src/content/zaal.ts`, `src/app/zaalsticks/page.tsx`, `src/content/home.ts`, `src/content/articles/{veldstick-zaalhockey,zaalstick-voor-kinderen,zaalstick-budget}.ts`, `src/content/blogPosts/hockeystick-kopen.ts`, `src/components/stickwijzer/{QuizForm,RecommendationCard}.tsx`, `src/components/home/{Hero,HomeBlockLink}.tsx`, `src/lib/analytics/events.ts`, `src/catalog/family.ts`, `src/components/catalog/FamilyTable.tsx`, `src/app/sticks/[slug]/page.tsx`, `src/analytics-report/conversion.ts`, `scripts/conversion-report.ts`.

## 2026-10-22 — Catalogus-verrijker: hulpbestand van passa:import

De eerste run (met de hand gestart) maakte geen pull request. Claude had `npm run passa:import` gedraaid, en dat schrijft zonder pad een rapport naar `passa-import.md` in de hoofdmap. De veiligheidscheck "alleen src/catalog/" weigerde daarom. De workflow verwijdert dat bestand nu vóór de check, en `.gitignore` sluit het uit.

## 2026-10-22 — Shorts: hook op het eerste beeld, drie per week, lijstjes en algemene hockey

**Aanleiding (cijfers YouTube Analytics via vidIQ, 17–22 oktober):** de Short over de lengte had 138 weergaven, maar maar 16 kijkers bleven langer dan een paar seconden (YouTube vergelijkt: begin ±55% van vergelijkbare Shorts). Wie bleef, keek gemiddeld 60%, en het einde scoorde beter dan vergelijkbare Shorts. 131 van de 147 weergaven kwamen uit de Shorts-feed; de lange video's kregen er samen 9. Kleine aantallen: een signaal, geen bewijs.

**Besluit eigenaar:** inzetten op betere hooks, de frequentie "wat opvoeren, niet overdreven", ook lijstjes en algemene hockey, en vaker oproepen om te volgen.

**Wat:**
- **Hook vanaf frame 1:** de Social-studio toont de kop van de eerste scène direct en volledig (met een korte punch), in plaats van woord voor woord. Kortere opening (4–7 beats). De Remotion-video over de lengte kreeg hetzelfde, met de kop "Is de stick van je kind te lang?".
- **Ritme:** drie Shorts per week (ma lijstje, wo kennis, vr algemene hockey of kennis). Alleen woensdag ook een lange YouTube-video. Doel 13–20 seconden.
- **Hooktypes** in het veld `hook` (vraag, fout, getal, mythe, vergelijking, resultaat), afwisselend, zodat we per type kunnen meten.
- **Lijstjes** in een nieuwe scène `item`. Sticklijstjes noemen modellen (keuze eigenaar), maar zonder "beste", ranking, prijs of oordeel; alleen vaste specificaties uit de catalogus, minstens twee merken. Dit is een bewuste uitzondering op de regel "geen modelnamen als aanbeveling" in `docs/video.md` §3. De regel "geen beste-stickclaims" blijft staan.
- **Algemene hockey** mag, hooguit 1 op de 3 video's, met FIH als bron voor spelregels en zonder personen.
- **Volg-oproep** één keer, in de slot-scène onder de knop naar de stickwijzer ("Volg voor 3 stick-tips per week"), plus dezelfde zin in de beschrijving van de Short.
- **Gerelateerde video:** elke Short linkt in YouTube Studio naar de nieuwste YouTube-video.
- Regels: `docs/video.md` §7 en §7a. De Social-planner (geplande taak) is bijgewerkt.

**Bewust niet:** een volg-oproep aan het begin of halverwege (kost kijkers op het moment dat ze beslissen), meer dan drie Shorts per week vóór de evaluatie, en trending audio (we houden onze eigen muziek; op de versie zonder muziek mag de eigenaar zelf een nummer uit de bibliotheek van het platform kiezen).

**Evaluatie:** eind november, samen met de video-pilot: per hooktype en per soort het aandeel kijkers dat blijft, plus sitebezoek met `utm_source=youtube`.

## 2026-10-22 — Video's automatisch inplannen op YouTube na goedkeuring

**Besluit eigenaar:** "is er echt niet te bouwen dat we dit geautomatiseerd doorzetten naar YouTube en/of Instagram?" → ja, eerst YouTube. Dit vervangt "bewust niet: automatisch plaatsen" uit het besluit van 17 oktober (Social-studio), alleen voor YouTube.

**Wat:**
- **Goedkeuren** in de Social-studio is de enige poort: zonder klik van de eigenaar gaat er niets naar YouTube. Na goedkeuring is herschrijven vergrendeld (intrekken kan zolang hij nog niet is opgepakt).
- **Renderen op GitHub** met dezelfde code als de studio: de renderer staat nu in `video/studio/videoart.js` en de studio laadt dat bestand. Headless Chromium tekent elk beeld, ffmpeg voegt muziek en geluidseffecten toe (H.264/AAC, 30 fps).
- **Workflow *Video publiceren*** uploadt via de YouTube Data API: privé tot het geplande moment, niet voor kinderen, Sport, Nederlands; thumbnail bij de 16:9-video. Volgens de huidige documentatie blijven uploads van een niet-geverifieerd API-project niet meer op privé staan, en heeft uploaden een eigen quotum (100 per dag).
- **Geplande taak *Video-publicatie*** verbindt studio en workflow (direct na goedkeuren, plus elke ochtend 09:41) en schrijft het resultaat terug.
- **Sleutels** alleen als GitHub-secrets (`YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`); de eigenaar maakt ze eenmalig aan volgens `docs/video.md` §10.

**Waarom niet via vidIQ:** die koppeling kan wel een Reel op Instagram zetten, maar geen eigen video op YouTube, niet inplannen, en werkt alleen in een open gesprek.

**Bewust niet (nog):** Instagram en Facebook via de API van Meta (geen eigen inplanfunctie; wij zouden het moment zelf moeten bewaken), TikTok (beoordeling door TikTok nodig), de *Gerelateerde video* van een Short (niet via de API).

## 2026-10-22 — Eén bron voor de aantallen sticks en merken

**Wat:** de homepage (twee keer) en /merken halen hun aantallen uit `getCatalogStats` (`src/catalog/stats.ts`). Die telt dezelfde lijsten die /sticks en /zaalsticks tonen, inclusief de PassaHockey-import. /merken telde eerst de handgeschreven merkprofielen; nu toont de pagina alleen profielen van merken die op dat moment in de catalogus staan. Verdwijnt een merk uit de feed, dan dalen het aantal op de homepage en op /merken dus samen. Een test (`stats.test.ts`) bewaakt dat de aantallen overeenkomen met de lijsten en dat elk merk in de catalogus een profiel heeft.

**Reden:** verzoek van de eigenaar dat het aantal op de homepage altijd gelijk blijft aan de catalogus.

## 2026-10-22 — Stickwijzer: minder schermen, dezelfde vragen (wacht op go van de eigenaar)

**Aanleiding:** de eigenaar vindt de stickwijzer lang, maar wil hem niet "te eenvoudig" maken. De data is nog te dun om vragen te schrappen (10 starts, 5 adviezen in een week).

**Wat:**
- **Schermen samengevoegd, geen vraag geschrapt.** Leeftijd, ervaring en lengte staan op één scherm "Over de speler" (id `age_experience`, waar de routesuggestie aan hangt). Ontwikkel: aannemen en basis samen, en doelen, speelstijl en gevoel samen. Prestatie: aannemen, doelen en wedstrijdacties samen, en het stickgevoel bij het tweede techniekscherm. Start gaat van 6 naar 5 schermen, Ontwikkel van 10 naar 6 en Prestatie van 11 naar 7.
- **Resterende tijd** naast de stapteller: "nog ongeveer 1 minuut" of "laatste stap". Gerekend op ongeveer 10 seconden per verplichte vraag die nog open staat (`src/content/stickwijzer/progress.ts`).
- **Conversierapport per route en scherm:** hoeveel bezoekers per route elk scherm afronden, en hoeveel daarna een advies krijgen. Het rapport herkent een scherm aan de eerste verplichte vraag die altijd gesteld wordt. Na ongeveer 50 starts laat dit zien welk scherm of welke vraag echt kost; pas dan schrappen we gericht.

**Afwijking van de specificatie:** v1.1 §2 vraagt "één vraag per scherm op mobiel". Dat deden we al niet overal (leeftijd en ervaring stonden al samen). Nu staan er twee tot vier verplichte vragen op een scherm. De reden: elk scherm is een klik "Volgende" en dus een moment om af te haken, en de vragen zijn kort (keuzerondjes). Het maximum van zes inhoudelijke schermen voor Start (§4.1) blijft gehaald.

**Aanvulling (uitslag):** op verzoek van de eigenaar begint de uitslag nu met "Onze aanbeveling(en)" en één regel met de maat ("In maat 34 inch (of 33 inch)") en het aantal passende sticks. Daarna volgen de meldingen (eigen merk, andere maat, onzeker advies), de partnerlinkregel en de sticks met hun winkelknoppen. De uitleg over het niveau, de tip voor ouders en het volledige lengteadvies staan onder de sticks, gevolgd door "Waarom dit advies?". Er is niets weggelaten; alleen de volgorde is anders.

## 2026-10-22 — YouTube: laatste klik met een label op GitHub

**Aanleiding:** de eerste goedkeuring in de Social-studio kwam niet door. De geplande taak *Video-publicatie* mocht de workflow niet starten: de veiligheidscontrole van onbeheerde taken laat een agent niet zelf iets publiceren. Dat is terecht; we omzeilen het niet.

**Besluit eigenaar:** de laatste klik ligt bij de eigenaar, op GitHub. "Klaarzetten voor YouTube" in de studio maakt een goedkeurings-issue (label `video-klaar`); het label `publiceren`, gezet door de eigenaar van de repo, start de workflow. Hetzelfde patroon als PR's mergen.

**Wat verandert:** de workflow start op dat label (met controle op de afzender), leest het script uit het issue, zet het resultaat op hetzelfde issue en sluit het bij succes. Een tweede label op een al ingepland issue doet niets. De taak start geen workflows meer; hij maakt issues en schrijft resultaten terug. De studio toont "Publiceren op GitHub →" en "Status ophalen".

## 2026-10-23 — Zaalhockeystick: kop op de homepage en keuze per budget op /zaalsticks

**Wat:**
- De kop van het zaalblok op de homepage (oktober t/m februari) is nu "Zaalhockeystick kiezen voor het zaalseizoen" in plaats van "Het zaalseizoen komt eraan". "Zaalhockeystick" is de zoekterm met de meeste vertoningen.
- Bovenaan /zaalsticks staat een blok "Zaalsticks per budget" met per prijsgroep (onder €50, €50–100, vanaf €100) twee of drie sticks. Gekozen uit de curated catalogus: niet "niet beschikbaar", één per merk, eerst de meeste gegevens van het merk zelf, dan de laagste prijs, en minstens één volwassen stick als de groep die heeft. Populariteit en vergoeding spelen geen rol. Daaronder een link naar de volledige lijst.
- De prijsgroepen staan op één plek (`src/catalog/indoorTiers.ts`), en het artikel "Zaalstick: wat krijg je voor een klein of ruim budget?" gebruikt ze ook.

**Reden:** advies na de Search Console-cijfers. Bezoekers zagen eerst een lijst van 164 sticks; nu zien ze eerst een korte keuze.

## 2026-10-23 — "Onafhankelijk" minder vaak herhalen

**Wat (besluit eigenaar):** het te vaak herhalen dat vergoeding geen rol speelt maakt het juist minder geloofwaardig. "Onafhankelijk advies" blijft bovenaan de homepage staan, en /methodiek legt het volledig uit. Weggehaald uit de intro van de stickwijzer, de footer en het blok "Zaalsticks per budget". De regel bij de winkelknoppen zegt nu alleen dat het partnerlinks zijn en dat we een vergoeding kunnen krijgen, met de link "Meer uitleg". Die vermelding blijft verplicht (CLAUDE.md, Commerce). Dit draait een deel van de wijziging van 2026-10-22 terug.

## 2026-10-23 — /sticks als landingspagina voor "veldhockeystick(s)"

**Aanleiding:** Search Console: /sticks had 143 vertoningen op een gemiddelde positie van 37, voor onder meer "veldhockeystick" en "veldhockeysticks". De pagina was alleen een lijst.

**Wat:**
- **Inhoud in `src/content/veld.ts`**, met dezelfde opzet als `zaal.ts`. H1 "Veldhockeysticks vergelijken"; `<title>` "Veldhockeysticks vergelijken: lengte, bow, carbon en niveau", met een eigen meta-omschrijving. De intro noemt "veldhockeystick" in de eerste 80 woorden en linkt naar de stickwijzer, de lengtetabel, low bow of mid bow, meer carbon, en /blog/hockeystick-kopen.
- **Blok "Veldsticks per niveau"** (beginner, gevorderd, ervaren): 2–3 curated sticks per niveau, met dezelfde regels als "Zaalsticks per budget". Die regels staan nu op één plek, in `pickVaried` (`src/catalog/picks.ts`); `tierPicks` gebruikt die ook. Het niveau-veld bestaat voor elke stick, dus indelen op budget was niet nodig.
- **Vijf veelgestelde vragen** (lengte, bow, carbon, prijs, het verschil met een zaalstick), met FAQPage-structured data uit dezelfde zichtbare tekst. Carbon en prijzen worden uit de catalogus berekend (`veldFaq`).
- De merkfilter en de volledige lijst staan eronder. Met een merkfilter actief verdwijnen de nieuwe blokken, zodat je direct de gefilterde lijst ziet. De canonical blijft /sticks.
- **Nieuw event `catalog_block_click`** (page, block, target) voor kliks in de intro, de niveaus en de FAQ. Een klik op een winkelknop telt als target "winkel"; de partnerlink zelf zit niet in het event, want die klik telt al als `retailer_click`.
- De linktest controleert nu ook de pagina-teksten van /sticks en /zaalsticks.

**Bewust niet:**
- Geen "kiezen" of "kopen" als hoofdterm (die zijn van /blog/hockeystick-kopen, besluit 2026-10-08).
- Geen nieuwe URL, geen wijziging aan de blog, geen "beste"-claims of ranking.
- Geen FAQPage op /zaalsticks: de brief nam aan dat die er al was, maar dat was niet zo. Dat is een aparte keuze.
- `catalog_block_click` staat nog niet als tabel in het conversierapport.

## 2026-10-23 — Geïmporteerde sticks op /aanbod, dicht voor crawlers (aanvulling op 2026-10-17, onderdeel Google)

**Aanleiding:** Search Console (23 oktober) toont 72 pagina's "Gevonden – momenteel niet geïndexeerd", en dat aantal stijgt. De geïmporteerde PassaHockey-sticks hadden al `noindex` en stonden niet in de sitemap. Maar /sticks, /zaalsticks, /vergelijk en "vergelijkbare sticks" linken ernaar, dus Google moest ze ophalen om de noindex te zien. Dat kost crawlbudget dat beter naar de pagina's gaat die we wel geïndexeerd willen hebben.

**Wat:**
- **Eigen pad:** geïmporteerde sticks staan op `/aanbod/<slug>`, gecontroleerde sticks blijven op `/sticks/<slug>`. Beide routes gebruiken dezelfde paginacomponent (`ProductDetail`). De noindex blijft staan.
- **robots.txt:** `Disallow: /aanbod/`; de rest is ongewijzigd.
- **Doorverwijzingen (308):** `/sticks/<geïmporteerd>` gaat naar `/aanbod/…`, en `/aanbod/<inmiddels met de hand verrijkt>` gaat naar `/sticks/…`. Een onbekende slug geeft een 404. De beslissing staat in `resolveProductRoute` (`src/catalog/productRoute.ts`).
- **Eén helper voor alle productlinks:** `productPath(product)` (`src/catalog/paths.ts`) wordt gebruikt in de lijsten, /vergelijk, vergelijkbare sticks, de stickwijzer-uitslag, de zaalkeuze, de breadcrumbs, de canonical, de structured data, de sitemap en artikellinks. `paths.ts` haalt de catalogus niet binnen, zodat browsercomponenten (de zaalkeuze) hem zonder extra gewicht kunnen gebruiken.
- **Partnerlinks:** de sub-ID's en referenties hangen aan de plek (`placement`), niet aan het pad. Op /aanbod is dat nog steeds "productpagina", dus het conversie- en verkooprapport blijven vergelijkbaar. Het signaal "veelbekeken stickpagina zonder klik" in het conversierapport telt /aanbod nu ook mee.
- **Sitemap:** bevat nog steeds alleen gecontroleerde sticks; een test bewaakt dat er geen /aanbod-URL in komt.

**Gevolg:** wordt een geïmporteerde stick met de hand verrijkt (`feedImport` verdwijnt), dan verhuist hij vanzelf naar /sticks en komt hij in de sitemap. Oude links blijven werken via de doorverwijzing.

**Bewust niet:** geen nofollow op de links, geen wijziging aan de import, de stickwijzer of de Netlify-instellingen.

**Risico en controle (na review):** omdat robots.txt /aanbod/ afsluit, kan Google de `noindex` op die pagina's niet meer lezen. URL's waar veel naar gelinkt wordt, kunnen daardoor toch in de index komen als "Geïndexeerd, maar geblokkeerd door robots.txt", zonder inhoud. Dat risico nemen we bewust: zonder blokkade moet Google elke pagina ophalen om de noindex te zien, en dat was juist het probleem. Oude `/sticks/<geïmporteerd>`-URL's die Google al kent, verwijzen door naar /aanbod en vallen daarna uit de index.
- **Controle:** kijk over 3 tot 4 weken in Search Console → Pagina's. "Gevonden – momenteel niet geïndexeerd" hoort te dalen. Verschijnen er /aanbod-URL's onder "Geïndexeerd, maar geblokkeerd door robots.txt", haal dan de `Disallow` weg en laat alleen de noindex staan.
- **Search Console-rapport:** `src/seo/searchConsole.ts` kijkt alleen naar /sticks/-pagina's. Dat blijft zo: /aanbod wordt niet geïndexeerd en hoort daar niet in te staan. Het conversierapport telt /aanbod wel mee, omdat bezoekers die pagina's wel zien.

## 2026-10-23 — Meta description van stickpagina's uit catalogusdata; wervende formuleringen herschreven

**Aanleiding:** de meta description van /sticks/[slug] en /aanbod/[slug] was gelijk aan `product.summary`. Die bevat soms merkentaal, zoals "maximale dominantie op het veld" bij de Grays JB 10. Dat botst met de regel tegen absolute prestatieclaims (CLAUDE.md).

**Wat:**
- **`productMetaDescription`** (`src/catalog/metaDescription.ts`) bouwt de description uit discipline, merk, bow, carbon, niveau en lengtes, gevolgd door "Bekijk specs, passende lengte en vergelijkbare sticks." Bijvoorbeeld: "Veldstick van Grays met low bow en 95% carbon, voor ervaren spelers. In 36,5, 37,5 en 38,5 inch. Bekijk specs, …".
  - Bow en carbon staan er alleen in als ze van het merk of een winkel-listing komen; een eigen inschatting staat (met label) op de pagina, maar niet als feit in de description. Bij 0% carbon staat er "zonder carbon".
  - Is het niveau een eigen inschatting, dan staat er "kan passen bij …" in plaats van "voor …" (22 curated sticks).
  - Een ontbrekend gegeven wordt weggelaten, nooit geschat.
  - Past de tekst niet binnen 158 tekens (`MAX_DESCRIPTION_LENGTH`, nu geëxporteerd uit `src/lib/site.ts`), dan valt eerst de lengteregel weg en daarna de slotzin.
  - Geldt ook voor geïmporteerde sticks (noindex). De title blijft "[naam]: specs en advies".
- **Herschreven (10 teksten in 8 sticks):**
  - Eigen wervende woorden: "maximale dominantie", "maximale power en respons", "een zo krachtig mogelijke stick" en "D-dominantie" in Grays JB 10, JB 12+, Brabo Elite X One LB, JDH X93 Pro Bow en Princess Premium 4K 10 Star. Die zinnen stoppen nu bij het feit (bijv. "Volledig carbon (100%)"), zonder nieuwe eigenschap zoals "stijf" die geen bron noemt (opmerking van de Review-agent).
  - Citaten met "ideal/ideale/ideaal" in Grays PB9i, Scoop WDN Junior en Indian Maharadja Arctic Wood: de inhoud van het citaat en de bron blijven, het wervende woord verdwijnt.
  - Citaten in `sourceLabel` (het bewijs bij een gegeven) blijven letterlijk staan.
- **Tests:**
  - Voor alle 545+ sticks: de description past binnen de maximale lengte, bevat geen "undefined", "null" of "NaN" en geen claimwoorden (waaronder "zo … mogelijk").
  - De eigen teksten van de curated sticks (summary, sterke punten, aandachtspunten) bevatten geen claimwoorden.

**Bewust niet:** geen wijziging aan titels, URL's, prijzen of structured data; geen offers, rating of review.

## 2026-10-23 — Core Web Vitals: /stickwijzer zonder verspringing

**Aanleiding:** PageSpeed Insights (mobiel, 23-10). /zaalsticks: prestaties 76, LCP 2,9 s, CLS 0,121. /stickwijzer (14:18): prestaties 71, LCP 3,4 s, CLS 0,401.

**Gemeten (Lighthouse 12 mobiel, lokale productiebuild; 2 runs per pagina, 4 runs voor /zaalsticks en /sticks):**
- **/stickwijzer:** CLS 0,401, bevestigd. De keuzehulp laadt alleen in de browser, met als plaatshouder één regel tekst. Zodra stap 1 verschijnt (op mobiel ongeveer 1250 px hoog), schuift de sectie "Drie routes in de stickwijzer" naar beneden.
- **/zaalsticks:** CLS 0,000 lokaal én live, ook met echte netwerkvertraging. De 0,121 van PageSpeed kon ik niet reproduceren.
- **LCP:** op /zaalsticks en /sticks is het LCP-element de introalinea. De echte render duurt lokaal ongeveer 0,17 s; de 3–3,8 s van Lighthouse is een schatting op een gesimuleerd traag netwerk. Die schatting wordt vooral bepaald door het CSS-bestand (dat het tekenen blokkeert), het vooraf geladen Bricolage-lettertype (77 KB), JavaScript en het aantal elementen (6322 op /zaalsticks, vooral de volledige lijst).
- **Blokkeertijd (TBT):** hoog op /zaalsticks (mediaan 476 ms) en /sticks (1269 ms), en sterk wisselend tussen runs. Lighthouse wijst vooral naar de grootte van de pagina's: /zaalsticks is 1,45 MB HTML (72 KB gecomprimeerd), /sticks 3,7 MB (113 KB), vooral door de volledige lijsten die zowel als HTML als in de React-gegevens meekomen.

**Wat:**
- **/stickwijzer:** de plaatshouder neemt tijdens het laden minstens één schermhoogte in op mobiel (`min-h-[100svh]`) en 34rem op bredere schermen. De sectie eronder staat daardoor al buiten beeld en verspringt niet zichtbaar.
  - Bewust geen server-gerenderde stap 1: een bezoeker met opgeslagen voortgang zou dan eerst stap 1 zien en daarna naar de juiste stap springen.
  - `ssr: false`, de vragen, de logica en de events zijn ongewijzigd.
- **Geprobeerd en teruggedraaid:** de winkelknoppen (`RetailerLink`, een client component per knop) omzetten naar server-HTML met één klikmeter in de layout. Met 4 runs per kant werd het niet beter: /zaalsticks ging van score 83,5 naar 79,5 (TBT 476 naar 597 ms), en /sticks kreeg een hogere LCP (3,03 naar 3,61 s), omdat de HTML ongeveer 8% groter werd. De regel 'geen pagina slechter' gaat voor, dus die wijziging zit niet in deze PR.

**Bewust niet:**
- Foto's blijven gehotlinkt.
- Geen wijziging aan headers, CSP of netlify.toml.
- Het lettertype is niet aangepast. Bricolage zonder optische-maat-as of zonder preload zou de geschatte LCP verlagen, maar is een merkkeuze (merkinstructie). Dat is een voorstel aan de eigenaar.
- De lijsten zijn niet ingekort. De lengte van de lijsten op /zaalsticks (164) en /sticks (470) is de grootste oorzaak van de trage meting op die pagina's; een kortere eerste weergave met "toon alle" is een voorstel aan de eigenaar.

## 2026-10-24 — IndexNow: Bing automatisch melden welke pagina's veranderd zijn

**Aanleiding:** Bing Webmaster Tools (23-10) toont pagina's als "Discovered but not crawled". De eigenaar moest indexering met de hand aanvragen.

**Wat:**
- **Sleutel:** `public/<sleutel>.txt`, met de sleutel als inhoud; dezelfde waarde staat in `src/seo/indexnow.ts`. **Deze sleutel is geen geheim:** het IndexNow-protocol vraagt hem openbaar op de eigen site, zodat Bing kan controleren dat de melding van de eigenaar van het domein komt. Hij hoort dus niet in GitHub Secrets; de regel "geen secrets in code" gaat over echte geheimen.
- **`npm run indexnow`** (`scripts/indexnow.ts`, zonder nieuwe dependencies):
  - `changed <before> <after>` vertaalt de gewijzigde bestanden naar pagina's. Productbestand → /sticks/<slug>, artikel → /kennis/<slug>, blog → /blog/<slug>, de eigen `page.tsx` van een vaste route → die route, en de inhoudsbestanden van /zaalsticks, /sticks, /, /methodiek, /merken, /clubs en /privacy.
  - Gedeelde code (layout, componenten, `[slug]`-routes, de import) telt niet mee; die stuurt geen volledige lijst.
  - `all` stuurt de hele sitemap; alleen met de hand.
  - Altijd gefilterd op de live sitemap, dus nooit /aanbod (geïmporteerde sticks), /interesse of /stickwijzer/advies. Eén verzoek per run; de URL's en de HTTP-status (200/202 = goed) staan in het log. `--dry-run` logt zonder te versturen.
- **Workflow `indexnow.yml`:** Netlify meldt zijn deploys niet aan GitHub (geen `deployment_status`, geen status op de commit). De workflow start daarom na een push naar `main` en wacht tot `/version.txt` deze commit of een nieuwere laat zien, met een time-out van 25 minuten.
  - `/version.txt` (`src/app/version.txt/route.ts`) toont de commit van de build (`COMMIT_REF` van Netlify). De repo is openbaar, dus dat zegt niets geheims.
  - Komt de commit niet live (build mislukt of overgeslagen), dan meldt hij niets en geeft hij een waarschuwing.
  - Met de hand te starten met `changed` of `all`. Alleen `contents: read`, geen secrets.

**Bewust niet:** geen Google-ping (Google doet niet mee aan IndexNow, en de oude sitemap-ping is uitgezet); geen wijziging aan netlify.toml, DNS, robots.txt of de inhoud van de sitemap; geen URL's buiten de sitemap.

## 2026-10-24 — /kennis/veldstick-zaalhockey beantwoordt "verschil veldhockey zaalhockey stick"

**Aanleiding:** Search Console: "verschil veldhockey zaalhockey stick" staat gemiddeld op positie 21. Het bestaande artikel beantwoordt die vraag, maar noemde het verschil niet expliciet. Er komt geen nieuwe pagina.

**Wat:**
- **Optionele `seoTitle` in het Article-type** (zoals `ZAAL.seoTitle`), gebruikt in de metadata van /kennis en /blog. Dit artikel krijgt "Veldstick of zaalstick: wat is het verschil?"; de H1 ("Kun je met een veldstick zaalhockeyen?") en de URL blijven gelijk.
- **Intro:** noemt "verschil" en het antwoord in de eerste 80 woorden. De regels zijn gelijk (FIH), het spel verschilt, en dat betekent iets voor je stick.
- **Bovenaan een H2 "Wat is het verschil tussen een veld- en zaalstick?"**, met drie H3's:
  - de spelregels (de bestaande FIH-tekst);
  - het gebruik (push en flick, geen slag, de bal laag);
  - de sticks volgens onze catalogus.
  - De twee oude H2's "Mag een veldstick in de zaal?" en "Wat is anders aan het zaalspel?" zijn daarin opgegaan; hun tekst is behouden.
- **Catalogusvergelijking** (`src/content/disciplineCompare.ts`): lengte, gewicht, meest voorkomende kromming en carbon van veld- tegenover zaalsticks, berekend uit de catalogus.
  - Alleen de sticks die we met de hand hebben gecontroleerd. De feedwaarden zijn niet met de hand nagekeken, en met de import erbij verschuiven de bereiken sterk: bij zaalsticks loopt carbon dan tot 95% in plaats van 30%. De tekst zegt dat erbij.
  - Een punt valt weg als een kant minder dan 3 sticks met dat gegeven heeft. Gewicht staat nu bij te weinig sticks en wordt daarom niet getoond.
  - Alles staat als "in onze catalogus", niet als algemene waarheid.
- **/zaalsticks:** de eerste FAQ linkt naar het artikel met de ankertekst "verschil tussen een veld- en zaalstick".

**Bewust niet:** geen claim "lichter en dunner" (verwijderd op 2026-10-22; een test bewaakt dat); geen nieuwe URL; geen vaste getallen in de tekst.

## 2026-10-24 — /sticks en /zaalsticks: geïmporteerde sticks pas na een klik

**Aanleiding:** de Core Web Vitals-meting van 2026-10-23 wees de volledige lijsten aan als de grootste oorzaak van de trage meting: /sticks 470 sticks (3,7 MB HTML), /zaalsticks 164 (1,45 MB).

**Besluit eigenaar:** de lijsten splitsen. De gecontroleerde sticks blijven direct op de pagina; de geïmporteerde PassaHockey-sticks laden pas na een klik. Het lettertype blijft zoals het is (merkkeuze).

**Wat:**
- **De server-HTML** van /sticks en /zaalsticks bevat de intro, de keuzeblokken en alle gecontroleerde sticks, met hun links naar /sticks/<slug>; via die links vindt Google de indexeerbare pagina's.
  - Daaronder staat de knop "Toon ook X sticks uit het aanbod van PassaHockey", met X berekend uit de catalogus.
- **Aanpak:** na de klik haalt `ImportedSticks` (client) tegelijk twee dingen op: het statische JSON-bestand `/data/aanbod-veld.json` of `/data/aanbod-zaal.json` (`src/app/data/[file]/route.ts`, `force-static`, `X-Robots-Tag: noindex`), en de code van `ProductGrid` (dynamische import). Daarmee rendert hij dezelfde kaarten als de lijst erboven.
  - Waarom niet een aparte route met server-gerenderde HTML: dan moet er HTML in de pagina worden gezet buiten React om, en tellen de winkelknoppen daarin niet mee voor `retailer_click`.
  - Waarom niet een tweede versie van de kaart: `ProductCard` werkt al in de browser, dus er is maar één kaart om bij te houden.
  - De geïmporteerde sticks zitten niet meer in de HTML of de React-gegevens van de eerste paginalading. Een test (`listSplit.test.ts`) rendert de pagina's en controleert dat geen enkele geïmporteerde slug in de HTML staat. De React-gegevens zitten in dezelfde HTML-respons van de build; daar is met `curl` gecontroleerd dat ook geen geïmporteerde slug voorkomt. `ImportedSticks` krijgt alleen het aantal mee.
- **Met een merkfilter** (/sticks?brand=…) staan alle sticks van dat merk direct op de pagina, geïmporteerde ook, en is er geen knop.
- **Aantallen:** "Bekijk alle veldsticks (N)" en de kop van de lijst blijven het totaal uit `getCatalogStats` tonen (besluit 2026-10-22). Op /zaalsticks rekent de prijsvraag in de FAQ nog steeds over alle zaalsticks.
  - Omdat de kop het totaal noemt en de lijst eerst alleen de gecontroleerde sticks toont, staat eronder: "Hieronder staan de X sticks die we met de hand hebben gecontroleerd. De Y sticks uit het aanbod van PassaHockey laad je met de knop onder de lijst." (`splitListNote`). Zo zegt de pagina eerlijk wat er staat (opmerking van de Review-agent).
- **Event:** `catalog_block_click` met `block: 'aanbod'`, `target: 'aanbod-laden'` en `page: 'sticks' | 'zaalsticks'`.

**Gemeten (lokale productiebuild, Lighthouse 12 mobiel, 4 runs voor /sticks en /zaalsticks):**
- **HTML:** /sticks van 3,70 MB naar 0,65 MB (gecomprimeerd 113 naar 50 KB), /zaalsticks van 1,45 naar 0,39 MB (72 naar 40 KB).
- **Elementen:** /sticks van 16.974 naar 2.871, /zaalsticks van 6.315 naar 1.352.
- De Lighthouse-scores wisselen sterk tussen runs op dezelfde code; zie de tabel in de PR.

**Bewust niet:** geïmporteerde sticks blijven in de stickwijzer, /vergelijk en vergelijkbare sticks; geen wijziging aan /aanbod, robots.txt of de sitemap; het lettertype blijft (merkkeuze); geen nieuwe dependencies.

## 2026-10-24 — Paden met dubbele schuine strepen: 308 naar enkele strepen

**Aanleiding:** een PageSpeed-meting op https://jouwhockeystick.nl//stickwijzer crashte met "This page couldn't load": `SecurityError: Failed to execute 'replaceState' on 'History': A history state object with URL 'https://stickwijzer/' cannot be created`. De router van Next.js leest "//stickwijzer" als de host "stickwijzer".

**Oorzaak:** lokaal stuurt `next start` zulke paden zelf al door met een 308. Live niet: Netlify serveert de gecachete pagina voor "//stickwijzer" rechtstreeks uit de CDN-cache (`Cache-Status: "Netlify Edge"; hit`, status 200). De Next-server, en dus zijn doorverwijzing, komt dan niet aan bod.

**Wat:** `src/proxy.ts` (Next 16; voorheen middleware) stuurt een pad met twee of meer opeenvolgende schuine strepen met een 308 door naar hetzelfde pad met enkele strepen, met behoud van de query string. De logica staat in `collapseSlashes` (`src/lib/slashes.ts`).
- **Waarom de proxy en niet `redirects` in next.config.ts:** die redirects voert de Next-server uit, en die wordt bij een cachetreffer op Netlify niet aangeroepen. De proxy wordt met @netlify/plugin-nextjs een Edge Function, en die draait vóór de cache.
- **Smalle matcher:** `/(/.*)` en `/(.*//.*)`. Gecontroleerd op de gebouwde regex: hij raakt //stickwijzer, ///zaalsticks en /kennis//…, en niet /stickwijzer, /, /sticks/<slug>, /_next/static/… of /data/…. Normale verzoeken komen de proxy dus niet tegen.

**Bewust niet:** geen wijziging aan netlify.toml, DNS, beveiligingsheaders of andere redirects.

## 2026-10-26 — PostHog via ons eigen domein (reverse proxy)

**Aanleiding:** PostHog → Web analytics → Installation Health meldt "Reverse proxy: some metrics may not be accurate". Adblockers blokkeren verzoeken naar eu.i.posthog.com, ook de cookieloze meting.

**Besluit eigenaar (26-10-2026):** PostHog-verkeer via het eigen domein laten lopen, inclusief akkoord op een aanpassing van de privacytekst.

**Wat:**
- **Rewrites in `next.config.ts`** volgens PostHogs Next.js-handleiding voor de EU: `/p8k/static/*` en `/p8k/array/*` gaan naar eu-assets.i.posthog.com, de rest van `/p8k/*` naar eu.i.posthog.com. Het pad `/p8k` is bewust neutraal; "ingest" of "posthog" staan op blokkeerlijsten.
  - `api_host` is nu `/p8k`; `ui_host` blijft https://eu.posthog.com.
  - De cookieloze instellingen zijn ongewijzigd.
- **`skipTrailingSlashRedirect: true`**, op advies van PostHog. Hun API-paden eindigen op een slash, en zonder deze instelling zou elke meting eerst een 308 krijgen. Om toch één URL per pagina te houden, staat er een expliciete redirect "/pagina/" → "/pagina" voor alles behalve `/p8k`; dat deed Next.js eerst zelf.
- **IP-adres:** PostHog gebruikt in de cookieloze modus het IP-adres (gehasht met een dagelijks wisselende salt, samen met browser en domein) om unieke bezoekers per dag te tellen. De rewrite van Next.js geeft de headers van het verzoek ongewijzigd door, en Netlify zet daarin `X-Forwarded-For` met het IP van de bezoeker. PostHog krijgt dus, net als vóór de proxy, het IP-adres; zonder dat zouden alle bezoekers als één bezoeker tellen. Er gaan geen extra gegevens mee.
- **Privacytekst (versie 1.3, 26-10-2026):** één zin erbij: "De metingen voor PostHog gaan via ons eigen domein naar PostHog in de Europese Unie." De voorgestelde toevoeging dat PostHog het IP-adres daardoor niet ontvangt, staat er niet in, omdat dat niet klopt (zie hierboven).
- **CSP/headers:** niet gewijzigd. De CSP bevat alleen `frame-ancestors` (besluit 2026-10-21), dus er is geen connect-src of script-src die eu.i.posthog.com toestaat of nu zou moeten weghalen.
- **Conversierapport:** werkt ongewijzigd. Het filtert op `properties.$host`, en dat zet de browser uit het adres van de pagina, niet uit het adres waar het verzoek heen gaat.

**Netlify:** op Netlify voert de Next-server de rewrites uit. Elk verzoek naar `/p8k` is dus een functie-aanroep. Schatting: 4–8 verzoeken per paginaweergave (config en flags bij het laden, en gebundelde events voor pageview, klikken, heatmap en pageleave); scripts blijven in de browsercache. Dat is ongeveer 4.000–8.000 verzoeken per 1.000 paginaweergaven.

**Bewust niet:** geen wijziging aan src/proxy.ts, netlify.toml, DNS of Simple Analytics; geen cookies, opslag of opnames; het IP-adres niet weggefilterd (dan werkt de cookieloze telling niet meer).

## 2026-10-26 — Prijsvergelijking per stick: besluit en spelregels (nog niet gebouwd)

**Aanleiding:** met Plutosport (Awin) is er naast bol.com en PassaHockey een derde goedgekeurd partnerprogramma; HockeyCity, Jumbo Sports, DAKA en Decathlon zijn aangevraagd. Daarmee is vergelijken per stick haalbaar: na het advies ("welke stick past?") helpt de site ook met "waar koop ik hem?".

**Besluit eigenaar:** de prijsvergelijking komt er, als tweede stap na het advies. Eerst de spelregels en de architectuur vastleggen, dan bouwen in fasen.

**Wat (alleen documentatie):**
- **Spelregels** in `CLAUDE.md` (Commerce): sorteren op totaalprijs inclusief verzending, nooit op commissie; alle winkelknoppen gelijk; alleen de actuele feedprijs met datum; geen van-/voorprijzen of kortingsclaims; bedrag verbergen als de prijs ouder is dan 14 dagen; uitleg over sortering en vergoeding bij het blok; alleen bevestigde koppelingen en goedgekeurde programma's.
- **Architectuurnotitie** `docs/spec/prijsvergelijking.md`: gegevensmodel, koppelen van sticks tussen winkels, drie opties om prijzen actueel te houden en een gefaseerde aanpak.
- **Partnertabel** in `docs/business-model.md` §5a bijgewerkt met commissie, cookieduur en status per winkel volgens de dashboards.

**Advies architectuur (keuze eigenaar bij merge):** optie A, meeliften op de wekelijkse sync-PR. Kost geen extra Netlify-credits, want de wekelijkse merge gebeurt al, en elke prijswijziging blijft via PR, CI en preview lopen. Optie B (dagelijks, zonder PR) pas als metingen laten zien dat wekelijks te traag is; dat vraagt een apart besluit over prijsdata zonder PR en een Netlify-sleutel. Optie C (prijzen in de browser) valt af omdat de prijzen dan niet in de server-HTML staan.

**Waarom de commissie geen rol speelt:** Jumbo Sports biedt 12% en 100 dagen cookie, ruim meer dan de rest. Juist daarom liggen de sorteerregels vast voordat Jumbo live gaat: de volgorde moet uitlegbaar blijven ("Eerlijk stickadvies op maat"), en de Europese consumentenregels vragen dat een vergelijker vertelt waarop hij rangschikt.

**Bewust niet:** nog geen code, geen nieuwe winkel op de site, geen wijziging aan privacy- of cookietekst (nieuwe trackingdomeinen alleen op expliciete opdracht), geen wijziging aan de adviesscore of `ruleSetVersion`.

**Volgende stap:** fase 0, de overlapmeting met de feeds van bol.com, PassaHockey en Plutosport (`business-model.md` §5a: bij minder dan zo'n 20% overlap levert vergelijken weinig op).

## 2026-10-26 — Plutosport-feed en overlapmeting (fase 0 prijsvergelijking)

**Wat:** een script en een handmatige workflow (`scripts/plutosport-feed.ts`, `.github/workflows/plutosport-feed.yml`) lezen de productfeed van Plutosport (Awin, CSV met gzip), houden alleen de veld- en zaalhockeysticks over en koppelen die aan onze gecontroleerde catalogus. Het rapport komt in één issue (label `plutosport-feed`): per stick bol.com ja/nee, de PassaHockey-prijs, de Plutosport-prijs plus verzending, de voorraad en de koppelzekerheid, met bovenaan het aandeel sticks dat bij 2 of meer winkels te koop is en het mediane prijsverschil. Er verandert niets aan de site.

**Koppelen** (`src/catalog/plutosportFeed.ts`, volgens `spec/prijsvergelijking.md` §3.1):
- **EAN eerst.** Onze catalogus heeft geen EAN's; die komen uit de PassaHockey-feed, via de PassaHockey-pagina van de stick. Zo is de EAN-route alleen beschikbaar voor sticks die we aan PassaHockey koppelen.
- **Dan de naam:** merk, modelwoorden (dezelfde normalisatie als de PassaHockey-feed, dus "PB" = Pro Bow en "JB 12+" = "JB12+"), veld/zaal, junior/senior, bow en collectiejaar ("2025/26" en "25/26" = 2025, zoals onze modeljaren).
- **Zeker** alleen bij dezelfde EAN, of als merk, model, bow en jaar allemaal kloppen. **Twijfel** als er iets ontbreekt (geen jaar aan een van beide kanten, bow niet vermeld, extra woorden in de naam zoals "TT" of "+"). **Geen** bij een andere bow, discipline, leeftijdsgroep of jaargang.
- Lengtes worden samengevoegd via `parent_product_id`, anders via de productpagina.

**Verzendkosten:** de feed heeft geen `delivery_cost`. In `src/lib/retailers.ts` staat daarom een vast bedrag uit de openbare voorwaarden van Plutosport (https://www.plutosport.nl/bezorgen-afhalen, gelezen 2026-10-26): €6,95 (laagste tarief, DHL ServicePoint), gratis vanaf €75.

**Beveiliging:** de feed-URL bevat een API-sleutel en staat alleen in het GitHub-secret `AWIN_PLUTOSPORT_FEED_URL`. Het script print hem nooit; foutmeldingen noemen alleen de HTTP-status of het soort fout.

**Bewust niet:** geen Plutosport-knop op de site (dat is PR 2, na akkoord op het rapport), geen van-/voorprijzen of kortingskolommen in de feed, geen wijziging aan de adviesscore, `ruleSetVersion` of privacytekst, geen nieuwe dependency (de CSV-lezer en gzip gebruiken alleen Node).

**Aanvulling (2026-10-26, na de eerste run):** de feed is in Awin gefilterd op hockey (eigenaar), dus klein; de eerste run stopte op 93 regels. De ondergrens voor het aantal regels is daarom 50 (een kapotte download), en het aantal stickmodellen (minstens 15) is de echte controle. Het rapport toont nu altijd wat er in de feed zit (kolommen, productpagina's, parent-ID's, regels met maat en op voorraad, de hele feed per categorie en per merk), ook als de meting wordt afgebroken. Zo is te zien of het Awin-filter of ons filter sticks mist.

## 2026-10-27 — Plutosport als derde partnerwinkel (knop, nog geen prijzen)

**Wat:** sticks die Plutosport verkoopt, krijgen een knop "Bekijk en koop bij Plutosport" naast bol.com en PassaHockey: op de stickpagina, de catalogus, het stickadvies, de zaalkeuze en de vergelijkpagina. `retailer_click` krijgt `retailer: 'plutosport'`. Prijzen van Plutosport tonen we nog niet en er is nog geen blok "Waar te koop"; de richtprijsregel blijft gelden.

**Welke sticks:** alleen koppelingen die de matcher 'zeker' noemt (`spec/prijsvergelijking.md` §3.1), met een leverbare stick bij Plutosport. Ze staan in `src/catalog/offers/matches.ts` (gegenereerd), los van de productdata; de catalogus voegt `plutosportProductUrl` toe aan het product. Bij de eerste meting: 39 sticks, 5 gecontroleerde en 34 geïmporteerde PassaHockey-sticks, bijna allemaal via dezelfde EAN. Twijfelgevallen krijgen geen knop; ze staan als lijstje in de PR om met de hand te bevestigen.

**Trackinglink:** een Awin-deeplink, `https://www.awin1.com/cread.php?awinmid=8342&awinaffid=3132918&clickref=<plek>&ued=<productpagina>`. Niet de `pclick.php`-link uit de feed: de documentatie van Awin beschrijft `clickref` bij deeplinks, maar zegt niet dat het op `pclick.php` werkt. `src/lib/retailers.ts` accepteert alleen productpagina's op plutosport.nl (geen zoek- of categoriepagina, geen andere landensite, geen query) en valt nooit terug op een zoekopdracht. awin1.com is een nieuw trackingdomein; de privacy- en cookietekst is bewust niet aangepast (besluit eigenaar).

**Opmaak:** de Plutosport-knop heeft dezelfde opmaak als die van bol.com; geen winkel krijgt een opvallender knop vanwege de vergoeding. De vermelding bij de knoppen noemt nu alle winkels die de stick verkopen ("Niet te koop bij bol.com, wel bij PassaHockey (PassaSports) en Plutosport. De winkel waar je koopt, is dan de verkoper."). Ook de partnerlink-zin en de uitleg op /methodiek noemen Plutosport.

**Wekelijks:** de PassaHockey-sync (woensdag) draait na de import ook de Plutosport-feed en neemt een gewijzigde `matches.ts` mee in dezelfde PR (optie A: geen extra live-zetting). Mislukt de download bij Awin, dan blijven de koppelingen zoals ze waren.

**Bewust niet:** geen wijziging aan de adviesscore of `ruleSetVersion`, geen commissie in de UI, geen kortingsclaims, geen privacy- of cookietekst. Het artikel `/kennis/waar-koop-je-een-hockeystick` noemt Plutosport nog niet.

## 2026-10-27 — Plutosport-sticks die we nog niet hadden in de catalogus (import)

**Wat:** Plutosport-sticks die niet in onze catalogus staan (niet gecontroleerd en niet via PassaHockey), staan nu in de catalogus en doen mee in de stickwijzer, net als de PassaHockey-import van 2026-10-17: pagina op /aanbod met `noindex`, niet in de sitemap, alleen een Plutosport-knop ("Plutosport is de verkoper."). Bij de eerste run: 14 sticks, vooral jeugdsticks van adidas en Princess en seniorsticks van The Indian Maharadja. Ze staan in `src/catalog/imported/plutosport.ts` (gegenereerd door `npm run plutosport:feed -- --write-import`) en worden elke woensdag bijgewerkt in de PassaHockey-sync, in dezelfde PR.

**Geen dubbele sticks:**
- Een Plutosport-stick die aan een stick in de catalogus is gekoppeld, ook als twijfelgeval, wordt niet geïmporteerd. Andere kleuren van hetzelfde model (Plutosport heeft een pagina per kleur) ook niet.
- Een oudere jaargang van een stick die we al hebben (PassaHockey verkoopt de Sword 20 van 2026, Plutosport nog die van 2025), wordt niet geïmporteerd: twee bijna gelijke sticks maken het advies onduidelijk.
- Een jeugdstick herkent de matcher nu ook aan onze lengtes (onze "adidas Youngstar .9" van 31 inch heeft geen "Junior" in de naam).
- De bow wordt apart vergeleken: staat hij niet in de naam bij Plutosport, dan is dat een twijfelreden, geen uitsluiting. Een andere bow sluit nog steeds uit.

**Gegevens:**
- **Lengte:** uit het artikelnummer (`merchant_product_id`, bijv. "10221001_36 1/2"). Plutosport vult `Fashion:size` en `dimensions` niet.
- **Bow:** alleen als de naam hem noemt (ook "PB", "LB").
- **Carbon:** alleen als de omschrijving of de specificaties precies één percentage met het woord carbon noemen.
- **Modeljaar:** uit de naam of de artikelcode van The Indian Maharadja. Een bekend modeljaar vóór 2025 wordt overgeslagen, net als bij PassaHockey.
- **Niveau en posities:** onze eigen inschatting, zo vermeld.

Babysticks (18 inch) en keepersticks slaan we over.

**Teksten:** de knop en de regel op /sticks en /zaalsticks heten nu "sticks uit het aanbod van PassaHockey en Plutosport".

**Bewust niet:** geen wijziging aan de adviesscore of `ruleSetVersion` (de import gebruikt dezelfde velden en dezelfde aftrek voor een geschat niveau), geen prijzen in een blok "Waar te koop", geen privacytekst.

## 2026-10-26 — Hockeyschoenen als sectie, geen aparte site

**Besluit eigenaar:** hockeyschoenen komen als sectie `/hockeyschoenen` op jouwhockeystick.nl. Het domein jouwhockeyschoen(en).nl is geregistreerd, maar er komt geen tweede site. Een doorverwijzing volgt alleen op expliciete opdracht (DNS).

**Waarom:**
- Alles is herbruikbaar: wijzer-opzet, catalogusmodel, agents, partnerlinks en de autoriteit van het domein.
- Per verkoop blijft er veel minder over: ca. €2,20 per paar tegen €4,75 per stick. Dat komt door de lagere prijs en doordat de commissie vervalt bij retour (35% verondersteld).
- Een sectie voegt in de businesscase ca. 25% commissie toe tegen bijna geen kosten. Cijfers: `business-model.md` §5b.

**Marktverkenning:** de Marktverkenner kon deze vraag niet beantwoorden. Hij scant alleen sticks (`marketScan.ts` filtert schoenen er bewust uit) en meet geen zoekvolume. Daarom is eenmalig met de hand verkend: Decathlon (ca. 400 paren, keuzegids), Plutosport (ca. 240), Daka (125, €31–€160, pasvormadvies per merk), schoenen.nl (422 paren van ca. 10 winkels). Geen van hen combineert ondergrond, pasvorm per merk en groeimarge in één keuzehulp.

**Plan:** issue #100 (schoenenwijzer, 5 tot 8 artikelen, aparte schoenencatalogus, meetpunten na 3 maanden).

**Bewust niet:** nog geen code, geen DNS, geen wijziging aan de stickwijzer, adviesscore of `ruleSetVersion`, en de Marktverkenner nog niet uitgebreid (pas als de sectie doorgaat).

## 2026-10-27 — Prijsvergelijking fase 1: blok "Waar te koop"

**Wat:** het blok "Waar te koop" vervangt de losse winkelknoppen op de stickpagina en in elk stickadvies (`docs/spec/prijsvergelijking.md`, fase 1; ontwerp "Funnel advies naar winkel").
- **Volledige versie op de stickpagina:**
  - per winkel een kaart met de totaalprijs en daaronder prijs + verzending en de voorraad in de gekozen maat;
  - een knop "Naar [winkel]";
  - maatknoppen; de stickwijzer stuurt de geadviseerde maat mee met `?maat=`.
- **Compacte versie in de advieskaart:**
  - de twee bovenste winkels in de geadviseerde maat;
  - "Vergelijk alle N winkels" naar `#waar-te-koop` op de stickpagina, alleen bij 3 of meer winkels.
- **Beide versies:**
  - de regel "N partnerwinkels · op prijs incl. verzending · gelezen op [datum]";
  - de uitklapper "Hoe we vergelijken";
  - de partnerlink-vermelding en "de winkel is de verkoper".
- **Prijsveld:** de advieskaart en de stickpagina tonen "vanaf €X bij N partnerwinkels" als er een actuele prijs is, anders de richtprijs zoals voorheen.

**Gegevens** (`src/catalog/offers/`, alles via de wekelijkse sync-PR, optie A):
- **bol.com:** de prijs via de Marketing Catalog API (`scripts/bol-prices.ts`, nieuw bestand `bolPrices.ts`). Alleen sticks met een bevestigde bol.com-pagina; zonder prijs staat bol.com er zonder bedrag. Geeft de API minder dan de helft van de prijzen van vorige week terug, dan blijft het oude bestand staan.
- **PassaHockey:** prijs en (nieuw) leverbare lengtes in `passaPrices.ts`. Voor geïmporteerde sticks de feedgegevens van de stick zelf.
- **Plutosport:** prijs en lengtes (nieuw) in `matches.ts`. Voor geïmporteerde sticks de feedgegevens van de stick zelf.
- **Verzendkosten**, de goedkoopste standaardoptie per winkel, met bron en datum in `src/lib/retailers.ts`:
  - PassaHockey: €5,95 onder €25, €3,95 tot en met €79, gratis daarboven (passasports.nl/faq-verzenden-bezorgen);
  - Plutosport: €6,95, gratis vanaf €75 (plutosport.nl/bezorgen-afhalen);
  - bol.com: gratis vanaf €25, daaronder onbekend (€2,99 als bol.com verstuurt, niets bij een partner).

**Sortering** (`src/catalog/offers/sort.ts`, met tests):
1. Op totaalprijs (prijs + verzending; onbekende verzendkosten tellen als €0 en staan er zo bij).
2. Een winkel zonder de gekozen maat komt onder de winkels die hem wel hebben. Een winkel die geen lengtes noemt (bol.com), telt als "maat kiezen bij de winkel".
3. Zonder prijs of met een prijs ouder dan 14 dagen (hele kalenderdagen) onderaan, zonder bedrag, met de knop "Bekijk de actuele prijs".
4. Bij een gelijke prijs eerst de recentst gelezen prijs, dan alfabetisch.

Nooit op commissie, netwerk of cookieduur. De leeftijd van een prijs wordt bepaald bij het bouwen van de pagina; door de wekelijkse deploy is een prijs normaal hooguit 7 dagen oud.

**Opmaak:** alle winkelknoppen zijn een outline in veldblauw (`variant="shop"`), ook op de catalogus- en vergelijkpagina's. De rode PassaHockey-knop vervalt, zodat geen winkel opvallender is.

**Structured data:** op de stickpagina `Offer` (één winkel) of `AggregateOffer` (meer), alleen voor prijzen die zichtbaar en niet ouder dan 14 dagen zijn; anders geen `offers`.

**Meten:**
- nieuw event `offer_block_view`: blok in beeld, met plek, aantal winkels en aantal winkels met prijs;
- `retailer_click` krijgt in het blok `position`, `offerCount` en `priceShown`.

**Bewust niet:** geen kortings- of "goedkoopst"-teksten, geen van-/voorprijzen, geen wijziging aan de adviesscore of `ruleSetVersion`, geen privacytekst. Een stick zonder bevestigde winkelpagina krijgt geen bol.com-zoeklink meer in het blok (spelregel 6). Dat zijn nu 5 gecontroleerde sticks; die tonen "We kennen nog geen partnerwinkel".

## 2026-10-27 — Schoenen in de feeds: eenmalige controle (stap 2 plan /hockeyschoenen)

**Wat:** een script en een handmatige workflow (`scripts/shoe-feed-check.ts`, `.github/workflows/schoenen-feedcheck.yml`, Actions → "Schoenen in de feeds") tellen de hockeyschoenen in de PassaHockey-feed (TradeTracker) en de Plutosport-feed (Awin). Per winkel: aantal modellen, veld/zaal, junior, merken, prijsbereik en mediaan van wat op voorraad is, aandeel met EAN, en de categorieteksten waarop het filter heeft geselecteerd. Het rapport komt in één issue (label `schoenen-feed`). Plan: #100.

**Hoe:** de logica staat los in `src/catalog/shoeFeed.ts`, met tests. Hij gebruikt de bestaande feedlezers (`parseRecord` uit `passaFeed.ts` is daarvoor geëxporteerd). Een schoen is een product met "hockey" in categorie of naam en "schoen/shoe" in de categorie (of "hockeyschoen" in de naam), zonder sokken, inlegzolen, handschoenen, keeper- of ijshockeyspullen.

**Beveiliging:** de Plutosport-feed-URL bevat een API-sleutel en komt alleen uit het secret `AWIN_PLUTOSPORT_FEED_URL`; het script print hem nooit.

**Bewust niet:** geen schoenen in de catalogus of op de site, geen wijziging aan de stickfilters (`isPlayerStick`, `isHockeyStickRow`, `marketScan.ts`), de adviesscore of de privacytekst. bol.com wordt nog niet gemeten.

## 2026-10-27 — Schoenen in de feeds: strenger filter na de eerste meting

**Waarom:** de eerste meting (#107) telde 540 modellen bij PassaHockey, waaronder slippers (Adilette), schoenverzorging en volleybal- en korfbalschoenen. PassaHockey hangt één schoen in veel categorieën, en elk pad met "hockey" telde mee (bijv. "Hockey > Black Friday"). Bij Plutosport zaten er twee sticks tussen, en de overlap op naam was 0 omdat de winkels hun schoenen anders noemen.

**Wat:** een schoen telt alleen nog mee als minstens één categoriepad zelf over hockeyschoenen gaat ("Hockey > Hockeyschoenen", "Hockey > Zaalhockey > Zaalhockey schoenen", "Hockey > Schoenen > Veldhockey"), of als de naam "hockeyschoen" bevat. Paden met accessoires of verzorging, en namen met stick, slipper of sandaal vallen af. Veld of zaal volgt alleen uit die hockeyschoenenpaden. De overlap tussen de winkels wordt nu op EAN bepaald; beide feeds hebben bij elk model een EAN.

## 2026-10-27 — "Waar te koop" compacter, onder elke stick

**Waarom:** het eerste ontwerp (een kaart per winkel met een eigen knop) werd te lang. Er komen nog minstens drie partnerwinkels bij. De eigenaar wilde het compacter, met een duidelijke call to action. Na een opzet in twee varianten koos hij variant A: de bovenste rij met een iets dikkere rand, niet gevuld.

**Wat:**
- **Rijen:** elke winkel is één aanklikbare rij (min. 56 px hoog) met "Koop bij [winkel]", daaronder verzending en voorraad, en rechts de prijs incl. verzending. Volgorde zoals eerder: laagste prijs incl. verzending bovenaan (`sortOffers`). De bovenste rij met een actuele prijs heeft een rand van 2 px in veldblauw, de andere 1 px lichtgrijs. Die nadruk volgt alleen de prijs, nooit de vergoeding; CLAUDE.md en `spec/prijsvergelijking.md` zijn daarop aangepast. Nergens "goedkoopst" of "beste prijs".
- **Stickpagina:** maatknoppen, drie rijen, de rest achter "Toon nog N winkels".
- **Stickwijzer-advies:** twee rijen in de geadviseerde maat en "Vergelijk alle N winkels" naar de stickpagina.
- **Onder elke stickkaart** (catalogus, vergelijkpagina, zaalkeuze): één rij met de winkel met de laagste prijs incl. verzending, en "Vergelijk alle N winkels" als er meer zijn. Zonder winkel staat de richtprijs er, met "nog geen partnerwinkel bekend". De losse knoppen (`RetailerLinks`) en de knopvarianten `passa` en `shop` zijn weg.
- **Onder elk blok:** één regel "Op prijs incl. verzending · gelezen op [datum] · Partnerlink, de winkel is de verkoper" en de uitklapper "Hoe we vergelijken".

**Meten:** ongewijzigd. `retailer_click` met `position`, `offerCount` en `priceShown`; `offer_block_view` op de stickpagina en in het advies, niet op de honderden kaarten in de catalogus.

## 2026-10-28 — PostHog: events ongecomprimeerd door de proxy (herstel)

**Probleem:** sinds de PostHog-proxy op ons eigen domein live ging (`/p8k`, 2026-10-26), kwamen er geen events meer binnen in PostHog. De browser verstuurde ze wel, maar PostHog weigerde elk event met HTTP 400 ("invalid GZIP data", "invalid UTF8 in request payload").

**Oorzaak:** posthog-js verstuurt events gecomprimeerd (gzip). De proxy (Next.js-rewrites op Netlify) beschadigt zo'n binaire inhoud onderweg; gewone JSON komt wel heel aan. Getoetst met een testbericht met een ongeldige sleutel, dus zonder data in ons project: via de proxy geeft gzip 400 en JSON 200; rechtstreeks naar PostHog werken beide. Het laden van de scripts en de configuratie via `/p8k` werkte wel; daarom leek de koppeling in orde.

**Herstel:** `disable_compression: true` in de PostHog-instellingen. De instellingen staan nu in `POSTHOG_INIT_OPTIONS` (`src/lib/analytics/posthog.ts`), met een test. Getoetst in een echte browser op de lokale build: de events vertrekken nu als JSON. Events zijn klein, dus ongecomprimeerd versturen kost weinig.

**Verloren:** de PostHog-events van 26 oktober (na de livegang van de proxy) tot het moment dat deze wijziging live staat. Simple Analytics liep gewoon door en heeft de bezoekersaantallen over die dagen.

**Later te overwegen:** de proxy als Netlify-proxyregel (`netlify.toml`, op CDN-niveau) in plaats van een Next.js-rewrite, zodat ook gecomprimeerde verzoeken heel blijven. Niet nu: dat is op de beveiligde preview niet te testen.

## 2026-10-28 — Technische geschiktheid voor ChatGPT Search en andere AI-zoekmachines

**Audit van de live site.** Alle 115 sitemap-URL's opgehaald met de user-agent van OAI-SearchBot, en de belangrijkste pagina's ook met GPTBot, ChatGPT-User, Bingbot, PerplexityBot, ClaudeBot, Googlebot en Applebot.
- **In orde:**
  - robots.txt staat alles toe, behalve /aanbod/ (bewust);
  - geen firewall of CDN die bots weert: Netlify antwoordt elke crawler met dezelfde volledige HTML;
  - alle URL's geven 200, met een canonical naar zichzelf, geen noindex, één H1, een eigen titel en beschrijving, geldige JSON-LD (Organization/WebSite, BreadcrumbList, Product met prijzen, Article, BlogPosting, FAQPage) en 244 tot ruim 1.000 woorden tekst in de server-HTML;
  - geen weespagina's, en geen intern gelinkte pagina die in de sitemap ontbreekt;
  - `llms.txt` bestaat; IndexNow meldt wijzigingen aan Bing.
- **Kleine punten:**
  - 11 hubpagina's zonder `lastmod`;
  - 3 paren sticks met dezelfde automatische beschrijving;
  - 15 titels langer dan 60 tekens;
  - `http://www` gaat in twee stappen naar `https://` zonder www;
  - `llms.txt` en het artikel "Waar koop je een hockeystick" noemen Plutosport nog niet.

**Gedaan (veilig, alleen toevoegingen):**
- **Sitemap:** `lastmod` voor /sticks, /zaalsticks, /kennis, /blog en /privacy, uit de datum die de pagina zelf toont (of het nieuwste artikel). Dezelfde 115 URL's als live, gecontroleerd. IndexNow werkt op gewijzigde bestanden en verandert hierdoor niet.
- **Technical SEO-rapport (wekelijks):** een sectie "AI-crawlers en zoekmachines" (`src/seo/aiCrawlers.ts`). Per crawler: staat robots.txt het toe (RFC 9309), en krijgt hij met zijn eigen user-agent dezelfde HTML als een gewone bezoeker? Een blokkade op IP-adres is zo niet te zien.
- **Conversierapport (wekelijks):**
  - ChatGPT zet `utm_source=chatgpt.com` in zijn links. Dat telde als "Campagne: chatgpt.com"; nu als "AI-assistent: ChatGPT", net als een verwijzing vanaf chatgpt.com. Zo ook Perplexity, Copilot, Gemini en Claude, elk apart.
  - **Alleen exacte waarden, geen trefwoorden:**
    - verwijzende domeinen: chatgpt.com, chat.openai.com, perplexity.ai, www.perplexity.ai, copilot.microsoft.com, gemini.google.com en claude.ai;
    - `utm_source`: alleen de gedocumenteerde waarde `chatgpt.com`.

    Lijsten `AI_REFERRER_DOMAINS` en `AI_UTM_SOURCES` in `src/analytics-report/conversion.ts`.
  - **Nieuw: "Bezoeken uit AI-assistenten, per landingspagina".**
    - Een bezoek is één bezoeker op één dag (PostHog draait cookieloos en kent geen sessies).
    - De landingspagina is de eerste pageview van die dag, en de bron de `utm_source` of verwijzende site van díe pageview.
    - Elk bezoek telt één keer.

    Per pageview zou dezelfde ChatGPT-bezoeker dubbel tellen: Next.js laat de referrer bij interne navigatie staan, en de eerste pagina draagt ook de utm. Gemeten: 284 pageviews tegenover 154 bezoeken in twee weken.
  - **"Waar bezoekers vandaan komen":** de AI-regels komen nu uit dezelfde telling per bezoek, zodat ze niet dubbel tellen. De andere bronnen zijn niet veranderd.
  - **Gevalideerd tegen PostHog** met een tijdelijke stap op de PR-branch (weer verwijderd):
    - de query draait zonder fout;
    - dezelfde opbouw zonder AI-filter geeft echte landingspagina's;
    - een testbezoek met `utm_source=chatgpt.com` op /kennis/hockeystick-lengte-tabel (28 oktober, 21:5x UTC, door mij) komt er precies één keer uit. Dat testbezoek staat dus in PostHog.

**Bewust niet:** geen wijziging aan titels, beschrijvingen, canonicals, robots.txt of noindex (bestaande SEO), geen eigen bezoekregistratie van crawlers (dat vraagt een functie op elk verzoek, en die kost Netlify-credits).

## 2026-10-29 — /zaalsticks: tekst voor kiezen, kopen en vergelijken (SEO-groei, nulmeting)

**Aanleiding:** SEO-groeianalyse van /zaalsticks met akkoord van de eigenaar op de voorstellen A t/m F.
- **Search Console** (28 september t/m 25 oktober): de pagina staat voor haar hoofdzoekwoorden op pagina 2: "zaalhockeystick" op 12,8 met 99 vertoningen, "zaalstick hockey" op 14,0. Het meervoud "zaalhockeysticks" staat veel lager (35,4). De vraag "verschil veldhockey zaalhockey stick" komt binnen op /zaalsticks (23,9) en op /kennis/zaalstick-budget (15,7).
- **Teksten verouderd sinds "Waar te koop" (2026-10-27):** de beschrijving noemde "richtprijs", de prijsvraag alleen richtprijzen, en de notitie alleen bol.com als bron.

**Wat (alleen tekst; titel, H1, URL, canonical, ankers, productgegevens, winkelknoppen en structured data ongewijzigd, geen FAQPage):**
- **A. Meta description:** "Zaalhockeystick kiezen of kopen? … met alle zaalsticks uit onze catalogus naast elkaar en wekelijks bijgewerkte winkelprijzen." Er staat bewust "wekelijks bijgewerkt" en niet "actueel": de winkelprijzen komen via de wekelijkse sync en vervallen na 14 dagen.
- **B. Intro:** één zin erbij over vergelijken en de partnerwinkels, met het meervoud "zaalhockeysticks". Het antwoord blijft in de eerste 80 woorden.
- **C. Kop van de lijst:** "Alle zaalhockeysticks in onze catalogus". Het anker `#alle-zaalsticks` blijft gelijk.
- **D. Prijsvraag:** het bereik blijft een richtprijs; erbij staat dat je per stick de prijs bij de partnerwinkels ziet, "inclusief verzendkosten voor zover die bekend zijn" (bij bol.com onder €25 zijn ze onbekend), en dat die wekelijks wordt bijgewerkt.
- **E. Nieuwe FAQ "Waar kun je een zaalhockeystick kopen?":** geschreven vanuit de bezoeker ("waar je wilt"), met de tip om model en lengte mee te nemen, de partnerlink-vermelding en een link naar het winkelartikel.
- **F. Notitie bij de lijst:** de bron van een gegeven (merk of winkel) en de partnerwinkels, niet meer alleen bol.com.
- **Artikel "Waar koop je een hockeystick?":** Plutosport toegevoegd, met verzendkosten, retour (30 dagen, €1,95) en bezorging, nagekeken op plutosport.nl op 29 oktober. De H1 noemt de drie winkels. Zoektitel (nieuw, korter): "Waar koop je een hockeystick? De winkels naast elkaar". Aantallen per winkel en "bij twee of meer winkels" komen uit de catalogus. De partnerlink-uitleg blijft; erbij staat dat de winkels op prijs inclusief bekende verzendkosten staan. URL ongewijzigd. Ook de linktekst op /methodiek noemt nu de drie winkels.

**Aanvulling vóór de merge (review eigenaar):**
- **Footer:** "Aankopen verlopen via onze partnerwinkels bol.com, PassaHockey en Plutosport; de winkel is de verkoper. Winkelprijzen werken we wekelijks bij en richtprijzen zijn een indicatie: de actuele prijs zie je bij de winkel." De oude tekst noemde alleen bol.com en PassaHockey, en alleen richtprijzen.
- **`ZAAL.updatedAt` → 2026-10-29.** Die datum bepaalt de zichtbare "bijgewerkt op" (twee keer op de pagina), `dateModified` in de Article-markup en `lastmod` in de sitemap (#116).
- **Claims getoetst:**
  - De woensdagsync draaide op 21 en 28 oktober en beide PR's zijn dezelfde dag gemerged. Alle prijsbronnen (bol.com, PassaHockey, Plutosport) staan op 28 oktober.
  - "Wekelijks bijgewerkt" klopt zolang de wekelijkse sync-PR wordt gemerged. Blijft hij liggen, dan verdwijnt een prijs na 14 dagen vanzelf (`isPriceFresh`) en staat de richtprijs er weer.
  - De verzendkosten zijn het goedkoopste standaardtarief uit de openbare voorwaarden. Bij bol.com onder €25 zijn ze onbekend en staat dat erbij. Dat dekt "inclusief verzendkosten voor zover die bekend zijn".
- **Bijgesteld:** de kaarten in de lijst tonen per stick alleen de winkel met de laagste prijs en "Vergelijk alle N winkels"; de complete lijst staat op de stickpagina. Intro, prijsvraag, koop-FAQ en notitie zeggen dat nu zo ("met bij elke stick een link naar de partnerwinkels", "op de pagina van elke stick").
- **Privacyverklaring:** niet gewijzigd (alleen op akkoord van de eigenaar). Een voorstel staat in PR #117.

**Bewust niet:** geen wijziging aan het budgetartikel. Het is nu de best scorende pagina voor de vraag over het verschil, en het effect van de wijziging van /kennis/veldstick-zaalhockey (2026-10-24) is nog niet meetbaar. Geen nieuwe pagina. Geen andere volgorde van de blokken. De privacytekst noemt Plutosport nog niet; die wordt alleen op opdracht van de eigenaar aangepast.

**Nulmeting (livegang = merge-datum van deze PR):**
- **Pagina /zaalsticks** (opgave eigenaar uit Search Console): 526 vertoningen, 3 kliks, gemiddelde positie 14,3.
- **Per zoekwoord** (28 september t/m 25 oktober):

  | Zoekwoord | Positie | Vertoningen | Kliks |
  |---|---|---|---|
  | zaalhockeystick | 12,8 | 99 | 0 |
  | zaalstick hockey | 14,0 | 46 | 0 |
  | zaalhockeysticks | 35,4 | 38 | 0 |
  | hockeystick zaalhockey | 25,4 | 32 | 0 |
  | zaalsticks | 8,4 | 19 | 0 |
  | zaalhockeystick kopen | 20,0 | 4 | 1 |
  | verschil veldhockey zaalhockey stick | 23,9 (/zaalsticks), 15,7 (/kennis/zaalstick-budget) | 29 + 6 | 0 |

**Meetplan:** na 4 en na 8 weken, telkens 28 dagen in Search Console met de filter pagina = /zaalsticks.
- **Per zoekwoord:** de positie en de CTR van de zoekwoorden hierboven, en welke pagina Google kiest voor de vraag over het verschil.
- **Winkelkliks:** `retailer_click` vanaf /zaalsticks in het conversierapport (PostHog; let op de meetstoring van 26 tot 28 oktober, #113).
- **Seizoen:** november t/m februari is zaalseizoen, dus vertoningen en kliks stijgen sowieso. Beoordeel vooral de positie en de CTR per zoekwoord, en vergelijk met de seizoenstrend van de site als geheel.
- **Geen automatisch terugdraaien:** daalt de positie, dan volgt eerst een advies op basis van voldoende gegevens (besluit eigenaar). Een daling van één of twee weken is bij zo weinig vertoningen geen betrouwbaar signaal.

## 2026-10-29 — Privacyverklaring 1.4: Awin, Plutosport, partnerlinks en externe afbeeldingen; nofollow voor plutosport.nl

**Opdracht eigenaar:** de privacyverklaring bijwerken voor Plutosport/Awin, de partnerlinks en externe afbeeldingen, en het nofollow-punt uit de review van PR #117 afhandelen.

**Privacyverklaring (versie 1.4, 29 oktober), sectie "Afbeeldingen en links van derden":**
- **Afbeeldingen:** behalve de merken en bol.com ook PassaSports en Plutosport, en de beeldservers die zij gebruiken. Gecontroleerd in de catalogus: de meeste foto's komen van cdn.sportshop.com (de PassaHockey-feed), verder van media.s-bol.com, cdn.plutosport.com, de sites van de merken en een Webflow-CDN.
- **Doorklikken:** bol.com, PassaHockey of Plutosport. Erbij staat wat onze links meegeven: alleen de plek op onze site (`subid`, `reference`, `clickref`) en, bij bol.com, de naam van de stick (`name`, zie `src/lib/retailers.ts`). Geen persoonlijke kenmerken.
- **Nieuw:** wij plaatsen geen cookies, ook niet voor partnerlinks; cookies van winkels en netwerken komen pas na een klik, op hun eigen websites.
- **Nieuw: Awin en Plutosport.** Na een klik gaat de bezoeker langs awin1.com. Awin registreert technische gegevens (IP-adres, browser, tijdstip, verwijzende pagina) en geeft een klikkenmerk mee aan Plutosport. Awin en Plutosport kunnen cookies plaatsen om een aankoop toe te schrijven, en Plutosport verwerkt een bestelling onder zijn eigen beleid. Wij zien kliks en aankopen zonder naam, adres of andere identificerende gegevens.
- **Ongewijzigd:** de bestaande alinea's over bol.com en TradeTracker, en de rest van de verklaring. Ook de intro ("we plaatsen geen cookies") klopt nog.
- **Niet beoordeeld:** of en hoe Awin gegevens buiten de EER verwerkt. Dat staat in het privacybeleid van Awin. Dit is geen juridisch advies.

**Nofollow:**
- **`plutosport.nl` op de `nofollow`-lijst** (`src/content/linkPolicy.ts`), net als `passasports.nl`. Een bronlink naar een winkel in een artikel (bijv. de verzend- en retourvoorwaarden in "Waar koop je een hockeystick?") is geen winkelknop. De winkelknoppen zelf blijven partnerlinks met `rel="sponsored"`.
- **bol.com staat niet op de lijst:** het was de enige partner toen de lijst ontstond. Of bol.com-bronlinks ook `nofollow` moeten krijgen, is een open keuze voor de eigenaar.
- **Handboeken:** `docs/content-agent.md` en `docs/review-agent.md` noemen nu de drie partnerwinkels en de nofollow-regel voor winkels als bron.

## 2026-10-29 — Lengtetabel: meten zonder schoenen, compacte tabel, interne links, lengte versus leeftijd

**Aanleiding:** SEO-analyse van /kennis/hockeystick-lengte-tabel (nulmeting 157 vertoningen, 2 kliks, positie 8,1) met akkoord van de eigenaar.
- **Bewezen:** de stickwijzer vroeg de lengte "met schoenen aan", het artikel zei "zonder schoenen", terwijl ze dezelfde tabel gebruiken.
- **Bewezen:** op mobiel viel de vierde tabelkolom buiten beeld.
- **Bewezen:** stickpagina's en de advieskaart linkten niet naar de tabel.

**Wat:**
- **Overal zonder schoenen.**
  - Stickwijzer-vraag: "Hoe lang is de speler, zonder schoenen?"
  - /methodiek: "lichaamslengte zonder schoenen".
  - Zaalkeuze op /zaalsticks: "cm, zonder schoenen".
  - Het artikel en /clubs zeiden al "zonder schoenen".
  - `LENGTH_GUIDE` en de adviesregels zijn niet veranderd, dus geen nieuwe `ruleSetVersion`.
  - **Meetinstructie bij "Weet je de lengte niet precies?"** (`height_uncertain`): "laat de speler zonder schoenen rechtop tegen een muur staan…". Er stond "met hockeyschoenen aan". Die bleef bij de eerste versie van deze PR staan, omdat de test alleen op "met schoenen" zocht. Gecorrigeerd na review van de eigenaar.
  - **Leidende spec bijgewerkt** op opdracht van de eigenaar: `docs/spec/keuzehulp-instructie-v1.1.md` zegt nu bij `height_cm` en in de flow "zonder schoenen", met een wijzigingsregel bovenaan.
  - **Regressietest:** doorzoekt de hele `src`-map en de spec op "met (…)schoenen" en "schoenen aan", en controleert dat elke stickwijzer-vraag die schoenen noemt "zonder schoenen" zegt.
- **Tabel in drie kolommen:** "Lichaamslengte", "Stick (inch)" en "Kan ook (inch)".
  - De aanbevolen lengte staat ook in centimeters, in kleinere tekst ("ca. 93 cm").
  - Onder de tabel: "1 inch = 2,54 cm."
  - Alle maten en alternatieven komen nog steeds uit `LENGTH_GUIDE` en `alsoFitsInch`.
  - Een tabelcel in een artikel mag daarvoor nu `{ text, note }` zijn (`src/content/types.ts`, `ArticleBody`).
  - Op kleine schermen is de celpadding iets kleiner (`px-3`, vanaf `sm` weer `px-4`); dat geldt voor alle artikeltabellen.
- **Interne links:**
  - Op de stickpagina staat onder "Beschikbare lengtes" de zin "Welke lengte past bij jou? Bekijk de hockeystick lengte tabel."
  - Op de advieskaart staat onder de maat de link "Waarom deze maat?".
  - Geen link tijdens het invullen van de stickwijzer. Het pad staat op één plek: `LENGTH_TABLE_PATH` in `src/lib/site.ts`.
- **Sectie "Lichaamslengte, niet leeftijd":** de door de eigenaar aangeleverde tekst. Geen leeftijdstabel en geen nieuwe maatclaims.
- **Wijzigingsdatum:** het artikel krijgt `updatedAt` 2026-10-29. Die datum is zichtbaar, staat als `dateModified` in de Article-markup en als `lastmod` in de sitemap. De opbouw van de structured data verandert niet.

**Ongewijzigd:** SEO-title, meta description, H1, URL, canonical, structured data (Article en BreadcrumbList, geen FAQ), bestaande links en bronnen, productgegevens en partnerlinks. De titel en beschrijving blijven zo tot de zoekopdrachten uit Search Console zijn beoordeeld.

**Meten:** na 4 en 8 weken, zoals in de analyse. Eerst de zoekopdrachten van deze pagina exporteren uit Search Console als nulmeting per zoekwoord.

## 2026-10-30 — /sticks: meta description met aantallen, datum van het aanbod, prijs- en carbonvraag

**Wat:**
1. **Meta description.** De oude tekst (183 tekens) werd op 158 tekens afgekapt, ook in de Open Graph-beschrijving ("…per niveau en…"). Nieuw: `Vergelijk {N} veldhockeysticks van {M} merken op lengte, bow, carbon en niveau, met de bron bij elk gegeven. Plus een eerste keuze per niveau.` N en M komen uit `getCatalogStats` (dezelfde telling als de koppen en het merkfilter op de pagina), via `generateMetadata`. Met de huidige catalogus 141 tekens; met vier cijfers per aantal nog binnen 158. Ontbreekt een aantal of wordt de tekst te lang, dan valt hij terug op een vaste tekst zonder getallen (148 tekens). SEO-title, H1 en canonical zijn ongewijzigd.
2. **Datum van aanbod en prijzen.** Onder de byline staat apart: "Aanbod en winkelprijzen gelezen op {datum}" (of "tussen {datum} en {datum}" als de feeds op verschillende dagen zijn gelezen). De datums komen uit de vijf bestanden die de wekelijkse sync genereert (PassaHockey-import en -prijzen, Plutosport-import en -koppelingen, bol.com-prijzen); elk script schrijft zijn datum alleen na een geslaagde lezing. Ontbreekt een datum of is hij ongeldig, dan staat er geen regel; de huidige datum wordt nooit gebruikt (`src/catalog/feedDates.ts`).
3. **Redactionele datum.** `VELD.updatedAt` blijft alleen voor inhoudelijke wijzigingen en is daarom nu eenmalig 2026-10-30 (deze FAQ-wijziging). De sitemap-`lastmod` van /sticks volgt die datum en verandert niet bij een prijs- of catalogusupdate.
4. **Prijsvraag.** Het antwoord zegt nu dat het aantal en de prijzen juniorsticks en sticks voor volwassenen samen zijn, geeft beide ranges apart en meldt dat de ranges per niveau ook beide bevatten. Alles blijft berekend uit de catalogus.
5. **Carbonvraag.** Het bereik uit de catalogus (live 0% tot 100%: houten en glasvezelsticks naast volledig carbon) is vervangen door praktische uitleg in lijn met het carbonartikel, met de link ernaar.

**Reden:** analyse van /sticks op 2026-10-29 (afgekapte meta description, verouderd ogende datum, weinig zeggende carbonrange, prijsrange zonder vermelding van juniorsticks).

**Ongewijzigd:** SEO-title, H1, URL, canonical, FAQPage-markup (zelfde vijf vragen, tekst gelijk aan de zichtbare antwoorden), merkfilter, productaantallen, de lijst en de knop met feedsticks, winkelknoppen en partnerlinks.

**Betrokken bestanden:** `src/app/sticks/page.tsx`, `src/content/veld.ts`, `src/catalog/feedDates.ts`, `src/content/sticksSeo.test.ts`, `src/content/veld.test.ts`, `src/content/articles.test.ts`.

**Meten:** nulmeting is de Search Console-export van 29 oktober (/sticks: 0 klikken, 226 vertoningen, positie 32,54). Klikratio en vertoningen van /sticks na 4 en 8 weken vergelijken.

## 2026-10-31 — Hockeyschoenen fase 1a: datamodel, feedimport en keuzemodel als spec

**Wat:**
1. **Spec.** Het keuzemodel van de eigenaar (`advies_hockeyschoenen_keuzemodel.docx`) staat letterlijk als `docs/spec/hockeyschoenen-keuzemodel.md` en is leidend voor `/hockeyschoenen`. In `CLAUDE.md` staat een korte sectie "Hockeyschoenen" met de harde regels.
2. **Datamodel** (`src/catalog/shoes/types.ts`, Zod), los van de stickcatalogus. Elke eigenschap uit §7 is óf onbekend (`{ value: 'onbekend' }`, zonder bron), óf een `SourcedValue` met bronsoort en controledatum. Ondergronden zijn `bevestigd`/`ongeschikt`/`onbekend`; pasvorm per voorvoet, hiel en wreef apart, met de beschrijving van de bron en een code (`smal`/`normaal`/`ruim`); vochtbescherming houdt waterafstotend en waterdicht uit elkaar.
3. **Feedimport** (`src/catalog/shoes/feedImport.ts`, `scripts/shoe-import.ts`, gegenereerd `src/catalog/shoes/imported.ts`):
   - kleurpagina's van één model worden één model (merk plus genormaliseerde naam; heren, dames, junior en indoor blijven aparte modellen);
   - zelfde naam maar een ander artikelnummer in de URL (bijv. ASICS `1071a101` en `1071a133`) blijft apart, met het artikelnummer in de slug, en staat in het rapport;
   - PassaHockey en Plutosport worden alleen op EAN gekoppeld, nooit op naam;
   - alle inhoudelijke eigenschappen staan op onbekend; alleen de maten uit de feed staan erin, als winkelgegeven;
   - per winkel een listing met de goedkoopste kleur op voorraad, de laagste feedprijs, voorraad, maten (ook per maat op voorraad) en leesdatum;
   - geïmporteerde modellen hebben `feedImport` en krijgen `noindex` tot ze met de hand zijn verrijkt (zoals sticks, 2026-10-17).
4. **Veld of zaal alleen uit een winkel die het zegt.** PassaHockey zet alle schoenen in de algemene categorie "Hockeyschoenen" en alleen zaalschoenen daarnaast onder zaalhockey; een veldcategorie heeft die winkel niet. Daarom: zaal als een winkel het model (in welke kleur ook) onder zaalhockey zet of "indoor" in de naam staat; veld alleen als Plutosport het onder "Veldhockey" zet; anders onbekend. Zeggen de winkels het tegenovergestelde, dan onbekend en in het rapport. Het bestaande feedrapport (`shoe-feed-check`) telt de algemene categorie nog als veld; dat rapport verandert niet.
5. **Wekelijkse sync.** `passa-sync.yml` draait `shoes:import` na de Plutosport-stap en zet het bestand en het rapport in dezelfde PR. Kan een van beide feeds niet worden gelezen, dan blijft het bestand van vorige week staan. De Plutosport-URL komt alleen uit het secret `AWIN_PLUTOSPORT_FEED_URL`; de feedlezers en `redact` staan nu gedeeld in `scripts/shoe-feeds.ts`.
6. **Eerste bestand.** Lokaal gemaakt met alleen de PassaHockey-feed (`--passa-only`; het Awin-secret staat alleen in GitHub): 190 modellen uit 451 pagina's, 49 zaal en 141 onbekend, 0 veld. De eerste woensdagsync vult Plutosport aan, met de veldindeling en de koppelingen.

**Reden:** fase 1 van het plan voor `/hockeyschoenen` (#100), op verzoek van de eigenaar gesplitst in 1a (dit) en 1b (10–15 gecontroleerde modellen). Akkoord eigenaar op 2026-10-31: kleuren samenvoegen, eerste bestand alleen PassaHockey.

**Niet in deze stap:** pagina's, de schoenenwijzer, artikelen, gecontroleerde modellen. De privacyverklaring wordt op verzoek van de eigenaar aangepast in fase 3, als duidelijk is wat de schoenenwijzer verwerkt.

**Betrokken bestanden:** `src/catalog/shoes/*`, `src/catalog/shoeFeed.ts` (maten op voorraad en afbeelding per model), `scripts/shoe-import.ts`, `scripts/shoe-feeds.ts`, `scripts/shoe-feed-check.ts`, `.github/workflows/passa-sync.yml`, `package.json`, `docs/spec/hockeyschoenen-keuzemodel.md`, `docs/README.md`, `CLAUDE.md`.

## 2026-10-31 — Hockeyschoenen fase 1b: 13 gecontroleerde modellen

**Wat:** 13 schoenmodellen met gegevens van de merksite (gelezen op 2026-10-31), in `src/catalog/shoes/products/`: Grays AeroCage X10, AeroCage X10 Junior, Raid 2.0, Stealth en Stealth Junior; Osaka KAI Mk1 - Pro Tour en Furo Court; Brabo Elite, Force, Force Zaal en Tribute Zaal; Mizuno Wave Lynx 3 en Wave Lynx 3 Jr. Verdeling: 10 veld en 3 zaal; 7 senior en 6 junior.

**Regels die we hierbij hebben toegepast:**
1. **Alleen wat het merk zegt, letterlijk.** Elke ingevulde eigenschap heeft de URL van de productpagina, het citaat van het merk en de controledatum. Wat het merk niet noemt, blijft onbekend; per model staat in `evidenceLimits` wat niet is vastgesteld.
2. **Ondergrond alleen bij naam.** Water- of zandkunstgras is alleen bevestigd als het merk die ondergrond noemt (Grays AeroCage X10: beide; Osaka KAI: water). "All surfaces", "all pitches" of "kunstgras" is geen claim over water of zand en blijft onbekend (Grays Raid 2.0 en Stealth, Brabo, Mizuno). "Sand-based courts" bij Osaka gaat over padelbanen en telt niet als zandveld. Semi-water of hybride noemt geen enkel merk.
3. **Pasvorm alleen met een breedte.** Geen merk zegt iets over de breedte van voorvoet, hiel of wreef. Claims als "COMFORT FIT PLUS last", "Superior Heel Fit" of "sock-like fit" staan daarom bij de beperkingen, niet als pasvorm.
4. **Gewicht alleen met maat.** Mizuno noemt 340 g (senior) en 275 g (junior) zonder schoenmaat; dat gewicht blijft onbekend.
5. **Non-marking** is alleen bevestigd bij de twee Brabo-zaalschoenen, waar Brabo "non-marking zool" schrijft. Osaka Furo Court noemt het niet.
6. **Waterdicht ≠ waterafstotend:** Grays Raid 2.0 "waterproof upper" (waterdicht volgens de fabrikant), Grays Stealth "water-repellent PU vamp" (waterafstotend).
7. **Modeljaar** uit het seizoenslabel van het merk (Grays: Season_2024–2026; Osaka: "26-27"). Brabo en Mizuno noemen geen seizoen: geen modeljaar.
8. **Koppeling met de feeds op EAN.** Voor Grays, Osaka en Brabo zijn de EAN's de barcodes uit de productgegevens van het merk, van alle kleuren (`products/eans.ts`). Mizuno publiceert geen barcodes; daar zijn het de EAN's uit de PassaHockey-feed onder hetzelfde Mizuno-artikelnummer (X1GA2630, X1GC2630), met de hand bevestigd. Een feedmodel met een gedeelde EAN wordt verborgen en geeft zijn winkelgegevens aan het gecontroleerde model; de volgende sync haalt zulke modellen ook uit `imported.ts`. Daarbij bleek dat de twee Osaka-artikelen die de import apart hield (`ftw00033`, `ftw00044`) kleuren van één model zijn.

**Niet opgenomen:** ASICS en adidas (de merksite weigert automatische toegang, HTTP 403), The Indian Maharadja (geen productgegevens in de pagina) en Nike (geen hockeyschoenen op de eigen site). Voor die merken is een andere bron nodig: de eigenaar beslist of winkelgegevens (`partner-shop`, zichtbaar gemarkeerd) daarvoor mogen.

**Betrokken bestanden:** `src/catalog/shoes/products/{source,eans,grays,osaka,brabo,mizuno,index}.ts`, `src/catalog/shoes/index.ts`, `src/catalog/shoes/feedImport.ts` (`mergeListings`), tests in `src/catalog/shoes/`.

## 2026-11-01 — Hockeyschoenen: besluiten eigenaar na fase 1b

**Besluiten van de eigenaar (2026-11-01):**
1. **Winkelgegevens mogen** voor merken waarvan de site niet te lezen is (ASICS, adidas, The Indian Maharadja, Nike), zichtbaar als winkelbron (`partner-shop`).
2. **"Alle ondergronden" telt als water én zand.** Een claim van de bron als "all surfaces", "all pitches" of "every surface" bevestigt waterveld en zandveld. Semi-water of hybride blijft een eigen claim nodig hebben. "Kunstgras" of "grip in all directions" is geen claim voor alle ondergronden.
3. **Brabo Tribute Zaal blijft junior.**

**Wat er daardoor veranderde:**
- **Grays Raid 2.0, Stealth en Stealth Junior:** water en zand bevestigd (Grays: "all surfaces", "all playing surfaces").
- **Osaka KAI Mk1 - Pro Tour:** zand bevestigd via "across every surface". Water was al bevestigd. Osaka bedoelt met de claim ook padel en training; dat staat bij de beperkingen.
- **Twee modellen met winkelbron**, uit de productomschrijving in de PassaHockey-feed (de site van PassaHockey zelf weigert automatische toegang):
  - ASICS Gel-Peake 3: veld, senior;
  - The Indian Maharadja Pro Slim Indoor: zaal, senior; de eerste zaalschoen voor volwassenen met een hockeyclaim.
  Die winkelteksten zijn algemeen en verschillen per kleur. Ze leggen alleen veld of zaal en de maten vast. Ondergrond, pasvorm en non-marking blijven onbekend. EAN's komen uit de feed voor dat model.
- **adidas en Nike:** niet opgenomen, omdat het maximum van 15 modellen bereikt is. Nike heeft bovendien geen hockeyschoenen op de eigen site.

**Totaal:** 15 gecontroleerde modellen; 11 veld en 4 zaal; 9 senior en 6 junior.

**Betrokken bestanden:** `src/catalog/shoes/products/{grays,osaka,shopSourced,source,eans,index}.ts`, `src/catalog/shoes/health.test.ts`, `CLAUDE.md`.

## 2026-11-01 — Hockeyschoenen fase 2: pagina's, winkelknoppen en navigatie

**Wat:**
1. **`/hockeyschoenen`:**
   - de intro beantwoordt "welke hockeyschoenen heb je nodig?" in de eerste 80 woorden;
   - filters veld/zaal en junior/senior als gewone links (`?type=`, `?leeftijd=`), canonical `/hockeyschoenen`;
   - de gecontroleerde modellen staan als kaarten; de feedmodellen laadt een knop pas na een klik, als lichte lijst uit `/data/aanbod-schoenen.json`, net als de feedsticks (besluit eigenaar 2026-11-01; `noindex` op hun pagina's);
   - verder uitleg over de status en de "Pascontrole" uit §10.
   Een model met onbekend veld of zaal staat niet in een gefilterde lijst: onbekend telt niet als match.
2. **`/hockeyschoenen/[slug]`** voor alle modellen. Op elke pagina:
   - de statusregel "Basis en zekerheid", met bronsoort en controledatum;
   - "Waar te koop";
   - "Wat je nog moet controleren": de concrete controles die uit de onbekende eigenschappen volgen;
   - "Wat de bron zegt": per eigenschap de waarde of "Onbekend", met bronsoort, citaat, link en datum;
   - "Wat niet is vastgesteld", de pascontrole en vergelijkbare modellen (zelfde soort en leeftijdsgroep, nooit aangevuld met onbekende soorten).
   Feedmodellen krijgen `noindex` en een melding dat ze niet gecontroleerd zijn.
3. **Status per model (laag C):**
   - **onvoldoende informatie:** een feedmodel, of veld/zaal onbekend;
   - **voorwaardelijk:** gecontroleerd, met veld of zaal bevestigd;
   - **goede onderbouwing:** daarnaast ook ondergrond (veld) of non-marking (zaal) bevestigd, plus een pasvormgegeven.
   Nu staan alle 15 gecontroleerde modellen op voorwaardelijk, omdat geen enkel merk een breedte noemt. Het schoenadvies in fase 3 voegt de antwoorden van de speler toe.
4. **"Waar te koop" voor schoenen** gebruikt dezelfde `Offer`-vorm, `OfferRows` en voetregel als bij sticks: sorteren op prijs plus verzending, geen bedrag na 14 dagen, de partnerlink-vermelding en "de winkel is de verkoper". Maatknoppen zijn er niet, want schoenmaten zijn geen inch-lengtes. Wel staan de maten die de feed per maat op voorraad noemt per winkel vermeld, over alle kleuren samen, met de opmerking dat de winkel de maat bij het bestellen bevestigt. bol.com doet nog niet mee: er zijn geen bol-gegevens voor schoenen.
5. **Structured data:** `Product` met `Offer` of `AggregateOffer` alleen voor zichtbare prijzen die hooguit 14 dagen oud zijn; geen review- of rating-schema.
6. **SEO:** in de sitemap staan het overzicht en alleen de gecontroleerde modellen (lastmod = laatste controledatum); in `llms.txt` staat het overzicht; overal breadcrumbs.
7. **Navigatie:** "Hockeyschoenen" in het menu en de footer, en op de uitkomst van de stickwijzer de rustige regel "Ook nieuwe hockeyschoenen nodig?". Niet op de homepage.
8. **Analytics:**
   - `retailer_click` met de nieuwe placements `schoenpagina` en `schoenencatalogus` (`schoenwijzer` staat klaar voor fase 3);
   - `offer_block_view` op de modelpagina;
   - `catalog_block_click` met `page: 'hockeyschoenen'` en de blokken `intro`, `filters`, `modellen` en `pascontrole`;
   - het verkooprapport kent de nieuwe placements.
9. **Kleine, veilige verbredingen in gedeelde code:**
   - `RetailerLink`, `OfferRows` en `Retailer.getUrl` nemen het merk als `string`, want schoenmerken staan niet in de stick-`Brand`-lijst;
   - `OfferFoot` (de voetregel van "Waar te koop") is geëxporteerd en kent een schoentekst ("voor één paar").
   De stickpagina's veranderen niet.
10. **Foto's:** elke listing krijgt voortaan de feedafbeelding van de gelinkte kleur. Tot de volgende sync neemt de catalogus die over van het verborgen feedmodel.

**Nog niet in deze fase:** de knop naar de schoenenwijzer (fase 3) en links naar schoenartikelen (fase 4).

**Betrokken bestanden:**
- nieuw: `src/app/hockeyschoenen/{page,[slug]/page}.tsx`, `src/components/shoes/*`, `src/catalog/shoes/{offers,certainty}.ts`, `src/content/hockeyschoenen.ts` (+ test);
- gewijzigd: `src/catalog/shoes/{index,types,feedImport}.ts`, `src/lib/retailers.ts`, `src/lib/analytics/events.ts`, `src/components/ui/RetailerLink.tsx`, `src/components/offers/{OfferRows,WhereToBuy}.tsx`, `src/components/catalog/TrackedBlock.tsx`, `src/content/offers.ts`, `src/components/layout/{Header,Footer}.tsx`, `src/components/stickwijzer/QuizResult.tsx`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`, `src/analytics-report/sales.ts`.

## 2026-11-01 — Hockeyschoenen fase 3: de schoenenwijzer (`schoen-v1.0`) en privacyverklaring 1.5

**Wat:**
1. **Vragen** (`src/content/schoenenwijzer/questions.ts`): de acht hoofdvragen uit §5 en de maatvraag. Vervolgvragen staan er alleen waar het antwoord de selectie of de uitleg verandert: tweede ondergrond, sessieduur, positie (optioneel, alleen context) en toestemming voor een duurder alternatief. De vervolgvragen over de huidige schoen (merk, model, wat past) zijn in v1 weggelaten, omdat ze de selectie nog niet veranderen. "Voor beide" geeft twee aparte adviezen.
2. **Adviesregels** (`src/shoe-advice/`, los van de stickengine):
   - **Laag A, harde voorwaarden:** veld/zaal, ondergrond of non-marking, maat en voorraad, budget. Elke voorwaarde is `voldoet`, `voldoet-niet` (uitgesloten) of `onbekend` (voorwaardelijk, met een controle).
   - **Modellen met onbekend veld/zaal** zijn geen kandidaat, omdat het de verkeerde soort schoen kan zijn.
   - **Maat:** alleen wat de feed per maat op voorraad noemt. "41,5" en "41 1/2" zijn dezelfde maat. Een maat die de winkel wel noemt maar niet op voorraad heeft, sluit het model uit; zonder maatgegevens blijft de maat onbekend.
   - **Budget:** boven het budget alleen met toestemming, en dan nooit als eerste advies.
   - **Laag B, persoonlijke aansluiting:** een geordende vergelijking zonder gewichten, in deze volgorde: boven budget, primaire voorwaarde, aantal onbekende voorwaarden, pasvormconflicten, pasvormmatches (voorvoet, hiel en wreef apart), ondergronden, leeftijdsgroep, belasting, bewegingsstijl, voorkeuren, prijs. Een latere stap telt alleen bij gelijkstand, dus een voorkeur compenseert nooit een pasvormconflict. Onbekend telt nergens. Positie wordt niet gebruikt.
   - **Leeftijdsgroep:** bij gelijke gegevens eerst het model voor de leeftijdsgroep van de speler (junior voor kind of jeugd, senior voor een volwassene). Het is nooit een uitsluiting, en komt het andere model in beeld, dan staat dat bij "Mogelijk minder geschikt wanneer".
   - **Laag C, zekerheid:**
     - onvoldoende informatie: de primaire voorwaarde (ondergrond bij veld, non-marking bij zaal) is niet bevestigd;
     - goede onderbouwing: geen onbekende harde voorwaarde, een pasvormgegeven en geen open pascontrole;
     - voorwaardelijk: al het andere.
   - **Resultaat:** hooguit drie modellen, alleen echte kandidaten: eerste pasadvies, alternatief met een ander eigenschappenprofiel en een voordeliger alternatief. Er wordt nooit opgevuld.
   - **Geen dooie advisering:** heeft geen model de primaire voorwaarde bevestigd, of valt alles af, dan volgt een eerlijke melding met de reden en een link naar het overzicht.
   - **Keepers:** een vaste begrenzingstekst, zonder schoenen.
3. **Vraag 7 blijft in de browser** (`fitNotes.ts`):
   - het antwoordschema van de server weigert vraag 7, en `toServerAnswers` laat hem weg;
   - pijn of blessure geeft alleen een vaste verwijstekst, zonder diagnose en zonder invloed op de selectie;
   - een eigen inlegzool of brace maakt "goede onderbouwing" voorwaardelijk en voegt een pascontrole toe;
   - blaren geeft een pascontrole zonder oorzaakclaim.
4. **Analytics:**
   - `quiz_start` en `quiz_complete` krijgen `quiz: 'stick' | 'schoen'`; de stickwijzer stuurt nu `'stick'`;
   - de schoenenwijzer stuurt geen antwoorden;
   - `retailer_click` met placement `schoenwijzer`;
   - het formulier heeft `ph-no-capture`, zodat PostHog-autocapture geen knopteksten van antwoorden vastlegt;
   - `before_send` haalt de querystring (met de antwoorden) van gedeelde schoenadviezen uit alle eventeigenschappen.
5. **Delen:** `/hockeyschoenen/wijzer/advies` (noindex, opnieuw berekend). De link bevat de antwoorden zonder vraag 7. `shareHref` en de deelknop zijn generiek gemaakt (pad en tekst).
6. **Pagina's en links:** `/hockeyschoenen/wijzer` staat in de sitemap en `llms.txt`, en het overzicht heeft de knop "Doe de schoenenwijzer". De wijzer adviseert alleen uit de gecontroleerde modellen.
7. **Privacyverklaring 1.5** (opdracht eigenaar, 2026-11-01):
   - nieuwe sectie "De schoenenwijzer": antwoorden niet opgeslagen, vraag 7 alleen in de browser, geen antwoorden in de statistieken, deellink zonder vraag 7;
   - de schoenenwijzer staat er ook bij in de intro, de beschrijving, de passage over partnerlinks en de passage over kinderen.

**Geverifieerd in een echte browser (Edge headless, 390 px):** de wizard doorgeklikt met pijn of blessure bij vraag 7 en maat 42. De enige POST naar de server bevat geen vraag 7, en de uitkomst toont de vaste verwijstekst, het profiel, twee modellen met redenen, controles, basis en winkelrij.

**Open punt (niet aangepast, buiten opdracht):**
- de deellink van de stickwijzer (`/stickwijzer/advies?a=…`) staat niet in de privacyverklaring;
- de antwoorden van de stickwijzer gaan via de URL en PostHog-autocapture wel in de statistieken. Dat laatste is in lijn met de tekst ("welke antwoorden vaak worden gekozen"), maar de deellink niet.

**Betrokken bestanden:**
- nieuw: `src/shoe-advice/*`, `src/content/schoenenwijzer/*`, `src/components/schoenenwijzer/*`, `src/app/hockeyschoenen/wijzer/**`;
- gewijzigd: `src/lib/analytics/{events,posthog}.ts`, `src/lib/shareAdvice.ts`, `src/components/stickwijzer/{QuizForm,ShareAdviceButton}.tsx`, `src/content/privacy.ts` (+ test), `src/content/hockeyschoenen.ts`, `src/app/hockeyschoenen/page.tsx`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`, `CLAUDE.md`.

## 2026-11-01 — Hockeyschoenen: non-marking uit de foto, goede onderbouwing zonder pasvorm, deellink stickwijzer

**Besluiten van de eigenaar (2026-11-01, na PR #126):**
1. **Kleur van de zool:**
   - controleer de kleur van de zool op de foto's;
   - bij elke kleur behalve zwart gaan we uit van non-marking;
   - bij schoenen waar non-marking niet bevestigd is, komt een waarschuwing.
2. **"Goede onderbouwing"** mag zonder pasvormgegevens.
3. **De deellink van de stickwijzer** wordt rechtgezet in de privacyverklaring.

**Wat er daardoor veranderde:**
1. **Non-marking uit de foto:**
   - de productfoto's van de winkel (vier aanzichten per kleur) zijn op 2026-11-01 met het oog bekeken bij de twee gecontroleerde zaalschoenen zonder bevestiging door het merk:
     - Osaka Furo Court (kleur Pineneedle): donkergroene loopzool met een gomkleurig middenstuk;
     - The Indian Maharadja Pro Slim Indoor (wit en mint): lichtgrijze loopzool.
   - Geen van beide is zwart, dus beide hebben nu `indoorNonMarking` = bevestigd als **`editorial-estimate`**, met de zoolkleur en de fotopagina als bron.
   - Brabo Force Zaal en Tribute Zaal waren al bevestigd door Brabo.
   - De feedmodellen zijn niet op de foto beoordeeld; hun non-marking blijft onbekend.
2. **Waarschuwing:** elke zaalschoen zonder bevestiging door merk of winkel (een inschatting of onbekend) krijgt een waarschuwing:
   - op de modelpagina, als blok onder de status;
   - op de kaarten, kort;
   - in de uitkomst van de schoenenwijzer.
   In de eigenschappentabel staat bij een inschatting "Aangenomen (inschatting, niet bevestigd)", nooit "Bevestigd".
3. **Schoenenwijzer:** een geschatte non-marking zool telt als voldaan, maar geeft de controle "niet bevestigd door merk of winkel" en nooit "goede onderbouwing".
4. **Goede onderbouwing zonder pasvorm:**
   - **per model:** de ondergrond (veld) of de non-marking zool (zaal) is bevestigd door merk of winkel;
   - **in de wijzer:** daarnaast geen onbekende harde voorwaarde, geen open pascontrole voor een probleem dat de speler noemde, en geen conflict;
   - de teksten zeggen dat de pasvorm de eigen controle blijft;
   - gevolg: de gecontroleerde veldschoenen met een ondergrondclaim en de Brabo-zaalschoenen staan nu op goede onderbouwing.
5. **Deellink stickwijzer:**
   - de sectie "De stickwijzer" in de privacyverklaring beschrijft nu dat "Deel dit advies" de antwoorden en sticks in de link zet, dat wij die niet bewaren, en dat de antwoorden uit het webadres worden gehaald voordat het in de statistieken komt;
   - de PostHog-filter (`before_send`) haalt de antwoorden nu uit gedeelde stick- én schoenadviezen;
   - dit valt binnen versie 1.5, die nog niet live is.

**Betrokken bestanden:**
- `src/catalog/shoes/{certainty.ts,products/{source,osaka,shopSourced}.ts}`;
- `src/components/shoes/{NonMarkingWarning,ShoeCard,ShoeSpecTable}.tsx`, `src/app/hockeyschoenen/[slug]/page.tsx`, `src/components/schoenenwijzer/ShoeAdviceView.tsx`;
- `src/shoe-advice/{engine,types}.ts`, `src/content/{hockeyschoenen,privacy}.ts`, `src/content/schoenenwijzer/resultCopy.ts`, `src/lib/analytics/posthog.ts`;
- tests.

## 2026-11-01 — Hockeyschoenen fase 4: content-briefs en interne links

**Wat:**
1. **Zes content-briefs** als issues met het label `content-brief`. Elke brief heeft een vaste slug en verwijst naar de juiste paragrafen van het keuzemodel; ook staat erin wat er niet in mag (verboden claims, geen diagnose, geen vaste prijzen of maten, geen millimeterregel).
   - #127: Welke hockeyschoenen heb je nodig?
   - #128: water-, zand- of semi-waterveld
   - #129: kinderen, maat en groeiruimte
   - #130: smalle of brede voet
   - #131: zaalhockeyschoenen of gewone indoorschoenen
   - #132: wanneer zijn je hockeyschoenen versleten
2. **De agent start pas na akkoord per brief.** De briefs bevatten bewust geen "@claude": een issue van de eigenaar met "@claude" start de content-agent meteen (`claude.yml`). De agent start nu pas als de eigenaar het label `akkoord` zet. Gecontroleerd: alle runs bij het aanmaken waren "skipped".
3. **Links naar de artikelen zodra ze live staan** (`src/content/shoeArticles.ts`). Het overzicht, de modelpagina's, de uitkomst van de schoenenwijzer en het gedeelde advies tonen "Meer weten over hockeyschoenen" met alleen de artikelen die nu zichtbaar zijn, op de afgesproken slug. Zolang er geen enkel artikel is, is er geen blok. De links gaan als prop naar de wizard, zodat de browser geen artikelen laadt.
4. **Rustige verwijzingen:**
   - in de lengtetabel een zin in de laatste sectie naar `/hockeyschoenen`;
   - op `/zaalsticks` een regel naar `/hockeyschoenen?type=zaal`.
   De `updatedAt` van beide pagina's is niet veranderd: het gaat alleen om een link, niet om de inhoud.
5. **De linkcontrole in de tests** (`articles.test.ts`) kent nu `/hockeyschoenen/wijzer` en de modelpagina's, zodat schoenartikelen daarnaar kunnen linken.
6. **Handboek content-agent:** een regel voor schoenartikelen (keuzemodel, schoencatalogus, vaste slug).
7. **Issue #100** bijgewerkt met de status per stap.

**Betrokken bestanden:** `src/content/shoeArticles.ts` (+ test), `src/components/shoes/ShoeArticleLinks.tsx`, de pagina's van `/hockeyschoenen`, `src/components/schoenenwijzer/{ShoeQuiz,ShoeAdviceView}.tsx`, `src/content/articles/hockeystick-lengte-tabel.ts`, `src/content/zaal.ts`, `src/app/zaalsticks/page.tsx`, `src/content/articles.test.ts`, `docs/content-agent.md`.

## 2026-11-01 — Artikel "Welke hockeyschoenen heb je nodig?" (#127)

**Wat:** kennisartikel `/kennis/welke-hockeyschoenen-heb-je-nodig`, de uitgebreide uitleg achter `/hockeyschoenen`, in de volgorde van het keuzemodel (§2). Het aantal gecontroleerde modellen komt uit `src/catalog/shoes`.
**Bewust niet:** "beste schoen", blessure- of pasvormbeloftes, grip-/dempingsscores, prijzen, maten, millimeterregel, schoen per positie, diagnose bij pijn. Geen botsing met bestaande artikelen: geen enkel artikel behandelt schoenen.

## 2026-11-01 — /hockeyschoenen: drie intentiesecties, voortgang van de schoenenwijzer, fix geplande publicatie

**Wat (PR A uit de SEO-analyse van 2026-11-01):**
1. **Drie H2-secties op `/hockeyschoenen`:** Veldhockeyschoenen, Zaalhockeyschoenen en Hockeyschoenen voor kinderen.
   - Elke sectie beantwoordt één keuzevraag, met een feitenregel uit de catalogus (`intentFacts`), een crawlbare filterlink (`?type=veld`, `?type=zaal`, `?leeftijd=junior`) en de link naar het bijbehorende artikel zodra dat live staat (#128, #131, #129).
   - Een model met onbekend veld of zaal telt nergens mee; feedmodellen tellen alleen waar de categorie van de winkel het zegt.
   - Title, H1 en canonical zijn ongewijzigd, en er zijn geen nieuwe pagina's.
   - Meetblok `intenties` in `catalog_block_click`.
2. **Voortgang van de schoenenwijzer:**
   - "Vraag 3 van 8" telt de hoofdvragen die bij de antwoorden horen (7 bij zaal, 2 bij een keeper);
   - een vervolgvraag houdt het nummer van zijn hoofdvraag ("· aanvullende vraag");
   - de maat is "Laatste stap: je maat";
   - "stap x van y" blijft zichtbaar en de balk volgt de echte stappen;
   - zolang vraag 1 open is, telt de voortgang met het veldpad, zodat hij niet van 7 naar 8 springt;
   - de laatste stap volgt nu alleen uit de getoonde vragen;
   - metadata en intro zeggen "maximaal acht vragen … plus je maat".
3. **Fix geplande publicatie:**
   - de workflow *Geplande publicatie* draaide zonder `npm ci`;
   - sinds het eerste schoenartikel (#134) importeert de artikellijst de schoencatalogus (`zod`), en de ochtendcontrole faalde op 2026-11-01 met `ERR_MODULE_NOT_FOUND`;
   - zonder fix waren de artikelen van 2 tot en met 6 november niet automatisch live gegaan;
   - nu: npm-cache en `npm ci` vóór de planningscontrole, met een test.
4. **Publicatie gecontroleerd:**
   - een gepland artikel is vóór zijn datum (Nederlandse tijd) niet bereikbaar (`getArticleBySlug` → 404), niet in de sitemap en niet gelinkt (`shoeArticleLinks` gebruikt dezelfde zichtbare lijst);
   - de ochtendrun bouwt de site op de datum opnieuw;
   - een artikel dat ná zijn datum wordt gemerged, staat meteen live bij de merge-build.

**Restrisico:** `/hockeyschoenen` wordt per aanvraag opgebouwd en toont de link vanaf middernacht. De artikelpagina zelf komt na de ochtendbuild (ongeveer 05:00–06:00) live, tenzij die al eerder op aanvraag wordt opgebouwd. Een link kan dus een paar uur naar een pagina wijzen die nog niet in de build zit.

**Betrokken bestanden:** `src/content/hockeyschoenen.ts`, `src/content/shoeArticles.ts`, `src/app/hockeyschoenen/page.tsx`, `src/content/schoenenwijzer/questions.ts`, `src/components/schoenenwijzer/ShoeQuiz.tsx`, `src/app/hockeyschoenen/wijzer/page.tsx`, `src/lib/analytics/events.ts`, `src/components/catalog/TrackedBlock.tsx`, `.github/workflows/publicatie.yml`, `src/content/shoesSeo.test.ts`.

## 2026-11-01 — Kennisartikel: hockeyschoenen voor water-, zand- of semi-waterveld (#128, live 2026-11-02)

**Wat:** `/kennis/hockeyschoenen-waterveld-zandveld`, fase 4 van #100. Beantwoordt in de intro of je een water-, zand- of semi-waterschoen nodig hebt, hoe je je ondergrond herkent (vraag je club, denk aan uitwedstrijden) en wat "volgens de fabrikant geschikt" op onze pagina's betekent, inclusief "alle ondergronden" = water én zand (besluit 2026-11-01).
**Waarom dit onderwerp:** keuzemodel §3 (geen kunstmatige scheiding water/zand). De slug staat in `SHOE_ARTICLE_SLUGS`, dus de schoenpagina's linken er vanzelf naar zodra het live is. Geen botsing met `welke-hockeyschoenen-heb-je-nodig`: dat artikel geeft de volgorde van stappen, dit gaat alleen over de ondergrond.
**Bewust niet:** modelclaims en aantallen in vaste tekst (tellingen komen uit `src/catalog/shoes`), grip- of slijtagescores, "waterveld = lange noppen"-regels, prijzen, millimeterregel, blessure- of pijnadvies.

## 2026-11-01 — Artikel `hockeyschoenen-kinderen-maat` (#129)

- **Wat:** kennisartikel "Hockeyschoenen voor kinderen: maat en groeiruimte", live op 2026-11-03; beantwoordt hoe je de maat kiest en hoeveel groeiruimte goed is.
- **Waarom:** fase 4 van #100; de schoenpagina's linken er vanzelf naar (slug uit `shoeArticles.ts`). Basis: keuzemodel §5, §9 profiel D en §10.
- **Bewust niet:** millimeterregel, prijzen, maten of modelclaims in vaste tekst (alleen het aantal juniormodellen uit de catalogus), premiummodellen voor kinderen, advies bij pijn of blessure, grip-/dempingsscores.

## 2026-11-03 — HockeyCity als vierde partnerwinkel (fase 1: knop en prijzen)

**Opdracht eigenaar (2026-11-03):** HockeyCity heeft de samenwerking via TradeTracker goedgekeurd; toevoegen als extra partner, ook in de privacyverklaring.

1. **Trackinglink** (`src/lib/retailers.ts`): `hockeycity.nl/tracking/tradetracker/redirect/?tt=27931_1633756_517408_<plek>&r=<productpagina>`, de vorm uit de links in de productfeed van HockeyCity (campagne 27931, materiaal = de feed 1633756, onze site 517408). De plek op de site gaat als referentie mee, zoals bij PassaHockey. Alleen productpagina's (`*.html` op www.hockeycity.nl, zonder query), nooit een zoek- of categoriepagina.
2. **Feed** (`src/catalog/hockeyCityFeed.ts`, feed "HockeyCity.nl - Algemeen", XML): ongeveer 620 producten, waarvan ongeveer 260 sticks en 70 schoenen. Eén regel per productpagina, zonder lengtes of maten en met één prijs: de actuele prijs. De `fromPrice` (een hogere van-prijs bij ongeveer 130 producten) gebruiken we nergens.
3. **Sticks koppelen alleen op naam.** De GTIN's van sticks (en tassen, kleding) zijn eigen nummers van HockeyCity (prefix 52619…), geen EAN van het merk; die vergelijken we nergens. De matcher van Plutosport (`matchStick`, nu algemeen voor elke winkel) eist merk, model, bow en modeljaar. HockeyCity zet het modeljaar zelden in de naam; alleen bij The Indian Maharadja staat het in het artikelnummer (10 + jaar). Eerste run: **4 zekere koppelingen** (Indian Maharadja Gold 95), 155 twijfelgevallen. Twijfel krijgt géén knop; klopt een koppeling (zelfde model én modeljaar), dan zet de eigenaar hem in `src/catalog/offers/hockeyCityConfirmed.ts`. De wekelijkse sync-PR toont de eerste 40.
4. **Schoenen alleen op EAN** (CLAUDE.md, Hockeyschoenen): bij adidas, ASICS, Indian Maharadja, Brabo en een deel van Osaka staat de echte EAN. Een pagina gaat naar het model (gecontroleerd of uit de feeds) met die EAN; een gecontroleerd model gaat voor. Eerste run: 23 modellen. Zonder maten per voorraad zegt de site bij HockeyCity niets over maten.
5. **Wekelijks** in de PassaHockey-sync (`passa-sync.yml`), ná de schoenenimport: `npm run hockeycity:feed -- --write` schrijft `src/catalog/offers/hockeyCity.ts`. Een mislukte download laat het bestand van vorige week staan. Alleen pagina's die de feed op voorraad heeft, krijgen een knop.
6. **Verzendkosten:** de veelgestelde vragen zeggen €5 en gratis boven €75; de banner op elke pagina en de winkelmand zeggen gratis vanaf €100. We rekenen met €5 onder €100, zodat een totaalprijs nooit te laag uitvalt (bron https://www.hockeycity.nl/service/, gelezen 2026-11-03). In het artikel staan beide bedragen.
7. **Teksten:** partnerlink-vermelding, footer, methodiek, "Richtprijs · bekijk actuele prijs bij …", het artikel `waar-koop-je-een-hockeystick` (vierde kolom, met de voorwaarden van HockeyCity en bronnen), de `nofollow`-lijst voor bronlinks, de docs voor de content- en review-agent.
8. **Privacyverklaring 1.6** (opdracht eigenaar): HockeyCity bij de winkels voor productfoto's en doorklikken, en een alinea dat links naar HockeyCity via TradeTracker lopen, zoals bij PassaHockey.
9. **Verkooprapport:** dezelfde TradeTracker-login, het referentierapport van campagne 27931 als eigen kolom.

**Bewust niet:** sticks of schoenen die alleen HockeyCity verkoopt importeren (fase 2, aparte PR), maten of lengtes bij HockeyCity tonen, de van-prijs, koppelen op HockeyCity's eigen nummers.

**Betrokken bestanden:** `src/lib/retailers.ts`, `src/catalog/hockeyCityFeed.ts`, `src/catalog/plutosportFeed.ts` (matcher algemeen), `src/catalog/offers/{index,hockeyCity,hockeyCityConfirmed}.ts`, `src/catalog/{index,types,feedDates}.ts`, `src/catalog/shoes/{index,types}.ts`, `scripts/hockeycity-feed.ts`, `scripts/sales-report.ts`, `src/analytics-report/sales.ts`, `.github/workflows/passa-sync.yml`, de teksten hierboven en hun tests, `src/catalog/hockeyCityFeed.test.ts`.

## 2026-11-03 — HockeyCity fase 2: wat alleen HockeyCity verkoopt (sticks en schoenen, noindex)

**Opdracht eigenaar (2026-11-03):** ook de sticks en schoenen tonen die alleen HockeyCity verkoopt; de eigenaar wil een zo breed mogelijk aanbod ("wij bieden alles"). Keuze eigenaar: lengtes en maten van de productpagina's van HockeyCity lezen, omdat de feed ze niet heeft.

1. **Productpagina's:** de wekelijkse sync leest per HockeyCity-stick en -schoen de openbare productgegevens van de pagina (`<pagina>?format=json`, Lightspeed), één verzoek per seconde, hoogstens 500 per run, met een herkenbare user-agent. Eerste run: 177 pagina's in ongeveer 3,5 minuut, geen enkele mislukt. Kan meer dan 20% niet gelezen worden, dan schrijft de sync niets en blijven de bestanden van vorige week staan. Dit is geen feed: HockeyCity kan het blokkeren; dan meldt de sync-PR dat.
2. **Sticks die alleen HockeyCity verkoopt** (`src/catalog/imported/hockeycity.ts`): op voorraad, niet gekoppeld (zeker of twijfel) aan iets wat we al tonen (gecontroleerd, PassaHockey- of Plutosport-import), één per modelnaam. Lengtes en prijs per leverbare lengte van de productpagina. Dezelfde import als Plutosport (`toFeedProduct`, nu voor beide winkels): specs alleen van de winkel, niveau en positie onze inschatting, `noindex`, alleen de HockeyCity-knop. Twijfelgevallen worden niet apart geïmporteerd, zodat een stick nooit twee keer verschijnt.
3. **Sticks die we al hadden:** de HockeyCity-knop krijgt nu ook de leverbare lengtes en de prijs van een leverbare lengte; staat op de pagina geen lengte op voorraad, dan vervalt de knop.
4. **Schoenen** gaan door de bestaande schoenenimport (`buildShoeImport`, HockeyCity als derde winkel): EU-maten, voorraad per maat en de EAN van het merk per maat van de pagina. Een pagina met een EAN die we al kennen, wordt een winkelrij bij dat model; de rest wordt een eigen feedmodel (`src/catalog/shoes/importedHockeyCity.ts`, `noindex`), veld of zaal uit de categorie van HockeyCity ("Veldhockeyschoenen", "Zaalhockeyschoenen") als winkelbron. **Heeft een HockeyCity-schoen dezelfde naam als een model dat we al tonen maar geen gedeelde EAN, dan importeren we hem niet** (geen koppeling op naam, en ook niet dubbel tonen); de sync-PR noemt ze. UK- of US-maten nemen we nooit over. Een schoen met alleen maten onder EU 36 is een kinderschoen, ook zonder "JR" in de naam (adidas Youngstar). Een schoenendroger en riemen in de schoenencategorie vallen eruit.
5. **Merken:** "Princess Hockey" en "TK Hockey" in de feed zijn Princess en TK. **Mercian, Cyclone en Naked** zijn nieuw in de merkenlijst, met een merkprofiel dat zegt dat de gegevens van HockeyCity komen en nog niet met de merksite zijn vergeleken.
6. **Workflow:** de HockeyCity-stap draait na de Plutosport- en schoenenimport, dus wat die al tonen, wordt niet nog eens geïmporteerd; `src/catalog/shoes/importedHockeyCity.ts` mag in de sync-PR.

**Bewust niet:** twijfelgevallen automatisch koppelen of importeren, schoenen op naam koppelen, sticks zonder leverbare lengte, de van-prijs.

**Betrokken bestanden:** `src/catalog/hockeyCityFeed.ts`, `scripts/hockeycity-feed.ts`, `src/catalog/plutosportImport.ts` (import voor beide winkels), `src/catalog/shoes/{feedImport,index,types,importedHockeyCity}.ts`, `src/catalog/shoeFeed.ts`, `src/catalog/imported/hockeycity.ts`, `src/catalog/{index,types,feedImport,feedDates}.ts`, `src/catalog/offers/{index,hockeyCity}.ts`, `src/content/brands.ts`, `src/components/catalog/ImportedSticks.tsx`, `src/content/catalogLists.ts`, `.github/workflows/passa-sync.yml`, `CLAUDE.md` en de tests.

## 2026-11-03 — Redesign fase 1: minder uitleg, eerder naar de stick

**Opdracht eigenaar (2026-11-03):** een designreview van de hele site, en daarna de aanbevelingen kritisch beoordelen en in fasen uitvoeren, eerst lokaal om te bekijken. Fase 1 zijn de kleine verbeteringen; fase 2 (stickwijzer per vraag, filters in de catalogus, stickpagina in twee kolommen, lichter laden) en fase 3 (eigen fotografie, vastgelegd designsysteem) volgen na akkoord.

1. **Homepage:** de drie uitlegsecties ("Wat doet de stickwijzer?", "Drie routes", "Zo werkt het") zijn één sectie in drie stappen, met de routes als één regel. Het voorbeeldadvies en de uitgelichte sticks blijven. Het woordmerk in de hero blijft staan (merkinstructie §4: homepage-hero met pay-off), net als de zaalseizoenband (de stickwijzer adviseert geen zaalsticks).
2. **Hoofdmenu:** van acht naar zes links. Vergelijk en Blog staan nu in de footer; vergelijken begint op een stickpagina of in een advies, waar de eerste stick al gekozen is. URL's blijven gelijk.
3. **Stickadvies:** per stick drie redenen zichtbaar, de rest onder "Nog N redenen", elk nog steeds met de bron ernaast (spec §9.1 en §9.5; minimaal 2–3 zichtbare redenen). Grotere productfoto. De prijs heet "vanaf €X in [maat]", omdat die alleen winkels telt met de geadviseerde maat op voorraad; eerder stond er "bij N partnerwinkels" terwijl het blok ook rijen zonder die maat toont.
4. **Stickwijzer, eerste stap:** "Stap 1 · 5 tot 7 stappen, afhankelijk van de route"; na de routekeuze verandert er niets.
5. **Stickpagina:** grotere foto op desktop. De rij "Voorraadstatus" uit de catalogus vervalt als "Waar te koop" een actuele winkelprijs toont: daar staat de voorraad per winkel en lengte, en de algemene status sprak die soms tegen.
6. **Over ons en clubpagina:** noemden nog één of twee winkels; nu alle vier. Over ons heeft een alinea "Zo verdienen we geld" (vergoeding per aankoop, telt niet mee in het advies, winkels op volgorde van prijs incl. verzending).
7. **Merkprofielen:** Mercian aangevuld vanaf de eigen site (herkomst, 1974, productie, FIH-regels, een citaat). Voor Cyclone en Naked vonden we geen officiële merksite (nakedhockey.com is een geparkeerd domein); hun profiel zegt dat nu met datum.

**Bewust niet overgenomen uit de review:** alleen sticks met foto uitlichten (de lege vlakken in de review kwamen door lazy loading in de screenshot; alle uitgelichte sticks en gecontroleerde schoenen hebben een foto), de schoenlabels "Goede onderbouwing" en "Voorwaardelijk" hernoemen (begrippen uit het keuzemodel, laag C), contrast van grijze tekst (#5b6b7f op #eef3fa is 5,0:1 en haalt AA).

**Betrokken bestanden:** `src/components/home/StickwijzerExplainer.tsx`, `src/components/layout/{Header,Footer}.tsx`, `src/components/stickwijzer/{RecommendationCard,QuizForm}.tsx`, `src/content/stickwijzer/progress.ts`, `src/components/catalog/{ProductDetail,ProductSpecTable}.tsx`, `src/app/over-ons/page.tsx`, `src/content/clubs.ts`, `src/content/brands.ts` en de tests.

## 2026-11-03 — Redesign fase 2: structuur van wijzer, advies, catalogus en stickpagina

**Opdracht eigenaar (2026-11-03):** na akkoord op fase 1 ook fase 2 en 3 bouwen, eerst lokaal bekijken.

1. **Stickwijzer, één vraag tegelijk op mobiel (spec §1.3):** de schermen blijven zoals ze zijn, dus stappen, opgeslagen voortgang en analytics veranderen niet. Op een telefoon schuift een antwoord op een keuzevraag de volgende open vraag van het scherm in beeld, en na de laatste de knoppen (`src/content/stickwijzer/flow.ts`). Optionele vragen tellen niet mee, en bij `prefers-reduced-motion` springt het zonder animatie. **Afwijking van de review:** geen aparte schermen per vraag. Dat zou het aantal stappen verdrievoudigen, de opgeslagen voortgang en de trechter per scherm breken en botsen met "maximaal zes inhoudelijke schermen" (spec §4.1).
2. **Advies, profielkaart:** boven de sticks staan drie vakken: jouw maat (met "Waarom deze maat?"), het niveau waarvoor we adviseren en de route. Alles komt uit het advies zelf; de uitleg staat eronder.
3. **Catalogus, filters (`/sticks`):** niveau, lengte, budget, kromming en merk als gewoon GET-formulier. Het werkt zonder JavaScript, de canonical blijft `/sticks` en het bestaande `?brand=` blijft werken. Met een filter tonen we gecontroleerde én geïmporteerde sticks, 48 per pagina. Het budget telt de laagste actuele winkelprijs incl. verzending (in de gekozen lengte), anders de richtprijs. Bij nul resultaten volgt een eerlijke melding met een link naar de stickwijzer, en we versoepelen geen filter. Met een filter tonen we de merkchips niet, omdat het formulier het merk al heeft.
4. **Stickpagina, twee kolommen vanaf `lg`:** links foto, naam en details, rechts prijs en "Waar te koop", die bij scrollen in beeld blijven. Op mobiel blijft de volgorde: kop, kopen, details.
5. **Laden:** PostHog laadt met een dynamische import na het eerste beeld (305 kB onverpakt, het grootste script op elke pagina). Events van vóór dat moment wachten in een wachtrij van hoogstens 50 (`src/lib/analytics/posthogClient.ts`) en gaan in volgorde mee zodra PostHog klaar is. Lukt het laden niet, dan vervalt de wachtrij. Simple Analytics krijgt alles zoals voorheen. De PostHog-instellingen (cookieloos, proxy, gedeelde adviezen eruit) zijn ongewijzigd.
6. **Vergelijken:** sticks per merk gegroepeerd in de keuzelijst. Met één stick gekozen tonen we drie vergelijkbare sticks als directe vergelijking; zonder keuze drie voorbeeldvergelijkingen. Grotere foto's, en rijen met een verschil zijn gemarkeerd (ook voor schermlezers).
7. **Kennisbank:** vier thema's (Een stick kiezen, Zaalhockey, Hockeyschoenen, Kopen) met snelkoppelingen, kaarten met leestijd en wijzigingsdatum. Een nieuw artikel zonder thema komt onder "Meer uitleg", zodat het nooit wegvalt (`src/content/kennisThemes.ts`).
8. **Merken:** een index met logo's bovenaan die naar elk profiel springt.

**Betrokken bestanden:** `src/components/stickwijzer/{QuizForm,QuizResult}.tsx`, `src/content/stickwijzer/{flow,resultCopy}.ts`, `src/catalog/filters.ts`, `src/components/catalog/{CatalogFilters,ProductDetail}.tsx`, `src/app/sticks/page.tsx`, `src/instrumentation-client.ts`, `src/lib/analytics/{posthogClient,track}.ts`, `src/app/vergelijk/page.tsx`, `src/content/kennisThemes.ts`, `src/app/kennis/page.tsx`, `src/app/merken/page.tsx`, `src/components/ui/Card.tsx` en de tests.

## 2026-11-03 — Redesign fase 3: designsysteem vastgelegd en toegepast

**Wat:** `docs/designsysteem.md` legt vast hoe pagina's eruitzien: kleurrollen, typeschaal, drie breedtes, kaarten, foto's, ritme, beweging en wat we bewust niet doen. Bij strijd gaat de merkinstructie voor.

1. **Witte basis:** de `body` is wit in plaats van krijt. Krijt blijft het accentvlak van de merkinstructie ("lichte vlakken, achtergrond van secties"): de hero, één band op de homepage ("Zo werkt het"), meldingen en gemarkeerde rijen.
2. **Zeshoekpatroon** alleen nog in de homepage-hero en de footer, als merkaccent. Het staat niet meer achter productfoto's (catalogus, schoenen, zaalstickkiezer) en niet meer in de zaalsectie.
3. **Productfoto's** staan op wit en zijn groter in de kaarten (160 px). De foto's van merken en winkels hebben zelf een witte achtergrond, dus er staat geen wit vlak meer op een gekleurd vlak.

**Open, vraagt de eigenaar:** eigen fotografie op een club (met toestemming van ouders en club), en Over ons met foto, naam en hockeyachtergrond van de oprichter.

**Betrokken bestanden:** `docs/designsysteem.md`, `docs/README.md`, `src/app/layout.tsx`, `src/components/catalog/ProductCard.tsx`, `src/components/shoes/ShoeCard.tsx`, `src/components/zaal/IndoorSelector.tsx`, `src/app/zaalsticks/page.tsx`, `src/components/home/StickwijzerExplainer.tsx`.

## 2026-11-03 — Redesign fase 3: een gezicht in plaats van clubfotografie

**Opdracht eigenaar (2026-11-03):** foto's op een club lukken nog niet; bedenk een alternatief of houd de oude foto. Voor Over ons: deze foto, naam Hans Buursink, en als achtergrond alleen "Hockeyvader".

1. **Over ons:** portret met naam en "Hockeyvader", direct onder de inleiding. De foto is verkleind (720×960, 42 kB) en zonder metadata opgeslagen (`src/assets/over-ons/hans-buursink.jpg`), net als de herofoto's.
2. **Homepage-hero:** onder de vertrouwensregel staat een kleine link "Gemaakt door Hans Buursink, hockeyvader" met het portret, naar `/over-ons`. Klikken meten we als `home_block_click` (block `hero`, target `/over-ons`). Een echt gezicht bovenaan is het alternatief voor clubfotografie; de foto's van de jeugdspeelster blijven.
3. **Geen stockfoto's** van spelers of clubs (`docs/designsysteem.md` §9).

**Betrokken bestanden:** `src/app/over-ons/page.tsx` (+ test), `src/components/home/Hero.tsx`, `src/assets/over-ons/hans-buursink.jpg`, `src/lib/analytics/events.ts` (commentaar), `docs/designsysteem.md`.

## 2026-11-03 — Redesign fase 4: vertrouwen met bewijs

**Opdracht eigenaar (2026-11-03):** meer vertrouwen, autoriteit en bewijs inbouwen in homepage, stickwijzer, advies, vergelijken, navigatie en footer; direct bouwen in plaats van adviseren.

1. **Getelde feiten** (`src/catalog/trustFacts.ts`): veldsticks, merken, partnerwinkels, met de hand nagelopen sticks en de leesdatum van de prijzen, allemaal uit catalogus en feeds. Op de homepage als vier tegels.
2. **Vier afspraken** (`src/content/trust.ts`, `PromiseList`): de vergoeding telt nooit mee; bron en datum bij elk gegeven; actuele prijzen zonder kortingstrucs; eerlijk over de afweging. Elke afspraak linkt naar de pagina die het laat zien. Op de homepage ("Waarom jouwhockeystick.nl") en bovenaan `/methodiek`.
3. **Vergelijking met één webshop:** aanbod, prijs, keuze, gegevens en belang, neutraal over de winkel. **Bewust geen namen van andere winkels:** een vergelijking met een genoemde winkel moet per winkel objectief en controleerbaar zijn, en een winkel kan partner worden.
4. **Homepage-hero:** de tekst noemt nu ook dat je per stick ziet bij welke van de vier partnerwinkels hij te koop is, met de prijs incl. verzending.
5. **Stickwijzer:** drie zekerheden boven de eerste vraag (geen account, antwoorden in je browser, vergoedingen tellen niet mee); het aantal stappen staat in de stapteller eronder. Dezelfde beloftes als ervoor; "geen geboortedatum" staat nog bij de leeftijdsvraag zelf.
6. **Advies:** drie vaste afspraken boven de eerste stick.
7. **Footer:** vier kolommen (merk en partnervermelding, Kiezen, Leren, Over ons), met "Gemaakt door Hans Buursink, hockeyvader".

**Bewust niet:**
- **Reviews, sterren en gebruikersaantallen:** we hebben geen bron die we kunnen tonen, en het zou verboden schijnbewijs zijn (CLAUDE.md, GEO/SEO).
- **Het aandeel merkgegevens als feit op de homepage:** 33% van de specificaties van de nagelopen sticks komt van de merksite. Dat staat per gegeven op de stickpagina, maar helpt op de homepage geen keuze.

**Betrokken bestanden:** `src/catalog/trustFacts.ts`, `src/content/trust.ts` (+ test), `src/components/trust/{ProofFacts,PromiseList}.tsx`, `src/components/home/{WhyUs,HomePage,Hero}.tsx`, `src/app/stickwijzer/page.tsx`, `src/components/stickwijzer/QuizResult.tsx`, `src/content/stickwijzer/resultCopy.ts`, `src/app/methodiek/page.tsx`, `src/components/layout/Footer.tsx`, `docs/designsysteem.md`.

## 2026-11-04 — Redesign fase 5: globale UI, weg van het documentgevoel

**Opdracht eigenaar (2026-11-03):** een moderne, sportieve en strakke huisstijl met Tailwind, met duidelijke hiërarchie, subtiele kaarten met lichte schaduwen en een header die direct laat zien dat we een onafhankelijke vergelijker zijn.

1. **Header:** een donkere balk erboven: "Onafhankelijke stickvergelijker", "Prijzen van 4 partnerwinkels" (geteld uit `src/lib/retailers.ts`), "Vergoeding telt niet mee in het advies" en een link naar /methodiek. Op een telefoon staat alleen het eerste punt. De header zelf scrolt mee (sticky, licht doorschijnend). Ankers en de sticky kolom op de stickpagina houden daar ruimte voor.
2. **Diepte:** drie schaduwtokens en de utilities `card`, `card-link` en `eyebrow` in `globals.css`. Alle losse kaarten gebruiken `card`; kaarten die in hun geheel een link zijn (kennisbank, vergelijkingen, merkenindex) krijgen `card-link`. Een kaart binnen een kaart blijft vlak.
3. **Paginakop** (`PageHeader`/`PageBody`): sticks, zaalsticks, hockeyschoenen, kennisbank, merken, vergelijken, Over ons en methodiek beginnen met een band (kruimelpad, label, H1, intro; bij sticks ook de filters). De H1 en de intro blijven gelijk, dus de hoofdvraag staat nog steeds in de eerste 80 woorden.
4. **Typografie:** H1 zwaarder en strakker (800, −0,025 em, `text-wrap: balance`), en antialiasing.

Binnen de merkinstructie: veldblauw als hoofdkleur, oranje alleen voor de stickwijzer, het zeshoekpatroon alleen in hero en footer.

**Betrokken bestanden:** `src/app/globals.css`, `src/components/layout/Header.tsx`, `src/components/ui/{PageHeader,Card}.tsx`, de pagina's hierboven, de kaartcomponenten (`ProductCard`, `ShoeCard`, `SimilarSticks`, `WhereToBuy`, `ShoeWhereToBuy`, `CatalogFilters`, `IndoorSelector`, `ShoeQuiz`, `ShoeAdviceView`), `src/components/catalog/ProductDetail.tsx` (sticky afstand), `docs/designsysteem.md`.

## 2026-11-04 — Redesign fase 6: eerst de pasvorm, dan de winkels

**Opdracht eigenaar (2026-11-04):** het advies is het product; eerst de pasvorm, dan pas de prijs. Gezag zichtbaar vóór er iets gevraagd wordt, mobiel eerst, nette randgevallen.

1. **Stickkaart in het advies** (`RecommendationCard`):
   - de rol staat als badge bovenaan (Beste match met doel-icoon en blauw vlak, Veilige keuze met schild, Ambitieuze keuze met bliksem), en de beste match heeft een lichte blauwe rand;
   - daaronder merk, naam en samenvatting, en vier vakken: jouw maat, kromming, carbon en modeljaar. **De prijs staat niet meer bovenaan**, maar pas in "Waar te koop";
   - "Waarom deze stick past" en "Waar je op inlevert" (de afweging en voor wie hij minder past) staan vanaf `sm` naast elkaar;
   - zonder actuele winkelprijs volgt de richtprijs, gemarkeerd, vlak boven "Waar te koop".
2. **Profielkaart:** op een telefoon drie vakken naast elkaar in plaats van onder elkaar; de route heet kort Start, Ontwikkel of Prestatie, omdat het vak al "Route" heet. Gemeten op 390×844, op een gedeeld advies met melding: de naam van de beste match staat op 1,16 schermhoogte, de eerste koopknop op 2,3.
3. **Stickwijzer:** antwoorden zijn 48 px hoge tikvlakken met een duidelijke gekozen staat (blauwe rand, krijt, ring, vet) en een korte overgang, die stopt bij `prefers-reduced-motion`.
4. **Homepage:** de getelde feiten staan direct onder de hero (`ProofStrip`). Het vierde feit zegt nu "prijzen wekelijks bijgewerkt, laatst op …". "Waarom jouwhockeystick.nl" opent met de volgorde: "Eerst kiezen we de stick die bij de speler past. Pas daarna zie je waar hij te koop is …" (`ORDER_PROMISE`).
5. **Randgevallen van "Waar te koop"** hebben nu tests: geen partnerwinkel, één winkel, en nooit een korting, doorgestreepte prijs of "goedkoopst". Verouderde prijzen (> 14 dagen) en een maat die niet op voorraad is, handelde het blok al af.

**Bewust niet:**
- **Concurrenten bij naam:** HockeyDirect, HockeyHouse en HockeyOranje noemen we niet. Een vergelijking met een genoemde winkel moet per winkel objectief en controleerbaar zijn, en een winkel kan partner worden.
- **Reviews, sterren of gebruikersaantallen:** we hebben geen bron die we kunnen tonen.
- **Levertijden:** de feeds hebben er geen, dus we tonen ook geen schatting.
- **Winkellogo's:** pas na toestemming via het partnerprogramma van elke winkel.
- **Emoji als markering van de rollen:** iconen in de huisstijl, met de rol in woorden ernaast.

**Betrokken bestanden:** `src/components/stickwijzer/{RecommendationCard,QuizResult,QuestionField}.tsx`, `src/components/ui/icons.tsx` (ShieldIcon), `src/content/stickwijzer/questions.ts` (ROUTE_SHORT_LABELS), `src/components/home/{ProofStrip,WhyUs,HomePage}.tsx`, `src/components/trust/ProofFacts.tsx`, `src/content/trust.ts` (+ test), `src/components/offers/WhereToBuy.test.ts`, `docs/designsysteem.md`.

## 2026-11-04 — Portret alleen op Over ons

**Opdracht eigenaar (2026-11-04):** de foto en de tekst over hockeyvader van de homepage halen.

De link "Gemaakt door Hans Buursink, hockeyvader" met portret is uit de homepage-hero verwijderd, en dezelfde tekst uit de footer (die staat ook op de homepage). De foto, naam en "Hockeyvader" blijven op Over ons. Het analytics-commentaar bij `home_block_click` noemt de link niet meer.

**Betrokken bestanden:** `src/components/home/Hero.tsx`, `src/components/layout/Footer.tsx`, `src/lib/analytics/events.ts` (commentaar), `docs/designsysteem.md`.

## 2026-11-04 — Redesign fase 7: visuele uitvoering

**Opdracht eigenaar (2026-11-04):** alleen de visuele uitvoering verbeteren (hiërarchie, witruimte, typografie, kleur, ritme, consistentie, iconen, beeld en interactie), niet de inhoud, structuur of adviesregels.

1. **Kleur:** stappen `veld-donker`, `bal-donker` en `mist` naast de merkkleuren. Hover maakt donkerder in plaats van lichter.
2. **Typografie:** strakkere en zwaardere H1 en H2, de optische maat van Bricolage, `text-wrap: pretty` voor alinea's en een selectiekleur in veldblauw. De fonts en gewichten blijven die van de merkinstructie (§2.2).
3. **Knoppen:** één hoogte en vorm, een iets groter label, een binnenrand, donkerder bij hover en een korte druk.
4. **Hero:** zonder patroon, een grotere titel met een korte lead en een aparte regel over de winkels, een staande foto met één bijschrift (in plaats van drie zwevende pillen) en meer witruimte. **Afwijking van het designsysteem uit fase 3:** het zeshoekpatroon staat nu alleen nog in de footer.
5. **Ritme:** homepage-secties en paginakoppen met meer lucht, één kopmaat voor de homepage-secties, ruimere footer.
6. **Kaarten:** product- en schoenkaarten zijn als geheel klikbaar (de kooprij blijft een eigen link erboven), met een grotere foto die bij hover licht vergroot, een rustigere tekst en compacte sterke punten. De focusring blijft voor toetsenbordgebruik.
7. **Navigatie:** stillere links, de huidige pagina in veldblauw op een mist-vlak.

Geen wijziging aan inhoud, routes, adviesregels of analytics-events.

**Betrokken bestanden:** `src/app/globals.css`, `src/components/ui/{Button,PageHeader}.tsx`, `src/components/home/{Hero,HeroPhotos,StickwijzerExplainer,WhyUs,FeaturedProducts}.tsx`, `src/components/catalog/{ProductCard,ProductProsAndCons}.tsx`, `src/components/shoes/ShoeCard.tsx`, `src/components/layout/{Header,MainNav,Footer}.tsx`, `docs/designsysteem.md`.

## 2026-11-04 — Redesign fase 8: zeggen wat we weten, en wat niet

**Opdracht eigenaar (2026-11-04):** vertrouwen, gezag, bewijs, geloofwaardigheid en de uitleg van het advies verbeteren, zonder het visuele ontwerp te veranderen. Alleen tekst in bestaande stijlen.

1. **"Kort gezegd" per geadviseerde stick:** één concrete regel uit de eigen gegevens van de stick ("Kort gezegd: een low bow met 40% carbon, in 34 inch."). Zonder kromming en carbon vervalt de regel, want dan is er niets concreets te zeggen (`verdictLine`).
2. **"Wat we niet weten" per geadviseerde stick:** wat ontbreekt (kromming, carbon, gewicht, modeljaar), wanneer kromming of carbon van een winkel komt in plaats van het merk, en altijd dat we de stick niet zelf in de hand hadden of gemeten (`evidenceGaps`). Dit volgt de bestaande bronregel "Eigen meting: niet gemeten. Praktijktest: nog niet getest."
3. **Stickpagina:** onder de specificaties staat één zin over de herkomst ("Van de 6 gegevens over deze stick komen er 5 van JDH zelf en 1 is onze inschatting."), met wat er ontbreekt (`sourceMixText`). De volledige bronnenlijst blijft onder "Bronnen en methode".
4. **"Waarom dit advies?"** begint met drie genummerde stappen met de aantallen van dít advies: wat afviel, hoe we wegen (zonder vergoeding, marge of winkel), en wat je ziet (`adviceSteps`).

Alles komt uit de bronvelden van de stick en uit het advies zelf; er komt geen bewering bij die de gegevens niet dragen. Adviesregels, scores en analytics zijn ongewijzigd.

**Betrokken bestanden:** `src/content/evidence.ts` (+ test), `src/content/stickwijzer/resultCopy.ts` (`adviceSteps`), `src/components/stickwijzer/{RecommendationCard,QuizResult}.tsx`, `src/components/catalog/ProductDetail.tsx`.

## 2026-11-04 — Redesign fase 9: meer afgeronde adviezen en doorkliks

**Opdracht eigenaar (2026-11-04):** de afronding van de stickwijzer, de doorkliks en de betrokkenheid bij het advies verhogen, zonder het designsysteem te veranderen. Alleen bestaande knoppen, kaarten en tekststijlen.

1. **Stickwijzer:** op een telefoon blijven "Vorige" en "Volgende" sticky onderaan het scherm, zodat de volgende stap altijd één tik weg is. Vanaf `md` staan ze onder de vragen, zoals voorheen. Gemeten op 390×844: de balk staat op 775–844 px van een pagina van 4218 px.
2. **Advies:** onder de sticks staat "Twijfel je tussen de twee? Zet de [beste match] en de [tweede keuze] naast elkaar", met een link naar /vergelijk met beide sticks. Nieuw event `advice_compare_click` met de rollen van het paar (bijv. `best_match+safe_choice`).
3. **Homepage:** een slotblok na de laatste sectie ("Weet in 5 tot 7 stappen welke stick past", geen account, de stickwijzer-knop). Gemeten als `home_block_click`, block `slot`.
4. **Stickpagina (veldsticks):** onder "Stel een vraag" de zin "Twijfel je of deze stick bij je past? Doe de stickwijzer", gemeten als `catalog_block_click`, page `stickpagina`, block `stickwijzer`. Zaalsticks krijgen hem niet, omdat de stickwijzer alleen veldsticks adviseert.

**Meten:** na twee weken vergelijken met de twee weken ervoor: quiz_complete ten opzichte van quiz_start (afronding), retailer_click per quiz_complete (doorklik), en het aantal advice_compare_click en de klikken op het slotblok.

**Bewust niet:** nep-urgentie, aftellers, "nog X op voorraad" zonder voorraaddata, of een vooraf aangevinkte route. Adviesregels en volgorde blijven gelijk.

**Betrokken bestanden:** `src/components/stickwijzer/{QuizForm,QuizResult}.tsx`, `src/components/home/{ClosingCta,HomePage,HomeBlockLink}.tsx` (+ test), `src/components/catalog/{ProductDetail,TrackedBlock}.tsx`, `src/lib/analytics/events.ts`.

## 2026-11-04 — Wekelijkse sync hersteld (workflowbestand ongeldig sinds 2026-11-03)

**Wat:** bij de aanpassing van `.github/workflows/passa-sync.yml` voor HockeyCity fase 2 (2026-11-03) ging er in de stap "Pull request openen" iets mis:

- één regel brak af: de `grep -v` miste `' -e '^src/catalog/shoes/importedHockeyCity.ts' || true)`;
- er bleven twee kopieën van het slot van die stap staan, met te weinig inspringing.

GitHub keurde het bestand daardoor af. Elke run sinds de merge van #141 faalde meteen, en de geplande run van woensdag 2026-11-04 04:41 UTC is niet gestart.

**Herstel:** de regel staat er weer heel en de kopieën zijn weg (#152, en hetzelfde in deze PR). Na de merge start de eigenaar de sync één keer met de hand.

**Les:** workflowbestanden pas ik niet meer aan met tekstvervanging in PowerShell; die maakte de regel kapot. Nieuw: `src/lib/workflows.test.ts` leest elk workflowbestand in als YAML. De kapotte versie van main keurt die test af ("bad indentation", regel 110).

## 2026-11-04 — Daka als vijfde partnerwinkel (Daisycon)

**Opdracht eigenaar (2026-11-04):** Daka koppelen via Daisycon. Het programma is goedgekeurd (eigenaar, 2026-11-04). Ook in de privacyverklaring.

1. **Links:** het Daisycon-deeplinkformaat uit de feed, `partner.daka.nl/c/?si=7290&li=1765148&wi=441384&ws=<plek>&dl=<pad>`, zonder de `pid` per product van de feed. Alleen productpagina's (`/p/…`, zonder query). Geen geheim: de feed-URL en de ID's staan in elke link.
2. **Feed ("Daka.nl: Fashion", standaard 7):**
   - ongeveer 48.700 regels, één per maat of lengte, met prijs, voorraad en verzendkosten;
   - de categorie is overal "Sporten";
   - bijna nooit een EAN (2 van de 970 stickregels, 1 van de 1545 schoenregels);
   - zelden een modeljaar.

   We tonen nooit `price_old`.
3. **Herkennen** (`src/catalog/dakaFeed.ts`, geijkt op de feed van 2026-11-04):
   - **Een stick:** een hockeymerk, geen kleding of accessoire, het woord "stick" op de pagina of in de omschrijving, en minstens één lengte in inches.
   - **Een hockeyschoen:** een schoenwoord en "hockey" op de pagina, geen stick in naam of pad, en EU-maten. Veld of zaal alleen uit de naam ("indoor", "zaal"), anders onbekend. Een algemene winkelcategorie is geen bron.
4. **Koppelen:**
   - **Sticks:** op naam via `matchStick`. Alleen 'zeker' of met de hand bevestigd (`dakaConfirmed.ts`) geeft een knop. In de eerste run: 0 zeker, 182 twijfel; de afvinklijst staat bij de eigenaar.
   - **Schoenen:** alleen op EAN, in de eerste run 1 model.
5. **Alleen bij Daka** (`noindex`):
   - 80 sticks en 28 schoenen;
   - dezelfde import als HockeyCity en Plutosport;
   - een schoen met de naam van een model dat we al tonen, maar zonder gedeelde EAN, importeren we niet (17 namen).
6. **Verzendkosten:** daka.nl weigerde automatisch lezen (HTTP 429). Bron is daarom de campagnepagina van Daisycon ("gratis verzending vanaf €50"), en de feed bevestigt die:
   - alle regels vanaf €50 zijn gratis;
   - onder €50 is het meestal €4,95, maar 7.187 regels zijn ook daaronder gratis.

   We rekenen €4,95 onder €50, zodat een totaal nooit te laag is. **De eigenaar bevestigt dit op daka.nl.**
7. **Wekelijkse sync:** de stap `daka:feed` draait na HockeyCity, en `src/catalog/shoes/importedDaka.ts` mag in de sync-PR.
8. **Teksten:**
   - partnervermelding, footer, Over ons, methodiek, clubs, catalogus, ProductNotice en de `nofollow`-lijst;
   - het artikel "Waar koop je een hockeystick?" krijgt een vijfde kolom; retourvoorwaarden "nog niet nagekeken", omdat daka.nl niet te lezen was;
   - **privacyverklaring 1.7**, met een alinea over Daisycon en `partner.daka.nl` (opdracht eigenaar).
9. **Verkooprapport:** nog niet. Daisycon heeft een eigen login of API-sleutel nodig, en die zet de eigenaar als geheim in GitHub.

**Bewust niet:** twijfelgevallen automatisch koppelen, schoenen op naam koppelen, de oude prijs uit de feed tonen, levertijden tonen.

**Betrokken bestanden:**
- `src/lib/retailers.ts`, `src/catalog/dakaFeed.ts` (+ test), `scripts/daka-feed.ts`, `package.json`;
- `src/catalog/{index,types,feedDates,plutosportImport,shoeFeed}.ts`, `src/catalog/offers/{index,daka,dakaConfirmed}.ts`, `src/catalog/imported/daka.ts`;
- `src/catalog/shoes/{feedImport,index,types,importedDaka}.ts`;
- de teksten en tests hierboven, `.github/workflows/passa-sync.yml`, `CLAUDE.md` en de docs.

## 2026-11-04 — Homepage: bijschrift onder de foto, datumtegel en naam alleen op Over ons

**Opdracht eigenaar (2026-11-04):**
- **Bijschrift:** "Juiste stick · Past bij het niveau · Binnen budget" stond op de foto en bedekte de stick en de bal. Het staat nu onder de foto.
- **Datumtegel:** heeft dezelfde vorm als de andere: groot "Wekelijks", klein "prijzen bijgewerkt, laatst 3 nov".
- **Naam:** Hans Buursink en "Hockeyvader" staan alleen op Over ons. Een test bewaakt dat ze niet in de homepage-blokken, de header of de footer staan.

## 2026-11-04 — Twee schoenentests hingen aan de data van 31 oktober

**Wat:** de eerste sync na het herstel (PR #154) liet twee tests falen. De nieuwe feed en de code waren in orde; de tests leunden op oude data.

- **Adviestest op de echte catalogus:** rekende met de vaste datum 2026-11-01. De prijzen van 4 november lagen daardoor "in de toekomst", telden als onbekend, en het advies zakte van "goede onderbouwing" naar "voorwaardelijk". De test rekent nu met de dag van de laatste feedlezing.
- **Test op verborgen feedmodellen:** verwachtte dat het importbestand nog feedmodellen met de EAN van een nagekeken model bevat. Sinds fase 1b slaat de import die over en geeft hun winkelregels aan het nagekeken model; alleen het oude bestand van 31 oktober had ze nog. De test controleert nu alleen dat zo'n model nooit los zichtbaar is, en dat elk nagekeken model winkelregels heeft.

Adviesregels en `ruleSetVersion` zijn niet veranderd.

## 2026-11-04 — Daka: dezelfde naam zonder modeljaar telt als koppeling

**Besluit eigenaar (2026-11-04):** bij Daka telt een stick als gekoppeld als de naam na het gelijkmaken hetzelfde is, er maar één kandidaat is en alleen het modeljaar onbekend is. Dat wijkt af van de regel "zelfde model én modeljaar" (Commerce, Prijsvergelijking) en geldt alleen voor Daka.

**Waarom:** Daka zet bijna nooit een modeljaar in de feed, en bij 139 van onze sticks staat ook geen modeljaar. Alle 182 twijfelgevallen hadden daardoor een modeljaarprobleem. Verschillen als PB/Probow, LB/Lowbow en Kids/Junior telden al als gelijk; die waren niet de reden.

**Voorwaarden** (`matchStick`, `yearOnly`; `dakaStickMatches`, methode `naam-zonder-jaar`):
- dezelfde naam: merk, modelwoorden en bow; geen extra woord bij Daka (zoals "Limited", "Forged" of "SG9") en de bow niet weggelaten;
- precies één kandidaat bij Daka en geen andere jaargang van dat model;
- een bekend modeljaar dat aan beide kanten verschilt, blijft altijd een uitsluiting;
- op voorraad, zoals elke Daka-knop.

**Resultaat eerste run:** 44 sticks krijgen een Daka-knop. Ze staan niet meer op de afvinklijst. Wat overblijft, beslist de eigenaar nog steeds met de hand. Een voorbeeld is de Grays Dynabow 10: Daka heeft twee pagina's met die naam en verschillende prijzen.

**Risico:** Daka verkoopt soms een oudere jaargang onder dezelfde naam. Dan klopt de prijsvergelijking voor die stick niet. De eigenaar aanvaardt dat risico.

**Betrokken bestanden:** `src/catalog/plutosportFeed.ts`, `src/catalog/dakaFeed.ts` (+ test), `src/catalog/offers/{index,daka}.ts`, `scripts/daka-feed.ts`, `CLAUDE.md`.

**Aanvulling (2026-11-04, zelfde avond):** de eigenaar heeft de afvinklijst nagelopen. Uitkomst: 181 keer "klopt", 1 keer "klopt niet" (`osaka-midbow-10-stk00262-retroblue-s`).
- **Klopt:** staat in `DAKA_CONFIRMED`. De Grays Dynabow 10 is gekoppeld aan de pagina van €244,99.
- **Klopt niet:** staat in `DAKA_REJECTED`. Die stick krijgt nooit een Daka-knop, ook niet via de regel "dezelfde naam".
- **Resultaat:** 171 sticks met een Daka-knop. Tien bevestigde sticks staan nu niet op voorraad bij Daka; zij krijgen de knop zodra de feed ze weer op voorraad heeft. Tien nieuwe twijfelgevallen gaan naar de volgende sync-PR.

## 2026-11-04 — Homepage: zoeken op merk of model, rustigere header en geen scheidingslijnen

**Opdracht eigenaar (2026-11-04):** een zoekblok op de homepage, en de bijbehorende verbeteringen die de eigenaar lokaal heeft bekeken en goedgekeurd.

1. **Zoeken:**
   - **Pagina `/zoeken`:** een GET-formulier, dat op de server wordt gelezen en zonder JavaScript werkt. De pagina krijgt `noindex`, want elke zoekopdracht zou een dunne pagina zijn.
   - **Wat het zoekt:** alleen op merk en modelnaam, in veld- en zaalsticks en in schoenen, ook in de feedimport. De met de hand nagekeken modellen komen eerst; prijs, winkel of vergoeding tellen niet mee voor de volgorde.
   - **Afkortingen:** PB, LB, MB, DB, JB en UB tellen als de bow; jr en kids tellen als junior. Een getal moet helemaal kloppen, dus "dynabow 5" vindt geen Grays 500.
2. **Homepage:**
   - **Zoekblok:** "Weet je al welk model?" staat direct onder de hero, met snelkoppelingen naar Veldsticks, Zaalsticks en Hockeyschoenen. Geen "Tassen", want die verkopen we niet. Geen slogans als "snel" of "slim", want niets onderbouwt ze.
   - **Cijferstrook:** die staat weer los onder het zoekblok. De vier waarden staan nu op één lijn.
   - **Vinkjesregel in de hero:** "606 veldsticks van 20 merken" is weg, omdat de cijferstrook hetzelfde getal toont.
3. **Geen scheidingslijnen tussen de blokken:** de achtergronden wisselen af tussen wit en krijt, zodat er nooit twee krijtblokken na elkaar staan. De volgorde: hero (krijt naar wit), zoeken, cijfers en seizoen op wit; "Zo werkt het" krijt; het voorbeeldadvies wit; "Waarom" krijt; catalogus en Instagram wit; slotblok krijt.
4. **Header:**
   - **Pay-off:** "Eerlijk stickadvies op maat" staat niet meer als woordmerk met pay-off in de hero. Het is nu een korte blauwe regel boven de H1. Dat wijkt af van merkinstructie §4 ("Met pay-off: homepage hero"); het woordmerk staat al in de header.
   - **Menu:** "Sticks" heet nu "Veldsticks", naast "Zaalsticks". Ook de kruimel op de stickpagina is aangepast. De URL blijft `/sticks`.
   - **Donkere balk:** de balk boven de header staat alleen nog op mobiel. Op bredere schermen staan dezelfde punten al in de hero.
5. **Meten:**
   - `search_results` met de lengte van de zoekopdracht en het aantal gevonden sticks en schoenen. De getypte tekst gaat niet naar analytics, omdat in een vrij tekstveld van alles kan staan.
   - Klikken op de snelkoppelingen komen in `home_block_click` met `block: 'zoeken'`.

**Betrokken bestanden:**
- `src/catalog/search.ts` (+ test);
- `src/app/zoeken/page.tsx`, `src/components/search/`;
- `src/components/home/{QuickFind,Hero,HomePage,ProofStrip,SeasonBand,BuyingIntro,StickwijzerExplainer,WhyUs,FeaturedProducts,InstagramFeed,ClosingCta,HomeBlockLink}.tsx`;
- `src/components/trust/ProofFacts.tsx`, `src/components/layout/Header.tsx`, `src/components/catalog/ProductDetail.tsx`;
- `src/lib/analytics/events.ts`.

## 2026-11-05 — Productkaarten: de vergelijking is de held, niet de winkel

**Opdracht eigenaar (2026-11-05):** de kaarten moesten minder als webwinkel ogen en meer als onafhankelijke vergelijker.

1. **Productkaart** (veldsticks, zaalsticks, vergelijkpagina, zaalkeuze en schoenen; `OfferCardSummary`):
   - **Bovenaan:** "Laagste prijs" met rechts het aantal winkels. Daaronder groot de laagste actuele totaalprijs van de winkels die op voorraad hebben, en daaronder de verzending en de winkel ("gratis verzending · bij Daka", "incl. €4,95 verzending · bij Daka").
   - **Verzendkosten onbekend:** dan staat er "verzendkosten onbekend", nooit "incl. verzending".
   - **Woordkeuze:** "Laagste prijs" is de laagste prijs bij onze partners, in dezelfde volgorde als "Waar te koop". Nooit "goedkoopst" of "beste prijs".
   - **Acties:** "Vergelijk prijzen bij N winkels" is de knop. "Direct naar [winkel]" is een rustige link naar de winkel van die prijs. Bij één winkel is "Bekijk bij [winkel]" de knop, met "Alleen bij [winkel] gevonden".
   - **Geen actuele prijs:** de richtprijs, gemarkeerd als richtprijs.
   - **Partnerlink:** "Partnerlink bij doorklikken naar winkels" staat onderaan.
2. **Stick- en schoenpagina:** alle winkels staan direct open, zonder "Toon nog N winkels"; het zijn er hooguit vijf. Bij betaalde verzending toont een rij "prijs + verzending", met het totaal rechts.
3. **Bronvermeldingen:** de regel "Grays vermeldt het carbonpercentage zelf niet; het komt van PassaHockey" en vergelijkbare regels zijn uit de aandachtspunten van 16 sticks gehaald. Op de kaart stonden ze als waarschuwing vlak boven de koopknop. De bron staat al volledig bij de specificatie zelf.
   - **Specificatietabel:** een gegeven van een winkel krijgt daar een rustig info-icoon en "Van de winkel.", geen waarschuwingsicoon.
   - **Uitzondering:** bij 3 sticks (Grays AC500, AC600 en MB7) is die regel het enige aandachtspunt. Er moet er minstens één zijn, en we verzinnen er geen, dus daar staat hij nog. Open punt voor de redactie.
4. **Meten:**
   - `offer_compare_click` (placement, offerCount) bij "Vergelijk prijzen";
   - `retailer_click` met de plek van de kaart (bijvoorbeeld `catalogus`) is direct doorklikken;
   - `retailer_click` met `productpagina` of `schoenpagina` is doorklikken vanuit de vergelijking.

   Zo zijn de drie routes in PostHog te onderscheiden. Er is geen nieuwe tracking op winkelklikken.

**Niet veranderd:** de sortering, de prijsregels (14 dagen), de partnerlinks en hun parameters, `rel="sponsored"`, de structured data, de URL's en de stickwijzer. De kaarten blijven server-side gerenderd.

**Betrokken bestanden:**
- `src/components/offers/{OfferCardSummary,CompareLink,WhereToBuy,OfferRows}.tsx` (+ test);
- `src/components/shoes/ShoeWhereToBuy.tsx`, `src/components/ui/SourceBadge.tsx`;
- `src/content/offers.ts`, `src/lib/analytics/events.ts`;
- 16 stickbestanden in `src/catalog/products/`;
- `docs/designsysteem.md`.

**Aanvulling (2026-11-05):** "Vergelijk prijzen" op een kaart en "Vergelijk alle winkels" in het stick- en schoenadvies gaan naar de bovenkant van de productpagina, niet meer naar `#waar-te-koop`. Op een laptop staat dat blok in de meescrollende rechterkolom; de sprong naar het anker scrolde de pagina tot halverwege de specificaties, zonder foto (eigenaar). Bovenaan staan op elk scherm de foto, de naam, de prijs en de winkels. Het anker blijft voor de link "vanaf €…" op de pagina zelf.

## 2026-11-05 — Badge "Laagste prijs" in "Waar te koop"

**Besluit eigenaar (2026-11-05):** het advies "geef de scherpste prijs of de snelste levering een opvallende badge" gedeeltelijk overnemen.

- **Wel:** de bovenste rij krijgt een blauwe badge "Laagste prijs" op de rand (`hasLowestBadge`). Dat gebeurt alleen als aan alle voorwaarden is voldaan:
  - de prijs is actueel;
  - de stick is op voorraad, in de gekozen maat;
  - de verzendkosten zijn bekend;
  - de prijs is echt lager dan bij minstens één andere winkel met een actuele prijs op voorraad.

  Bij één winkel of een gelijke prijs komt er geen badge. De badge volgt alleen de prijs, nooit de vergoeding. Hij staat op de stickpagina, de schoenpagina en in het stick- en schoenadvies.
- **Niet:**
  - "scherpste prijs", "goedkoopst", "beste prijs" of "winnaar": dat zijn claims over de hele markt, terwijl we vijf partners vergelijken;
  - een badge voor de snelste levering: de feeds geven geen betrouwbare levertijden, en CLAUDE.md verbiedt een leverbelofte zonder bevestigde maat en voorraad.

Dit wijzigt de regel "alle winkelrijen zien er hetzelfde uit, op een dikkere rand na" in CLAUDE.md en in `docs/spec/prijsvergelijking.md`.

**Betrokken bestanden:** `src/catalog/offers/sort.ts` (+ `badge.test.ts`), `src/components/offers/OfferRows.tsx`, `src/content/offers.ts`, `CLAUDE.md`, `docs/spec/prijsvergelijking.md`.

## 2026-11-07: schrijfstijl zonder AI-patronen

**Wat:** De sitetekst is getoetst met de skill vermijd-ai-schrijfstijl van de eigenaar. Op basis daarvan:
1. Over ons herschreven: de lijst met vier waarden (vet, gedachtestreepje) is één alinea met concrete afspraken geworden (we testen niet zelf, bij elke reden staat de bron, geen prestatiebeloften).
2. Blog "Met welke stick speelt Oranje": "Zijn exacte wedstrijdmodel? Dat houdt hij voor zich." vervangen door "is niet bekend" (dat was een bewering zonder bron), plus "Superleuk!" en "leuk!" eruit.
3. Blog "Hockeystick kopen" herschreven: van zo'n acht "niet X, maar Y"-zinnen naar één, geen tussenkreten ("Goed nieuws:", "Je zult zien:", "Tip:"), minder "fijn" en "lekker". Koppen, links, tabel, lijsten en bronnen zijn gelijk gebleven.
4. Gedachtestreepjes in bronlabels ("Grays — Over Grays") vervangen door een dubbele punt, en in lopende tekst door komma, punt of haakjes.
5. Nieuw: `docs/schrijfstijl.md` met de harde regels. `CLAUDE.md`, `docs/content-agent.md` en `docs/review-agent.md` verwijzen ernaar. De toonregel in `content-agent.md` vroeg om uitroepen ("Op naar de zaal!") en een "sprankelende" toon; die is nu "vriendelijk, persoonlijk en concreet", zonder uitroeptekens.

**Reden:** De teksten moeten betrouwbaar lezen. Herkenbare AI-tics kosten vertrouwen bij lezers. De oude toonregel was de bron van een deel van die tics.

**Na review-agent (zelfde PR):** ook de uitroeptekens en "Goed om te weten:" uit de intro's van drie kennisartikelen gehaald, en het streepje in de lijstregels van `stickListItem` (`src/content/catalogLinks.ts`) vervangen door een dubbele punt.

**Bewust niet:** `src/content/privacy.ts` (privacytekst alleen op expliciete opdracht van de eigenaar) en de streepjes in UI-onderdelen (bronvermelding in het stickadvies, citaattoeschrijving), waar het een interfaceconventie is. Artikelen die alleen licht gekleurd zijn, zijn niet herschreven.

**Betrokken bestanden:** `src/app/over-ons/page.tsx`, `src/content/blogPosts/hockeystick-kopen.ts`, `src/content/blogPosts/met-welke-stick-speelt-oranje.ts`, `src/content/brands.ts`, `src/app/merken/page.tsx`, diverse bestanden in `src/content/articles/` en `src/content/stickwijzer/`, `docs/schrijfstijl.md`, `docs/content-agent.md`, `docs/review-agent.md`, `docs/README.md`, `CLAUDE.md`.
## 2026-11-08 — Stickwijzer v13: vier regels eerlijker, en een vergelijkbank

**Opdracht eigenaar (2026-11-08):** stap 1 uit de vergelijking met de bouwopdracht van Perplexity. Vier regels gingen in tegen eerlijk advies. `ruleSetVersion` gaat van `v12-2026-10-19` naar `v13-2026-11-08`.

1. **Budget is een maximum, geen bestedingsdoel.** Elke stick binnen het budget krijgt dezelfde budgetpunten. Eerder scoorde een stick ver onder de ondergrens van de gekozen budgetklasse lager. Daardoor kreeg een volwassen beginner bij een hoger budget een duurdere stick als beste match.
2. **Een merkvoorkeur gaat niet boven een harde voorwaarde.** Budget en niveau werden voor het voorkeursmerk versoepeld; dat gebeurt niet meer. Past er geen stick van het merk, dan volgt het gewone advies, met de reden waarom het merk ontbreekt (`brandPreference.missReason`). Voorbeeld: "alleen Ritual, budget onder €75" gaf een Ritual van €298.
3. **De gekozen route en het teamniveau verhogen het niveau niet.** Alleen 4+ seizoenen met een zekere aanname geeft een niveau hoger, zoals voorheen behalve als de basis nog geleerd wordt. De prestatieroute stelt nog wel meer vragen.
4. **Het niveau van een feedstick komt nooit uit de prijs** (`adviceLevel`).
   - **Met carbonpercentage:** het niveau wordt alleen daaruit geschat (`levelFromCarbon`; besluit eigenaar: alleen schatten uit carbon, zichtbaar als schatting).
   - **Zonder carbonpercentage:** het niveau is onbekend en de stick telt niet mee in het advies (`unknown_level`).
   - **Catalogus:** daar staat bij zo'n stick nog een niveau uit de prijs, met de bron "omdat het carbonpercentage onbekend is; de stickwijzer gebruikt deze schatting niet".
   - **Bestanden:** de import schrijft deze schatting vanaf de volgende wekelijkse sync. Tot dan rekent de advieskern de oude bestanden opnieuw door.

**Vergelijkbank:** `npm run stickwijzer:bench` rekent 13 vaste, fictieve profielen door, waaronder paren die op één antwoord verschillen. Hij legt de uitkomst vast als JSON en zet twee regelversies naast elkaar. De vergelijking van v12 en v13 staat in `docs/stickwijzer/vergelijking-v12-v13.md`. Invarianttests (`invariants.test.ts`) bewaken de vier regels en de herhaalbaarheid.

**Gevolgen in de vergelijking:**
- De competitiespeler krijgt als beste match de Brabo Traditional Carbon 70 (€133) in plaats van de Elite X One (€249); de Elite X One wordt de ambitieuze keuze.
- De "veilige keuze" voor een volwassen beginner kan nu een goedkope houten stick zijn: die is eenvoudiger en past binnen het budget. **Open punt voor de eigenaar:** is dat gewenst, of moet de veilige keuze een ondergrens krijgen in opbouw (niet in prijs)?

**Niet veranderd:** de vragenlijst, de maatregels, de veiligheidsfilters, het gevoel uit carbon (open beslissing) en het budget op de richtprijs in plaats van de winkelprijs.

**Betrokken bestanden:**
- `src/advice-engine/{scoring,engine,hardFilters,playerContext,productRules,ruleSetVersion,benchProfiles}.ts`, `invariants.test.ts` en bijgewerkte tests;
- `src/catalog/{feedImport,plutosportImport}.ts`, `src/content/stickwijzer/{questions,resultCopy}.ts`, `src/components/stickwijzer/RecommendationCard.tsx`;
- `src/content/methodiek.ts` (uitleg aangepast aan de nieuwe regels, bijgewerkt 2026-11-08);
- `scripts/stickwijzer-bench.ts`, `package.json`, `docs/stickwijzer/`.

## 2026-11-08 — Stickwijzer stap 2: eerste vraag veld, zaal of keeper, en "Weet ik nog niet"

**Opdracht eigenaar (2026-11-08):** stap 2 uit het plan voor de stickwijzer.

1. **Eerste vraag "Waarvoor zoek je een stick?"** met de keuzes Veldhockey, Zaalhockey en Keeper. Veldhockey staat vooraan geselecteerd.
   - **Zaalhockey:** gaat naar de zaalkeuze op `/zaalsticks`. De stickwijzer adviseert alleen veldsticks.
   - **Keeper:** krijgt persoonlijk advies via `/interesse?source=stickwijzer-keeper`, met de uitleg dat er nog geen gecontroleerde adviesregels voor keepersticks zijn. Zo loopt een keeper nooit ongemerkt door de regels voor veldspelers.
   - **Opslag:** de keuze is geen antwoord in het advies en wordt niet bewaard.
   - **Meten:** `stickwijzer_exit` met `target` `zaal` of `keeper`.
   - **Nieuwe bron:** `stickwijzer-keeper` in `interestSourceSchema`.
2. **"Weet ik nog niet" als vierde keuze bij de route** (`route_self_select: 'unsure'`). De route volgt dan uit leeftijd en ervaring, via dezelfde `suggestRoute` als de bestaande routesuggestie; tot die bekend zijn is het de startroute, waarvan de eerste schermen gelijk zijn. Er komt dan geen wisselbanner.
   - **Meten:** `route_selected` wordt niet gemeten voor "Weet ik nog niet", omdat er dan nog geen route is.
   - **Weergave:** de vier kaarten staan op laptop in een raster van 2×2. De uitleg "Drie routes in de stickwijzer" toont alleen de drie routes.
3. **Minder dan drie resultaten:** dat kon de stickwijzer al. Een ambitieuze keuze komt er alleen als die verantwoord is (`noAmbitiousReason`), en bij nul passende sticks volgt een eerlijke melding. Er is niets veranderd.

**Advies ongewijzigd:** de vergelijkbank geeft voor alle 13 profielen dezelfde uitkomst als `v13-2026-11-08`, dus `ruleSetVersion` blijft gelijk.

**Bewust niet:** lengte meten tot de heup. Daarvoor is een lengtetabel op heuphoogte met een eigen bron nodig; de huidige tabel gaat uit van de lichaamslengte zonder schoenen (decision log 2026-10-29). Dit is een open punt.

**Betrokken bestanden:**
- `src/components/stickwijzer/{StickUseChoice,QuizForm,QuestionField}.tsx`, `src/components/stickwijzer/stickwijzerIcons.ts`;
- `src/content/stickwijzer/{stickUse,questions}.ts`, `src/app/stickwijzer/page.tsx`;
- `src/advice-engine/{answers,playerContext}.ts` (+ test);
- `src/lib/analytics/events.ts`, `src/interest/types.ts`.

## 2026-11-08 — Stickpagina op mobiel: omschrijving onder foto en naam

**Opdracht eigenaar (2026-11-08):** op een telefoon stond de korte omschrijving in een smalle kolom naast de foto. Daardoor begon "Waar te koop" pas onderaan het eerste scherm. De omschrijving staat nu onder de foto en de naam, over de volle breedte, en de naam is op mobiel iets kleiner (`text-2xl`). Zo staan op 390 px de "vanaf"-prijs en de bovenste winkel in het eerste scherm. Vanaf `sm` staat de omschrijving weer naast de foto; op laptop blijft "Waar te koop" rechts en blijft het meescrollen. De tekst staat er één keer, in dezelfde HTML-volgorde.

**Betrokken bestand:** `src/components/catalog/ProductDetail.tsx`.

## 2026-11-08 — SEO en GEO stap A: structured data en interne links

**Opdracht eigenaar (2026-11-08):** stap A uit het SEO/GEO-plan. Alle markup beschrijft alleen wat zichtbaar op de pagina staat (CLAUDE.md).

1. **`FaqSection`** (`src/components/article/FaqSection.tsx`) en **`faqJsonLd`** (`src/lib/faqJsonLd.ts`): één bron voor de zichtbare vragen en de FAQPage-markup, server-side gerenderd. `/sticks` gebruikt het; de vijf vragen en hun tekst zijn gelijk gebleven.
2. **ItemList** (`itemListJsonLd`):
   - op `/sticks`: de met de hand nagekeken sticks die de pagina toont, als links naar hun stickpagina, alleen op de ongefilterde pagina;
   - op `/merken`: alle merken als `Brand`, elk met het anker van zijn kaart.

   Een overzicht krijgt geen Product-markup, omdat Google die alleen wil op de pagina van één product.
3. **HowTo** (`howToJsonLd`) op de homepage, met de drie stappen die daar al zichtbaar staan ("Jij vertelt over de speler", "Wat niet past, valt af", "Maximaal drie sticks"), in dezelfde woorden. `/methodiek` toont geen stappen en krijgt daarom geen HowTo.
4. **Organization en WebSite** krijgen een `description`: dezelfde tekst als de meta description van de homepage.
5. **Interne links:** alle 15 kennisartikelen en blogs linken al naar de stickwijzer. Twee artikelen noemen Grays zonder merklink; die linken nu bij de eerste vermelding naar `/merken#merk-grays`.
   - **Anker:** `brandAnchor` in `src/content/brands.ts` is nu de enige plek waar het anker van een merkkaart wordt bepaald.
   - **Linktest:** de linktest in `articles.test.ts` controleert ook zulke ankers.
6. **Technische check op de live site** (`npm run seo:technical`, alleen lezen):
   - alle 144 pagina's geven 200;
   - alle AI-crawlers mogen lezen en krijgen dezelfde HTML;
   - 8 dubbele meta descriptions (vier paren sticks met dezelfde specificaties);
   - 15 titels langer dan 60 tekens;
   - 2 trage pagina's.

   Die volgen in stap C.

**Kanttekening:** Google toont geen HowTo-resultaten meer, en FAQ-resultaten alleen nog voor overheid en zorg. De markup helpt vooral machines, ook AI-zoekmachines, de pagina te begrijpen; een rich result is niet te verwachten.

**Betrokken bestanden:**
- `src/components/article/FaqSection.tsx`, `src/lib/{faqJsonLd,jsonLd}.ts`;
- `src/app/{layout,sticks/page,merken/page}.tsx`, `src/components/home/StickwijzerExplainer.tsx`;
- `src/content/brands.ts`, `src/content/articles/{low-bow-vs-mid-bow,veldstick-zaalhockey}.ts`;
- tests: `src/seo/structuredData.test.ts`, `src/content/{articles,sticksSeo}.test.ts`.

## 2026-11-08 — SEO stap C: unieke meta descriptions en kortere titels voor stickpagina's

**Opdracht eigenaar (2026-11-08):** de punten uit de technische check van stap A.

- **Meta descriptions:** die noemen nu de modelnaam ("Veldstick Grays JB 10 Composite met low bow ..."). Vier paren sticks met dezelfde specificaties hadden dezelfde tekst. Past het niet, dan valt eerst de vaste slotzin weg en pas daarna de lengtes. Een test eist dat elke geïndexeerde stick een eigen omschrijving heeft.
- **Titels van stickpagina's:** een titel die met ": specs en advies" boven de 60 tekens komt, wordt alleen de naam. Een test bewaakt dat elke titel uniek is en hooguit 60 tekens telt.
- **Bewust niet:** de titels van drie artikelen ("Hockeystick lengte tabel: ...", "Hockeystick-begrippen uitgelegd: ...", "Met welke stick speelt Oranje? ...") zijn 62 tot 64 tekens. Dat zijn rankende pagina's; inkorten is een redactionele keuze, en Google kort zelf af. Ook de trage pagina's /stickwijzer en /zaalsticks (ruim 4 s HTML) blijven nog open: daarvoor is eerst meten nodig.

**Betrokken bestanden:** `src/catalog/metaDescription.ts` (+ test), `src/components/catalog/ProductDetail.tsx`, `src/catalog/productTitle.test.ts`.

## 2026-11-08 — SEO en GEO stap B: vragen en antwoorden op de landingspagina's

**Akkoord eigenaar (2026-11-08):** vragen zoals mensen ze aan een zoekmachine of AI-assistent stellen, op drie landingspagina's, met `FaqSection` (zichtbare tekst en FAQPage-markup uit dezelfde bron, `src/content/landingFaqs.ts`).

- **/stickwijzer** (5): stick voor een kind van 12, of positie uitmaakt, hoe lang de stickwijzer duurt, of het advies onafhankelijk is, wat er gebeurt als er niets past.
- **/kennis** (4): 30% of 70% carbon, low bow of mid bow, de juiste lengte, een veldstick in de zaal.
- **/merken** (3): het beste merk, merken met sticks voor beginners, waar je ze koopt.

**Regels:**
- **Antwoorden:** elk antwoord herhaalt wat een nagekeken artikel, de methodiek of de catalogus al zegt, en linkt naar de volledige uitleg.
- **Getallen:** komen uit de catalogus. Het aantal merken met een beginnersstick telt alleen de met de hand nagekeken sticks, en dat staat er zo bij.
- **Positie:** de vraag over positie zegt dat positie nooit de enige reden is (CLAUDE.md).
- **Tests:** bewaken dat elke link bestaat en dat de teksten de schrijfstijl volgen: geen gedachtestreepje, geen uitroepteken, hooguit één contrastzin.

**Betrokken bestanden:** `src/content/landingFaqs.ts` (+ test), `src/app/{stickwijzer,kennis,merken}/page.tsx`.

## 2026-11-08 — UX fase 1: snel advies voor ouders, uitleg bij vaktermen en "Bekijk prijs bij"

**Opdracht eigenaar (2026-11-08):** fase 1 van de UX-opdracht, met de afwijkingen die de eigenaar goedkeurde.

1. **Twee ingangen.** Bovenaan de stickwijzer staat de keuze "Snel advies · 2 stappen" of "Uitgebreid advies · 5 tot 7 stappen".
   - **Link vanaf de homepage:** onder de hoofdknop staat "Of kies snel advies in 2 stappen" (`/stickwijzer?snel`), gemeten als `home_block_click`, block `hero`.
   - **Snel advies** (`route_self_select: 'quick'`) vraagt voor wie, leeftijd, lichaamslengte, hoeveel seizoenen en budget.
   - **Afwijking van de opdracht:** lichaamslengte is toegevoegd. Zonder lengte is er geen maatadvies, en de maat is een harde voorwaarde.
   - **Geen aannames:** de route volgt uit leeftijd en ervaring (zoals bij "Weet ik nog niet"). Alle andere antwoorden blijven leeg en worden niet aangenomen. `has_current_stick` is daarom alleen bij snel advies optioneel.
   - **Niveau:** iemand met 4+ seizoenen gaat met snel advies geen niveau omhoog, omdat de aanname niet gevraagd is. Boven het resultaat staat waarop het snelle advies is gebaseerd, met een knop naar de uitgebreide stickwijzer.
2. **Budget als bovengrens in de vraag.** "Wat wil je maximaal uitgeven aan alleen de stick?" met de keuzes Tot €75, Tot €125, Tot €175, Tot €250, Geen bovengrens en Eerst vergelijken. Dat past bij v13, waar het budget een maximum werd.
   - **Afwijking van de opdracht:** €50, €100 en €150 zijn niet overgenomen, omdat de budgetklassen van de advieskern gelijk blijven.
3. **Uitleg bij vaktermen** (`src/content/terms.ts`, `TermHelp`): bij bow-profiel, carbon en ervaringsniveau in de specificatietabel, en onder de vakjes in elk advies.
   - **Vorm:** een `<details>`, dus het werkt zonder JavaScript en met het toetsenbord, en staat in de HTML.
   - **Formulering:** genuanceerd ("meestal stijver en directer; minder carbon vergeeft meer"), met een link naar het artikel.
   - **Afwijking van de opdracht:** de voorgestelde tekst over trillen bij koud weer is niet overgenomen; daarvoor is geen bron.
4. **Knoptekst "Bekijk prijs bij [winkel]"** in plaats van "Koop bij [winkel]" (besluit eigenaar), ook in CLAUDE.md.

**Betrokken bestanden:**
- `src/advice-engine/answers.ts` (+ test);
- `src/content/stickwijzer/{questions,quick}.ts`, `src/content/terms.ts`;
- `src/components/stickwijzer/{QuizForm,QuizResult,AdviceModeChoice,RecommendationCard}.tsx`;
- `src/components/ui/TermHelp.tsx`, `src/components/catalog/ProductSpecTable.tsx`, `src/components/home/Hero.tsx`;
- `src/components/offers/OfferRows.tsx` en tests, `CLAUDE.md`.

## 2026-11-08 — UX fase 2: live teller, vergelijken met drie sticks en badges op eigenschappen

**Opdracht eigenaar (2026-11-08):** fase 2 van de UX-opdracht, met de afwijkingen die de eigenaar goedkeurde.

1. **Live teller in de stickwijzer:** "Nog X veldsticks passen bij je antwoorden tot nu toe", onder de voortgang (`countFittingSticks`, server action `countFittingAction`).
   - **Wat hij telt:** de veldsticks die de controles doorstaan die de antwoorden tot dan toe toelaten: de adviesgegevens, de maat uit de lengte, het budgetmaximum en een niveau dat niet te hoog is. Dat gebeurt met de regels van de advieskern.
   - **Grenzen:** het eindadvies kan minder tonen, omdat het ook veiligheid en de route controleert, maar nooit meer. Een test bewaakt dat op alle profielen van de vergelijkbank.
   - **Privacy:** de teller leest alleen de antwoorden die hij nodig heeft, en slaat niets op.
2. **Vergelijken met drie sticks:** `/vergelijk` neemt `a`, `b` en een optionele `c`. De tabel (`buildCompareTable`) heeft per stick ook het eerste sterke punt en het eerste aandachtspunt, uit de eigen gegevens van de stick.
   - **Vinkje:** op elke stickkaart staat een vinkje "Vergelijk". Een balk onderin opent de vergelijking zodra er twee of drie zijn gekozen.
   - **Opslag en meten:** de keuze staat alleen in `localStorage` van de bezoeker. Meting: `compare_open` (count).
   - **Afwijking van de opdracht:** een pagina in plaats van een pop-up, zodat de vergelijking deelbaar en vindbaar is.
3. **Badges op eigenschappen** (`ProductFacts`): "Voor beginners", "Voor gevorderden" of "Voor ervaren spelers" (alleen met een bron, niet bij onze inschatting), "Juniormaat" en het carbonpercentage.
   - **Afwijking van de opdracht:** geen "Meest gekozen door ouders", "Populairst onder aanvallers" of "Beste prijs/kwaliteit". Daarvoor hebben we geen gegevens; het zou nep sociaal bewijs zijn, en "beste prijs" verbiedt CLAUDE.md. Een test bewaakt dat.

**Advies ongewijzigd:** de advieskern zelf is niet aangepast.

**Betrokken bestanden:**
- `src/advice-engine/liveCount.ts` (+ test), `src/app/stickwijzer/actions.ts`, `src/components/stickwijzer/QuizForm.tsx`;
- `src/catalog/compare.ts`, `src/app/vergelijk/page.tsx`, `src/components/compare/`;
- `src/components/catalog/{ProductCard,ProductFacts}.tsx`, `src/app/layout.tsx`, `src/lib/analytics/events.ts`.

## 2026-11-08 — UX fase 3: bow-illustratie, carbonbalk en rustige overgangen

**Opdracht eigenaar (2026-11-08):** fase 3 van de UX-opdracht.

1. **Bow-illustratie** (`BowMiniFigure`): op de stickpagina, in de rij Bow-profiel van de specificaties, en in elk advies onder "Wat betekenen kromming en carbon?".
   - **Weergave:** de kromming van de stick in blauw, met de andere profielen in grijs.
   - **Hergebruik:** dezelfde schematische tekening als de interactieve figuur in het artikel over bow-profielen. De tekencode staat nu in `bowGeometry.ts`; de figuur in het artikel kan met `initial` op een profiel openen.
   - **Dynabow:** valt in de figuur onder "Pro bow / dynabow", zoals in het artikel.
   - **Status:** het blijft een redactionele weergave, geen meting.
2. **Carbonbalk** (`CarbonBar`): het percentage op een schaal van 0 tot 100%, in de specificaties en in elk advies. Bewust neutraal: een grijze balk met een donkere stip, zonder kleur die zegt dat meer beter is (carbon is geen maat voor stijfheid, besluit 2026-11-08).
3. **Overgangen:**
   - **Nieuw scherm:** schuift in de stickwijzer kort in (220 ms).
   - **Keuzes:** geven een kleine druk-reactie.
   - **Bewegingsgevoeligheid:** met `prefers-reduced-motion` staat beides uit.
   - **Afwijking van de opdracht:** gemaakt met CSS, zonder Framer Motion. Een extra pakket is niet nodig (CLAUDE.md: geen dependency zonder noodzaak).

**Betrokken bestanden:**
- `src/components/article/{bowGeometry.ts,BowProfileFigure.tsx}`, `src/components/catalog/{BowMiniFigure,CarbonBar,ProductSpecTable}.tsx`;
- `src/components/ui/TermHelp.tsx`, `src/components/stickwijzer/{RecommendationCard,QuestionField,QuizForm}.tsx`;
- `src/app/globals.css`.

## 2026-11-08 — UX fase 4: voorraad in de geadviseerde lengte

**Opdracht eigenaar (2026-11-08):** fase 4 van de UX-opdracht (conversie).

1. **Al gebouwd:** de knoppen heten "Bekijk prijs bij [winkel]" (besluit 2026-11-08) en elke stick heeft een prijsvergelijking ("Waar te koop").
2. **Nieuw: één regel boven de winkels in elk advies**, bijvoorbeeld "36,5" op voorraad bij 2 van 4 winkels volgens hun feeds, gelezen op 6 nov".
   - **Bron:** alleen feeds die hooguit 14 dagen oud zijn, net als de prijzen. Een oudere feed zegt niets over vandaag.
   - **Geen lengtes in de feed:** geen regel; de winkelrij zegt al "maat kiezen bij de winkel".
   - **Lengte nergens op voorraad:** "36,5" is volgens de feeds nu nergens op voorraad, andere lengtes wel". De rijen eronder tonen welke.
   - **Geen winkel met een actuele prijs op voorraad:** geen regel.
3. **Analytics:** `offer_block_view` krijgt in een advies `inSizeCount`, het aantal winkels met de geadviseerde lengte op voorraad. Zo is te meten of voorraad in de maat samenhangt met doorkliks.
4. **Afwijking van de opdracht:** geen "Morgen in huis" of andere leverbelofte. De feeds geven geen betrouwbare levertijd (CLAUDE.md: geen badge voor levertijd; zonder bevestigde voorraad geen belofte van levering). Een test bewaakt dat de regel geen levering, "goedkoopst" of "beste prijs" noemt.

**Advies ongewijzigd:** de volgorde van de winkels en de adviesscore zijn niet aangepast.

**Betrokken bestanden:**
- `src/catalog/offers/{sort.ts,index.ts,sizeStock.test.ts}`, `src/content/offers.ts`;
- `src/components/offers/{WhereToBuy,OfferBlockView}.tsx`, `src/lib/analytics/events.ts`.

## 2026-11-08 — Node 22 overal (code-review)

**Wat:** Netlify bouwt met Node 22 (was 20); `package.json` krijgt `engines.node` `>=22.12` en er is een `.nvmrc` met 22.

**Waarom:** Node 20 is end-of-life, CI en alle workflows draaien al op 22, en vitest 5 vraagt `^22.12`. Zo bouwt Netlify met dezelfde versie als de tests.

**Bewust niet:** de workflows zijn niet aangepast; alle 23 gebruiken al `node-version: 22`.

## 2026-11-08 — Catalogus-agents niet tegelijk (code-review)

**Wat:**
- De catalogus-hercontrole draait op vrijdag 05:23 UTC (was donderdag); de verrijker blijft op donderdag.
- Beide workflows slaan hun week over zolang er een open PR van een van beide staat (branches `hercontrole/` en `catalogus/`). De log noemt welke PR de oorzaak is.

**Waarom:** beide startten donderdag 05:23 UTC en bewerken allebei `src/catalog/products/`. Twee PR's tegelijk op dezelfde bestanden geven conflicten.

**Bewust niet:** de catalogus-aanvuller (dinsdag) wacht nog alleen op `catalogus/`-PR's. Het open-PR-overslaan van de aanvuller viel buiten deze opdracht.

## 2026-11-08 — Review-agent alleen op PR's uit deze repo (code-review)

**Wat:** `review.yml` controleert vóór de checkout met de GitHub-API of de head-repo van de PR deze repo is. Zo niet, dan stopt de job met een foutmelding.

**Waarom:** bij een handmatige start (`workflow_dispatch`) gold de fork-controle op jobniveau niet. Een PR uit een fork zou dan `npm ci` met install-scripts draaien in dezelfde job als het secret `CLAUDE_CODE_OAUTH_TOKEN`.

**Bewust niet:** de controle bij `pull_request` blijft zoals hij was; die gold al.

## 2026-11-08 — Geen Netlify-build voor alleen docs (code-review)

**Wat:** `netlify.toml` krijgt `ignore = "bash scripts/netlify-ignore.sh"`. Het script slaat een build over als tussen de vorige build (`CACHED_COMMIT_REF`) en deze commit (`COMMIT_REF`) alleen deze paden veranderd zijn:
- `docs/`, `.github/`, `video/` en `assets/video/`;
- `README.md`, `AGENTS.md` en `CLAUDE.md`;
- `*.test.ts(x)`.

**Altijd bouwen bij:**
- een build via de build hook (`INCOMING_HOOK_TITLE` of `INCOMING_HOOK_URL` gezet). Netlify past het ignore-commando daar volgens de documentatie al niet op toe; dit is een tweede slot;
- geen of dezelfde vorige commit;
- een mislukte `git diff`;
- elk ander gewijzigd pad. Een verplaatst bestand telt met zijn oude pad mee.

**Waarom:** elke productie-deploy kost 15 Netlify-credits, ook als alleen documentatie of een workflow verandert.

**Bewust niet:** geen lijst van paden die wél bouwen. Bij een onbekend pad bouwt het script, dus bij twijfel wordt er gebouwd.

## 2026-11-08 — Dagelijkse live-zetting voorbereid (code-review)

**Wat:** de workflow "Geplande publicatie" (`publicatie.yml`) bouwt elke ochtend via de build hook als minstens één van deze redenen geldt (de log noemt welke, of waarom niet):
- **a.** er staat geplande content klaar;
- **b.** main heeft commits die nog niet live staan en die de site raken. Dat beslist `scripts/netlify-ignore.sh`, met dezelfde padregels als bij Netlify;
- **c.** de live build is meer dan 10 dagen oud.

Ook bouwt hij als hij handmatig met "forceer" gestart is.

**Overige wijzigingen:**
- **`version.txt`:** heeft een tweede regel met de builddatum. De workflow leest daar de live commit en datum uit.
- **IndexNow:** leest alleen de eerste regel en kan na de build met de vorige en nieuwe live commit gestart worden.
- **Schakelaar:** het ignore-script slaat een productiebuild na een push over als in Netlify `DAILY_BUILD_ONLY=1` staat. Previews en build hooks bouwen dan gewoon.

**Waarom:** ongeveer 186 productie-deploys per maand (ongeveer 2.800 credits) worden er hooguit 30 (ongeveer 450). Reden c houdt de prijzen op de statische pagina's binnen de grens van 14 dagen (`MAX_PRICE_AGE_DAYS`).

**Bewust niet:**
- **Geen "Stop builds" in Netlify:** volgens de Netlify-documentatie stopt dat ook deploy previews en builds via de build hook. Daarom de schakelaar `DAILY_BUILD_ONLY` (besluit eigenaar 2026-11-08).
- **Geen Netlify-API-sleutel en geen nieuwe secrets.**
- **`scripts/indexnow.ts` is niet aangepast:** het leest `version.txt` niet; alleen de workflow doet dat.

**Gevolg:** met de schakelaar aan staat een merge pas de volgende ochtend rond 05:03 live. Een spoedfix gaat met "Run workflow" en "forceer".

## 2026-11-08 — Prijsversheid in de browser bewaakt (code-review)

**Wat:**
- `OfferRows` rekent na het laden de versheid opnieuw uit met de datum van de browser (`freshnessNow` in `src/catalog/offers/sort.ts`).
- Is een prijs inmiddels ouder dan 14 dagen, dan verdwijnen het bedrag en de badge "Laagste prijs", en zakt de rij naar de groep zonder actuele prijs.
- De eerste render is gelijk aan die van de server, dus er ontstaat geen hydration-mismatch.

**Waarom:** stickpagina's zijn statisch. `isPriceFresh` rekende alleen met de builddatum, dus tussen twee builds kon een bedrag ouder dan 14 dagen blijven staan. De dagelijkse live-zetting herbouwt binnen 10 dagen; dit is het tweede slot.

**Bewust niet:**
- **Browserklok die achterloopt op de builddatum:** wordt genegeerd. Die zou alleen meer prijzen laten zien.
- **Server-rendering:** de kaarten (`OfferCardSummary`), de leesdatum onder het blok en de structured data blijven bij de build berekend. Daarvoor zorgt de herbouw binnen 10 dagen.
- **Geen DOM-testpakket toegevoegd:** de tests dekken `freshnessNow` en de weergave via server-rendering met de datum die de browser zou kiezen.

## 2026-11-08 — Kleine opschoning na code-review

**Wat:**
- **a. PostHog meet alleen op productie:** op `jouwhockeystick.nl` en `www.jouwhockeystick.nl`, met de host uit `SITE_URL`. Netlify-previews en lokaal tellen niet meer mee.
- **b. Artikel "Kun je met een veldstick zaalhockeyen?":** zegt "Een zaalstick met een lage richtprijs uit onze catalogus" in plaats van "De goedkoopste zaalstick". Een test in `articles.test.ts` weert "goedkoopst", "beste prijs" en "scherpste prijs" in artikelen en blogs.
- **c. Zeven sticks zonder `bolProductUrl` of `bolNotSold`:** niets gewijzigd. bol.com weigert automatisch lezen (HTTP 403), en een botcheck omzeilen we niet. De eigenaar controleert ze met de hand.

**Waarom:** previewbezoeken vervuilden de statistiek, en "goedkoopst" is volgens CLAUDE.md niet toegestaan.

**Bewust niet:** de sterke punten van drie sticks in `src/catalog/products/` noemen "een van de goedkoopste juniorsticks in onze catalogus" of iets vergelijkbaars. Dat valt buiten deze opdracht en staat als open punt in de PR.

## 2026-11-09 — /zaalsticks als begeleide keuze (UX, SEO en GEO)

**Opdracht eigenaar (2026-11-09):** maak van `/zaalsticks` een keuze-ervaring in plaats van een catalogus, met behoud van SEO, en met een aanvulling voor AI-zoekmachines.

**Wat er mis was:**
1. De keuzehulp zag 25 van de 196 zaalsticks; de 171 uit de winkelfeeds deden niet mee.
2. Drie lijsten met dezelfde sticks: resultaten van de keuzehulp, "Zaalsticks per budget" en "Alle zaalsticks". De keuzehulp filterde de grote lijst niet en werkte pas na een knop.
3. Budget overlapte en klopte niet. "Meer dan €200" toonde alles, en "€50–100" ook sticks onder €50. De filter rekende met de richtprijs, de kaart met de winkelprijs; bij 10 sticks gaf dat een andere prijsklasse.
4. Een volwassene kon geen maat kiezen (alleen 36,5" en 37,5"; 37 sticks zijn er ook in 38,5"), en "Ik weet mijn maat niet" ontbrak.
5. Op de kaart:
   - stond "Laagste prijs" ook bij één winkel;
   - stonden twee acties met "Vergelijk" (prijzen en sticks naast elkaar).

**Wat er veranderd is:**
- **Eén lijst met een keuzehulp erboven** (`IndoorFinder`, `src/catalog/indoorFinder.ts`).
  - **Drie vragen:** voor wie, sticklengte (of de lichaamslengte zonder schoenen, met dezelfde lengtetabel als de stickwijzer) en budget.
  - **Live filter:** elk antwoord filtert meteen, met het aantal per prijsklasse op de knop. De keuze staat in de URL (`?voor=&maat=&budget=`, nooit de lichaamslengte), zodat terug-navigeren hem bewaart. De canonical blijft `/zaalsticks`.
  - **Zonder antwoord:** de met de hand nagekeken sticks staan server-side in de HTML, zoals voorheen.
  - **Na een antwoord:** de sticks uit de winkelfeeds laden erbij, in een eigen groep met de melding dat ze niet met de hand zijn gecontroleerd. Hun lichte lijst (slug, kaartprijs, lengtes) komt uit het statische `/data/zaal-index.json` (noindex), samen met `aanbod-zaal.json`. De eerste lading bevat dus geen feedgegevens (besluit 2026-10-24); de aantallen op de budgetknoppen verschijnen pas als de lijst compleet is (opmerking review-agent).
- **Budget:** niet-overlappende klassen (onder €50, €50 tot €100, €100 tot €200, €200 of meer, geen voorkeur), met dezelfde grenzen als de prijsgroepen van het budgetartikel.
  - **Grondslag:** de prijs op de kaart (`cardPrice`): de laagste winkelprijs uit de feeds inclusief verzending, anders de richtprijs.
  - **Zonder prijs:** een stick zonder prijs valt buiten elk budget.
- **Geen resultaat:** de melding is eerlijk en biedt een knop "Toon alle prijsklassen". Voor kinderen staat er de bestaande regel bij: één maat korter, nooit langer.
- **Kaarten** (op de hele site):
  - "Laagste prijs" alleen als de prijs echt lager is: bekende verzendkosten, en een strikt hoger totaal bij een andere winkel met een actuele prijs op voorraad en bekende verzendkosten. Anders "Prijs" (regel uit CLAUDE.md, aangescherpt na de review-agent);
  - de hoofdactie heet "Bekijk maten en prijzen" (was "Vergelijk prijzen bij N winkels");
  - het vinkje heet "Vergelijk deze stick".
- **Kaarten** (op `/zaalsticks`): compact, met de maten erop en zonder sterke punten en let op (die staan op de stickpagina). Placement `zaalkeuze`.
- **"Zaalsticks per budget" is weg.** De budgetkeuze doet hetzelfde, en dezelfde kaarten stonden dubbel op de pagina.
- **GEO:**
  - **Nieuw blok "Welke zaalstick past bij wie?":** kind, beginner, carbon en wanneer een duurdere stick zinvol is. Elk antwoord is kort, gelabeld als redactioneel en linkt naar het artikel dat dieper gaat.
  - **Nieuw blok "Zo maken we deze pagina":** wie, welke bronnen, hoe de prijzen werken en de vergoeding.
  - **Structured data:** de FAQ krijgt FAQPage-markup via `FaqSection`, zoals `/sticks`. De nagekeken sticks staan als ItemList. Article en BreadcrumbList blijven.
  - **Ongewijzigd:** H1, SEO-titel, meta-beschrijving, URL, canonical en de ankers `#zaal-selector-heading` en `#alle-zaalsticks`. `updatedAt` 2026-11-09.
- **Analytics:**
  - `indoor_finder_start` (eerste antwoord);
  - `indoor_selection` (alle drie beantwoord, plus `sizeSource`);
  - `product_card_click` (positie, nagekeken of feed, gefilterd);
  - `compare_select`;
  - `retailer_click` met placement `zaalkeuze`.

**Bewust niet:**
- **Geen "aanbevolen" of "beste keuze":** de lijst staat op prijs.
- **Geen nieuwe dependency.**
- **Geen Product/Offer-markup op een overzicht.** Die staat op de stickpagina's.
- **Geen sticks uit de winkelfeeds in de eerste HTML** (besluit 2026-10-24): ook hun lichte lijst laadt pas na een antwoord.
- **De FAQ over lengte** noemt geen vaste maten meer ("meestal 36,5 en 37,5 inch"); hij verwijst naar de lengtetabel en de keuzehulp (opmerking review-agent).
- **Drie sticks noemen nog "goedkoopste" of "laagste prijs" in hun sterke punten.** Die staan niet meer op de compacte kaarten; aanpassen is een aparte catalogusklus.

## 2026-11-09 — Dagelijkse live-zetting: herbouwen als een prijs verloopt

**Opdracht eigenaar (2026-11-09):** vervang reden c van "Geplande publicatie" ("live build ouder dan 10 dagen") door een regel die naar de prijzen zelf kijkt.

**Wat:**
- **Script:** `scripts/price-expiry.ts` (`npm run price:expiry -- <builddatum>`) verzamelt de leesdatum van elke prijs die de site toont: sticks (ook uit de feeds) via `getOffers`, schoenen via `getShoeOffers`. De logica staat in `src/catalog/offers/expiry.ts`.
- **Wanneer bouwen:**
  - als een prijs op de live builddatum (regel 2 van `version.txt`) nog vers was en vandaag niet meer. Daarvoor is `isReadDateFresh` toegevoegd: dezelfde regel als `isPriceFresh`, in hele kalenderdagen;
  - **vangnet:** de live build is ouder dan 14 dagen, of de datum is onbekend of ongeldig.
- **In de log:** de reden noemt de verlopen leesdatums, bijvoorbeeld "prijzen gelezen op 2026-11-05 zijn sinds de live build ouder dan 14 dagen".

**Waarom:**
- **Minder builds:** de oude regel bouwde elke 10 dagen, ook als er niets verliep.
- **Sneller herbouwen bij een verlopen prijs:** de nieuwe regel bouwt precies op de dag dat een getoond bedrag de grens van 14 dagen passeert. Zo valt het weg op de statische pagina's.

**Bewust niet:** reden a (geplande content) en b (main nieuwer dan live) zijn ongewijzigd.

## 2026-11-09 — Hercontrole wacht alleen op hercontrole en verrijker; signaal bij twee keer overslaan

**Opdracht eigenaar (2026-11-09).**

**Wat:**
- **Hercontrole:** `catalogus-hercontrole.yml` wacht nog alleen op open PR's met een branch `hercontrole/` of `catalogus/verrijkt-` (de verrijker).
- **Aanvuller:** een open PR van de catalogus-aanvuller (`catalogus/<datum>`, nieuwe sticks in eigen bestanden) houdt de hercontrole niet meer tegen.
- **Verrijker:** `catalogus-verrijker.yml` wacht ongewijzigd op `catalogus/` en `hercontrole/`.
- **Orchestrator:** de workflow heeft een stap "Hercontrole bewaken". Zijn de laatste twee geplande runs van de hercontrole overgeslagen door een open PR (de stap "Sticks van deze week kiezen" is dan `skipped`) en zijn er sticks aan de beurt (`npm run catalog:recheck`), dan schrijft hij `hercontrole-signaal.md`. De orchestrator zet dat als eerste punt onder **Voor jou** (`docs/orchestrator.md` §1).

**Waarom:** de aanvuller en de hercontrole raken andere bestanden. Wachten op elkaar kon de kwartaalcontrole van bronbeleid §3 weken stilleggen zonder dat iemand het zag.

**Bewust niet:** de aanvuller wacht nog alleen op zijn eigen `catalogus/`-PR's (ongewijzigd).

## 2026-11-09 — Eén regel voor "Laagste prijs"

**Opdracht eigenaar (2026-11-09):** de badge in "Waar te koop" en het label op een productkaart volgen dezelfde, strengste regel.

**Wat:**
- **Eén functie:** `isStrictlyLowest` in `src/catalog/offers/sort.ts`, gebruikt door `hasLowestBadge` en `cardPrice`.
- **De regel:** "Laagste prijs" alleen als de bovenste prijs bekende verzendkosten heeft en strikt lager is dan bij alle andere winkels met een actuele prijs op voorraad. Eén winkel, onbekende verzendkosten bovenaan, of gelijke prijzen geven geen label.
- **CLAUDE.md** (Prijsvergelijking) zegt dit nu ook ("alle andere" in plaats van "minstens één").

**Gevolgen:**
- **Badge:** ongewijzigd; die gebruikte al "alle andere".
- **Kaartlabel:**
  - **strenger:** met twee winkels op gelijke laagste prijs en een derde duurder staat er nu "Prijs";
  - **iets ruimer:** een andere winkel met onbekende verzendkosten telt mee met haar prijs zonder verzending. Is de bovenste prijs al lager dan dat bedrag, dan is hij echt lager.

**Tests:**
- het geval gelijk-gelijk-hoger;
- strikt lager;
- onbekende verzendkosten en één winkel;
- 200 willekeurige lijsten waarin badge en kaart hetzelfde zeggen.

## 2026-11-09 — Geen prijsclaims in de productteksten

**Opdracht eigenaar (2026-11-09):** herschrijf de sterke punten met "goedkoopste" zonder prijsclaim, en breid de test uit naar de catalogus.

**Wat:**
- **Acht productbestanden** hadden een vaste prijsclaim; die zijn herschreven tot "Lage richtprijs voor …" of "Lage adviesprijs volgens de website van Grays":
  - "goedkoopste" in de vier genoemde: Grays PB9i (sterk punt en samenvatting), Grays DB2Xi, Osaka Stick 1 Series Junior en Scoop WDN Junior veld;
  - "Laagste prijs van … in onze catalogus" in vier andere: Grays 4i Dynabow, Scoop Indoor Mid Bow 20, Scoop WDN Junior zaal en Stag Magic Jr.
- **Grays DB2Xi** zegt nu "Een stap tussen de houten zaalsticks en de modellen met meer carbon".
- **Test:** `src/catalog/productClaims.test.ts` scant elk bestand in `src/catalog/products/` op "goedkoopst", "beste prijs", "scherpste prijs" en "laagste (advies)prijs". Met de oude teksten faalt hij op precies deze acht.

**Waarom:**
- CLAUDE.md verbiedt "goedkoopst"-claims.
- Een vaste zin als "laagste prijs in onze catalogus" klopt niet meer zodra de prijzen of de catalogus veranderen. "Laagste prijs" hoort alleen bij de berekende badge en het kaartlabel.

**Bewust niet:** de bronnen en `lastVerifiedAt` zijn ongewijzigd, want alleen de formulering verandert, niet de gegevens.

## 2026-11-09 — Marketingmachine, fase 1: fundament zonder publicatie

**Opdracht eigenaar (2026-11-09):** een grotendeels autonome marketingmachine (PLAN, PULSE, PUSH, PEAK) op de bestaande infrastructuur, met de Social-studio als planner en Metricool via de MCP. Eerst de inventarisatie en een cloudtest, daarna één veilige fase.

**Vastgesteld:**
- **Social-studio** is bereikbaar en betrouwbaar (database met versienummers).
- **Social-planner, Video-publicatie en community-agent** staan sinds begin november uit. Sinds 24 oktober is niets geplaatst; het handmatig inplannen is de flessenhals.
- **Metricool-MCP** werkt lokaal en vanuit de cloud (claude.ai-connector).
- **Een via de API aangemaakte routine** heeft geen databasetool voor de studio; de Social-planner had die wel.

**Wat:**
- **Documentatie** in `docs/marketing/`: README (inventaris, taakverdeling, cloudtest, statussen, meten, GEO-meting, weekrapport, fasen), `merkstem.md` en `pilot-zaalhockey.md`.
- **`src/marketing/`**:
  - het contentschema met statussen en Metricool-ID per kanaal;
  - de UTM-standaard (`utm_medium` blijft `social`; `utm_content` = content-ID);
  - de redactiecontrole (`npm run marketing:check`);
  - de beslisregel voor de overdracht naar Metricool, die nooit dubbel aanmaakt en bij twijfel stopt;
  - de pilot met tien zaalhockey-items, met tests.

**Bewust niet:**
- **Niets naar buiten:** geen schrijfacties in de studio of in Metricool, niets gepubliceerd.
- **Social-planner blijft uit:** hij is niet aangezet of gewijzigd.
- **Geen nieuwe database, geen betaald plan en geen e-mail.**
- **Geen wijziging aan live content.**
- **Proefroutine:** de eenmalige proefroutine (alleen lezen) staat uitgeschakeld in claude.ai.

## 2026-11-09 — Opdracht van de Social-planner in de repo; status uit Metricool

**Wat:**
- **Opdracht in de repo:** de opdracht van de geplande taak Social-planner staat nu in `docs/marketing/social-planner.md`. De routine leest het bestand van `main`, zodat een wijziging via een PR en de review-agent gaat.
- **Inhoudelijk ongewijzigd** ten opzichte van de laatste versie in de routine, plus twee aanvullingen:
  - **Redactiecontrole** op elk voorstel, volgens `docs/marketing/merkstem.md` en `src/marketing/editorCheck.ts`;
  - **STAP 4:** de planner leest de geplande posts in Metricool en zet de kanalen in de studio op "ingepland" of "geplaatst". De eigenaar hoeft dat niet meer zelf te klikken. In Metricool leest hij alleen.
- **Routine:** de Metricool-connector is toegevoegd. De routine draait met de tags `cowork-remote` en `product:cowork-remote`; daarmee is de databasetool van de studio beschikbaar (tweede proefrun, 2026-11-09).

**Bewust niet:**
- **Geen concepten automatisch naar Metricool.** Daarvoor ontbreken nog twee dingen:
  - **beelden op een openbare URL:** Metricool eist een beeld of video voor Instagram, Reels en Shorts, en de studio tekent de slides alleen in de browser;
  - **een goedkeurknop in de studio.**
- Dat wordt een volgende stap.

## 2026-11-09 — Social: goedkeuren is online gaan, via Google Drive en Metricool

**Besluit eigenaar:** "goedkeuren = live". Een klik op Goedkeuren in de Social-studio betekent dat het item op de geplande dag en tijd vanzelf online gaat via Metricool. Intrekken moet kunnen tot het moment van plaatsen. Dit vervangt "alleen concepten naar Metricool" uit de vorige stap.

**Gebouwd:**
- **Social-studio (versie 20):** Goedkeuren maakt in de browser de slides (PNG) of de video's (MP4, H.264) met covers en zet ze in de Drive-map `jouwhockeystick-social`. Die map is gedeeld als "iedereen met de link kan lezen", zodat Metricool de bestanden kan ophalen. De pagina bewaart de links in `metricoolAkkoord.media` en start de Social-planner. Een video maken duurt ongeveer zo lang als de video. Intrekken zet `metricoolAkkoord` op null. Een goedgekeurd item kan niet worden herschreven of verzet; eerst intrekken.
- **Social-planner, STAP 5** ([social-planner.md](marketing/social-planner.md)): per kanaal een Metricool-post met `autoPublish: true` en `draft: false`, eerst controleren of hij al bestaat, en id en uuid terug in `metricoolPosts`. Bij intrekken zet de planner de post op concept (`draft: true`); de MCP kan niets verwijderen. Een onduidelijke eerdere poging geeft "onzeker" en nooit een tweede post.

**Waarom Drive via de pagina:** een cloudrun kan bestanden alleen als tekst in de aanroep meesturen, wat voor echte beelden en video's niet werkt. De pagina stuurt de bestanden zelf met de Drive-koppeling van de eigenaar. De Drive-koppeling binnen Metricool is betaald; een openbare downloadlink werkt ook in het gratis plan (getest met een concept op 2026-11-09).

**Grenzen:** het gratis plan van Metricool staat 20 ingeplande posts per maand toe. Een video die groter is dan 15 MB gaat niet mee. Video's maken lukt alleen in Chrome of Edge op de computer.

## 2026-11-09 — Extra domeinen: 301 naar jouwhockeystick.nl

**Opdracht eigenaar (2026-11-09):** de extra domeinen jouwhockeystick.info, .be, .com, .store en jouwhockeyschoenen.nl sturen bezoekers met een permanente redirect (301) naar `https://jouwhockeystick.nl`. SSL gratis via Netlify; STRATO blijft registrar en DNS-beheerder. Dit vervangt "een doorverwijzing volgt alleen op expliciete opdracht" uit het hockeyschoenen-besluit.

**Wat:**
- **24 domeinregels in `netlify.toml`** (`[[redirects]]`, `status = 301`, `force = true`): per domein met en zonder www, elk voor HTTP en HTTPS, `/*` naar `https://jouwhockeystick.nl/:splat`. Het pad gaat mee; de querystring geeft Netlify bij een 301 zelf door.
- **jouwhockeyschoenen.nl:** de homepage (`/`) gaat naar `/hockeyschoenen`, de live en geïndexeerde schoenensectie. Andere paden gaan, zoals bij de andere domeinen, naar hetzelfde pad op jouwhockeystick.nl. Het domein heeft nooit een eigen site gehad, dus er bestaan geen oude paden om te behouden.
- **Test** `src/seo/domainRedirects.test.ts`: leest de regels uit `netlify.toml` en speelt ze na (alle domeinen, beide hostnamen, HTTP en HTTPS, bestaande pagina's, querystring). Controleert ook dat het primaire domein, www.jouwhockeystick.nl en jouwhockeystick.netlify.app nooit worden doorgestuurd en dat elke bestemming https://jouwhockeystick.nl is (geen lus, geen tweede stap).
- **Livecontrole** `scripts/check-domain-redirects.sh` (curl, geen `-k`): na deployment en certificaatuitgifte per variant de status, de bestemming en het certificaat.

**Waarom netlify.toml en niet `redirects()` in next.config.ts of de proxy:** de redirects van Next.js draait de Next-server, en die wordt bij een cachetreffer op Netlify niet aangeroepen (zie 2026-10-24). Domeinregels in `netlify.toml` draait Netlify zelf, op het CDN. De proxy (`src/proxy.ts`) reageert alleen op paden met `//` en botst hier niet mee.

**Stand DNS op 2026-11-09 (gelezen via dns.google):** alle vijf extra domeinen hebben al een A-record naar 75.2.60.5 (Netlify) en `www` een CNAME naar `jouwhockeystick.netlify.app`; nameservers bij STRATO (`*.rzone.de`). `https://jouwhockeystick.info` gaf een certificaatfout (certificaat voor een ander adres): het domein staat nog niet als alias in Netlify of het certificaat is nog niet uitgegeven. Welke domeinen in Netlify staan, is zonder Netlify-toegang niet te controleren.

**Voorwaarde in Netlify (eigenaar):** elk domein, met www, als domeinalias aan de site toevoegen; pas dan geeft Netlify een Let's Encrypt-certificaat uit en werken de regels. Deploy previews tonen deze regels niet, want die draaien op een netlify.app-adres.

**Bewust niet:** geen wijziging aan DNS, nameservers, e-mailrecords, canonical-tags, sitemap, robots.txt of structured data. Die wijzen al naar jouwhockeystick.nl (`SITE_URL` in `src/lib/site.ts`).

## 2026-11-10 — Black Friday-pagina /black-friday-hockey (jaarlijks)

**Opdracht eigenaar:** een herbruikbare Black Friday-landingspagina voor hockeysticks en hockeyschoenen op een vaste URL, zonder verzonnen kortingen.

**Gebouwd:**
- **Pagina `/black-friday-hockey`**, met server-rendered HTML en een dagelijkse herbouw (`revalidate` 1 dag). De opbouw:
  - een intro die per fase verandert (voor, tijdens en na het weekend van 27 tot en met 30 november);
  - vier keuzeroutes;
  - de acties per winkel;
  - sticks (veld, junior, zaal) en schoenen met een actuele prijs;
  - koopadvies met links naar de kennisartikelen;
  - een FAQ en een blok over hoe de pagina werkt.
- **Structured data:** `CollectionPage`, `ItemList` (links, geen `Product`), `BreadcrumbList` en `FAQPage`, alleen van zichtbare tekst.
- **Configuratie** in `src/content/blackFriday.ts`: de datums van de editie en per winkel het soort actie, de status, de datums, de controledatum, een samenvatting, de voorwaarden, de bron en de link. De logica staat in `src/lib/campaign.ts` (tijdzone Europe/Amsterdam) en is getest.
  - Een actie na haar einddatum, of zonder einddatum na het campagneweekend, staat er nooit als lopend.
  - Een controle ouder dan 14 dagen telt als "nog niet nagekeken", net als bij prijzen.
- **Winkelknoppen** naar actiepagina's via `shopPageTrackingUrl` in `src/lib/retailers.ts`. Die gebruikt dezelfde netwerkformaten en ID's als de productlinks, alleen gecontroleerd op het domein van de winkel. Er is een nieuwe plek `blackfriday` en een nieuw linktype `actie` in `retailer_click`.
- **Meten:**
  - `catalog_block_click` met `page: 'black-friday'` en blokken `routes`, `advies` en `faq`;
  - `retailer_click` met plek `blackfriday`;
  - bezoek via de gewone pageview;
  - de seizoensregel op /sticks, /zaalsticks en /hockeyschoenen als blok `seizoen`.
- **Interne links:** één rustige regel op /sticks, /zaalsticks en /hockeyschoenen, alleen van 10 tot en met 30 november. Verder sitemap en llms.txt.

**Besluiten:**
- **Geen kortingspercentages, ook niet als een winkel ze zelf noemt.** We hebben geen verifieerbare eerdere prijs (CLAUDE.md, Commerce). De pagina noemt het soort actie, de datums die de winkel vermeldt en de voorwaarden, en verwijst voor het bedrag naar de winkel.
- **De sticks zijn een prijsvergelijking, geen kortingslijst.** Alleen met de hand nagekeken sticks met een actuele prijs bij minstens twee winkels, en per groep drie merken via `pickVaried`.
- **Schoenen:** curated modellen met minstens één actuele winkelprijs, één per merk.
- **Alle vijf partnerwinkels** staan erin, ook HockeyCity, die in de opdracht niet werd genoemd. Zo lijkt de pagina niet op een advertentie voor één winkel. De volgorde: eerst lopende acties, daarbinnen op naam; nooit op vergoeding.
- **PassaSports:** de eigenaar las de actiepagina op 2026-11-10 in de browser: Black Friday-aanbiedingen vanaf vrijdag 20 november, zonder einddatum en zonder genoemde producten. Die staat nu als aangekondigd, met knop. Een jaartal staat niet op de pagina; voor 27 november opnieuw nakijken.
- **Plutosport:** de eigenaar las www.plutosport.nl/black-friday op 2026-11-10: Black Friday Early Access met een persoonlijke code na aanmelding voor de nieuwsbrief, tot en met 15 november (nieuwsbriefleden kregen hem op 6 november). Het percentage nemen we niet over. Na 15 november staat de actie vanzelf op afgelopen.
- **Niet nagekeken is geen claim.** PassaSports en Plutosport gaven op 2026-11-10 een 403, Daka een 429. We hebben de blokkade niet omzeild. Daka: de eigenaar keek op 2026-11-10 in de browser; er is nog geen Black Friday-aankondiging. Daka staat op "geen actie gevonden". De eigenaar controleert dagelijks.
- **Wat wel is nagekeken (2026-11-10):**
  - bol.com: de Black Friday-pagina staat online, zonder datums, en hockey wordt niet apart genoemd;
  - HockeyCity: een sale-pagina, geen Black Friday-actie en geen einddatum.
- **Homepage (zelfde PR, op verzoek van de eigenaar):**
  - Van 10 tot en met 30 november staat er een band direct onder de hero (`CampaignBand`). Die vervangt in die periode de zaalseizoen-band, zodat er één band tegelijk staat. De band toont alleen feiten uit dezelfde config: hoeveel partnerwinkels een actie hebben, de bevestigde begin- of einddatums (hooguit twee) en de datum van controle. Als elke controle ouder is dan 14 dagen, noemt de band geen aantallen. Blauw, want oranje blijft van de stickwijzer. Geen percentage en geen aftelklok.
  - Het zoekblok krijgt in dezelfde periode een snelkoppeling "Black Friday". In de bovenbalk op telefoons wijst de link rechts dan naar de actiepagina in plaats van naar /methodiek; de methodiek blijft bereikbaar via de hero en de footer.
  - Meten: `home_block_click` met block `blackfriday` (band) of `zoeken` (snelkoppeling, target /black-friday-hockey), en `campaign_link_click` met source `bovenbalk`.
  - Pagina's die niet dagelijks opnieuw worden gebouwd, kunnen de link in de bovenbalk tot de volgende build houden. Die link leidt dan naar de melding dat de editie is afgelopen.
- **Attributie via actiepagina's** (deeplinks naar een categorie- of actiepagina) controleren we na de eerste klikken in de dashboards van de netwerken.

## 2026-11-10 — Black Friday-kaart op de homepage: voordeel en urgentie voor de bezoeker

**Opdracht eigenaar:** de kaart onder de hero vertelt wat de bezoeker eraan heeft en waarom nu, in plaats van wat wij deden.

**Besluit:**
- **Wat de kaart telt.** De kaart telt alleen Black Friday-acties die lopen of zijn aangekondigd (`kind: 'black-friday'`). Een gewone sale (HockeyCity) en "geen actie" (Daka) tellen niet mee en worden niet genoemd. Het woord "partnerwinkels" staat niet in de kaart.
- **Eigen actienamen.** Elke actie krijgt de naam die de winkel zelf gebruikt (nieuw veld `name`, bijvoorbeeld "Black Friday Early Access"). De voorwaarde staat erbij zoals de winkel die noemt (nieuw veld `audience`, bijvoorbeeld "met een code via de nieuwsbrief"). Ontbreken die in de data, dan blijven ze weg. Een actie die "op alles" geldt heet nu categorie `alles`; bol.com noemt geen productgroep en heeft er dus geen meer.
- **Urgentie, berekend per dag in Europe/Amsterdam (`campaignCard`, `promoTiming`).**
  - Eerst een einddatum binnen 7 dagen: "stopt over X dagen (t/m 15 nov)", "stopt morgen" of "laatste dag".
  - Daarna een start: "begint 20 nov".
  - Een verlopen actie verdwijnt uit de kaart.
  - Het label is "Black Friday · nu al bezig" als er een actie loopt, anders "Black Friday · 27 november".
  - Na Cyber Monday (30 november) is de kaart weg.
  - Is elke controle ouder dan 14 dagen, dan noemt de kaart geen aantallen.
- **Vorm.** Donkere kaart (inkt) met lichte tekst en een witte knop "Bekijk de acties". Daaronder een tekstlink naar de stickwijzer en klein onderaan "Nagekeken op … bij de winkels zelf". De contrasten liggen boven WCAG AA. Op mobiel staan alleen de kop, één urgentieregel en de knop; de extra regels verschijnen vanaf tabletbreedte.
- **/black-friday-hockey** toont per winkel dezelfde naam, voorwaarde en status ("Nu bezig, stopt over 5 dagen (t/m 15 november)", "Begint op 20 november", "Afgelopen").
- **Geen kortingsclaims.** Er staan geen percentages, geen aftelklok en geen "beste".

## 2026-11-10 — Social-machine 2.0, fase 0: renderen in GitHub Actions in plaats van de browser

**Aanleiding:** goedkeuren in de Social-studio werkt niet. Renderen in de browser en opslaan via Google Drive faalt op de browser, de koppeling en de toestemmingen. Sinds 24 oktober is er niets geplaatst. Het plan staat in [bouwplan-2.0.md](marketing/bouwplan-2.0.md).

**Besluiten:**
- **De slide-renderer verhuist naar de repo** (`video/studio/slideart.js`), ongewijzigd uit de studio. De studio, en straks GitHub Actions, gebruiken dezelfde code. Zoals bij `videoart.js` gebruikt de headless render de lettertypes uit `assets/fonts`. Instrument Sans bestaat daar alleen als Regular, dus gewicht 500 en 600 wordt in de headless render nagebootst, net als bij de video's.
- **Opslag in een GitHub Release** (`social-media`) in plaats van Google Drive. De repo is openbaar, dus de url's zijn openbaar, en kosten zijn er niet. De namen liggen vast (`<id>-<n>.png`, `<id>-reel.mp4`, enzovoort), zodat de Publiceerder de url kent zonder de run uit te lezen. Een testrun zet `test-` voor de naam.
- **Idempotent.** De workflow vergelijkt de sha256 met de digest die GitHub per bestand geeft. Bij dezelfde inhoud doet hij niets, bij andere inhoud vervangt hij het bestand. Twee runs leveren nooit een tweede bestand op. `concurrency` zorgt dat er één upload tegelijk draait.
- **Controle met Zod.** Een item komt binnen als base64 via de omgeving, nooit via de shell. Toegestaan zijn een post met 1 tot 10 slides van de bekende soorten, of een video met 1 tot 20 scènes. Een id bevat alleen a-z, 0-9 en -. Is het item groter dan 60.000 tekens, dan weigert de workflow het.
- **Proef al vóór de merge.** Bij een pull request die de renderer raakt, rendert de workflow één testpost (`video/studio/fixtures/test-post.json`). Dat gebeurt alleen voor branches van deze repo, niet voor forks.
- **`render.mjs`:** een Reel heet nu `<id>-reel.mp4` (die viel eerder onder de naam "youtube"), en de Reel-cover komt erbij. De namen van Short en YouTube-video blijven gelijk.
- **Zod staat nu ook in de installatiestap van `video-publiceren.yml`**, omdat de tests in `video/studio` het nodig hebben.

## 2026-11-10 — Social-machine 2.0, fase 1: Publiceerder, tegoedteller, merkplatform en redactiecontrole

**Gebouwd:**
- **[publiceerder.md](marketing/publiceerder.md):** de opdracht van de nieuwe geplande taak Publiceerder (`trig_01WshnXeQ89cRtc5Xks53xge`, elk uur en na een tik).
  - De taak zoekt goedgekeurde items en start `social-render.yml` via `gh api`. Daarna wacht hij tot de url's antwoorden, schrijft `metricoolAkkoord.media` en plant per kanaal in volgens de regels die eerder STAP 5 van de Social-planner waren: bezig, uuid, nooit dubbel, onzeker bij twijfel.
  - Hij verwerkt ook intrekken, zet fouten in `metricoolFout` en schrijft de stand in `state/publiceerder`.
  - `social-planner.md` plant zelf niets meer in en verwijst naar de Publiceerder.
- **`video/studio/social-plan.mjs` en `social-names.mjs`:** maken van een studio-document het render-item en de vaste url's, zonder dependencies. De volledige Zod-controle blijft in de workflow (`social-items.mjs`).
- **Teller voor het Metricool-tegoed** (`src/marketing/metricoolBudget.ts`, `npm run marketing:budget`). Per maand telt elke Metricool-post één keer per uuid, uit getScheduledPosts en de studio. Instagram met Facebook samen is één post. Bij de grens plant de Publiceerder niets meer in, met een duidelijke melding. De grens is `METRICOOL_MONTHLY_LIMIT` (20, het gratis plan).
- **[merkplatform.md](marketing/merkplatform.md):** het merkplatform uit bijlage A. De Social-planner en de content-agent lezen het.
- **Redactiecontrole** (`editorCheck.ts`). Nieuw zijn de regels die een patroon kan vaststellen: geen live pagina (P0, met een lijst live pagina's), verkooppraat, een eerste beeld van meer dan 6 woorden, geen feit met getal of bron, en een te lange vervolgstap (P1). `MANUAL_CHECKS` noemt wat een mens of de planner zelf nagaat: helpt het de lezer, herkenning en belofte. De pilot-items zijn van vóór het merkplatform; sommige moeten op de nieuwe regels worden herschreven voor ze worden goedgekeurd.
- **Studio (versie 23):** Goedkeuren schrijft alleen nog `metricoolAkkoord: {op, v: 2}` en start de Publiceerder. Er wordt niets meer in de browser gerenderd en Google Drive is niet meer nodig. Goedkeuren werkt daardoor op elke telefoon en in elke browser.

**Besluiten:**
- **Alleen goedkeuringen met `v: 2` tellen.** De oude goedkeuringen kwamen van de studio van vóór 10 november; toen betekende goedkeuren "concept in Metricool". Die items staan in de studio als "opnieuw goedkeuren". Zo gaat er niets online zonder een akkoord met de nieuwe betekenis.
- **Een proefitem (`test: true`)** gaat met testbestanden en alleen als concept naar Metricool (`draft: true`, `autoPublish: false`, "PROEF: " voor de tekst). Het verandert de kanalen in de studio niet.
- **In de cloud is npm niet bereikbaar.** Wat de Publiceerder draait, gebruikt daarom alleen Node. `gh api` werkt met de toegang van de sessie, ook zonder `add_repo`.
- **Toestemming vooraf.** Een geplande taak kan geen toestemmingsvraag beantwoorden. De Publiceerder heeft daarom vooraf toestemming voor ArtifactData en voor getScheduledPosts, createScheduledPost en updateScheduledPost van Metricool. Verwijderen kan de Metricool-connector niet.
- **Proefrun (2026-11-10).** De Publiceerder las de studio, maakte het plan voor het proefitem en startte `social-render.yml` via `gh api` (HTTP 204). De workflow maakte de drie beelden. Achter de proxy van de cloudsessie geeft GitHub op HEAD een 401; een kleine GET (`-r 0-0`) werkt, en de opdracht gebruikt nu die.
- **Schrijven in de studio vraagt per run toestemming; besluit eigenaar: optie 2.** Elke cloudrun vraagt bij de eerste schrijfactie in een artifact-database om toestemming. Dat gold ook voor de Social-planner op 9 november, die met de hand werd goedgekeurd. ArtifactData in de toegestane tools helpt niet, en een vaste auto mode-regel omzeilt de toestemmingscontrole. Daarom schrijft de Publiceerder niet meer in de studio. Zijn stand (render, beelden, Metricool-id's, fouten, tegoed) staat in `video/studio/state/publiceerder.json` op de branch `social-state`. Lezen gaat via de contents-API. Schrijven via die API weigert de proxy van een cloudsessie (HTTP 403, gezien in de proefrun), het starten van een workflow mag wel. Daarom stuurt de Publiceerder elke wijziging als patch naar de workflow `social-state.yml`. Die schrijft hem met de GITHUB_TOKEN, één tegelijk (`concurrency`), met een nieuwe poging als er net iemand anders pushte. `social-state.mjs patch --wait` wacht tot de stand de wijziging toont. Een patch vervangt per item het hele record, dus twee runs die verschillende items bijwerken, zitten elkaar niet in de weg. Alleen pushes naar `main` starten CI, en Netlify slaat `video/` over. Een nieuwe fout komt als pushmelding. De studio leest de stand nog niet; in fase 2 toont de studio de status uit Metricool en uit de stand.
- **Bewezen na de merge (2026-11-10, 14:30).** Een run vanaf `main` schreef de stand twee keer via `social-state.yml` en koppelde de bestaande proefpost in Metricool (uuid 3225526408490271173), zonder een tweede te maken en zonder toestemmingsvraag. Het tegoed staat op 1 van 20. De Publiceerder staat aan, elk uur op minuut 7.

## 2026-11-10 — Social-machine 2.0, fase 2: nieuwe Social-studio

**Gebouwd:**
- **`social/studio/index.html`** (versie 25 van de studio), met dezelfde database en collecties. De publiceerinstructie staat in `social/studio/README.md`.
- **Statusregel.** Oranje bij: een goedgekeurd item dat ruim een uur na goedkeuring nog niet in Metricool staat, items om te keuren, of minder dan het ritme van 2 posts en 2 video's volgende week. Steeds met de knop die het oplost. Anders groen.
- **Kaarten.** De komende 14 dagen, met voorbeeld, Goedkeuren (baloranje, de enige oranje knop) en Aanpassen; na goedkeuren Intrekken. Tabs Te keuren (Alles goedkeuren met een tweede tik), Kalender (een lege dag kan iets laten maken) en Cijfers. Knoppen van minstens 44 px, licht en donker thema, geen vakjargon.
- **Vaste series in `slideart.js`.** Maatje, Kromming, Eerste stick, Zaal en Indoor, Wist je dat FIH en Nieuw in de catalogus krijgen een eigen openingsslide, met achtergrond en motief in de bestaande kleuren. Het render-item en de workflow geven de serie door; de planner vult het veld `serie`.

**Besluiten:**
- **Voorbeelden in de pagina zelf getekend.** Een artifact mag alleen eigen bestanden en `data:`-beelden laden, geen beelden van GitHub. De pagina tekent de voorbeelden met dezelfde `slideart.js` en `videoart.js` als `social-render.yml`, dus het beeld is hetzelfde.
- **Status uit Metricool.** Een artifact kan de stand van de Publiceerder op GitHub niet lezen. De studio leest daarom zelf getScheduledPosts via de Metricool-koppeling van de eigenaar (alleen lezen). Een item telt als ingepland als elk kanaal een post heeft met dezelfde datum, hetzelfde netwerk en hetzelfde tekstbegin; dat is dezelfde regel als in de Publiceerder.
- **Niet meer in de studio:** downloads, de oude YouTube-route via een GitHub-label, community, markt en kwartaalplan. De gegevens blijven in de database voor het Weekrapport en de Onderzoeker.

## 2026-11-10 — Social-machine 2.0, fase 3: Onderzoeker, leren en gepaarde tests

**Besluit eigenaar:** voorstellen en lessen via GitHub, niet in de studio. Een geplande taak die in de studio-database schrijft, vraagt per run om toestemming; dat geldt ook voor de Social-planner.
- **Voorstellen.** De Onderzoeker (donderdag) zet tien voorstellen en hooguit drie lessen in een issue met het label `social-voorstellen`, als vinkjes met een verborgen markering. De eigenaar vinkt aan in de GitHub-app. De planner leest vrijdag de vinkjes (`marketing:research vinkjes`) en maakt die voorstellen eerst.
- **Lessen.** Een aangevinkte les maakt de workflow `lessen.yml` (bij een bewerking van zo'n issue door de eigenaar) tot een PR naar `docs/marketing/merkplatform.md`, onder "Lessen uit de resultaten". Er zit geen taalmodel tussen; de tekst is die van het issue. Mergen is goedkeuren.

**Gebouwd:**
- **Pure functies met tests:**
  - de seizoenskalender (`calendar.ts`): zaal en indoor van oktober t/m februari, de start van het veldseizoen, Black Friday, Sinterklaas (NL 5 december 's avonds, BE 6 december 's ochtends), kerst en de Push-blokken;
  - het scoren (`research.ts`): vraag, past nu, pagina, vorm werkte eerder (vanaf 5 posts), en de pagina zes weken zonder post;
  - het leren (`learning.ts`): na 7 dagen, een index tegenover de mediaan van 8 weken per kanaal, en een les vanaf 5 posts per variant en 20% verschil;
  - de gepaarde tests (`abtest.ts`): zelfde onderwerp, weekdag en tijd, 7 tot 14 dagen uit elkaar, één ding anders, één vraag tegelijk, eerst het hooktype.
- **Resultaten** worden bewaard in de stand op `social-state`, omdat het gratis plan van Metricool maar 30 dagen statistieken houdt. `social-state.mjs` kent daarvoor `resultaten` en `onderzoek`.
- **Social-planner:**
  - fase per week (pulse of push; peak alleen als de eigenaar het vastlegt) en één vervolgstap per Push-week;
  - de aangevinkte voorstellen gaan eerst;
  - een testvoorstel wordt twee items met `abtest: {vraag, paar, rol}`;
  - het ritme van 2 posts (dinsdag en donderdag) en 2 video's (woensdag en vrijdag) per week, zoals de eigenaar op 10 november besloot.
- **Routine Onderzoeker** (`trig_015NRQE52JXPQdFLV4WutNVE`, donderdag 08:30): alleen de Metricool- en vidIQ-koppeling. Hij staat uit tot de proefrun na de merge.
- **Studio versie 26:** "Test A" of "Test B" op de kaart.

**Let op:** met 2 posts en 2 video's per week, en video's op drie kanalen, komen er ongeveer 8 Metricool-posts per week. Dat is meer dan de 20 per maand van het gratis plan. De teller stopt bij 20, met een melding. Upgraden doet de eigenaar vlak voor de livegang.

## 2026-11-10 — Social-machine 2.0, fase 4: motor met site-configuratie, Vlaanderen en Weekrapport

**Gebouwd:**
- **Configuratie per site** in `marketing/sites/jouwhockeystick.json`, met het Zod-schema in `src/marketing/siteConfigSchema.ts`. `marketing/sites/standaard.txt` (of `MARKETING_SITE`) kiest de site.
  - De loader in `siteConfig.ts` gebruikt geen Zod, omdat de scripts ook in een cloudsessie draaien, waar npm niet bereikbaar is. De tests en CI controleren elke configuratie met het schema.
- **Site-neutrale motor.** Kalender, scoren, leren, testen, tegoed, het voorstellen-issue, de KPI's en de redactiecontrole lezen alles over de site uit de configuratie. De verboden claims staan nu daar, niet meer in `editorCheck.ts`.
  - `motor.test.ts` faalt als een van die bestanden stick, zaal, bow of hockey bevat.
- **Woordenlijst BE:** zaal wordt indoor, contributie lidgeld, JO en MO worden U8 tot en met U19, en Sinterklaas valt op 6 december 's ochtends.
  - `localize` vervangt hele woorden, de langste eerst, en houdt de hoofdletter. `foreignWords` vindt NL-woorden in een Vlaamse tekst.
  - BE staat op `actief: false` tot de eigenaar bevestigt dat bol.com/be vergoedt.
- **KPI's** (`src/marketing/kpi.ts`) en het Weekrapport ([weekrapport.md](marketing/weekrapport.md)):
  - de noordster: stickwijzer-starts uit social;
  - de trechter: bereik, bewaard en gedeeld per 1.000 bereik, sitebezoek via social, winkelkliks, en bestellingen als aantal;
  - leren: kijkers die blijven per hooktype;
  - gezondheid: gepland tegenover ritme, tegoed, fouten en tijd tot goedkeuring.
  - NL en BE apart, vergeleken met het gemiddelde van 4 weken, zonder doelen vooraf.
- **Conversie-rapport:** een nieuwe sectie "Stickwijzer-starts uit social", met `quiz_start` per bron uit de UTM van het bezoek (`session.$entry_utm_medium = 'social'`). Kan PostHog dat niet beantwoorden, dan zegt het rapport dat en loopt de rest door.

**Besluiten:**
- **Het Weekrapport is een GitHub-issue** met het label `marketing`, om dezelfde reden als de voorstellen: een geplande taak die in een claude.ai-pagina schrijft, vraagt per run om toestemming. De cijfers van elke week staan onderaan het issue als verborgen JSON. Het Weekrapport leest daarmee de vorige 4 weken, en het dashboard (Dashboard-type, gemaakt in een claude.ai-sessie) leest dezelfde issues.
- **Onderzoeker:** vooraf toegestaan zijn alleen de leestools van Metricool (getAnalyticsAvailableMetrics, getAnalyticsDataByMetrics, getScheduledPosts) en van vidIQ (keyword_research). vidIQ kan tegoed bij vidIQ kosten; dat houdt de eigenaar in de gaten.

## 2026-11-10 — TikTok-posts krijgen een titel

2026-11-10: TikTok-posts krijgen een titel (tiktok.titel, anders de Short-titel), omdat Metricool die verplicht stelt.

- **Publiceerder** (`publiceerder.md`, STAP 3d): `tiktokData.title` is `tiktok.titel`, of anders `short.titel` zonder " #shorts". Hooguit 90 tekens, afgebroken op een heel woord, en bij een proef met "PROEF: " ervoor. Zonder titel maakt hij geen TikTok-post en zet hij een fout.
- **Social-planner** (`social-planner.md`): het tiktok-object krijgt `titel`, de hook in één korte zin van hooguit 90 tekens. Ook bij `video_herschrijven`.
- **Geen codewijziging nodig:** `video/studio/social-names.mjs` geeft het hele tiktok-object door (`VIDEO_FIELDS`), en de studio toont geen TikTok-velden.
- **Aanleiding:** TikTok voor `videos/20261106-zaal-is-geen-veld` (11 november, 19:30) stond niet in Metricool. Die video heeft een Short-titel, dus de eerste run van de Publiceerder na de merge plant TikTok vanzelf in.

## 2026-11-10 — Bing-rapport

- **Wat:** een wekelijks rapport uit de Bing Webmaster API (`bing-webmaster.yml`, maandag 05:47 UTC, en met de hand). Eén issue per ISO-week, "Bing-rapport <week>" met label `bing`; een tweede run in dezelfde week werkt het bij. Alleen lezen; de sleutel komt uit het secret `BING_WEBMASTER_API_KEY` en komt in geen melding terecht.
- **Weken:** kliks en vertoningen per dag (GetRankAndTrafficStats) over maandag tot en met zondag. Zoekvragen, pagina's en de positie komen per Bing-week (GetQueryStats, GetPageStats), en Bing telt die week anders; het issue noemt de einddatum.
- **Groeien:** minstens 3 vertoningen en 50% meer dan de Bing-week ervoor; nieuw is zonder vertoningen de week ervoor. Ontbrekende data heet "ontbreekt", nooit nul.
- **Citaties in Copilot:** het AI Performance-rapport is niet via de API te lezen. De methodenlijst van de API (IWebmasterApi, Microsoft Learn) heeft er geen methode voor. Dat staat in het issue, met de bron; geen verzonnen endpoint.
- **Gebruik:** de Onderzoeker telt een groeiende Bing-zoekvraag als "er is vraag"; het Weekrapport noemt Bing als context. `kpi.ts` blijft ongewijzigd.

## 2026-11-11 — Onze keuze in plaats van Beste match

- **Reden:** "Beste match" botst met onze regel geen beste-stick-claims, en "persoonlijk advies" wekte de schijn van een mens die meekijkt. De stickwijzer is een regelgebaseerde keuzehulp.
- **Besluiten:** de rol `best_match` heet in de tekst "Onze keuze" (`ROLE_LABELS`, de rollenlijst in `methodiek.ts`, het voorbeeld op de homepage). Boven die kaart staat één zin: "Op basis van jouw antwoorden zouden wij kiezen voor deze stick." (`roleLead` in `resultCopy.ts`). Alleen een stick met minstens 70 punten krijgt het label; `closest_option` blijft "Dichtstbijzijnde optie". "Persoonlijk advies" is nog alleen voor menselijk contact via /interesse. /over-ons, drie artikelkoppen of zinnen en `METHODIEK.updatedAt` zijn aangepast.
- **Bewust niet aangepast:** de rol-sleutels (`best_match` blijft in de code en in analytics), adviesregels, scoring, `RULE_SET_VERSION`, `ADVICE_VERSION`, /zaalsticks en `zaal.ts`, `BRAND_PAYOFF` ("Eerlijk stickadvies op maat"), en de knop "Vraag persoonlijk advies".
- **Keuze snel of uitgebreid:** de beschrijving van "Uitgebreid advies" in `quick.ts` is "Met speelwensen, techniek en stickgevoel: meer vragen, meer kenmerken in het advies." Meer vragen betekent meer kenmerken in de weging, niet bewezen een nauwkeuriger uitkomst. De labels en `resultNote` zijn ongewijzigd. De kop "Advies nog preciezer maken?" in `QuizForm.tsx` is "Wil je nog meer meegeven?" (constante `EXTRA_QUESTIONS_HEADING` in `quick.ts`). Een test houdt "preciezer" en "nauwkeuriger" uit de stickwijzer-teksten.
- **Open:** het label "Beste start" op de route START en de woorden "beste match" in lopende tekst staan nog; zie de PR.

## 2026-11-11 — De Jouwhockeystick-methode

- **Besluit eigenaar:** onze werkwijze krijgt een naam: "Jouwhockeystick-methode" (hoofdletter J, koppelteken), met als bijschrift "speler, stick, maat". Zonder ™ tot een merkencheck bij het BOIP.
- **Aanleiding:** de AI-nulmeting van 2026-11-11 (12 vragen, 4 AI-zoekmachines). AI kent jouwhockeystick.nl als tool en beschrijft /methodiek juist, maar gebruikt de kennispagina's nog nauwelijks als bron. Een naam met een vaste volgorde geeft die pagina's een gemeenschappelijk anker.
- **Wat:** `src/content/methode.ts` (`METHODE`, één bron voor de kernzin en de kortere versies), /methodiek (H1, kader met kernzin en versieregel, "In 1 minuut", drie onderdelen met de herkomst van de regels, "Wat de methode niet doet", JSON-LD met WebPage, DefinedTerm en HowTo), de band `MethodBand` op de homepage, één zin en één FAQ-vraag op /stickwijzer, de regel in llms.txt en de IndexNow-koppeling. De bestaande tekst blijft onder de H2 "Hoe komt ons stickadvies tot stand?", dus die vraag blijft beantwoord.
- **Eerlijkheid:** de methode is een redactionele werkwijze, niet wetenschappelijk getoetst en niet extern beoordeeld, zonder eigen metingen. Dat staat op de pagina. De nieuwe tekst bevat geen "bewezen", "gecertificeerd", "objectief", "onafhankelijk", "beste" of een aangekondigde beoordeling. `methodiek.test.ts` bewaakt dat, en bewaakt dat de tekst bij de engine blijft passen: zes gewichten in `ROUTE_WEIGHTS`, positie alleen een verfijning, de maat als laatste, en vergoedingen die niet meetellen. Wijzigt de engine, dan faalt de test en moet de tekst opnieuw worden gelezen.
- **Bewust niet:** ™; "protocol" en "score" als naam (ze suggereren een getest proces of een ranglijst); "drie stappen" (de site kent al drie routes en drie homepage-stappen, dus "een volgorde"); /zaalsticks en andere beschermde pagina's; adviesregels, `RULE_SET_VERSION` en `ADVICE_VERSION`. De veld-pillar, een zin per kennisartikel, /over-ons en de Person-markup horen bij een volgende PR.
- **Afwijking van het plan:** de constante staat in een eigen bestand (`methode.ts`, zonder imports) en niet in `methodiek.ts`, zodat de tekst gewone content blijft en los te testen is. `methodiek.ts` levert alleen de versieregel.
- **Herhaling:** de naam komt hooguit drie keer per pagina voor buiten /methodiek, niet in koppen van kennisartikelen, altijd als "Jouwhockeystick-methode".
- **Open:** merkencheck bij het BOIP (eigenaar). Na de merge /methodiek laten indexeren in Search Console. De nulmeting na 2, 4 en 8 weken herhalen met dezelfde vragen, in een schone tijdelijke chat.

## 2026-11-11 — "Onafhankelijk" en "objectief" van de site gehaald als claim

**Aanleiding:** de AI-nulmeting van 11-11-2026: alle vier de platforms herhaalden "onafhankelijk" over de site. De site verdient aan partnerlinks, dus het woord is niet te onderbouwen en kan als misleidend worden gelezen. Dit draait de keuze van 2026-10-19 terug (eigenaar akkoord).

**Wat:** vervangen door wat wel controleerbaar is: de winkelvergoeding telt niet mee in het advies.
- Standaard-metabeschrijving (`src/lib/site.ts`, 154 tekens): "Advies voor een hockeystick die past bij lengte, ervaring, speelwensen en budget. Winkelvergoedingen tellen niet mee. Per stick zie je redenen en bronnen." Let op de klikratio in Search Console op pagina's met de standaardbeschrijving.
- Homepage: vertrouwensregel "Winkelvergoedingen tellen niet mee" en kop "Advies waarin winkelvergoedingen niet meetellen, met alles om het te controleren".
- Header (telefoon): "Stickvergelijker met bronvermelding".
- FAQ: "Telt de winkelvergoeding mee in het advies?" (antwoord ongewijzigd).
- Clubteksten (`clubs.ts`, `docs/club-outreach.md`): "onafhankelijk" geschrapt; de eigenaar verstuurt clubmails zelf.

**Bewust gelaten:** "Onafhankelijke bron" als bronlabel (FIH, scripties) in `sources/` en op /zaalsticks (beschermd); "onafhankelijk bevestigd via hockey.nl" in `brands.ts`; de twee bronzinnen in `methodiek.ts`; de regex tegen "objectief beter" in `validation.ts`.

**Test:** `src/content/claims.test.ts` bewaakt dat de zes bestanden het woord niet terugkrijgen.

## 2026-11-11 — Carbonartikel herschreven op dezelfde URL (issue #216)

**Wat:** `/kennis/meer-carbon-hockeystick-beter` herschreven tot "Hoeveel carbon heeft je hockeystick nodig?". Zelfde URL, geen redirect. De vuistregel uit de adviesengine (`SOFT_MAX_CARBON`, `DIRECT_MIN_CARBON`, `HIGH_CARBON`) vervangt "geen vaste percentages per niveau". Nieuw zijn een sectie voor ouders, een testrondje en een FAQ. De catalogustabel en de notitie "Wij testen sticks niet zelf" bleven. "Is meer carbon altijd beter?" staat als H2.

**Waarom:** pillar-plan en SEO/GEO-diagnose van 10 november: de hoofdvraag van de zoeker is het percentage.

**Ook:** de FAQ op `/sticks` geeft nu de getallen (uit dezelfde constanten); linkteksten naar het artikel aangepast in `veld.ts`, `landingFaqs.ts`, `FamilyTable` en Black Friday.

**Bewust niet:** `/zaalsticks`, de adviesregels zelf, prijzen of productnamen in vaste tekst, eigen testclaims.

## 2026-11-11 — Meetinfrastructuur: eigen verkeer, rol en plek bij winkelkliks

- **Aanleiding:** de Buyer Intelligence-analyses hebben schone en vergelijkbare data nodig. Eigen bezoeken tellen mee, en een klik naar een winkel zegt niet welke adviesstick het was.
- **Eigen verkeer:** `?intern=aan` op een eigen apparaat zet één sleutel (`jhs-intern`) in de lokale opslag; die browser stuurt dan geen PostHog- en funnel-events meer (`src/lib/analytics/internal.ts`). `?intern=uit` zet het terug. Gewone bezoekers merken niets. De privacyverklaring is niet aangepast; de gevolgen en een voorstel voor een zin staan in `docs/analytics.md`.
- **Winkelkliks uit de stickwijzer:** `retailer_click` krijgt binnen een advies `adviceRole` (de rol-sleutel van het systeem), `adviceRank`, `adviceRoute`, `budgetBand` en `replacementReason`. `quiz_complete` krijgt dezelfde route, budgetband en reden. Alles optioneel, dus bestaande rapporten blijven werken; `position` blijft de plek van de winkel.
- **Rapport:** het conversie-rapport toont "Per plek in het stickadvies" zodra klikken een rol hebben.
- **Bewust niet:** lengte, leeftijd of vrije tekst in events; wijzigingen aan partnerlinks of sub-ID's; het verkooprapport (voorstel in `docs/analytics.md`: Plutosport en Daka toevoegen, en pas later de rol in de tracking-link); wijzigingen aan de privacyverklaring.

## 2026-11-11 — Zaalsprint: /zaalsticks krijgt een vergelijkingstabel, meer FAQ en een link naar de stickwijzer

- **Aanleiding:** Search Console (2026-10-10 t/m 2026-11-06) toont zaalzoekwoorden op positie 10 tot 14 zonder klik (zaalhockeystick 106 vertoningen, zaalsticks, zaalstick hockey), en de zaalkeuze heeft in de week van 2 tot 8 november 2 kliks en 1 verkoop bij PassaHockey. De aantallen zijn klein: richting, geen conclusie.
- **Wat:**
  - **Tabel "Zaalsticks naast elkaar"** (`IndoorCompareTable`): de met de hand nagekeken zaalsticks met lengtes, carbon, bow-profiel en richtprijs, server-rendered, van laag naar hoog. Een ontbrekend gegeven staat als "niet vermeld". De titel belooft "vergeleken"; die vergelijking stond er nog niet in tabelvorm.
  - **FAQ:** twee vragen erbij ("Welke zaalhockeystick past bij een kind of beginner?" en "Hoeveel carbon heeft een zaalstick nodig?"), met de FAQPage-markup uit dezelfde bron.
  - **Stickwijzer:** de noot onder de keuzehulp verwijst naar de stickwijzer voor wie ook veldhockey speelt, gemeten als `catalog_block_click` (page `zaalsticks`, block `stickwijzer`). De noot zegt nog steeds dat de stickwijzer geen zaalsticks adviseert.
  - **Meta-beschrijving:** noemt kind of volwassene en "vergelijk"; 158 tekens. `updatedAt` 2026-11-11.
- **Bewust niet:** de SEO-titel, de H1, de intro en de ankers (de pagina staat net onder pagina 1; een test bewaakt ze), de visuele opmaak, de adviesregels en de artikelen. Het zoekwoord "verschil veldhockey zaalhockey stick" rankt op het budgetartikel (positie 12) en niet op de pagina die erover gaat; dat laten we voor nu zo, want de artikelen zijn al aan elkaar gelinkt.

## 2026-11-11 — Maatsprint: van de lengtetabel naar de sticks in jouw maat

- **Aanleiding:** de lengtetabel (`/kennis/hockeystick-lengte-tabel`) is de plek waar de maatvraag wordt beantwoord, maar wie zijn maat kent, had geen directe weg naar sticks in die maat; alleen naar de stickwijzer. Op `/sticks` bestaat al een lengtefilter (`?lengte=`).
- **Wat:**
  - **Lengtetabel-artikel:** in "Liever sticks in jouw maat zien?" staat nu een link naar alle veldsticks (filter op lengte) en naar 36,5 inch, de meest gekozen maat voor volwassenen. De link naar de stickwijzer blijft.
  - **Kinderen en beginners:** de kop "De juiste lengte voor je kind" is "Welke maat hockeystick heeft je kind nodig?" (zoekwoord "hockeystick junior maat", positie 41,9) en de sectie linkt naar de filters. `updatedAt` 2026-11-11.
  - **Test:** de titel, intro, tabel en alle koppen van het lengtetabel-artikel zijn vastgezet, evenals de nieuwe links.
- **Bewust niet:** de titel, intro, tabel en koppen van het lengtetabel-artikel (rankingsignalen); een leeftijdstabel (ouders zoeken op leeftijd, maar er is geen betrouwbare bron voor de gemiddelde lengte per leeftijd in de repo; de TNO-groeidiagrammen staan alleen als pdf en een tabel per leeftijd is niet gevonden, dus geen getallen verzonnen); FAQ-markup op artikelen (artikelen kennen die nog niet, en de winst is klein); wijzigingen aan de adviesregels.

## 2026-11-11 — Beginnerssprint: welke merken, en de snelle route voor ouders

- **Aanleiding:** Search Console (2026-10-10 t/m 2026-11-06) toont "hockey strick beginnen kind welke merken" op positie 5,2 met 45 vertoningen en 0 kliks, en het artikel over kinderen en beginners noemde nergens welke merken sticks voor beginners hebben. De snelle route (`/stickwijzer?snel`: leeftijd, lengte, ervaring en budget) bestond alleen als link op de homepage; de artikelen voor ouders linkten naar de keuze tussen snel en uitgebreid.
- **Wat:**
  - **Kinderen en beginners:** een sectie "Welke merken hebben sticks voor beginners?", gebouwd uit de catalogus (nu 13 merken), zonder rangorde en met een pointer naar `/merken`; een richtprijs voor beginnerssticks voor volwassenen; links naar het snelle advies in de maatsectie en onderaan, naast de gewone stickwijzer-link; meta-beschrijving met "merken".
  - **Kinderzaalartikel en kinderschoenenartikel:** een link naar het snelle advies. In het kinderzaalartikel is "persoonlijk advies" voor de stickwijzer vervangen ("Snel een selectie of een advies voor het veld"), zoals besloten voor de uitslag (2026-11-11, "Onze keuze").
  - **Fouten-blog:** een link naar het artikel voor kinderen en beginners bij "een kinderstick op de groei".
  - `updatedAt` 2026-11-11 in de vier artikelen en de blog. Tests in `src/content/beginners.test.ts`.
- **Bewust niet:** de titel, intro en bestaande koppen van het artikel (de pagina staat op positie 5,2); een merkenrangorde of "beste merk" (geen beste-claims); FAQ-markup op artikelen; een leeftijdstabel (geen bron, zie maatsprint); wijzigingen aan de stickwijzer zelf.

## 2026-11-11 — Leeftijdsindicatie in de lengtetabel (alleen als indicatie, lengte blijft leidend)

- **Besluit eigenaar:** een leeftijdsindicatie is toegestaan als er brondata is. De lengtetabel van 2026-10-29 zonder leeftijdstabel gold omdat die bron er toen niet was; de bewaking in `lengthTable.test.ts` laat nu alleen de nieuwe, gebronde sectie toe.
- **Bron:** JGZ-richtlijn Lengtegroei, Bijlage 1, tabel 3 (gemiddelde lengte en SD van Nederlandse meisjes en jongens per leeftijd), op basis van Schönbeck e.a. 2013 (Vijfde landelijke groeistudie, metingen 2008 en 2009). Gemiddelden, geen mediaan. De TNO-groeidiagrammen op tno.nl zijn lege diagrammen zonder cijfers en zijn niet gebruikt. Een KNHB-richtlijn is niet gevonden; de merkrichtlijnen (Grays, Osaka, Princess) werken alleen met lichaamslengte.
- **Controle van de cijfers:** alle 44 waarden (gemiddelde en SD voor 11 leeftijden en 2 geslachten) zijn op coördinaten uit de pdf gelezen en vergeleken met `childHeight.ts`: 0 afwijkingen. De leeftijd 6,0 (jongens) en de eindlengtes (183,8 en 170,7 cm) komen ook voor in de rekenvoorbeelden en tabel 2 van hetzelfde document.
- **Wat:**
  - `src/content/childHeight.ts`: de brondata (leeftijd 5 tot en met 15), de bronvermelding en de berekening. De maat komt uit `LENGTH_GUIDE`, dus er is geen tweede maattabel: bij de gemiddelde lengte, en een bandbreedte van de kortste maat bij gemiddelde min 1 SD tot de langste maat bij gemiddelde plus 1 SD (ongeveer twee op de drie kinderen). Lengtes worden naar hele cm afgerond voor de band.
  - Lengtetabel-artikel: sectie "En op leeftijd? Een indicatie" (anker `#leeftijd`) na "Koop een kinderstick niet op de groei" en voor "Volwassenen", met een waarschuwingskader, de tabel ("Op de verjaardag van": de cijfers gelden op de verjaardag zelf) en twee bronnen in de bronnenlijst. Titel, intro, hoofdtabel en bestaande koppen zijn ongewijzigd.
  - Artikelschema: een optioneel `id` per sectie en een blok `callout` (alleen toevoegingen).
  - Links naar `#leeftijd`: artikel voor kinderen en beginners, kinderzaalartikel en de stickwijzer-FAQ ("kind van 12").
- **Bewust niet:** interpoleren tussen leeftijden, medianen, leeftijden onder 5 of boven 15, cijfers voor kinderen van een andere herkomst (de tekst verwijst naar de richtlijn), en wijzigingen aan de adviesregels of de stickwijzer.

## 2026-11-11 — Verkooprapport: Plutosport (Awin) en Daka (Daisycon)

- **Aanleiding:** het verkooprapport toonde bol.com, PassaHockey en HockeyCity, maar niet Plutosport en Daka, terwijl beide een knop hebben. Zonder die twee is niet te zien welke content, route of winkel omzet oplevert.
- **Wat:**
  - **Plutosport:** de verkopen per `clickref` uit de Awin-transacties (`GET /publishers/{id}/transactions/`, zonder afgewezen en verwijderde) en de kliks in totaal uit het Awin-rapport per adverteerder (regio NL). Awin geeft geen kliks per `clickref`, dus de kolom per plek is een streepje.
  - **Daka:** kliks en verkopen per sub-ID (`ws`) uit `GET /publishers/{id}/statistics/subid` van Daisycon, gefilterd op programma 7290 en media 441384. Verkopen zijn open plus goedgekeurde transacties.
  - **Zelfde conventies:** alleen aantallen (nooit bedragen), elke bron valt apart uit met de reden, geen pakketten (de workflow draait zonder `npm ci`), geheimen alleen uit GitHub-secrets en nooit in een melding.
  - **Nieuwe secrets:** `AWIN_API_TOKEN`, `DAISYCON_CLIENT_ID`, `DAISYCON_REFRESH_TOKEN` en optioneel `DAISYCON_CLIENT_SECRET`. De stappen om ze te maken staan in `docs/analytics.md`.
- **Gevonden:** de workflow leest `BOL_AFFILIATE_CLIENT_ID` en `BOL_AFFILIATE_CLIENT_SECRET`, maar de repo heeft die secrets niet (wel `BOL_CLIENT_ID`, `BOL_CLIENT_SECRET` en `BOL_CLIENT_ID_RAPPORT`). Daarom stond bol.com in het rapport van 9 november als "sleutels ontbreken". Niet aangepast: welke sleutel bij het Partnerprogramma hoort, bepaalt de eigenaar.
- **Onzeker tot de eerste run met echte sleutels:** de Awin-documentatie beschrijft het antwoord van de transacties niet (de code leest `clickRefs.clickRef` en `clickRef`), en de Daisycon-documentatie zegt niets leesbaars over het vervallen van een refresh-token (OAuth 2.1 met PKCE). Het rapport meldt een nieuw refresh-token.
- **Bewust niet:** bedragen, Jumbo Sports, wijzigingen aan partnerlinks of sub-ID's, en een koppeling van klikken aan personen. Het voorstel voor analyse van content, routes, winkels en stickadviezen staat in `docs/analytics.md` ("Van klik naar omzet").

## 2026-11-11 — Verkooprapport na de eerste run: klikken en Daisycon

- **Eerste run (week 4 t/m 10 november):** bol.com (11 kliks, 1 bestelling), PassaHockey (127 kliks, 2 verkopen) en HockeyCity werken. De Awin-token werkt; Plutosport had geen rij in het rapport per adverteerder, waarschijnlijk omdat er geen klik was.
- **Klikken van de netwerken zijn opgeblazen** tegenover PostHog (PassaHockey 127 tegen 5, bol.com 11 tegen 1, in vergelijkbare weken), waarschijnlijk door bots en crawlers. Besluit: verkopen komen uit de netwerken, de conversie rekenen we met de kliks van PostHog.
- **Daisycon:** de API heeft een refresh-token dat maar één keer bruikbaar is. De code die in PR #224 staat (een vast refresh-token in een secret) werkt daardoor niet voor een wekelijkse workflow. Voorstel: de export-URL met een vast token (verkopen per sub-ID, geen kliks) en de kliks uit PostHog. De code wordt omgezet zodra de eigenaar het export-token en de veldnamen heeft aangeleverd. Het hoofdstuk "Daisycon (Daka)" in `docs/analytics.md` legt het vast.

## 2026-11-12 — Daka in het verkooprapport via de Daisycon-export

- **Besluit:** het verkooprapport leest Daka uit de transactie-export van Daisycon (een URL met een vast export-token, secret `DAISYCON_EXPORT_URL`) in plaats van uit de OAuth-API, omdat een Daisycon-refresh-token maar één keer bruikbaar is en een workflow geen nieuw secret kan opslaan. De OAuth-secrets (`DAISYCON_CLIENT_ID`, `DAISYCON_REFRESH_TOKEN`, `DAISYCON_CLIENT_SECRET`) zijn niet meer nodig en nooit aangemaakt.
- **Wat het rapport toont:** verkopen per sub-ID (de plek), zonder afgewezen transacties, voor programma 7290. Kliks staan niet in de export; in het rapport staat "kliks onbekend (de export geeft geen kliks, zie PostHog)".
- **Onzeker:** het formaat van de export is niet gedocumenteerd. De export was bij het aanmaken een lege lijst (`[]`, nog geen transacties). De code leest de twee vormen van de Daisycon-API; de eerste verkoop laat zien of dat klopt.
- **Beveiliging:** de URL bevat een token en een gebruikersnaam; hij staat alleen in het GitHub-secret en komt niet in code, logs of het issue. Foutmeldingen noemen alleen de HTTP-status.

## 2026-11-12 — Geen Product-markup zonder actuele prijs

- **Aanleiding:** Search Console (product snippets, export van 11 november) toonde 9 ongeldige items op 8 november en 4 op 10 november, met als kritieke fout dat `offers`, `review` of `aggregateRating` ontbreekt. Een audit vond de oorzaak: pagina's zonder actuele winkelprijs (maximaal 14 dagen oud) kregen een Product zonder `offers`, en we hebben geen beoordelingen. Op 8, 10 en 11 november waren dat 8, 9 en 7 van de ongeveer 100 handmatig geverifieerde sticks, vooral zaal- en juniorsticks; bij de schoenen geen.
- **Besluit eigenaar (optie A):** een pagina zonder actuele prijs krijgt geen Product-blok. Google vraagt voor product snippets `name` en minstens één van `offers`, `review` of `aggregateRating`; zonder prijs en zonder echte beoordelingen is er niets dat een rich result kan geven, en het blok telt dan alleen als ongeldig item.
- **Wat:** `ProductDetail.tsx` (sticks, ook `/aanbod`) en `hockeyschoenen/[slug]/page.tsx` laten het blok weg als er geen actuele prijs is. De regel voor een prijs is gelijk gebleven (zichtbaar en hooguit 14 dagen oud, `Offer` bij één en `AggregateOffer` bij meerdere prijzen). Tests in `src/catalog/productJsonLd.test.ts`: voor elke stick en elke geverifieerde schoen staat het blok er precies dan als er een actuele prijs is, nooit met review of rating, en na het verlopen van alle prijzen staat het nergens.
- **Gevolg:** de pagina's zelf, hun metadata en andere structured data (kruimelpad, Article, FAQ) blijven gelijk. Zodra een prijs terugkomt (de wekelijkse sync), komt het blok terug.
- **Bewust niet:** de adviesprijs of een oude winkelprijs als `price` gebruiken (geen aanbieding van een verkoper en niet actueel), reviews of ratings verzinnen, de waarschuwing over ontbrekende `review` en `aggregateRating` oplossen (aanbevolen, niet vereist), en het feedbeleid (noindex, `/aanbod/` in robots.txt).
- **Effect:** verwacht dat het aantal ongeldige items in Search Console daalt naarmate Google de pagina's opnieuw bezoekt; dat duurt dagen tot weken. Geldigheid, geschiktheid voor rich results en indexering zijn drie aparte dingen: dit raakt alleen de eerste twee, niet de indexering of de positie.

## 2026-11-12 — Opmaak in lijn: één tekststijl en één paginabreedte

- **Aanleiding (eigenaar):** de homepage zag er rommelig uit met vier of vijf verschillende letterstijlen, en op veel pagina's kon de tekst veel breder. Alleen opmaak; geen tekst of inhoud gewijzigd.
- **Hero op de homepage:** de pay-off gebruikt de gedeelde `eyebrow`; de tweede alinea heeft hetzelfde grijs en dezelfde regelafstand als de eerste; "Of kies snel advies" heeft de grootte van de knoptekst; het bijschrift onder de foto heeft de stijl van de vinkjesregel; "Zo werkt ons advies" staat op een eigen regel met een icoon in dezelfde kolom als de vinkjes.
- **Inleidingen:** de nieuwe utility `lead` (`globals.css`) op alle paginakoppen, de homepage-secties, artikelen, de stickwijzer en de schoenenwijzer: één grootte, regelafstand en grijs.
- **Breedte:** alle hoofdpagina's met een `PageHeader` staan op `max-w-5xl` (merken, methodiek en Over ons waren `max-w-3xl`, vergelijken en de kennisbank `max-w-4xl`). Ongeveer 30 tekstblokken en tekstsecties zonder eigen `max-w-*`, zodat alles één rechterrand heeft. Kaders, bannerblokken met een knop en koppen bleven zoals ze waren; artikelen, blogs en de stickwijzer houden hun leeskolom.
- **Feitenregels** (zaalsticks, Black Friday): normaal gewicht, het grijs van de lopende tekst en vinkjes van 14 px, zoals op de homepage.
- **Afweging:** op een groot scherm worden regels rond 110 tekens, langer dan de gebruikelijke 70; keuze eigenaar. `docs/designsysteem.md` is bijgewerkt.

## 2026-11-12 — Dagcijfers en dagbericht (fase 1)

- **Wat:** dagelijkse cijfers uit PostHog, Search Console en Bing (`scripts/daily-metrics.ts`, workflow `dagcijfers.yml`, 04:31 UTC) als JSON op de branch `social-state`, en een geplande claude.ai-taak die er een kort dagbericht bij schrijft in het tabblad "Vandaag" van Agent-orkest. Zie `docs/marketing/dagbericht.md`.
- **Waarom:** de wekelijkse rapporten blijven; de eigenaar wil dagelijks zien wat er gebeurt, met duiding in tekst.
- **Afwegingen:** geen nieuwe secrets of database; alleen aantallen, geen bedragen. Uitschieters pas vanaf 10 en 50 procent tegen het 7-daags gemiddelde, met minstens 5 dagen geschiedenis, zodat kleine aantallen geen meldingen geven. De Search Console-login en de PostHog-query staan nu in `src/seo/googleAuth.ts` en `src/analytics-report/hogql.ts`, gedeeld met de weekrapporten.
- **Later (fase 2):** in het tabblad met het virtuele marketingteam over de cijfers praten.

## 2026-11-12 — Eén dashboard: Social-studio en Agent-orkest samen (Marketingstudio)

- **Wat:** de Social-studio (zelfde url en database) heeft nu tabbladen Vandaag (dagcijfers, dagbericht, Vraag Noor), Social (goedkeuren, ongewijzigd) en Stack, Eén post, Week en Ritme (de agentstructuur, voorheen Agent-orkest). Bron: `social/studio/index.html`.
- **Waarom:** besluit eigenaar: één pagina voor alles. Goedkeuren bleef in de studio, omdat de Publiceerder en de Planner in die database werken.
- **Noor:** virtuele marketeer (fictief) via de `sample`-capability, met de vaste afspraken in haar opdracht. Antwoorden zijn advies; de eigenaar beslist.
- **Dagbericht:** de geplande taak schrijft naar de collectie `dagbericht` van de studio. Agent-orkest blijft als losse demopagina bestaan, zonder nieuwe dagberichten.

## 2026-11-12 — Verkoopcijfers met bedragen, versleuteld, in de Marketingstudio

- **Wat:** tabblad Verkoop in de Marketingstudio met per partner kliks, orders, conversie, orderwaarde en commissie (gisteren, 7 dagen, deze maand). Dagelijks in de workflow Dagcijfers (`scripts/daily-sales.ts`).
- **Besluit eigenaar:** bedragen wel in het eigen dashboard, maar nooit leesbaar in de openbare repo. Daarom versleuteld met `VERKOOP_SLEUTEL` (AES-256-GCM, sleutel via PBKDF2) voordat het bestand de runner verlaat; alleen de browser van de eigenaar ontsleutelt. Het besluit van 2026-10-18 (geen omzet of commissie in rapporten) blijft gelden voor issues en rapporten.
- **Gedeelde code:** de netwerkaanroepen staan nu in `src/analytics-report/partnerApi.ts`, gebruikt door het wekelijkse Verkooprapport en de dagcijfers.
- **Open:** of bol.com en TradeTracker een orderwaarde geven, blijkt bij de eerste run; zo niet, dan staat er "onbekend".

## 2026-11-12 — Dagcijfers en verkoop twee keer per dag

- **Wat:** de workflow Dagcijfers draait ook 's middags (14:31 en 15:31 UTC, zodat er in zomer- en wintertijd een run vóór 17:00 Amsterdam is). Nieuw: PostHog "vandaag tot nu" en in Verkoop de periode "Vandaag tot nu". De geplande taak Dagbericht draait om 07:03 en 17:03; de middagrun ververst alleen de cijfers en de verkoop, zonder nieuw bericht of melding.
- **Waarom:** besluit eigenaar; nu weinig verkeer, maar op de middellange termijn nuttig. Vergelijkingen en uitschieters blijven op hele dagen.

## 2026-11-13 — Reacties op social: melding en tab Reacties in de Marketingstudio

- **Wat:** in de Marketingstudio, tab Social, een vierde tab **Reacties**. Daar staan de posts en video's met nieuwe reacties, elk met een knop die de post opent in de app van het kanaal (Instagram, Facebook, TikTok, YouTube) en een knop **Gedaan**. Daaronder links naar de inbox van Meta Business Suite, TikTok en YouTube Studio, en per post de likes, reacties, opslagen en delen van de laatste 30 dagen. Staan er reacties open, dan zegt de statusregel bovenaan dat eerst.
- **Melding:** de geplande taak **Reactie-wachter** (claude.ai, 08:12, 12:12, 17:12 en 21:12 Amsterdam) leest het aantal reacties per post in Metricool en stuurt bij nieuwe reacties één pushmelding met per post de directe link. Hij onthoudt de aantallen in `reacties/stand` in de database van de studio; `reacties/afgehandeld` schrijft alleen de knop Gedaan.
- **Waarom:** besluit eigenaar: reageren blijft mensenwerk in de app van het kanaal (afspraak "reageer binnen een dag", `docs/instagram.md` §8), maar hij wil een seintje en zo min mogelijk zoeken.
- **Grenzen:** alleen aantallen uit Metricool (`getAnalyticsDataByMetrics`, alleen lezen); geen tekst van reacties, geen namen of accounts. Geen agent reageert of liket zelf. Facebook-reels en YouTube geven via Metricool geen of nog geen aantal reacties; die staan als onbekend en geven geen melding. TikTok is een persoonlijk account: de Metricool-inbox werkt daar niet, de link opent de video.
- **Capabilities studio:** `mcp` Metricool kreeg `getAnalyticsDataByMetrics` erbij; `db` kreeg de regel `reacties` (lezen en schrijven alleen eigenaar).

## 2026-11-13 — Kennisartikel "Wat kost een hockeystick?"

- **Wat:** `/kennis/wat-kost-een-hockeystick` beantwoordt de prijsvraag voor veldsticks: een kort antwoord met prijzen in euro's, een tabel per prijsklasse (tot €50, €50 tot €100, €100 tot €200, €200 of meer) met voor wie, carbon (middelste waarde), bow en waar je op let, uitleg over duurder tegenover beter, goedkoop, de maat, waar je de actuele prijs ziet, een FAQ met vier vragen en de uitgang naar het snelle advies en de stickwijzer. Onder het thema "Kopen" op /kennis; links vanuit het artikel voor kinderen en beginners, het carbonartikel en "Waar koop je een hockeystick?".
- **Waarom:** in de nulmeting van 11 november citeerde geen AI-platform ons op de prijsvraag; pagina's met de vraag als titel en met tabellen en getallen worden wel geciteerd.
- **Bronnen:** alleen de catalogus (75 veldsticks; richtprijzen gecontroleerd tussen 26 september en 11 november 2026), gegenereerd bij de build. Vaste tekst bevat alleen de grenzen van de prijsklassen en het advies; een test bewaakt dat de beweringen daarin kloppen met de catalogus (meer carbon in duurdere klassen, beginnerssticks meestal onder €100).
- **Bewust niet:** kortingen of Black Friday, "beste stick", eigen testresultaten, prijzen van winkels als vaste tekst, `/zaalsticks` (beschermd tot 20 november), FAQPage-markup (artikelen kennen die niet). Het genoemde besluit "fase 2: budget-hub" staat niet in dit decision log; de brief is gevolgd.

## 2026-11-13 — Kennisartikel "Hockeystick als cadeau"

- **Wat:** `/kennis/hockeystick-cadeau` ("Hockeystick als cadeau: zo kies je de juiste voor een kind") voor ouders en grootouders die een stick cadeau geven zonder dat het kind erbij is: kort antwoord (lichaamslengte, veld of zaal, hoe lang het kind al hockeyt, en de prijs van kindersticks uit de catalogus), de maat met de leeftijdsindicatie (dezelfde data als de lengtetabel, `childHeight.ts`, met waarschuwing en bron; leeftijden 5 tot en met 12), veld of zaal (link naar zaalstick voor kinderen), linkshandig (FIH Rules of Hockey 2026, regel 4.6 en 9.5), een checklist voor bij het cadeau en een FAQ met drie vragen. Onder het thema "Een stick kiezen" op /kennis; links vanuit de lengtetabel, het artikel voor kinderen en beginners en de Black Friday-pagina (adviesblok).
- **Stickwijzer:** `?snel&voor=kind` vult nu ook "voor wie: een kind" in (`src/content/stickwijzer/prefill.ts`); antwoorden die de bezoeker al gaf, blijven staan. Alleen bestaande antwoordopties, nooit iets persoonlijks.
- **Waarom:** cadeauvragen rond Sinterklaas en kerst komen van mensen die zelf niet hockeyen; het artikel over kinderen en beginners gaat over de stick zelf, dit artikel over de keuze zonder het kind. Voor de verdieping verwijst het daarheen.
- **Bewust niet:** ruil- of retourvoorwaarden van winkels (alleen het advies om ernaar te vragen), kortingen, "beste stick", `/zaalsticks`, een link naar "Wat kost een hockeystick?" (die staat nog in PR #235).

## 2026-11-13 — Lengtetabel: maattabellen van merken naast elkaar

- **Wat:** de lengtetabel (`/kennis/hockeystick-lengte-tabel`) krijgt de sectie "Wat zeggen de maattabellen van merken?": voor tien lichaamslengtes tussen 155 en 195 cm onze richtlijn (de maat en het alternatief van de stickwijzer, uit `getSizeAdvice`) naast de tabellen van Grays, Osaka en Princess (Zuid-Afrika). Met uitleg waarom ze verschillen, wat je kiest tussen twee maten, en een FAQ "Ik ben 175 cm, welke sticklengte?". Data in `src/content/sizeCharts.ts`, met URL en leesdatum per bron.
- **Bronnen (gelezen op 13 november 2026, op de eigen site):** Grays (grays-hockey.eu, Size Guides; de rijen zijn vier lijsten die het eigen script van Grays per index tot een tabel maakt, dus de koppeling is die van de pagina zelf), Osaka (osakaworldusa.com, een HTML-tabel), Princess Hockey SA (princesshockey.co.za, een HTML-tabel, in meters).
- **Niet gebruikt:** PassaHockey (beide pagina's gaven HTTP 403; niet omzeild), HockeyCity (alleen een tabel voor kinderen, met één rij voor volwassenen), Brabo (geen maattabel gevonden), JDH (site niet bereikbaar).
- **Wat de bronnen zeggen:** bij 175 cm noemen alle drie de tabellen en onze richtlijn 36,5 inch; de verschillen zitten rond 152 tot 162 cm (Osaka 36,5, de andere 35) en vanaf 180 cm. De verwachting uit de brief dat de bronnen rond 175 cm uiteenlopen, zien wij in deze drie tabellen niet; de tekst zegt wat de tabellen tonen.
- **Adviesengine:** niet gewijzigd. `getSizeAdvice` kijkt alleen naar de lichaamslengte (en noemt een verschil met de huidige stick); de tip over speelstijl staat er daarom als "onze tip", niet als werking van de stickwijzer.
- **Bewust niet:** de bestaande tabel, de bandindeling in `sizeAdvice.ts`, de leeftijdsindicatie, de titel, intro en meta-beschrijving. `updatedAt` 2026-11-13.

## 2026-11-13 — Beveiliging: agents met tekst van buiten draaien geen code meer (review 1/3)

- **Wat:** de catalogus-aanvuller, -verrijker en -hercontroleur werken in drie jobs: Claude bewerkt bestanden zonder Bash, de controles (lint, typecheck, tests, catalog:health, bij de verrijker eerst passa:import) draaien daarna in een job zonder secrets, en een derde job opent de PR. Faalt een controle, dan wordt de PR een concept met een waarschuwing. De review-agent krijgt `catalog:health` als bestand uit een job zonder secrets; de content-agent draait geen npm meer. Rechten per job op het minimum; `id-token` alleen nog bij `claude.yml` en de review-agent. Vaste data-regel in elke prompt. Zie `docs/beveiliging.md` en `docs/beveiliging/injectietest.md`.
- **Waarom:** beveiligingsreview van 2026-11-13. Een agent die webpagina's of issue-reacties leest én bestanden schrijft én code draait, kan via een verborgen opdracht code laten uitvoeren met de Claude-token in de omgeving.
- **Besluit eigenaar:** bij mislukte controles toch een PR, als concept met melding, zodat het werk van die week niet verloren gaat.
- **Afwegingen:** de agents kunnen hun eigen fouten niet meer testen, dus er komen vaker concept-PR's. De action kan reacties niet filteren op OWNER, MEMBER of COLLABORATOR; `claude.yml` filtert daarom op naam (`buursinkhans`, `claude[bot]`, `github-actions[bot]`). `claude.yml` houdt de Claude GitHub App (en `id-token`), omdat PR's met de token van de job CI en review niet starten. Na de agent draait in die job geen git meer: de wijzigingen gaan als tar van één map, en uitpakken weigert links, `..` en paden buiten die map.
- **Na de merge:** de eigenaar start elke catalogusagent één keer met de hand om de nieuwe opzet te zien werken.

## 2026-11-13 — Beveiliging: actions vastgezet, Dependabot, ZAP-scan en CSP report-only (review 2/3)

- **Wat:** alle externe actions op een volledige commit-SHA met de versie als commentaar; `.github/dependabot.yml` voor github-actions (maandag); een passieve OWASP ZAP baseline-scan in `security.yml` met een kort blok onder Samenvatting in het rapport (`src/security/zapReport.ts`) en geaccepteerde meldingen in `.zap/rules.tsv`; een `Content-Security-Policy-Report-Only`-header naast de bestaande `frame-ancestors`-regel (`src/security/csp.ts`).
- **Waarom:** beveiligingsreview van 2026-11-13. Een tag als `v1` kan verschuiven naar andere code; een SHA niet. De ZAP-scan en de CSP laten zien wat er aan de site te verbeteren is, zonder iets te breken.
- **CSP-keuzes:** `'unsafe-inline'` voor scripts en stijlen, omdat Next.js inline scripts zet en een nonce elke pagina dynamisch maakt; afbeeldingen van elk https-adres, omdat productfoto's van veel winkels en merken komen; scripts alleen van de eigen site en Simple Analytics; verbindingen alleen naar de eigen site (PostHog via `/p8k`) en de Simple Analytics-queue. Geen report-uri: de eigenaar kijkt in de console.
- **Grenzen:** de ZAP-scan kijkt alleen (geen actieve scan) en laat de workflow nooit falen. Het Docker-image van ZAP (`zaproxy:stable`) staat niet vast; dat bepaalt de action. `.zap/rules.tsv` kan na de eerste run nog een paar regels nodig hebben.

## 2026-11-13 — Beveiliging: dagcijfers versleuteld (review 3/3)

- **Wat:** de zoektermen, stijgers, bronnen en landen uit de dagcijfers gaan versleuteld naar `video/studio/state/dagcijfers-detail.json` op `social-state`, met de code en het formaat van `verkoop.json` (`VERKOOP_SLEUTEL`). `dagcijfers.json` houdt alleen de dagtotalen en vergelijkingen (`versie: 2`, `splitDagcijfers` in `src/marketing/dailyMetrics.ts`). Nieuwe versleutelde bestanden gebruiken 600.000 PBKDF2-rondes; oude met 310.000 blijven leesbaar. Het tabblad Vandaag opent het detail met de sleutel van het tabblad Verkoop.
- **Waarom:** beveiligingsreview van 2026-11-13: de branch `social-state` is openbaar, en wat mensen zoeken en waar bezoekers vandaan komen, hoort daar niet leesbaar te staan.
- **Besluit eigenaar (optie A):** splitsen in plaats van alles versleutelen. De geplande taak Dagbericht kan de sleutel niet krijgen (dat zou een geheim in een prompt zijn), dus hij schrijft zijn bericht en pushmelding voortaan alleen uit de totalen en kopieert het versleutelde detail ongewijzigd naar de studio. Het bericht noemt geen zoektermen, bronnen of landen meer; die staan in het tabblad Vandaag en Noor kent ze.
- **Niet gedaan:** de geschiedenis van `social-state` is niet herschreven en er is niet geforcepusht. Oude, leesbare versies staan daar nog; de eigenaar beslist of die weg moeten.

## 2026-11-14 — Beveiliging: ook de dagtotalen versleuteld; het dagbericht schrijft Noor in de studio

- **Wat:** `video/studio/state/dagcijfers.json` op `social-state` heeft leesbaar alleen nog metadata (`versie: 3`, `gemaakt`, `dag`, `bronnen` gelukt of niet, `opvallend` per hoofdmetriek als "hoger", "lager" of null). Alle cijfers staan versleuteld in `versleuteld` (`seal.ts`, `VERKOOP_SLEUTEL`, 600.000 rondes); `dagcijfers-detail.json` vervalt. Zonder sleutel schrijft de workflow niets, en een controle vlak voor het opslaan weigert leesbare cijfers.
- **Waarom:** opdracht eigenaar na de beveiligingsreview: ook de totalen horen niet leesbaar op een openbare branch.
- **Besluit eigenaar (optie 2, met richting):** de geplande taak Dagbericht krijgt de sleutel niet, omdat die dan in een cloudsessie staat die ook tekst van buiten leest en dezelfde sleutel de verkoopbedragen opent. De taak kopieert het bestand ongewijzigd naar de studio en stuurt bij een uitschieter een melding zonder getal. Het dagbericht schrijft Noor (`sample`) in het tabblad Vandaag, de eerste keer dat de eigenaar het op een dag opent; het wordt in de database bewaard. De taak kreeg een nieuwe, korte opdracht; de oude taak gaat na de merge uit.
- **Afweging:** het bericht verschijnt pas als de eigenaar kijkt, en de melding zegt alleen de richting. De metadata `opvallend` verraadt dat een metriek afwijkt, niet hoeveel.

## 2026-11-14 — "Welke hockeystick kopen" naar het kennisartikel; /sticks als vergelijker van veldhockeysticks

- **Wat:** `/kennis/hoe-kies-je-de-juiste-hockeystick` (URL ongewijzigd) is nu de gids voor "welke hockeystick kopen": een direct antwoord, de Jouwhockeystick-methode (speler, stick, maat; tekst uit `methode.ts`), per stap een korte uitleg met een link naar het verdiepende artikel, een budgettabel die uit de catalogus wordt berekend (in de budgetstappen van de stickwijzer), een sectie over waarom prijs, carbon en merk een stick niet vanzelf beter maken, en een korte sectie over sticks naast elkaar leggen met een link naar `/sticks`. `/sticks` kreeg een nieuwe title, meta description en intro voor "veldhockeysticks" en "hockeysticks vergelijken", en twee vragen erbij: hoe je een passende stick vindt, en waar de winkelprijzen vandaan komen (welke winkels, wekelijks gelezen, 14 dagen, richtprijs, partnerlinks). De links "meer over de hele keuze" in zes artikelen, de link onder "Een goede stick begint bij jouw spel" op de homepage en de link bovenaan `/kennis` wijzen nu naar het kennisartikel. Na een aparte review: de budgettabel gebruikt de budgetgrenzen van de adviesengine (`BUDGET_RANGE`, prijs tot en met het maximum), en het artikel zegt alleen nog dat de stickwijzer geen niveau gebruikt dat uit de prijs is geschat (de import schat soms wel een niveau uit de prijs).
- **Waarom:** opdracht eigenaar met een zoekwoord per pagina, om kannibalisatie te voorkomen. Dit vervangt de rolverdeling van 2026-10-08, waarin `/blog/hockeystick-kopen` de hoofdpagina voor kiezen en kopen was.
- **Afwijkingen van de opdracht:** de methode staat in de volgorde van `methode.ts` (speler, stick, maat), niet met maat als eerste stap: de opdracht vroeg de bestaande definities te gebruiken, en de adviesengine en `/methodiek` werken in die volgorde. Het woord "onafhankelijk" staat nergens (huisregel); alleen de concrete claims, die in de code te controleren zijn. Geen FAQ in het artikel: kennisartikelen hebben geen FAQPage-schema, en de vragen worden al beantwoord in de verdiepende artikelen.
- **Open:** de homepage zegt nog "Begin bij de juiste lengte", en de blog `/blog/hockeystick-kopen` begint ook bij de maat; dat botst met de volgorde speler, stick, maat. `/blog/hockeystick-kopen` heeft nog de titel "Hockeystick kopen? Zo kies je een stick die bij je past" en kan blijven concurreren; die pagina viel buiten de opdracht. Meetmoment: Search Console tegen de nulmeting na 4 tot 6 weken.

## 2026-11-14 — /blog/hockeystick-kopen wordt "uitproberen voor je koopt"; homepage in de volgorde speler, stick, maat

- **Wat:** de blog `/blog/hockeystick-kopen` (URL ongewijzigd) gaat nu over een stick uitproberen en controleren voor je koopt: de test in vijf stappen, de maat checken, online kopen zonder testen en een checklist voor het afrekenen. De delen over kiezen (spel, lengte, carbon, kromming) zijn eruit en staan al in de gids `/kennis/hoe-kies-je-de-juiste-hockeystick`; de blog linkt daarheen. Nieuwe title "Hockeystick uitproberen voor je koopt: test in 5 stappen", H1 "Een hockeystick uitproberen voor je koopt: de test in vijf stappen". De homepage ("Een goede stick begint bij jouw spel"), `wat-kost-een-hockeystick` en de Black Friday-tegel "Junior hockeysticks" zeggen niet meer "begin bij de lengte".
- **Waarom:** opdracht eigenaar: de oude blog mag niet met de gids concurreren (kannibalisatie). In de nulmeting toonde Google de blog voor "welke hockeystick kopen" (positie 58,5) en "beste hockeystick voor beginners" (53,2). Eén pagina per zoekvraag; de blog krijgt een eigen vraag die nog geen pagina had.
- **Bewust niet:** `/zaalsticks` zegt nog "Kies eerst de lengte" bij de zaalstick; die pagina is beschermd tot 2026-11-20. Daar gaat het om dezelfde maat als op het veld, dus het botst minder; na die datum gelijktrekken.

## 2026-11-15 — Adviesengine: de geadviseerde maat gaat voor (review, PR 1 van 2; regels v14)

- **Aanleiding:** review van de adviesengine met 47 profielen en een sweep over alle lengtes. De maat telde alleen mee bij een gelijke score, waardoor een stick in de andere maat al bij 3 punten verschil eerste keuze werd: een volwassen beginner van 163 tot 173 cm kreeg een juniorstick van 35 inch, kinderen van 108 tot 111 cm kregen 26 inch waar 24 geadviseerd was, en 1 cm verschil (173 en 174 cm) gaf 2,5 inch verschil.
- **Wat (besluiten eigenaar):**
  - De engine kiest eerst uit de sticks in de geadviseerde maat. Een stick in de andere maat uit het lengteadvies komt pas daarna, heet dan "dichtstbijzijnde optie" (nooit "Onze keuze") en het advies zegt dat erbij.
  - Een volwassene (vanaf 163 cm) krijgt nooit een juniormaat of een juniormodel, ook niet als "beste model in een andere maat" of als kortere maat. 35 inch vervalt als alternatief bij 36,5.
  - Bij kinderen is de andere maat altijd de kortere, nooit de langere, ook binnen een band met twee maten.
  - Onder 102 cm is de geadviseerde maat 22 inch. Is er geen adviseerbare stick in die maat, dan zegt het advies dat eerlijk en toont het geen langere stick.
  - 36 inch staat in de lengtetabel als grootste juniormaat, voor 159 tot 162 cm (was 35). In de catalogus hebben alleen juniormodellen maat 36.
  - De merkbonus telt niet meer mee bij "beste model in een andere maat".
  - De huidige sticklengte kan nu ook 36, 37,5 en 38,5 inch zijn.
- **Gevolgen:** de lengtetabel op `/kennis/hockeystick-lengte-tabel` krijgt een rij erbij (159–162 cm: 36 inch) en bij 163–184 cm staat als "kan ook" alleen 37,5. Titel, intro en koppen zijn ongewijzigd. De zaalkeuze gebruikt dezelfde maatregels. Opgeslagen adviezen met regels v13 blijven geldig; nieuwe krijgen v14.
- **Tests:** `src/advice-engine/sizeFirst.test.ts` draait de echte catalogus over alle lengtes van 95 tot 210 cm op drie routes.
- **Nog te doen (PR 2):** de tiebreak "meeste merkgegevens", low bow bij beginners, de ambitieuze keuze en trillingsgevoeligheid.

## 2026-11-15 — Adviesengine: rangschikking en niveau (review, PR 2 van 2; regels v15)

- **Wat (besluiten eigenaar na de review):**
  - **Tiebreak:** bij een gelijke score gaat de eenvoudigere stick voor en daarna de goedkopere. "Meeste gegevens van het merk" vervalt als tiebreak (besluit van 2026-10-19 op dit punt teruggedraaid). De aftrek van 3 punten voor een stick waarvan het niveau alleen geschat is en niets van het merk komt, blijft.
  - **Low bow hoort bij gevorderd:** een stick met low bow of extreme low bow waarvan wij het niveau schatten, schatten we niet meer als beginnersstick in. Dat geldt in het advies (`adviceLevel`) en in de import (`estimateLevel`, vanaf de eerstvolgende wekelijkse sync ook in de catalogus). Een niveau dat een merk of winkel noemt, blijft staan.
  - **Low bow te vroeg:** een speler op niveau starter, of een speler die de aanname of de basis nog leert, krijgt op geen enkele route een low bow als eerste of veilige keuze. Als ambitieuze keuze mag hij wel.
  - **Ambitieuze keuze:** nooit een stick voor een lager niveau dan de eerste keuze, en bij trillingsgevoeligheid geen stick met 85% carbon of meer.
  - **Beginnersstick met veel carbon:** geblokkeerd vanaf 70% carbon (was 85%).
  - **Bewust niet:** 70, 80 en 100% carbon blijven gelijkwaardig voor wie "direct" wil.
- **Met de hand:** `princess-competition-jr-10-star-indoor` (eigen schatting, low bow) staat nu op gevorderd. `y1-glg-30` en `grays-jb3xi-jumbow-indoor` houden "beginner", omdat de winkel dat niveau noemt; de eigenaar beslist.
- **Wat dit niet oplost:** gevorderde senioren krijgen nog steeds vaak dezelfde sticks. De oorzaak is de aftrek van 3 punten samen met veel gelijke scores: de nagekeken sticks met merkgegevens scoren daardoor net hoger dan de importsticks. De tiebreak speelt daarin nauwelijks nog een rol.
- **Tests:** `src/advice-engine/rankingRules.test.ts`, met de echte catalogus.

## 2026-11-15 — Contentlijn "Welke hockeystick kopen?" in de bestaande marketingmachine

**Opdracht eigenaar:** het terugkerende thema "Welke hockeystick kopen?" wordt een vast onderdeel van de planning, zonder tweede kalender of nieuwe publicatiemachine. Uitleg en planning staan in [contentlijn-welke-hockeystick-kopen.md](marketing/contentlijn-welke-hockeystick-kopen.md).

**Besluiten eigenaar (15 november):**
- **Binnen het ritme:** de lijn neemt de dinsdagpost en de woensdagvideo, dus 1 post en 1 video per week binnen 2 posts en 2 video's. Er komen geen extra Metricool-posts bij.
- **Contentlijn boven de pijlers:** de lijn wordt geen vijfde pijler. Elk van de negen subthema's hangt aan één bestaande pijler.
- **UTM:** `utm_campaign=welke-hockeystick-kopen` met koppeltekens, zoals de bestaande standaard; `utm_content` blijft het content-ID.

**Gebouwd:**
- **Configuratie:** `contentlijnen` in `marketing/sites/jouwhockeystick.json`, met het Zod-schema in `siteConfigSchema.ts`. Het schema controleert: plekken binnen het ritme, bekende pijlers, methodestappen en omgevingen, en een aandeel per seizoen dat optelt tot 1.
- **`src/marketing/contentlijn.ts`** (site-neutraal, staat in de lijst van `motor.test.ts`). De keuze per plek gaat zo: eerst de omgeving die het verst achterloopt op haar seizoensaandeel (over de laatste 8 items), dan een subthema met voorrang in het seizoen of het langst niet gebruikt, en dan een live pagina die is uitgerust. Een subthema rust 14 dagen, een pagina 6 weken. Items buiten de lijn tellen mee voor de rust van een pagina. Een bezette plek blijft staan.
- **CLI:** `npm run marketing:research -- lijn <lijn-id> <van> <weken> <geschiedenis.json> <paginas.json>`.
- **Conversie-rapport:** nieuwe tabel "Bezoeken uit social per campagne" (bezoeken, stickwijzer-starts, bezoeken aan /sticks of /zaalsticks, winkelkliks), op de `utm_campaign` van het eerste bezoek. Campagnes die gelijk zijn aan een content-ID staan samen als "Losse posts".
- **Opdrachten:**
  - Social-planner STAP 2c2: eenmalig de vier bestaande items labelen, daarna de plekken van de lijn vullen.
  - Onderzoeker STAP 5b: minstens twee voorstellen per week voor de lijn, en hooguit één les over het aandeel per seizoen.
  - Weekrapport: een sectie Contentlijnen, met de Search Console-regel apart en zonder toeschrijving aan social.
- **Studio:** label "Kopen · <subthema>" op de kaart en in de kalender. De kalender toont nu vier weken in plaats van twee, met daaronder per lijn de items van de komende vier weken. De studio moet na de merge opnieuw worden gepubliceerd (`social/studio/README.md`).
- **`docs/instagram.md` §7:** het ritme is gelijkgetrokken met het besluit van 2026-11-10 (2 posts en 2 video's). Er stond nog 3 posts plus 1 video.

**Bewust anders dan de masterprompt:**
- **De methode volgt de site:** speler, stick, maat (`src/content/methode.ts`, besluit 2026-11-11), niet de vijf stappen uit de opdracht. Die vijf vallen onder de drie delen.
- **Geen "onafhankelijk"-claim:** `methode.ts` sluit dat woord bewust uit. De kernzin "Eerlijk, passend advies" blijft staan.
- **Geen aanbiedingen in een Push:** dat botst met de regel tegen kortingsclaims.
- **De statussen in de data blijven ongewijzigd.** Anders loopt de koppeling met de Publiceerder en Metricool risico. De studio blijft haar eigen labels tonen.
- **Geen nieuwe concepten voor de eerste twee weken.** Die plekken waren al gevuld met passende items; die worden gelabeld. Voor week 3 en 4 staan briefs klaar, en de planner maakt daar vrijdag de concepten van.

**Niet gedaan:** niets in de studio-database of in Metricool geschreven, niets gepubliceerd. De tests draaien in CI; lokaal kon npm niet installeren, zie de PR.

## 2026-11-15 — agents: model per agent, minder verbruik van het abonnement

**Wat:** De zeven agents die Claude gebruiken draaien op het abonnement van de eigenaar (`CLAUDE_CODE_OAUTH_TOKEN`). Tot nu toe was in geen ervan een model ingesteld, dus elke run gebruikte het standaardmodel van het abonnement. Nu staat het model vast per agent:
- `--model sonnet`: Catalogus-aanvuller, Catalogus-verrijker, Catalogus-hercontrole, Review-agent, Orchestrator.
- `--model haiku`: Marktverkenner (alleen samenvatten van een meting).
- Content-agent (`claude.yml`): ongewijzigd, voor de schrijfkwaliteit.
- Catalogus-hercontrole: `--max-turns` van 120 naar 60.

**Reden:** Het tokenverbruik van de eigenaar was hoog; de agents delen de limiet met de chats. Routinewerk (specs ophalen en vergelijken, plannen, beoordelen) heeft het zwaarste model niet nodig.

**Evaluatie:** Na twee weken (rond 2026-11-29) kijken naar het verbruik en naar de kwaliteit van de catalogus-PR's en reviews. Valt de kwaliteit tegen, dan per agent terug naar een zwaarder model. Haalt de hercontrole zijn weekbatch niet binnen 60 stappen, dan de batch verkleinen in plaats van de stappen verhogen.

**Betrokken bestanden:** `.github/workflows/catalogus-aanvuller.yml`, `catalogus-verrijker.yml`, `catalogus-hercontrole.yml`, `review.yml`, `orchestrator.yml`, `marktverkenning.yml`.

## 2026-11-15 — Beveiliging: geschiedenis van social-state opschonen (PR B)

- **Wat:** eenmalige workflow `.github/workflows/social-state-opschonen.yml`, alleen met de hand en na het woord OPSCHONEN. Hij zet `dagcijfers.yml` en `social-state.yml` tijdelijk uit, controleert dat de dagcijfers en de verkoop op `social-state` versleuteld zijn, vervangt de branch door één commit zonder voorgeschiedenis met precies dezelfde bestanden (force-push met lease, alleen `refs/heads/social-state`), zet de twee workflows altijd weer aan en zichzelf na een geslaagde run uit.
- **Waarom:** opdracht eigenaar. Tot 2026-11-14 stonden zoektermen, bronnen, landen en dagtotalen leesbaar op deze openbare branch; de geschiedenis had 666 commits met die oude versies.
- **Wat nodig was:** niets leest de geschiedenis van de branch. De Publiceerder, Onderzoeker en Planner lezen de bestanden via de contents-API; de vergelijkingen in de dagcijfers komen uit de API's van PostHog, Search Console en Bing.
- **Grenzen:** oude commits blijven via hun SHA bereikbaar tot GitHub ze opruimt; volledig verwijderen kan via GitHub Support (`docs/beveiliging.md`). Er zijn geen forks. Wie de repo eerder kloonde, houdt de oude data.
- **Bewust zo:** de workflow zet zichzelf uit in plaats van een vervolg-PR die hem verwijdert; het bestand blijft als documentatie.

## 2026-11-15 — Twee nagekeken sticks met low bow naar gevorderd

- **Wat:** `y1-glg-30` en `grays-jb3xi-jumbow-indoor` staan nu op "gevorderd" (was "beginner"). De winkel noemt "beginner"; de bron is nu onze eigen inschatting, met die vermelding en de reden in het bronlabel.
- **Waarom:** besluit eigenaar na de review van de adviesengine: een stick met low bow hoort bij gevorderd (zie "Adviesengine: rangschikking en niveau"). In PR 2 bleven deze twee staan omdat de winkel het niveau noemde; de eigenaar besliste ze ook te veranderen.
- **Test:** `rankingRules.test.ts` controleert nu ook dat geen nagekeken stick met een low bow op "beginner" staat.

## 2026-11-15 — Cadeau-artikel: Sinterklaas en kerst

- **Wat:** `/kennis/hockeystick-cadeau` kreeg een sectie "Voor Sinterklaas of kerst" (pakjesavond 5 december in Nederland, 6 december in Vlaanderen; op tijd bestellen; ruilen voor het feest), een vierde veelgestelde vraag ("Wanneer bestel ik een hockeystick voor Sinterklaas of kerst?"), een zoektitel "Hockeystick als cadeau voor Sinterklaas of kerst" en een nieuwe meta description. De H1 en de URL blijven.
- **Waarom:** besluit eigenaar: geen aparte pagina's per feestdag (die zouden grotendeels hetzelfde zeggen en zijn na januari waardeloos), wel het cadeau-artikel laten vinden op de decemberzoekvragen.
- **Grenzen:** geen levertijden of leverbeloftes (de feeds geven die niet betrouwbaar), geen ruiltermijnen van winkels, geen kortingsclaims.

## 2026-11-15 — Metricool Starter 5: vangnet van 100 posts per maand

**Wat:** De eigenaar zette Metricool om van het gratis plan naar Starter 5. Het gratis plan stond hooguit 20 ingeplande posts per maand toe; Starter heeft geen vaste grens, alleen het fair-use-beleid van Metricool (prijspagina en helpartikel "main differences between free and paid plans", gelezen 2026-11-15). `METRICOOL_MONTHLY_LIMIT` gaat van 20 naar 100.

**Reden:** In november stonden 20 van 20 posts vast, en de Publiceerder liet twee goedgekeurde kanalen liggen: TikTok van "zaalsticks zonder carbon" (16 november) en Instagram van "low of mid bow" (17 november). Na de merge plant de eerstvolgende uurrun die in.

**Besluit eigenaar:** een eigen vangnet van 100 per maand in plaats van geen grens. Dat is ruim boven het ritme van nu, en houdt een run die doorslaat tegen.

**Betrokken bestanden:** `src/marketing/metricoolBudget.ts` en de test, `docs/marketing/README.md`.

## 2026-11-17 — Blog: "Van hout tot carbon: hoe de hockeystick zijn vorm kreeg"

- **Wat:** een blogpost van de eigenaar over de geschiedenis van de hockeystick op `/blog/geschiedenis-van-de-hockeystick`, onder zijn eigen naam (Hans Buursink) en direct live (publicatiedatum 2026-11-17). De tekst staat zoals hij die schreef; toegevoegd zijn drie links (low bow of mid bow, hoeveel carbon, stickwijzer), een bronnenlijst en de metadata. Hij staat bovenaan de blog.
- **Waarom blog en geen kennisartikel:** het is een verhaal, geen antwoord op een koopvraag, en er is op de site geen andere pagina over de geschiedenis. Hij concurreert dus nergens mee.
- **Auteur in de structured data:** een met naam genoemde auteur is een Person met een link naar `/over-ons` (`authorJsonLd` in `src/lib/jsonLd.ts`); "Redactie jouwhockeystick.nl" blijft een Organization. Geldt voor blog en kennisartikelen.
- **Bronnen:** de regels over de kromming (25 mm, 200 mm; FIH regel 4.6 en 2.15) en over spelen met de achterkant (regel 9.5) zijn nagelezen in de regels van maart 2026, de jaartallen 1871, 1876, 1892, 1898, 1926/27 en 1976 bij de Wikipedia-artikelen die in de lijst staan (achtergrond, geen primaire bron). Zonder eigen bron blijven: de Indiase sticktraditie, de houtsoorten, de gelamineerde constructies, de jaren negentig als begin van composiete sticks, "touw en canvas" en de stick met twee platte kanten. Dat staat zo onder de tekst.
- **Open punten (aan de eigenaar):** FIH regel 9.6 verbiedt de bal hard te slaan met de rand van de stick aan de forehandkant, terwijl de tekst zegt dat "de randen" zijn toegestaan; volgens een bron is de korte kop pas met kunstgras gekomen, terwijl de tekst die ontwikkeling bij het houten tijdperk plaatst; en vezelversterkte materialen zouden al in de vroege jaren zeventig op houten kernen zijn toegepast. Er is niets aan de tekst veranderd.

## 2026-11-17 — Black Friday: Plutosport heeft een Black Week-actie

- **Wat:** op `/black-friday-hockey` staat bij Plutosport nu de **Black Week**, status "Nu bezig", op dezelfde manier als de actie van PassaHockey: alleen dat de actie loopt en dat de producten en de duur bij de winkel staan (was: Early Access met een nieuwsbriefcode tot en met 15 november, nu voorbij). De FAQ "Wanneer beginnen de Black Friday-aanbiedingen voor hockey?" noemt de Black Week. Bron: de banner op de site van Plutosport, gelezen door de eigenaar op 2026-11-17 (de winkel blokkeert automatisch lezen: 403, niet omzeild). Het adres van de knop is ongewijzigd (`https://www.plutosport.nl/black-friday`); de eigenaar bevestigde op 2026-11-17 dat dit de goede pagina is.
- **Besluit eigenaar:** voorlopig alleen de tekst dat Plutosport een Black Friday-actie heeft, zonder kortingspercentage en zonder de code (BF10). Dat blijft in lijn met CLAUDE.md, Commerce: geen percentages zonder een verifieerbare eerdere prijs. De code kan later erbij, als eigen besluit.
- **Geen datums, geen productgroep:** de banner noemt geen begin- of einddatum; `startsAt`, `endsAt` en `categories` zijn leeg. Na Cyber Monday (30 november) staat de actie vanzelf als afgelopen.
- **Nagekeken-datum:** de kaart op de homepage en de pagina zeiden "nagekeken op" met de nieuwste datum van alle winkels. Dat liet bol.com en PassaHockey (10 november) even vers lijken als Plutosport (17 november). Nu staat er een bereik ("tussen 10 en 17 november") als de datums verschillen (`checkedPhrase`, `firstCheck` in `campaignCard`).
- **Tests:** `blackFriday.test.ts` rekent nu met de data van 17 november en controleert dat de Plutosport-regel geen code, percentage of productgroep noemt, en het bereik.

## 2026-11-18 — Homepage: het zaalblok staat weer onder de intro, boven de Black Friday-kaart

- **Wat was er mis:** sinds #198 nam de Black Friday-kaart de plek van het zaalblok in (`{!campaign && ... <SeasonBand />}`). Tijdens de campagne verdwenen daardoor de knop naar `/zaalsticks` en de link naar het advies voor ouders van de homepage.
- **Besluit eigenaar:** beide links direct onder de intro terug, boven de kaart. Volgorde als beide actief zijn: hero, compact zaalblok, Black Friday-kaart, zoekblok.
- **Wijziging:** `SeasonBand` hangt niet meer van de campagne af. Hij volgt alleen het seizoen (`isIndoorSeason`) en de homepagevariant (`season`). Tekst in `SEASON_BAND`: kop "Een zaalhockeystick kiezen", tekst "Vind zaalsticks in de juiste maat en binnen je budget.", knop "Vergelijk zaalhockeysticks" naar `/zaalsticks`, tekstlink "Zaalstick voor je kind kiezen" naar `/kennis/zaalstick-voor-kinderen`. De eyebrow is weggehaald om het blok compact te houden. Op een telefoon is de knop even breed als het blok; vanaf tablet staat hij rechts van de tekst. Beide links staan in de eerste HTML en gebruiken `HomeBlockLink` met `block="season"`, dus de bestaande `home_block_click`-meting blijft gelden.
- **Niet aangeraakt:** `CampaignBand`, `zaal.ts` en de pagina `/zaalsticks`.
- **Tests:** `HomePage.zaalblok.test.ts` controleert de teksten en links, de volgorde tijdens de campagne, de homepage zonder campagne en buiten het zaalseizoen, en de variant `buying`.

## 2026-11-21 — Catalogus-hercontrole en catalogus-verrijker draaien op Haiku

- **Wat:** catalogus-hercontrole en catalogus-verrijker draaien op Haiku in plaats van Sonnet (`--model haiku` in `.github/workflows/`), om het verbruik van het Claude-abonnement te verlagen.
- **Risico:** beide agents schrijven productgegevens (specs, prijs, bow-profiel, modeljaar) uit bronnen naar `src/catalog`. Een fout komt via de PR op de site terecht.
- **Controle:** kijk de eerste twee PR's (hercontrole vrijdag, verrijker donderdag) extra kritisch na op afwijkingen in specs en bronnen. Bij fouten terugzetten naar `--model sonnet`.

## 2026-11-22 — Vergelijken uitbouwen, wave 0: nieuwe titels en omschrijvingen voor drie pagina's met vertoningen en geen klikken

- **Aanleiding (Search Console, 3 maanden tot en met 2026-11-20, 72 klikken, 5.160 vertoningen, positie ±14):** `/kennis/low-bow-vs-mid-bow` (130 vertoningen, positie 5,6, 0 klikken), `/sticks/grays-jb10-composite` (106 vertoningen, positie 8,3, 0 klikken) en `/kennis/hockeystick-lengte-tabel` (1.046 vertoningen, positie 7,5, CTR 0,96%). Evidence-codes: A3 (maat is de vraag van iedereen), A4 (spelers kiezen "eerst vergelijken"), B8 (Google landt op kennispagina's).
- **Wat:** alleen tekst in `<title>` en meta description; URL, H1, canonical, structured data en inhoud blijven gelijk.
  - Low bow of mid bow: title "Low bow of mid bow: verschil en welke past bij jou?"; de omschrijving geeft het antwoord uit de intro (kromming halverwege tegenover lager).
  - Lengtetabel: title van 64 naar 58 tekens ("…welke maat past bij jouw lengte?"); de omschrijving noemt de richtmaten, berekend uit dezelfde `LENGTH_GUIDE` als de tabel, zodat ze niet kunnen afwijken.
  - JB10: title "Grays JB10 hockeystick: specs, prijs en verschil met JB8"; de omschrijving eindigt op "Zie specs, prijzen en het verschil met JB6, JB8 en JB12+", wat de pagina laat zien (Jumbow-tabel en winkelprijzen). Bow, carbon en niveau komen nog uit de catalogus.
- **Afwijking van "alleen tekst":** de omschrijving van een stickpagina wordt voor alle sticks door één generator gemaakt. Voor JB10 is een klein bestand met uitzonderingen per stick nodig (`src/catalog/seoOverrides.ts`, nu één stick); alle andere sticks houden hun gegenereerde tekst. Eigen test: lengte, geen claimwoorden, de genoemde modellen staan echt in de tabel.
- **Het lengtetabel-artikel had niet-gecommitte wijzigingen van de eigenaar** (nieuwe intro, een nieuwe alinea over de merktabellen, aangepaste tekst bij "De lengtetabel"). Op verzoek van de eigenaar zijn ze meegenomen. Twee dingen zijn daarbij aangepast: de drie externe links in de lopende tekst zijn gewone tekst geworden (de huisregel in `articles.test.ts` houdt bronnen uit de tekst; de bronnen staan al in de lijst onder het artikel), en de bewakers in `lengthTable.test.ts` en `childHeight.test.ts` verwachten nu de nieuwe intro en de nieuwe title en omschrijving.
- **IndexNow:** de bestaande workflow (`indexnow.yml`, na elke push naar main, en na "Geplande publicatie") meldt een artikel via zijn bestandsnaam. Een wijziging in `seoOverrides.ts` werd niet herkend, omdat dat een gedeeld bestand is. `urlsForFiles` (`src/seo/indexnow.ts`) meldt daarom bij een wijziging in dat bestand alle pagina's met een uitzondering. Alleen URL's uit de sitemap gaan mee. IndexNow bereikt Bing en andere deelnemers, niet Google.
- **Bewust niet:** geen nieuwe titel voor `/kennis/veldstick-zaalhockey` (positie 11,3: een titel helpt daar niet; de omschrijving volgt in wave 1 samen met de tabel die ze belooft), geen wijziging aan de generator voor andere sticks, geen nieuwe pagina's (wave 1).
- **Meten:** Search Console per pagina, 4 tot 6 weken na livegang, over de hele periode en niet per week (op deze aantallen is één klik ruis). Succes: positie niet meer dan 2 plaatsen slechter en een CTR boven de eigen baseline (lengtetabel: boven 0,96%).
- **Betrokken bestanden:** `src/content/articles/{low-bow-vs-mid-bow,hockeystick-lengte-tabel}.ts`, `src/catalog/{seoOverrides,metaDescription}.ts`, `src/components/catalog/ProductDetail.tsx`, `src/seo/indexnow.ts` en de tests.

## 2026-11-22 — Vergelijken uitbouwen, wave 1: twee reeksvergelijkers en het zaalartikel met tabel en prijzen

- **Aanleiding:** Search Console (3 maanden tot en met 2026-11-20) toont het Grays-modelcluster op positie 6 tot 10 (JB10 106 vertoningen, JB6 67, JB8 57, JB3Xi 53, 6i 69) en het zaalartikel op positie 11,3 met 203 vertoningen en geen klikken. Expliciete "A vs B"-zoektermen komen er vrijwel niet in voor; er was ook nog geen pagina die ze kon opvangen. Daarom een test van drie pagina's en geen tien paren. Evidence-codes: A1, A3, A4, B3, B8.
- **Wat:**
  - `/vergelijk/grays-jb-serie` (JB 6, 8, 10 en 12+) en `/vergelijk/grays-zaalsticks` (JB3Xi, 4i, 6i en 200i in de tabel). Opbouw: antwoord in de eerste 80 woorden, "Kies de X als…" per stick, spectabel met de bron per gegeven (values uit `buildCompareTable`), "Waar te koop" per stick (volledig blok, eigen ids), vijf vragen met FAQPage-data uit dezelfde tekst, links naar stickwijzer of zaalkeuze en de artikelen over bow, carbon en lengte. Alle tekst komt uit catalogusgegevens; nergens een rangorde of testervaring.
  - `/kennis/veldstick-zaalhockey`: de verschillen staan nu in een tabel (veld tegenover zaal, uit de catalogus), met een blok "Prijscheck" met twee voorbeeldsticks en hun echte winkelprijzen (nieuw artikelblok `stickPrices`, gekozen met `comparableSticks`, nooit op vergoeding). Nieuwe omschrijving die de tabel noemt.
  - Links: blok "Vergelijkingen om mee te beginnen" op `/vergelijk` (bewust niet "Populaire": we hebben geen populariteitsdata), een tekstlink op elke stickpagina van een lid, en een zin in `low-bow-vs-mid-bow`, `meer-carbon-hockeystick-beter`, `zaalstick-budget` en `veldstick-zaalhockey`.
- **Poort tegen dunne pagina's** (`src/catalog/series.ts`): een reeks wordt geïndexeerd bij minstens 3 volledige sticks (met de hand gecontroleerd, actief, zelfde soort en maatgroep, met bow, carbon, lengtes en richtprijs), minstens 2 eigenschappen die ergens verschillen en minstens 1 verschil tussen elk paar. Drempels: carbon vanaf 10 punten, prijs vanaf €25 én 10%. "Minstens twee verschillen" is op reeksniveau gelezen: per paar zou JB12+ afvallen, want JB10 en JB12+ verschillen in onze gegevens alleen in richtprijs. De pagina zegt dat eerlijk, in plaats van een verschil te verzinnen. Winkelprijzen tellen niet mee, zodat de status niet wekelijks wisselt. Een reeks die niet voldoet krijgt `noindex` en staat niet in de sitemap; een stick die niet volledig is, valt uit de tabel en staat onder "Nog niet vergelijkbaar".
- **Zaalreeks (keuze eigenaar: optie B):** met de zes genoemde sticks haalde de reeks de poort niet (alleen JB3Xi en 6i volledig). DB2Xi mist de bow, JB8Xi, PB9i en PB10Xi het carbonpercentage. Daarom zijn 4i en 200i toegevoegd. De vier met een gat staan onder "Nog niet vergelijkbaar", met de reden en een link naar hun pagina.
- **Meten, apart event (keuze eigenaar):** `versus_view` en `versus_retailer_click` (page, reeks, winkel; de partnerlink zit er niet in). `versus_retailer_click` komt náást `retailer_click` (placement `versus`); dezelfde klik telt dus in beide events. Het conversierapport moet voor winkelkliks `retailer_click` blijven gebruiken. Nieuwe placements `versus` en `artikel` (prijsblok in het artikel) staan in `retailers.ts` en het verkooprapport. Het conversierapport kent geen van deze events; opnemen is een vervolgstap.
- **IndexNow:** de bestaande workflow meldt artikelen via hun bestandsnaam. `urlsForFiles` meldt nu ook beide reekspagina's als `seriesDefinitions.ts`, `series.ts` of `src/content/series.ts` verandert (alleen wat in de sitemap staat). Google doet niet mee: die pagina's laat de eigenaar handmatig indexeren (zie de PR).
- **Succescriteria en meetmoment:** 6 weken na livegang. Geslaagd als beide pagina's geïndexeerd zijn, de reeks minstens 100 vertoningen heeft op vergelijkzoektermen, er minstens één klik is, `versus_view` en winkelkliks vanaf de pagina's niet nul zijn en de losse stickpagina's niet meer dan 20% vertoningen verliezen. Opschalen (andere merken of echte paren) pas als een pagina op positie 10 of beter staat voor een vergelijkterm met 100 of meer vertoningen. Het zaalseizoen loopt tot ongeveer februari; wachten vertekent de meting.
- **Bewust niet:** geen homepage, `/zaalsticks`, adviesscore, `ruleSetVersion`, robots.txt, DNS, privacytekst of productieconfiguratie; geen "beste"-claims, ranking, sterren of kortingstaal; geen actie- of Black Friday-taal; geen pagina's voor paren.
- **Betrokken bestanden:** `src/catalog/{series,seriesDefinitions}.ts`, `src/content/series.ts`, `src/app/vergelijk/[reeks]/page.tsx`, `src/components/compare/{SeriesSpecTable,VersusTracking}.tsx`, `src/components/catalog/SeriesLinks.tsx`, `src/components/article/StickPriceExamples.tsx`, `src/components/offers/WhereToBuy.tsx` (eigen ids en kop per blok), `src/components/ui/RetailerLink.tsx`, `src/lib/analytics/{events,versusContext}.ts`, `src/lib/retailers.ts`, `src/analytics-report/sales.ts`, `src/content/{types,disciplineCompare}.ts`, `src/components/article/ArticleBody.tsx`, vier artikelen, `src/app/{sitemap,vergelijk/page}.tsx`, `src/components/catalog/ProductDetail.tsx`, `src/seo/indexnow.ts` en de tests.

## 2026-11-22 — Merkpagina's: drempel, Batch 1 en de eerste verrijking (JDH)

- **Aanleiding:** er komen merkpagina's (evidence-codes B7 en B8). Primaire doel: een bezoeker sneller de juiste stick laten vinden. `/merken` had 71 vertoningen op positie 25; merktermen staan op positie 44 tot 47.
- **Besluit eigenaar, drempel (strikte lezing):** een merk komt in aanmerking voor indexatie bij minstens 5 actieve, **met de hand gecontroleerde** sticks met volledige specs (bow, carbon, lengtes, richtprijs) en een foto, minstens 3 niveaus of 2 bows, en actuele prijsdata of een richtprijs met bron. Feedsticks (`noindex`, specs uit de winkelomschrijving) tellen niet mee voor de drempel; ze mogen later als "meer modellen" onder een merkpagina staan.
- **Besluit eigenaar, Batch 1:** Grays, Brabo, Princess, JDH en Osaka. De merkpagina's bouwen alleen op catalogusdata en bow- en carbonkennis; geen nieuwe feiten over herkomst of specialisme die niet in de repo staan.
- **Uitkomst audit (catalogus van 2026-11-22):** Grays (25 complete sticks), Brabo (7) en Princess (7) voldoen. JDH had 3 en Osaka 2 complete sticks.
- **JDH verrijkt:** X60 Low Bow (50% carbon) en X79 Low Bow Hook (80% carbon) zijn uit de PassaHockey-import gehaald en met de officiële JDH-pagina's vergeleken (bow-naam, carbon, gewichtsbereik, lengtes en prijs van jdhsports.eu). Het niveau noemt JDH niet; dat blijft een eigen inschatting. JDH heeft nu 5 complete sticks, 3 niveaus en 3 bows. X60: bol.com-listing gevonden (zoekresultaat, artikelcode niet bevestigd). X79 hook: geen exacte bol.com-listing ("X79TT low bow hook" is een ander model), dus `bolNotSold`.
- **Osaka (nog open):** nodig zijn 3 extra complete sticks (nu 2 van 5). De officiële site osakaworld.com gaf bij alle pogingen HTTP 429 (rate limit), dus er is niets geverifieerd. Zonder merkpagina's blijft Osaka op 2 complete sticks; voor Batch 1 later opnieuw proberen.
- **Stag (eigenaar: uitbreiden, anders laten):** niet uitgebreid. Er is geen officiële merksite (www.stag.nl heeft een fout certificaat; de fabrikant op bol.com is ACM Products B.V.). De bol.com-gegevens zijn tegenstrijdig (bij meerdere sticks "Jr-Bow" in de titel en "Low bow" in de specificaties, of "Matrix 5000" zonder merknaam op de pagina), en met alleen eenduidige bows komen we op 4 complete sticks, onder de drempel van 5. Dat is het besluit "laten we het".
- **Bewust niet:** geen merkpagina gebouwd, geen wijziging aan robots.txt of sitemap, geen wijziging aan de adviesengine.
- **Betrokken bestanden:** `src/catalog/products/jdh-x60-lowbow-x60lbgn.ts`, `src/catalog/products/jdh-x79-lowbow-hook-x79lbhgn.ts`, `src/catalog/index.ts`, `src/catalog/imported/passahockey.ts` (twee regels verwijderd, zoals `npm run passa:import` dat ook doet).

## 2026-11-22 — Merkpagina's: Osaka verrijkt uit de PassaHockey-feed, X60-koppeling gecontroleerd

- **Besluit eigenaar:** Osaka mag worden verrijkt op basis van de gegevens van PassaHockey (`source: 'partner-shop'`), omdat osakaworld.com bij elke poging HTTP 429 gaf (rate limit, `Retry-After: 60`; vier pogingen verspreid over de sessie).
- **Wat:** drie sticks uit de import zijn handmatig beheerd: Osaka Midbow 10 (beginner, mid bow, 10% carbon), Osaka Futurelab 40 Probow (gevorderd, pro bow, 40%) en Osaka Futurelab 70 Lowbow (ervaren, low bow, 70%). Samen met de twee bestaande complete sticks heeft Osaka nu 5 complete, handgecontroleerde sticks, 3 niveaus en 3 bows. Gekozen om niveau en bow te spreiden, binnen sticks waarvan de feed bow én carbon noemt.
- **Eerlijk over de bron:** bij elke stick staat in de aandachtspunten dat de gegevens uit de productomschrijving van PassaHockey komen en nog niet met de Osaka-site zijn vergeleken, en dat het niveau een eigen inschatting is. Dat blijft staan tot de merksite leesbaar is; dan kunnen bow, carbon en lengtes bij de merkpagina's worden vergeleken.
- **bol.com:** geen `bolProductUrl` en geen `bolNotSold`. De listings van deze lijn zijn niet eenduidig (de ene listing heet 70 en de slug 40, kleur en materiaal spreken elkaar tegen, kleur "retroblue" is nergens bevestigd). Twijfel is overslaan; `catalog:health` meldt daarom dat de winkelknop naar een zoekopdracht gaat, zoals bij tientallen andere sticks.
- **X60-koppeling gecontroleerd (twijfel eigenaar):** de bol.com-listing "JDH X60 Low Bow 50% Carbon, size 36.5 inch" noemt hetzelfde merk, dezelfde naam, 50% carbon, low bow en 250 mm kromming, en €179,99 tegenover €180,00 op de JDH-site. Afwijkend of niet genoemd: de listing is voor één maat (36,5 inch), noemt geen artikelcode (X60LBGN) en geen gewicht. Delen van die pagina zijn door de fetch-tool samengevat en niet woordelijk gelezen. De koppeling blijft staan; wie hem wil weghalen zet `bolNotSold` en haalt `bolProductUrl` weg.
- **Bewust niet:** geen merkpagina gebouwd; Stag blijft buiten beschouwing; geen aanpassing van de import-generator.
- **Betrokken bestanden:** drie nieuwe bestanden in `src/catalog/products/`, `src/catalog/index.ts`, `src/catalog/imported/passahockey.ts` (drie regels verwijderd).

## 2026-11-22 — Paarpagina's wachten op de reeksen; "dochter of zoon" in lopende tekst

- **Deel 1, besluit eigenaar (optie A): geen paarpagina's bouwen.** In de Search Console-data in de repo (rapport t/m 2026-11-13) komt geen enkele zoekterm met "vs", "of" of "vergelijk" voor een stickpaar voor; er is alleen vraag naar losse modellen. De twee reekspagina's van wave 1 (`/vergelijk/grays-jb-serie`, `/vergelijk/grays-zaalsticks`) testen dezelfde vraag goedkoper en staan sinds vandaag live. Meetmoment: rond 2027-01-03. Pas daarna beslissen we of paarpagina's iets toevoegen.
- **Getoetste kandidaten (voor die beslissing):** JB8 vs JB10 en 6i vs JB3Xi halen de poort maar staan al op een reeks (dubbele inhoud); DB8 vs JB8 haalt de poort (kromming en prijs) en staat niet op een reeks, het enige paar dat in aanmerking komt; DB10 vs JB10 en DB6 vs JB6 verschillen alleen in kromming (prijsverschil onder €25): geen pagina, tenzij de poort voor paren soepeler wordt gemaakt.
- **Deel 2, besluit eigenaar:** in lopende tekst wordt een persoonlijke aanspreking ("je kind") hooguit één keer per sectie "je dochter of zoon", altijd die twee samen en nooit als advies voor één van beide. Titels, H1, meta's, tussenkoppen, URL's en linklabels blijven "kind", "kinderen" en "junior" (zoekgedrag). De haken van social posts blijven "je kind"; in de tekst staat "dochter of zoon". Geen leeftijd-per-lengte-getallen; de bronvermelde leeftijdsindicatie in `childHeight` is niet aangeraakt.
- **Wat is aangepast:** de kinderartikelen (`hockeyschoenen-kinderen-maat`, `zaalstick-voor-kinderen`, `hockeystick-kinderen-en-beginners`, `meer-carbon-hockeystick-beter`, `zaalstick-budget`, `veldstick-zaalhockey`, `hockeystick-lengte-tabel`), de blog `hockeystick-kiezen-praktische-tips`, `clubs.ts`, `hockeyschoenen.ts`, het stickwijzerlabel (nu "Voor mijn dochter of zoon"; de antwoordwaarde `child` en `?voor=kind` zijn ongewijzigd, dus meting en links werken door), de zin onder het advies ("Laat je dochter of zoon de stick…") en de twee social posts van 1 en 3 december (de post van 17 november is al gepubliceerd).
- **Bewust niet:** `hockeystick-cadeau` (de gever kan een opa of oma zijn), het label "Zaalstick voor je kind kiezen" op de homepage (bewaakt door een test) en de zoekvraag "Welke stick moet mijn kind hebben?" op `/clubs`.
- **Test:** `src/content/dochterZoon.test.ts` bewaakt de regels: hooguit één keer per sectie, nooit "dochter" of "zoon" los, nooit in titel, zoektitel, tussenkop of meta, het cadeauartikel ongemoeid, het stickwijzerlabel met ongewijzigde waarde.
- **Betrokken bestanden:** de hierboven genoemde artikelen, `src/content/{clubs,hockeyschoenen}.ts`, `src/content/stickwijzer/questions.ts`, `src/components/stickwijzer/QuizResult.tsx`, `src/marketing/pilot/zaalhockey2026.ts`, `src/content/dochterZoon.test.ts`.

## 2026-11-23 — Merkpagina's: eerste deel (Grays, Brabo, Princess)

- **Besluiten eigenaar (2026-11-23):** het merkprofiel staat op de merkpagina én blijft op `/merken` (tijdelijk dubbel, om `/merken` niet te verzwakken; verkorten pas na de meting); titelformule "{Merk} hockeysticks: welke past bij jou?"; JDH en Osaka volgen in een tweede PR, Osaka met de bron "partnerwinkel" zichtbaar in de tabel en een controle van osakaworld.com over twee maanden (rond 2027-01-23); twee PR's.
- **Wat:** `/merken/grays`, `/merken/brabo` en `/merken/princess` (alleen die adressen; elk ander adres is een 404). Opbouw: antwoord in de eerste 80 woorden, een keuzehulp met per groep (veld of zaal, volwassenen of kinderen en junioren) een tabel van beginner naar ervaren en van weinig naar veel carbon, met kromming, carbon, lengtes, de bron van de specs, het niveau (met "inschatting" waar het onze inschatting is) en de laagste actuele totaalprijs met het aantal winkels of de richtprijs, gemarkeerd als richtprijs. Verder uitleg van kromming en carbon (`TermHelp`), een lijst "Nog niet in de tabel" met de reden per stick, het merkprofiel uit `brands.ts` met bronnen, links naar meer modellen, vijf vragen met FAQPage-data uit dezelfde tekst, en links naar de stickwijzer of zaalkeuze, de reeksen of de vergelijker en de artikelen over bow, carbon en lengte.
- **Poort tegen dunne pagina's** (`src/catalog/brandPages.ts`, de strikte lezing van 2026-11-22): minstens 5 actieve, handgecontroleerde sticks met bow, carbon, lengtes, richtprijs en foto, minstens 3 niveaus of 2 bow-profielen, en per stick een actuele winkelprijs of een richtprijs met eigen bron. Feedsticks tellen nooit mee. Een groep krijgt een eigen tabel vanaf 3 sticks; kleinere groepen staan samen onder "Overige modellen". Voldoet een merk niet meer, dan krijgt de pagina `noindex` en staat hij niet in de sitemap.
- **Geen winkelknoppen op de merkpagina:** per stick een link naar de stickpagina, waar "Waar te koop" staat. Zo komen er geen 25 partnerlinks op één pagina en blijft de volgorde op totaalprijs. De partnerlinkvermelding en "Hoe we vergelijken" staan onder de tabellen.
- **Bij de huidige catalogus:** Grays 25 sticks in drie tabellen (veld volwassenen, veld junior, zaal volwassenen), Brabo 7 sticks (één tabel), Princess 7 sticks waarvan 4 junior in een eigen tabel en 3 onder "Overige modellen". Bij Princess zijn er maar 2 volwassenen-veldsticks; de pagina verzint er geen bij.
- **Links:** `/merken` linkt bij elk van de drie profielen naar de merkpagina, het merklabel boven de H1 op een stickpagina is een link, de reeksen linken naar "Alle Grays-sticks per niveau vergeleken", en het artikel over veld- en zaalsticks linkt Grays naar de merkpagina. Homepage en hoofdmenu zijn niet aangeraakt.
- **Sitemap en IndexNow:** de merkpagina's die door de poort komen staan in de sitemap, met de datum van de laatste controle. Wijzigingen in de definities, de poort, de tekst of de profielen (`brands.ts`) melden alle merkpagina's. Google moet handmatig worden gevraagd te indexeren.
- **Meten:** nieuwe events `brand_view` en `brand_stick_click` (merk en pad van de stickpagina, zonder partnerlink). Winkelkliks lopen via de stickpagina's en tellen daar als `retailer_click`. Search Console per pagina na 4 tot 6 weken over de hele periode, met als baseline `/merken` (71 vertoningen, positie 25) en de merktermen op positie 44 tot 47; succes is een CTR boven de baseline en een positie niet meer dan 2 plaatsen slechter. Het Conversie-rapport kent de nieuwe events niet; dat is een vervolgstap.
- **Risico's:** het profiel staat dubbel (op `/merken` en op de merkpagina); concurrentie met de stickpagina's en de reekspagina's op dezelfde merktermen; Princess is vooral een juniorpagina.
- **Bewust niet:** geen nieuwe merkfeiten, geen ranking van sticks, geen winkelknoppen op de merkpagina, geen feedsticks in de tabellen, geen homepageblok of menuwijziging.
- **Betrokken bestanden:** `src/catalog/{brandPageDefinitions,brandPages}.ts`, `src/content/brandPage.ts`, `src/app/merken/[merk]/page.tsx`, `src/components/brand/{BrandStickTable,BrandProfile,BrandTracking}.tsx`, `src/app/merken/page.tsx`, `src/components/catalog/ProductDetail.tsx`, `src/content/series.ts`, `src/app/sitemap.ts`, `src/seo/indexnow.ts`, `src/lib/analytics/events.ts`, `src/content/articles/veldstick-zaalhockey.ts` en de tests.

## 2026-11-23 — Merkpagina's: tweede deel (JDH en Osaka)

- **Wat:** `/merken/jdh` en `/merken/osaka`, met dezelfde opbouw, poort en teksten als Grays, Brabo en Princess (decision log hierboven). Alleen de twee regels in `src/catalog/brandPageDefinitions.ts` zijn nieuw; sitemap, IndexNow, merklabel op de stickpagina en de link op `/merken` volgen vanzelf uit de lijst.
- **Bij de huidige catalogus:** JDH 5 sticks in één tabel (4 veld volwassenen, 1 junior onder "Overige modellen"), 3 niveaus en 3 bows. Osaka 5 sticks (4 veld volwassenen in de tabel, 1 junior zaalstick onder "Overige modellen"), 3 niveaus en 3 bows, en drie sticks onder "Nog niet in de tabel" met de reden per stick.
- **Osaka, besluit eigenaar:** de pagina gaat live met de bron "Partnerwinkel" zichtbaar in de tabel. Drie van de vijf Osaka-sticks (Midbow 10, Futurelab 40 Probow, Futurelab 70 Lowbow) hebben specs uit de productomschrijving van PassaHockey, niet van de merksite (osakaworld.com gaf bij elke poging HTTP 429). Controle van osakaworld.com rond 2027-01-23 (twee maanden); dan gaan de bronnen waar mogelijk naar `brand-website`. Herinnering staat als issue met het label `herinnering`.
- **JDH:** twee sticks hebben een actuele winkelprijs; de rest toont de richtprijs met bron, zoals bij elke merkpagina.
- **Test:** de lijst met vijf merken, JDH en Osaka in één veldgroep, de bron "Partnerwinkel" bij de drie Osaka-sticks uit de feed, en het merklabel op de stickpagina van JDH (wel link) en adidas (geen link, geen pagina).
- **Bewust niet:** geen nieuwe merkfeiten, geen Stag (niet betrouwbaar uit te breiden, besluit 2026-11-22), geen aanpassing van poort of tekst.
- **Betrokken bestanden:** `src/catalog/brandPageDefinitions.ts` en de tests `src/catalog/brandPages.test.ts` en `src/content/brandPage.test.ts`.

## 2026-11-24 — Zoeken in de header: zoekvenster met live resultaten (deel 1)

- **Aanleiding:** de opdracht "snelle, conversiegerichte live-zoekfunctie". Er was al `/zoeken` (server, op merk en model, `noindex`) en het event `search_results`; dit is een uitbouw, geen nieuwbouw.
- **Besluiten eigenaar (2026-11-24):** (1) meten via `trackEvent` (Simple Analytics en PostHog), geen GA4 (de site meet zonder cookies en de privacytekst blijft ongewijzigd) en nooit de ruwe zoektekst; (2) geen popularityScore in versie 1, wel een handmatige lijst populaire zoekopdrachten; (3) een zoekknop in de header die een zoekvenster opent, ook op de computer; (4) `/zoeken` blijft `noindex`; (5) twee PR's: dit deel en daarna de directe antwoorden met het stickwijzer-vangnet.
- **Wat:** zoekknop in de header met Ctrl of Cmd + K, een zoekvenster (native `<dialog>`: focus vast, Esc sluit, op een telefoon beeldvullend met een eigen scrollgebied), resultaten vanaf 2 tekens in drie groepen (sticks 4/3, merken 2/1, kennisbank en blog 3/2, computer/telefoon), populaire zoekopdrachten bij een leeg veld, een melding met link naar de stickwijzer als de index niet laadt, en onderaan "Alle resultaten bekijken" naar `/zoeken`. Enter opent de gekozen rij; zonder keuze een duidelijke modelmatch (minstens twee woorden, elk een heel woord van de naam), anders `/zoeken`.
- **Index:** `/data/zoekindex.json`, bij de build gegenereerd (statisch, ongeveer 50 KB: 109 sticks, 16 merken, 18 artikelen), geladen bij de eerste interactie. Alleen met de hand beheerde sticks; de feed-imports blijven op `/zoeken`. Geen nieuwe serverfunctie.
- **Zoeklogica:** een eigen matcher (`src/search/engine.ts`) in plaats van Fuse.js of Pagefind: bij ongeveer 150 documenten geen dependency nodig. "Low bow" en "lowbow" zijn gelijk, "36,5" en "36.5" ook, een getal moet heel overeenkomen, synoniemen en correcties komen uit `src/search/search-config.json` (met Zod gevalideerd). Score: 70% relevantie, 20% exacte match, 10% titel begint met het eerste woord; geen prijs, winkel of vergoeding. `searchTokens` is verplaatst naar `src/search/tokens.ts` (zelfde gedrag, `/zoeken` gebruikt het nog); de browser haalt zo de catalogus niet binnen.
- **Prijs onder een stick:** dezelfde regels als "Waar te koop": alleen een actuele feedprijs (hooguit 14 dagen, in de browser gecontroleerd) met het aantal winkels, anders de richtprijs gemarkeerd als richtprijs, anders niets. Nooit "goedkoopst", "beste prijs" of korting.
- **Events:** `search` (lengte en aantal resultaten, 800 ms na het typen), `search_no_results` (lengte), `select_search_result` (`resultType` en `itemName`, de openbare naam), en `fromSearch: true` op `retailer_click` als de stickpagina uit een zoekresultaat is geopend (`sessionStorage`, alleen het pad). Geen apart `affiliate_click` of `price_comparison_click`: dat zou dubbel tellen. Het Conversie-rapport kent de nieuwe events nog niet; dat is een vervolgstap.
- **Afwijkingen van de opdracht:** GA4 en `search_term` (hierboven), popularity (hierboven), `stickwijzer_started` en `stickwijzer_completed` met `source=search` en het stickwijzer-vangnet volgen in deel 2, voorbeelden als "Grays GX1000" staan niet in de catalogus en zijn niet overgenomen.
- **De header na de zoekknop (gemeten met headless Chrome, 2026-11-24):** de eerste versie liet de Stickwijzer-knop op de computer naar een tweede rij zakken (de rij kreeg 14 px te weinig bij een venster van 1024 px met scrollbalk) en duwde op een telefoon van 360 px de knoppen buiten beeld. Opgelost zonder iets te verbergen: op de computer (vanaf lg) het logo van 40 naar 36 px en de tussenruimte van 12 naar 8 px; op een telefoon het icoon met "Stickadvies" onder 420 px (in een kleinere letter, vanaf 370 px) en alleen het icoon onder 370 px. Gemeten speling per breedte: 1280 px 39 px, 1024 px met scrollbalk 24 px, 390 px 28 px, 375 px 13 px, 360 px 103 px. Het merklogo op 40 px blijft op tablets staan (640 tot 1023 px).
- **Bewust niet:** geen schoenen en geen feed-sticks in het zoekvenster, geen wijziging aan `/zoeken`, privacytekst, productieconfiguratie of robots.
- **Betrokken bestanden:** `src/search/*`, `src/app/data/zoekindex.json/route.ts`, `src/components/search/SiteSearch.tsx`, `src/components/layout/Header.tsx`, `src/components/ui/RetailerLink.tsx`, `src/lib/analytics/{events,searchContext}.ts`, `src/catalog/search.ts`, `docs/spec/zoeken.md` en de tests.

## 2026-11-24 — Zoeken in de header, deel 2: directe antwoorden en het stickwijzer-vangnet

- **Wat (vervolg op deel 1):** (1) een kort direct antwoord boven de resultaten bij kennisvragen (carbon, beginner, lengte, maat, low bow), met "Lees volledig artikel"; op een telefoon hooguit twee regels. (2) Bij een kennisvraag staan de artikelen vóór de sticks (en één stick minder), zodat minstens één artikel zichtbaar blijft. (3) Nooit een lege zoekervaring: bij nul resultaten "Geen exacte match gevonden. Laat onze Stickwijzer binnen 1 minuut de juiste stick voor je kiezen." met de knop "Start de Stickwijzer". (4) Bij algemene woorden (kind, kinderen, junior, beginner, advies, maat, eerste) onder de resultaten een rustige verwijzing naar de stickwijzer. (5) `source: 'search'` op `quiz_start` en `quiz_complete`.
- **Antwoorden uit de artikelen:** de teksten staan in `src/search/search-config.json` en zijn gebaseerd op de inleiding van het artikel waar de link naartoe gaat. De voorbeeldtekst uit de opdracht ("Meer carbon levert meer slagkracht op maar minder vergevingsgezindheid") is niet overgenomen: geen artikel zegt dat zo, en het is een prestatieclaim. De carbon-tekst volgt het artikel: 0 tot 30% voor beginners en kinderen, rond 50% bij veel clubhockeyers, "meer carbon maakt een stick stijver". Een test controleert dat het artikel bestaat, dat elk getal in het antwoord ook in het artikel staat en dat er geen "altijd", "nooit", "beste" of "garantie" in staat. Lengte en maat noemen bewust geen inchmaten: die staan in de tabel.
- **Wanneer een antwoord verschijnt:** alleen bij een zoekopdracht van hooguit drie woorden en niet als een stick op naam past. Een exacte modelmatch (minstens twee woorden, minstens één daarvan een modelnaam) staat nooit onder een artikel of antwoord. Algemene woorden als "low", "bow", "carbon", "junior" en "indoor" tellen niet als modelnaam: "low bow" is een vraag, geen model (ontdekt bij de test: veel sticks heten "... Low Bow").
- **`binnen 1 minuut`:** de tijdsaanduiding komt uit de opdracht en sluit aan op "In 1 minuut" op `/methodiek`. Is dat niet meer waar (de stickwijzer duurt langer), pas dan beide teksten aan.
- **Meten:** `select_search_result` met `resultType: stickwijzer` en in `itemName` waar de klik vandaan kwam (geen resultaat, algemene zoekterm, zoeken niet beschikbaar). `quiz_start` en `quiz_complete` met `source: 'search'` als de stickwijzer vanuit de zoekfunctie is geopend (30 minuten in `sessionStorage`, gewist bij het afronden). Geen aparte `stickwijzer_started` en `stickwijzer_completed`: de bestaande events houden de rapporten gelijk. Het Conversie-rapport kent `source` nog niet; dat is een vervolgstap.
- **Bewust niet:** geen nieuwe dependency, geen wijziging aan de stickwijzer zelf behalve het veld `source` in de twee events, geen kind-voorselectie in de stickwijzerlink (`?voor=kind`), geen wijziging aan `/zoeken`, privacytekst of productieconfiguratie.
- **Betrokken bestanden:** `src/search/{config,engine}.ts`, `src/search/search-config.json`, `src/components/search/SiteSearch.tsx`, `src/components/stickwijzer/QuizForm.tsx`, `src/lib/analytics/{events,searchContext}.ts`, `docs/spec/zoeken.md` en de tests.

## 2026-11-24 — Conversie-rapport: zoeken, merkpagina's en reekspagina's (deel 1 van 2)

- **Aanleiding:** het Conversie-rapport kende de nieuwe events van de laatste weken niet. Besluiten eigenaar (2026-11-24): een nieuw tabblad "Conversie" in de Marketingstudio (deel 2), versleuteld, en twee PR's. Dit is deel 1: het rapport.
- **Wat:** drie nieuwe delen in het wekelijkse rapport, na "Kliks naar de winkels": **Zoeken in de header** (zoekacties, bezoekers die zochten en die dag naar een winkel klikten, aandeel zonder resultaat, gekozen resultaat per type en per naam, winkelkliks via een zoekresultaat met aandeel en per stick, Stickwijzer-starts en -afrondingen vanuit zoeken), **Merkpagina's** (weergaven, kliks op een stick en doorklik per merk) en **Reekspagina's** (weergaven, winkelkliks en klikratio per reeks, en per reeks en winkel). Een nieuw signaal bij minstens 20 zoekacties waarvan minstens 30% zonder resultaat.
- **Geen zoektekst:** het rapport telt alleen. Het kan niet laten zien welke zoekopdrachten niets opleveren; dat volgt uit het besluit van 2026-11-24 dat de getypte tekst niet in analytics komt. Wil je dat later toch, dan is dat een besluit over de privacytekst (niet nu).
- **Omzet:** het rapport telt winkelkliks met `fromSearch`, geen bestellingen. De netwerken geven aantallen per sub-ID (de plek), niet per bron; bestellingen via zoeken zijn dus niet los te zien.
- **Opbouw:** de zoekopdrachten staan in `src/analytics-report/siteSections.ts` (met `QueryContext`, zodat het dagelijkse script voor de Marketingstudio ze hergebruikt in deel 2); de tellers en tabelhulpen zijn verplaatst naar `src/analytics-report/counts.ts` (zelfde gedrag, `conversion.ts` exporteert ze nog). Elk deel is optioneel: antwoordt PostHog niet, dan staat er een melding en gaat de rest door, zoals bij de social-delen.
- **Gecontroleerd:** lint, typecheck en 2.315 tests. Niet gecontroleerd: een echte run tegen PostHog (dat kan alleen in de workflow, met de sleutel); de opmaak is met voorbeeldcijfers bekeken.
- **Bewust niet:** geen wijziging aan de workflow, het schema of de sleutels; geen nieuwe events; geen bestellingen per bron.
- **Betrokken bestanden:** `src/analytics-report/{counts,siteSections,conversion}.ts`, `scripts/conversion-report.ts`, `docs/analytics.md` en de tests.

## 2026-11-25 — Marketingstudio: tabblad Conversie (deel 2 van 2)

- **Besluiten eigenaar (2026-11-24):** een nieuw tabblad "Conversie" in de Marketingstudio, versleuteld, twee PR's. Dit is deel 2; deel 1 (het rapport) staat op `main`.
- **Wat:** het tabblad toont de laatste 7 dagen (tot en met gisteren, Amsterdam) tegen de 7 ervoor: een stand (bezoekers per dag geteld, Stickwijzer gestart, bezoekers met een winkelklik, winkelkliks, doorklikratio) en kaarten voor het zoeken in de header (zoekacties, aandeel zonder resultaat, doorklik van wie zocht, winkelkliks via een zoekresultaat, Stickwijzer vanuit zoeken, gekozen resultaat per type, meest gekozen, kliks per stick), de merkpagina's en de reekspagina's.
- **Data:** `scripts/daily-metrics.ts` krijgt een eigen bron `conversie` met dezelfde zoekopdrachten als het wekelijkse rapport (`src/analytics-report/siteSections.ts`). Het deel zit in dezelfde versleutelde `dagcijfers.json` en is optioneel in het schema (`Conversie` in `src/marketing/dailyMetrics.ts`), dus oudere bestanden blijven geldig. De leesbare metadata bevat er niets van (test). Mislukt het deel, dan staat het in de log, exitcode 2, en gaan de andere bronnen door.
- **Geen wijziging aan de geplande taak:** de routine Dagbericht kopieert het bestand ongewijzigd, er is geen nieuwe databasecollectie of -regel nodig en geen nieuwe sleutel.
- **Studiopagina** (`social/studio/index.html`): nieuw tabblad na Verkoop, acht tabbladen, cijfertoetsen 1 tot en met 8. Het tabblad Vandaag opent de cijfers zoals eerst en deelt ze met het tabblad Conversie (`window.jhsCijfers`, gebeurtenis `jhs-cijfers`); het tabblad Conversie ontsleutelt niets zelf en schrijft niets. Staten: laden, versleuteld (zonder sleutel), nog geen conversiecijfers (oud bestand), niet gelezen (deel mislukt), alleen voor de eigenaar. Vraag Noor kent de Conversie-cijfers in het gesprek, niet in het dagbericht zelf.
- **Gecontroleerd:** lint, typecheck, 2.326 tests (nieuw: het schema en de metadata, en `conversieTab.test.ts` die alle inline scripts op geldigheid controleert, het tabblad en de router, het escapen, de staten en de tekst). De pagina is in headless Chrome geopend met een nagebootste `window.claude` en echt versleutelde voorbeeldcijfers op 1280 en 390 px: de vier staten (cijfers, versleuteld, oud bestand, deel mislukt) en het tabblad Vandaag (geen regressie). Niet gecontroleerd: een echte run van Dagcijfers tegen PostHog, en de gepubliceerde pagina met echte gegevens.
- **Bewust niet:** geen wijziging aan de workflow, het schema van de routine, de sleutel of de collecties; geen bedragen; geen zoektekst; geen bestellingen per bron.
- **Betrokken bestanden:** `scripts/daily-metrics.ts`, `src/analytics-report/siteSections.ts`, `src/marketing/dailyMetrics.ts`, `social/studio/index.html`, `social/studio/README.md`, `docs/marketing/dagbericht.md` en de tests.

## 2026-11-25 — Winterplan: leeragenda, bouwplan veld en autoriteit

- **Besluit eigenaar (2026-11-25):** de winter is voor leren en opbouwen voor de veldstick-piek na de winter. De zaalsticks blijven op hun plek. Uitgewerkt in `docs/marketing/winterplan-veldseizoen.md`: A de leeragenda, B het bouwplan voor januari tot en met maart, C het plan voor autoriteit.
- **Leeragenda (A):** acht vragen, elk met een bron, een nulmeting, een meetmoment en een beslisregel. Kalender: 2026-12-08 beslismoment voor de drie teruggevallen zaalpagina's (lengtetabel, `/zaalsticks`, `veldstick-zaalhockey`; tot dan niet wijzigen), 2027-01-03 reeks- en merkpagina's, 2027-01-15 zoekgedrag, 2027-01-23 Osaka (#282), 2027-01-31 van zaal naar veld, 2027-02-01 bouwplan definitief. Spelregels: één gedateerde wijziging per pagina per 14 dagen, een wijzigingenkalender, onder 20 gebeurtenissen per cel geen conclusie.
- **Bouwplan (B):** januari gaten vinden (veld-contentkaart, catalogusgaten, technische controle), februari verbeteren wat er staat (`/sticks`, beginnersartikel, merkpagina's en reeksen alleen als de poort haalt), maart bevroren en meten. Geen tien paarpagina's, geen pagina's voor brede termen op positie 50 tot 70, geen nieuwe zaalpagina's.
- **Autoriteit (C):** organisch (besluit 2026-10-12), met clubs als grootste hefboom, de lengtetabel en het printbare materiaal actief aanbieden, hockeycommunities, één persbericht in januari, merken alleen voor specscontrole. Geen gekochte links, geen linkruil, geen nepreviews. Open: waarom de club-outreach op pauze staat en of hij heropent, nulmeting van de verwijzende domeinen door de eigenaar vóór 2026-12-01.
- **Seizoen (Google Trends, Nederland, 5 jaar, 2026-11-25):** de aanname dat maart de grote golf is, klopt niet. Het jaar heeft drie pieken: november (index 83 tot 94, het hoogst, deels cadeau en zaal), augustus en september (58 tot 81) en maart (45 tot 65, het laagst van de drie); dalen in januari en februari (22 tot 37) en juli. De zaalvraag zit alleen in november en december. `veldhockeystick` heeft index 0: mensen zoeken `hockeystick` met een bijvoeging (maat, kind, merk). Gevolgen: maart is de eerste veldtest, augustus en september de hoofdgolf (veld klaar op 2027-07-15), de clubgolven vallen in januari en februari en in mei en juni, en de beslisregels gebruiken de positie en vertoningen gedeeld door de Trends-index in plaats van ruwe vertoningen, omdat vertoningen in december en januari door het seizoen zakken. Kandidaten voor februari: merkpagina's voor The Indian Maharadja en adidas (als de poort haalt) en een test van de titel van `/sticks`. Google Trends is een relatieve index, geen zoekaantallen, en `hockeystick` omvat ook ijshockey en zoekopdrachten zonder koopintentie.
- **Bewust niet:** geen codewijzigingen, geen wijziging van titels, canonicals of robots, geen nieuwe pagina's zonder onderbouwing.

## 2026-11-25 — SEO-kansenrapport, Fase 1 (deel 1 van 2: het rapport)

- **Aanleiding:** het plan `docs/seo-market-intelligence-plan.md` (Fase 0, PR #295) en de besluiten van de eigenaar van 2026-11-25: optie B (bestaande agents uitbreiden, geen nieuw systeem), cijfers alleen versleuteld in de Marketingstudio, een zoekterm zonder cijfers mag in een openbaar issue, goedkeuren met een label, ritme eerste maandag van de maand, en als merkwoorden naast de eigen naam ook The Indian Maharadja en Princess.
- **Wat:** een rekenmodule (`src/seo/opportunities.ts`), een maandscript (`scripts/seo-opportunities.ts`, `npm run seo:opportunities`) en een workflow (`SEO-kansenrapport`, eerste maandag van de maand of met de hand). Het script haalt de Search Console-rijen op voor Nederland (zoekopdracht en pagina: laatste 28 verwerkte dagen, de 28 daarvoor en ongeveer 90 dagen), zoekt per zoekopdracht wat de site zelf aanbiedt (dezelfde zoekmodule als de zoekbalk in de header), en schrijft één versleuteld bestand (`video/studio/state/seo.json` op `social-state`, sleutel `VERKOOP_SLEUTEL`). Geen nieuwe dienst, geen nieuwe afhankelijkheid, geen nieuwe tracking, geen nieuw geheim.
- **Regels (voorstel, te toetsen na de eerste runs):** een niet-merkzoekopdracht met minder dan 10 vertoningen is "Onvoldoende data" (alleen geteld). Per zoekopdracht één actiecode: A bestaande pagina verbeteren (positie minstens 3 plaatsen slechter bij minstens 10 vertoningen in beide perioden, net buiten de eerste resultaten, of hoge positie met bijna geen kliks), B interne links versterken (twee pagina's concurreren, of er is een passende pagina die niet getoond wordt), C nieuwe kenniscontent (informatievraag zonder passende pagina), D vergelijker of productpresentatie (koop- of vergelijkvraag op een pagina die daar niet voor bedoeld is), E en F staan onder "bewust niet" (buiten ons aanbod, of een assortimentsvraag voor de eigenaar). Hooguit vijf aanbevelingen en drie keer "bewust niet". Prioriteit is een rang op vertoningen (hoog, middel, laag), zekerheid volgt het aantal vertoningen in beide perioden. Geen gewogen totaalscore, geen zoekvolumes.
- **Merk en niet-merk:** de lijst staat in één bestand (`src/seo/seoConfig.ts`). Eigen naam (`jouwhockeystick`, met spatie, als `.nl` en met één typefout) telt apart. The Indian Maharadja en Princess (ook in de andere schrijfwijzen) tellen als merkwoord en staan in het rapport onder een eigen kopje, zodat de vraag naar die merken zichtbaar blijft voor de keuze van nieuwe merkpagina's. Osaka, Grays en Brabo zijn niet-merk.
- **Seizoen:** vertoningen volgen het seizoen (Google Trends, geëxporteerd 2026-11-25). Tot Fase 2 de Trends-index toevoegt, is de positie de hoofdmaat en worden vertoningen niet los beoordeeld. Dat staat als notitie in het rapport.
- **Veilig:** het script drukt één statusregel af zonder cijfer, zoekopdracht of pagina (`statusLine`), nooit een HTTP-antwoord of foutdetail, en gebruikt geen `console`. Een test dwingt dat af. De redenen bij een aanbeveling bevatten geen cijfers, zodat ze in deel 2 in een openbaar issue kunnen. Zonder `VERKOOP_SLEUTEL` schrijft het script niets (exit 3). De workflow controleert vlak voor het zetten op de openbare branch dat het bestand alleen metadata zonder cijfers en één versleuteld deel heeft. De historie (basislijnen van eerdere aanbevelingen, twaalf maanden) staat in hetzelfde versleutelde bestand.
- **Afwijking van het plan:** het plan noemde een extra deel in `dagcijfers.json`. In deel 1 staat het rapport in een eigen versleuteld bestand `seo.json`, zodat deze PR de dagelijkse workflow niet aanraakt. Deel 2 laat het dagelijkse script het bestand lezen en meenemen in het versleutelde deel van `dagcijfers.json`; dan hoeft de routine Dagbericht niet te veranderen.
- **Deel 2 (volgt na akkoord):** het tabblad SEO in de Marketingstudio, het meenemen in de dagcijfers, een nummerloos issue per aanbeveling (label `seo-aanbeveling`, goedkeuren met een label) en de evaluatielus (28 dagen na "uitgevoerd" voor en na vergelijken). Tot dan is het bestand er, maar nog niet te openen in de studio.
- **Gecontroleerd:** lint, typecheck (alleen een verouderd, ongetrackt bestand in `.next/types` meldt iets, niet in de code) en 2.363 tests (nieuw: `src/seo/opportunities.test.ts`, 29 tests met synthetische data, gemarkeerd `DEMO — GEEN WERKELIJKE DATA`). Een volledige run van het script met nagemaakte Search Console-antwoorden en een wegwerpsleutel: het bestand is versleuteld, de statusregel bevat geen cijfers, het landfilter Nederland wordt meegestuurd en de rapportinhoud klopt. **Niet gecontroleerd:** een run tegen de echte Search Console; dat kan alleen in de workflow met de geheimen. De eerste geplande run is maandag 2026-12-07; wie wil kan hem eerder met de hand starten.
- **Bewust niet:** geen wijziging aan de bestaande workflows, aan de dagcijfers, aan de studio, aan de sitemap of aan pagina's; geen issue; geen Trends-import (Fase 2); geen nieuwe tracking; geen echte cijfers in de repository.
- **Betrokken bestanden:** `src/seo/{opportunities,seoConfig}.ts`, `src/seo/opportunities.test.ts`, `scripts/seo-opportunities.ts`, `.github/workflows/seo-kansen.yml` en `package.json`.

## 2026-11-25 — SEO-kansenrapport, Fase 1 (deel 2 van 2: studio, issues en evaluatie)

- **Aanleiding:** deel 1 (het rapport) staat op `main` (PR #295). Besluiten van de eigenaar op 2026-11-25: cijfers alleen versleuteld in de Marketingstudio, een zoekterm zonder cijfers mag in een openbaar issue, goedkeuren met een label, ritme eerste maandag van de maand. De eigenaar schreef "start fase 2"; ik heb dat gelezen als dit deel 2 van Fase 1. De Trends-import uit Fase 2 is nog niet gebouwd en vraagt eerst een ankerterm van de eigenaar.
- **Studio:** nieuw tabblad **SEO** (negen tabbladen, cijfertoetsen 1 tot en met 9). Het tabblad tekent het deel `seo` van de versleutelde dagcijfers: de drie vertoningstotalen (niet-merk, eigen naam, merkwoorden), de aanbevelingen met reden, prioriteit, zekerheid en de cijfers van nu, "dit doen we bewust niet", de merkwoorden apart, het effect na 28 dagen en de beperkingen in woorden. Het tabblad ontsleutelt niets zelf en schrijft niets; alles wat het tekent gaat door `esc()` (een zoekterm is door vreemden getypt). Opmaak bekeken met voorbeeldcijfers, op bureaubladbreedte en op de kleinste breedte van een headless browser (geen horizontale overloop).
- **Dagcijfers:** `scripts/daily-metrics.ts` leest het versleutelde `seo.json` (functie `seo`, `SEO_BESTAND`, neergezet door een nieuwe stap in `dagcijfers.yml`), opent het met dezelfde sleutel en versleutelt het opnieuw binnen `dagcijfers.json`. De routine Dagbericht kopieert dus nog één onveranderd bestand. Het deel is optioneel in het schema; een probleem ermee laat de dagelijkse run niet mislukken (het tabblad toont de reden). De leesbare metadata bevat niets uit het rapport; een test bewaakt dat, en dat de workflowcontrole "alleen versleuteld" ongewijzigd is.
- **Issues zonder cijfers:** de maandrun maakt per nieuwe aanbeveling één issue (label `seo-aanbeveling`): pagina, actiecode, zoekopdracht(en), reden in woorden, prioriteit en zekerheid als woord. Geen vertoningen, kliks, posities of percentages (`src/seo/issues.ts`; een test controleert dat de cijfers uit het rapport er niet in staan). Een open issue met dezelfde aanbeveling (merkteken `seo-id`) krijgt geen tweede. De workflow krijgt `issues: write`, een keuze "issues maken: aan of uit" bij een handmatige start en gebruikt alleen het ingebouwde `GITHUB_TOKEN`.
- **Goedkeuren en terugkoppelen:** `seo-akkoord` zegt dat de eigenaar akkoord is, `seo-uitgevoerd` dat de wijziging live staat. Zonder label gebeurt er niets. De maandrun leest de labels en de datum van `seo-uitgevoerd` (`src/seo/evaluate.ts`). Is die datum 28 dagen voorbij en door Search Console verwerkt, dan meet het script dezelfde zoekopdracht opnieuw (Nederland) en zet het oordeel in de versleutelde historie: verbeterd of verslechterd bij minstens één plaats verschil in positie, anders ongeveer gelijk; onvoldoende data bij minder dan 10 vertoningen voor of na; actie D "niet gemeten" (de doorklik naar de winkel is nog niet gekoppeld). Het oordeel is een richting, geen bewijs: seizoen, andere wijzigingen en kleine aantallen verschuiven een positie.
- **Orchestrator:** `docs/orchestrator.md` noemt het label `seo-aanbeveling` als invoer. Een goedgekeurde actie C mag een van de twee content-briefs worden; A, B en D komen onder "Voor jou". De Orchestrator zet zelf nooit de labels. Dit is een wijziging in de instructies van een bestaande agent (alleen tekst, hij maakt nog steeds alleen issues).
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: `src/seo/evaluate.test.ts`, `src/marketing/seoDagcijfers.test.ts`, `src/marketing/seoTab.test.ts`; de test van het tabblad Conversie telt nu negen tabbladen). Twee volledige runs van het script met nagemaakte Search Console- en GitHub-antwoorden en een wegwerpsleutel: de eerste maakte twee issues zonder cijfers en een versleuteld bestand, de tweede (met een als uitgevoerd gelabeld issue en de historie van de eerste) maakte geen tweede issue en zette het oordeel "verbeterd" in de historie. **Niet gecontroleerd:** een run tegen de echte Search Console en GitHub, en het tabblad in claude.ai met echte cijfers (kan pas na de eerste echte run).
- **Bewust niet:** geen wijziging aan de bestaande agents of workflows behalve de ene extra stap in `dagcijfers.yml` en de tekst van het Orchestrator-handboek; geen Trends-import (Fase 2); geen PostHog-doorklik voor actie D (volgt); geen echte cijfers in de repository; de studiopagina is niet gepubliceerd (dat doet de eigenaar na het mergen, of ik op verzoek).
- **Betrokken bestanden:** `src/seo/{evaluate,issues,opportunities}.ts` en tests, `scripts/{seo-opportunities,daily-metrics}.ts`, `src/marketing/{dailyMetrics,conversieTab.test,seoDagcijfers.test,seoTab.test}.ts`, `social/studio/{index.html,README.md}`, `.github/workflows/{seo-kansen,dagcijfers}.yml`, `docs/{orchestrator,decision-log}.md` en `docs/marketing/dagbericht.md`.

## 2026-11-25 — SEO-kansenrapport, Fase 2 (deel 1: Google Trends als seizoenssignaal)

- **Aanleiding:** de eigenaar startte Fase 2 en koos samen met mij de ankerterm. Besluiten op 2026-11-25: anker is `hockeystick`; kleine termen krijgen een eigen export per thema zonder het anker; als eerste vraag voor Fase 2 geldt timing (wanneer beginnen met voorbereiden voor een golf), niet aanbod. De eigenaar leverde dezelfde dag de vier thema-exports (maat, merken, zaal, kopen); die zijn geïmporteerd.
- **Onderbouwing (eerste export, 61 maanden, Nederland, web):** alleen `hockeystick` staat nooit op 0 (laagste maand 26, hoogste 100). De andere termen zijn gemiddeld ongeveer 5 procent van `hockeystick` of minder (osaka 3, zaal 1), staan in 7 tot 51 van de 61 maanden op 0 en komen op 0 tot 8 uit. Bij een waarde van 2 of 3 kan één afrondingsstap 17 tot 25 procent schelen, dus naast het anker zijn ze maand voor maand niet te lezen. Het jaarpatroon van `hockeystick` (volledige jaren 2022 tot en met 2025, jaargemiddelde 100): januari 56, februari 67, maart 104, april 97, mei 87, juni 93, juli 63, augustus 122, september 137, oktober 108, november 182, december 86. Maart is een stap omhoog naar het gemiddelde, geen piek; de hoogtijdagen zijn augustus tot en met oktober en vooral november. Augustus steeg van 50 (2022) naar 85 (2026). `greys hockeystick` was verkeerd gespeld (het merk heet Grays) en `hockeystick dochter` heeft geen volume.
- **Wat is gebouwd:** `src/seo/trends.ts` (CSV lezen en controleren, jaarpatroon, betrouwbaarheid, verwacht seizoenseffect, volgende golf), `src/seo/trendsFiles.ts`, `scripts/trends-import.ts` (`npm run trends:import`) en `data/trends/` met de eerste export (referentie, 2026-11-25). De import weigert wat geen CSV met datums en getallen is, laat termen weg die overal 0 zijn, weigert een dubbele import, laat een nieuwere export van dezelfde vergelijking de oude vervangen en legt de instellingen vast (thema, rol, regio, zoektype, categorie, periode, granulariteit, exportdatum). Handboek: `docs/seo-trends-import.md`.
- **Betrouwbaarheid per term (getoetst op de vijf exports):** een patroon telt als seizoen als de volledige jaren op elkaar lijken (gemiddelde correlatie van de twaalf maanden minstens 0,6). Echte seizoenstermen scoren 0,65 tot 0,99; losse pieken (hockeystick kopen, sale, beste, aanbieding) scoren rond 0. `goed` is een grote term zonder gaten (gemiddeld minstens 20, hooguit 10 procent nullen) met zo'n patroon; `richting` is een term met zo'n patroon die klein is of stille maanden heeft en in minstens 8 maanden een waarde heeft; anders `te klein`. Een term die `te klein` is, krijgt geen piekmaanden. Piekmaanden zijn de maanden die minstens 10 procent boven het jaargemiddelde liggen (hooguit vier). Een thema wordt per term gelezen en nooit opgeteld, omdat de som bij zaal het speelseizoen (zaalhockey) met het koopseizoen (zaalhockeystick) zou mengen.
- **In het rapport:** een deel `seizoen` (versleuteld, optioneel): het verwachte seizoenseffect op niet-merkvertoningen (laatste 28 dagen over de 28 ervoor, uit het gemiddelde jaarpatroon), de werkelijke verandering, de verandering zonder seizoen, de volgende golf met een voorbereidingsvenster en per thema de termen met piekmaanden en betrouwbaarheid.
- **Wat de vier thema-exports laten zien (index, geen aantallen):** maat: `hockeystick maat` en `hockeystick kind` pieken in augustus tot en met november, `hockeystick lengte` ook in maart; `hockeystick junior`, `welke maat hockeystick` en `hockeystick beginner` zijn te klein. Merken: `indian maharadja` is veruit de grootste merkterm (gemiddeld 54, tegen 5 voor adidas en 3 of minder voor de rest) en pieken in juni, augustus, september en november; `adidas hockeystick` volgt hetzelfde patroon; Osaka, Brabo, Grays, Princess, JDH en Nike zijn te klein of hun patroon herhaalt zich niet. Let op: `indian maharadja` is zonder "hockeystick" geschreven en kan dus ook niet-hockeyzoekers bevatten. Zaal: `zaalhockeystick` pieken in oktober tot en met december, `zaalhockey` (spelen) in november tot en met februari, dus het koopseizoen loopt eerder dan het speelseizoen. Kopen: geen enkele term is leesbaar; "kopen", "sale", "beste" en "aanbieding" verschijnen als losse pieken zonder jaarpatroon. Voor koopintentie gebruiken we dus Search Console en niet Trends. Het tabblad SEO heeft een kaart Seizoen. De positie blijft de hoofdmaat; de gecorrigeerde verandering is een richting.
- **Hypothese, niet bewezen:** het venster van 8 tot 4 weken voor een golf staat als hypothese en wordt na een jaar eigen data getoetst. Met het patroon van `hockeystick` is de eerstvolgende golf maart 2027 (voorbereiden van 2027-01-04 tot 2027-02-01), dat sluit aan op het winterplan.
- **Beperkingen:** een relatieve index, geen zoekaantallen; een patroon uit vier jaar kent geen nieuwe ontwikkelingen; `hockeystick` omvat ook ijshockey en knutsels; een lopende maand telt niet mee. Er is geen Trends-API en geen onofficiële koppeling.
- **Openbaar:** Trends-indexen zijn openbare, geaggregeerde gegevens en staan in de repository (`data/trends/`), anders dan Search Console-, PostHog- en affiliategegevens. De eigenaar kan hier bezwaar tegen maken; de bestanden zijn dan te verwijderen zonder gevolg voor de rest.
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: `src/seo/trends.test.ts`, uitbreidingen in `opportunities.test.ts` en `seoTab.test.ts`). Import in proefmodus en echt, en een tweede import van hetzelfde bestand (geweigerd als dubbel). Een volledige run van het maandscript met nagemaakte Search Console-antwoorden, de echte referentie-export en een wegwerpsleutel: het seizoensdeel staat in het versleutelde rapport. De kaart is bekeken met het echte patroon en voorbeeldvertoningen. **Niet gecontroleerd:** een run tegen de echte Search Console, en het tabblad in claude.ai met echte cijfers.
- **Bewust niet:** geen Trends-API of onofficiële koppeling, geen zoekvolumes uit een index, geen beslissing op basis van de gecorrigeerde verandering alleen, geen echte Search Console-cijfers in de repository, geen wijziging aan de seizoensdefinities in `marketing/sites/jouwhockeystick.json` en `docs/orchestrator.md` (die toetsen we met de thema-exports en een jaar data).
- **Betrokken bestanden:** `src/seo/{trends,trendsFiles,seoConfig,opportunities}.ts` en tests, `scripts/{trends-import,seo-opportunities}.ts`, `data/trends/referentie-2026-11-25.json`, `social/studio/index.html`, `src/marketing/seoTab.test.ts`, `package.json`, `docs/seo-trends-import.md` en `docs/marketing/dagbericht.md`.

## 2026-11-25 — SEO-kansenrapport, Fase 3 (deel 1: seizoensagenda, terugkoppeling en social)

- **Aanleiding:** de eigenaar startte Fase 3 en gaf op 2026-11-25 akkoord op: een seizoensagenda uit Google Trends die de Orchestrator leest (1), de seizoenstekst van de Orchestrator corrigeren (2), de kalender klein aanpassen (3), het oordeel in woorden op het issue en daarna sluiten (4), social-ideeën alleen als lijst in de weekplanning (5) en de organische funnel nu meebouwen (6, deel 2 van Fase 3).
- **Seizoensagenda (1):** `docs/marketing/seizoensagenda.md` wordt gemaakt uit `data/trends/` (`npm run trends:agenda`; de import werkt hem ook bij). Hij bevat de golven van het jaar (maanden waarin een gemiddeld jaar minstens 15 indexpunten stijgt), het voorbereidingsvenster (8 tot 4 weken eerder, een hypothese), per thema per term de piekmaanden en wat Trends niet kan zeggen. Geen cijfers van de site, dus openbaar. Een test faalt als het bestand niet klopt met de gegevens. De Orchestrator leest hem in plaats van de losse zin over het seizoen en meldt een verouderde of ontbrekende agenda onder Stand.
- **Seizoenstekst gecorrigeerd (2):** in `docs/orchestrator.md` stond dat het zaalseizoen van december tot en met februari loopt en dat zaalcontent vóór december live moet staan. De data zegt dat het koopseizoen voor zaal in oktober begint (`zaalhockeystick` pieken in oktober tot en met december; het speelseizoen, `zaalhockey`, loopt van november tot en met februari). De tekst zegt nu dat zaalcontent begin oktober live staat. Ook de regel "content die binnen 6 tot 8 weken nodig is" verwijst nu naar het voorbereidingsvenster van de agenda.
- **Kalender (3):** in `marketing/sites/jouwhockeystick.json` loopt "Start veldseizoen" (alleen Nederland) nu van 1 augustus tot 31 oktober in plaats van 15 augustus tot 30 september: augustus stijgt al sterk (index 122 tegen 63 in juli) en oktober ligt nog boven het gemiddelde. Het kan veranderen welk onderwerp de Social-planner in die weken kiest. **Niet aangepast:** het Vlaamse blok (geen Trends-gegevens) en de Veldseizoen-Push (15 augustus tot 15 september, een korte extra-aandachtsperiode); de eigenaar kan vragen die ook te verschuiven.
- **Terugkoppeling (4):** 28 dagen na `seo-uitgevoerd` zet de maandrun het oordeel (verbeterd, ongeveer gelijk, verslechterd, onvoldoende data of niet gemeten) als reactie op het issue, alleen in woorden en zonder cijfers, en sluit het issue. De cijfers blijven in het versleutelde rapport. Komt de kans terug, dan maakt de maandrun een nieuw issue. Mislukt de reactie, dan wordt het issue niet gesloten.
- **Social (5):** een zoekopdracht buiten ons aanbod (actie E) wordt een issue met het label `seo-social`, zonder cijfers. De Orchestrator zet de open issues als lijst onder "Voor jou" (hooguit drie) en werkt ze nooit uit. De Social-planner verandert niet. Een gesloten idee komt niet terug; het label wordt door de maandrun aangemaakt.
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: `seasonAgenda.test.ts`, `seasonRules.test.ts` en uitbreidingen in `evaluate.test.ts`). Twee volledige runs van het maandscript met nagemaakte Search Console- en GitHub-antwoorden: de eerste maakte twee SEO-issues en een social-idee zonder cijfers; de tweede (met een als uitgevoerd gelabeld issue) zette het oordeel in woorden op het issue, sloot het en maakte geen dubbele issues. **Niet gecontroleerd:** een run tegen de echte Search Console en GitHub, en hoe de Orchestrator de nieuwe tekst oppakt (dat blijkt bij zijn eerstvolgende maandagrun).
- **Bewust niet:** geen automatisch goedkeuren of publiceren, geen wijziging aan de Social-planner, geen wijziging aan de Vlaamse kalender, geen toetsing van het voorbereidingsvenster (dat kan pas na een jaar eigen data).
- **Betrokken bestanden:** `src/seo/{seasonAgenda,issues,evaluate}.ts` en tests, `src/seo/seasonRules.test.ts`, `scripts/{trends-agenda,trends-import,seo-opportunities}.ts`, `docs/marketing/seizoensagenda.md`, `docs/orchestrator.md`, `marketing/sites/jouwhockeystick.json`, `docs/seo-trends-import.md`, `docs/marketing/dagbericht.md`, `package.json`.

## 2026-11-26 — Gids "welke hockeystick kopen" versterkt; blog uitproberen gelinkt; kansenrapport volgt de zoekwoordtabel

- **Aanleiding:** het kansenrapport vroeg om `/blog/hockeystick-kopen` te verbeteren voor "welke hockeystick kopen". Die zoekvraag hoort sinds 2026-11-14 bij `/kennis/hoe-kies-je-de-juiste-hockeystick`.
- **Gids:** een antwoordtabel bovenaan (speler, carbon, kromming; de carbongrenzen komen uit de adviesengine), vraagkoppen, de FIH-grens voor de kromming en externe bronnen (FIH, Grays, Intersport). Geen FAQ-opmaak.
- **Blog:** vraagkoppen, minder overlap met de gids, links naar `/sticks` en `/zaalsticks`. Nieuwe links ernaartoe vanuit de gids, "waar koop je" en "kinderen en beginners".
- **Rapport (`seo-kansen-v2`):** zoekwoordtabel `KEYWORD_PAGES` gaat voor; een daling telt alleen als de positie ervoor 20 of beter was.
- **Gevolg voor de meting:** de gids is binnen de afgesproken 4 tot 6 weken na 2026-11-14 opnieuw gewijzigd (besluit eigenaar 2026-11-26), dus het effect van beide wijzigingen is niet te scheiden.

## 2026-11-26 — SEO-kansenrapport, Fase 3 (deel 2: organische funnel voor actie D)

- **Aanleiding:** besluit van de eigenaar op 2026-11-25 (vraag 6 van Fase 3): de organische funnel nu meebouwen, omdat actie D (vergelijker of productpresentatie verbeteren) anders niet meetbaar blijft. Deel 1 staat op `main` (PR 303).
- **Wat:** `src/seo/funnel.ts` (de PostHog-zoekopdracht, het lezen van de rijen en het oordeel). De maandrun vraagt PostHog per landingspagina hoeveel bezoekers uit Google (een Google-herkomst, geen `utm_source`, niet de eigen site) dezelfde Amsterdamse dag minstens één `retailer_click` deden. Alleen de live site, geen bots (hetzelfde filter als de dagcijfers). Een bezoeker is één browser op één dag, want PostHog is cookieloos; de funnel bestaat dus alleen binnen één dag. Een winkelklik is geen bestelling.
- **In het rapport:** een optioneel deel `funnel` (versleuteld): het totaal en de drukste landingspagina's met minstens 5 bezoekers (hooguit 15). Het tabblad SEO heeft de kaart "Organisch verkeer naar winkelklik". Een D-aanbeveling krijgt de doorklik van zijn pagina als basislijn (`funnel`, en `funnelBasislijn` in de historie).
- **Meting van actie D:** 28 dagen na `seo-uitgevoerd` vraagt het script PostHog naar dezelfde pagina in die 28 dagen. Verbeterd of verslechterd bij minstens 2 procentpunt verschil in doorklik én minstens een kwart verschil ten opzichte van de oude doorklik, met minstens 20 bezoekers uit Google voor en na; anders onvoldoende data. Zonder basislijn of zonder antwoord van PostHog: niet gemeten, met de reden in woorden. De drempels zijn voorstellen, nog niet aan data getoetst. Het oordeel komt op het issue als woord (zoals bij A, B en C) en in het tabblad staat de doorklik voor en na.
- **Veilig:** de maandrun krijgt dezelfde leessleutel van PostHog (`POSTHOG_PERSONAL_API_KEY`, variabele `POSTHOG_PROJECT_ID`) als de dagcijfers; er komt geen nieuw geheim bij. Een fout van PostHog wordt nooit afgedrukt (die kan een deel van de zoekopdracht bevatten): het log krijgt één vaste zin en de funnel blijft die maand weg. Het rapport zelf wordt gewoon geschreven. Cijfers staan alleen versleuteld in het rapport, nooit in een issue.
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: `src/seo/funnel.test.ts`, uitbreidingen in `seoTab.test.ts`). Twee volledige runs van het maandscript met nagemaakte Search Console-, GitHub- en PostHog-antwoorden en een wegwerpsleutel: de eerste legde de funnel en de basislijn van een D-aanbeveling vast; de tweede (met dat issue als uitgevoerd gelabeld) oordeelde "verbeterd" op de doorklik, zette dat als woord op het issue en sloot het. Een run zonder PostHog-sleutel schrijft het rapport zonder funnel en drukt de vaste zin af. De kaart is bekeken met voorbeeldcijfers, ook met een script-achtige paginanaam (komt als tekst). **Niet gecontroleerd:** de zoekopdracht tegen de echte PostHog (de HogQL is niet tegen de echte omgeving geprobeerd; de eerste echte run is die test) en een run tegen de echte Search Console en GitHub.
- **Bewust niet:** geen nieuwe tracking of events (alleen bestaande `$pageview` en `retailer_click`), geen cookie of koppeling tussen dagen, geen bestellingen of commissie, geen wijziging aan de dagcijfers of aan een bestaande agent.
- **Betrokken bestanden:** `src/seo/{funnel,opportunities,evaluate}.ts` en tests, `scripts/seo-opportunities.ts`, `.github/workflows/seo-kansen.yml`, `social/studio/index.html`, `src/marketing/seoTab.test.ts` en `docs/marketing/dagbericht.md`.

## 2026-11-26 — SEO-kansenrapport: eerste echte run, twee fouten rechtgezet

- **Aanleiding:** de eerste echte run van de workflow "SEO-kansenrapport" (2026-11-26, door de eigenaar gevraagd) slaagde: het rapport is versleuteld op `social-state` gezet, de PostHog-funnel gaf cijfers (de vaste zin "PostHog gaf geen cijfers" stond niet in het log) en er kwamen twee SEO-issues en twee social-ideeën bij. De cijfers in het rapport heb ik niet gezien (de sleutel hoort niet in een chat); beoordeeld zijn alleen de openbare issues.
- **Fout 1, onterechte social-ideeën:** "zaalsticks" en "verschil veldhockey zaalhockey stick" werden als "buiten ons aanbod" gemeld, terwijl `/zaalsticks` en een artikel over het verschil bestaan. De zoekmodule vindt een zoekopdracht alleen als alle woorden bij een stick, merk of artikel passen. Nu geldt daarna: een woord dat naar een categoriepagina wijst (zaal of veld, `CATEGORY_WORDS` in `src/seo/seoConfig.ts`) is een categorie-aanbod, en een woord van minstens vier letters dat iets van ons vindt maakt het een "verwant" aanbod zonder pagina. Alleen een zoekopdracht waar niets van ons bij past blijft actie E.
- **Fout 2, hoofdpagina bij concurrerende pagina's:** een B-issue noemde de pagina die het meest getoond werd, ook als dat een minder passende pagina was (`/clubs` voor "hockeystick maat kind"). De hoofdpagina is nu de pagina die onze eigen zoekmodule voor die zoekopdracht noemt, als die bij de concurrenten zit; anders de meest getoonde. Het issue en de studio noemen ook de concurrerende pagina's ("Concurreert met"), zonder cijfers. De reden is niet meer "twee" maar "meer dan één" pagina.
- **Regelset:** `seo-kansen-v3` (de hoofdpagina bij B kan anders uitkomen). Een aanbeveling met een andere hoofdpagina krijgt een ander id: de maandrun maakt dan een nieuw issue naast het oude. Het oude issue kan de eigenaar sluiten.
- **Open issues van de eerste run:** de twee onterechte social-ideeën (#309, #310) en B op `/clubs` (#307) zijn niet aangeraakt; sluiten is aan de eigenaar. Een gesloten idee komt niet terug.
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: vijf tests in `opportunities.test.ts` en een in `seoTab.test.ts`). **Niet gecontroleerd:** de nieuwe herkenning tegen de echte zoekopdrachten (dat blijkt bij de volgende run).
- **Betrokken bestanden:** `src/seo/{opportunities,seoConfig,issues}.ts`, `scripts/seo-opportunities.ts`, `social/studio/index.html` en de tests.

## 2026-11-26 — Tabblad SEO: knop naar het GitHub-issue

- **Aanleiding:** de eigenaar vroeg of goedkeuren ook vanuit de Marketingstudio kan, in plaats van met een label in GitHub. Gekozen is optie 1 (een snelle link); optie 2 (een knop "Goedkeuren" die via de Uitvoerder het label zet) is niet gebouwd, omdat de Uitvoerder een routine in claude.ai is die ik niet kan aanpassen of testen.
- **Wat:** elke aanbeveling in het tabblad SEO heeft een link "Open issue #N in GitHub", en elk social-idee "Open het idee in GitHub". Het label `seo-akkoord` zet de eigenaar daar zelf. De pagina schrijft niets naar GitHub en bewaart geen sleutel (een Studio-pagina is niet de plek voor een GitHub-sleutel).
- **Hoe het nummer in het rapport komt:** de maandrun schrijft eerst het versleutelde rapport, maakt dan de issues en schrijft daarna het rapport nog eens met de issuenummers erin (`issue` bij een aanbeveling en bij een social-idee, in `withIssueNumbers`). Zo gaat het rapport niet verloren als GitHub een fout geeft. Bestaande open issues van eerdere runs worden ook gekoppeld, ook bij een run met "issues maken: uit". Het nummer staat alleen in het versleutelde rapport en niet in de tekst van een issue.
- **Goedkeuren doet zelf niets:** het label is een markering. De Orchestrator zet goedgekeurde SEO-kansen onder "Voor jou"; de pagina aanpassen gebeurt daarna in een sessie met Claude (alleen bij actie C kan de Orchestrator er een brief van maken).
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: vier tests voor de nummers in `evaluate.test.ts` en drie voor de knop in `seoTab.test.ts`). Twee volledige runs met nagemaakte antwoorden: de eerste koppelde de nieuw gemaakte issues, de tweede (zonder nieuwe issues) de bestaande; het bestand heeft dezelfde sleutels als voorheen, dus de controle "alleen versleuteld" slaagt. De kaart is bekeken met voorbeeldnummers. **Niet gecontroleerd:** de link in claude.ai zelf (een artifact kan externe links beperken) en een echte run.
- **Betrokken bestanden:** `src/seo/{opportunities,issues}.ts`, `scripts/seo-opportunities.ts`, `social/studio/index.html` en de tests.

## 2026-11-26 — SEO-kansenrapport: tweede echte run, twee punten bijgesteld

- **Aanleiding:** de tweede echte run (2026-11-26, na de fix van die ochtend) maakte drie B-issues (#313, #314, #315) en één social-idee (#316). De fix van die ochtend werkte (de zaalzoekopdrachten zijn geen social-idee meer en de issues noemen de concurrerende pagina's), maar twee punten klopten nog niet.
- **Punt 1, schoenen:** "zaalhockeyschoenen" werd een social-idee, terwijl `/hockeyschoenen` bestaat. De categoriewoorden hebben nu een schoenenregel (`/hockeyschoenen`, vóór de zaalregel, omdat "zaalhockeyschoenen" een schoenenvraag is en geen zaalstickvraag).
- **Punt 2, hoofdpagina:** B-issue #313 koos de catalogus `/zaalsticks` als hoofdpagina voor "verschil veldhockey zaalhockey stick", terwijl `/kennis/veldstick-zaalhockey` het antwoord is. Bij een vraag of vergelijking (intentie informatie of vergelijken) is de hoofdpagina nu een kennispagina als een van de concurrenten dat is. De zoekmodule gaat nog steeds voor; een koopzoekopdracht houdt de meest getoonde pagina.
- **Open issues:** #313 en #316 zijn niet aangeraakt. Met de bijstelling zou de maandrun voor #313 een ander issue maken (een andere hoofdpagina geeft een ander id); de eigenaar kan #313 en #316 sluiten.
- **Gecontroleerd:** lint, typecheck en alle tests (nieuw: vier tests in `opportunities.test.ts`). **Niet gecontroleerd:** de nieuwe regels tegen de echte zoekopdrachten (dat blijkt bij de volgende run).
- **Betrokken bestanden:** `src/seo/{opportunities,seoConfig}.ts` en `src/seo/opportunities.test.ts`.

## 2026-11-26 — Decathlon als partner via Odyssey Partnerships, stap 1: de feed bekijken

- **Opdracht eigenaar (2026-11-26):** Decathlon toevoegen als partnerwinkel. De eigenaar heeft een akkoord van Decathlon; het programma loopt via Odyssey Partnerships. Het programma staat nog niet als goedgekeurd met nummers in dit logboek: dat volgt bij stap 2, zodra de voorbeeldlink en de ID's er zijn (regel "Commerce" in `CLAUDE.md`).
- **Wat bekend is:** de documentatie van Odyssey beschrijft een trackinglink via `artemis.odysseyattribution.co/l/<gecodeerd>` (publisher-ID, adverteerder-ID, contract-ID en bestemming) met UTM-tags (`utm_source=Odyssey_Partnerships`, `utm_medium=affiliate`, een campagne en een `utm_content` per plek). Het dashboard heeft drie productfeeds voor Decathlon NL ("Main products", "Main Products (New)", "Bestsellers"), als XML met een link met handtekening. De programmapagina van Decathlon zelf was niet te lezen (HTTP 403): commissie, cookieduur en voorwaarden zijn dus niet geverifieerd en komen van de eigenaar.
- **Wat is gebouwd:** een alleen-lezen controle van de feed (`scripts/decathlon-feed-check.ts`, `src/lib/feedSample.ts`, handmatige workflow "Decathlon-feed (controle)"). Hij leest de feed als stream, zoekt welke tag één product is, telt hockeysticks en -schoenen, noemt de velden (EAN, prijs, voorraad, link) en toont een paar voorbeelden. Hij schrijft niets naar de site, de catalogus of een issue.
- **Veilig:** de feed-URL heeft een handtekening en staat als GitHub-secret `ODYSSEY_FEED_URL`. Het script drukt hem nooit af: een fout geeft alleen een vaste zin en de HTTP-status, en een sleutel of handtekening in een link in het rapport wordt vervangen door `***`. Een test dwingt dat af, ook voor het script en de workflow (alleen-lezen, handmatig).
- **Gecontroleerd:** lint, typecheck en alle tests. Het script is ook gedraaid tegen een lokale nagemaakte feed (goede link, foute link, geen secret en onbereikbaar): geen enkele uitvoer bevat de link of de handtekening. Daarbij bleek dat Node de TypeScript-schrijfwijze "parameter als veld" niet kan lezen; dat is aangepast. **Niet gecontroleerd:** de echte Decathlon-feed (de structuur is nog niet gezien).
- **Wat volgt:** de eigenaar zet het secret en start de workflow; daarna bouwt stap 2 de koppeling (links, knop, prijs en voorraad uit de feed, koppelen alleen op EAN of met de hand bevestigd) op wat de feed blijkt te bevatten.
- **Bewust niet:** nog geen knop, geen prijzen en geen tekst op de site, geen wijziging aan `retailers.ts`, de catalogus of de privacyverklaring.
- **Betrokken bestanden:** `scripts/decathlon-feed-check.ts`, `src/lib/feedSample.ts` (+ test), `.github/workflows/decathlon-feed-check.yml` en `package.json`.

## 2026-11-26 — Marketingstudio: Stack en Week bijgewerkt

- **Opdracht eigenaar:** de onderdelen toevoegen die op de kaart ontbraken.
- **Wat:** het tabblad Stack heeft vier nieuwe blokken (Dagbericht, Noor, Reactie-wachter, SEO-kansenrapport) met hun verbindingen; de kaart is daarvoor hoger. Het tabblad Week noemt hun schema onder "Niet aan een dag gebonden" en heeft stand 26 november.
- **Keuze:** het SEO-kansenrapport staat als agent op de kaart, al werkt het met vaste regels en zonder AI-model; de toelichting zegt dat.
- **Bewust niet:** geen blokken voor Technical SEO en Geplande publicatie; geen andere tabbladen of schema's gewijzigd. De pagina is niet gepubliceerd.
- **Betrokken bestanden:** `social/studio/index.html` en dit logboek.

## 2026-11-26 — Decathlon als zesde partnerwinkel (Odyssey Partnerships), stap 2: sticks

**Opdracht eigenaar (2026-11-26):** Decathlon koppelen via Odyssey Partnerships. Besluiten van de eigenaar: sticks die alleen Decathlon verkoopt komen als `noindex`-pagina (zoals bij de andere winkels); de feed zegt maar bij weinig regels iets over voorraad, en de prijs uit de feed gaat toch in "Waar te koop", met de bestaande regel dat voorraad en maat bij de winkel te controleren zijn; verzendkosten volgens de aangeleverde gegevens; een voorstel voor de privacytekst, nog niet in de site.

**Het programma (goedgekeurd door de eigenaar, gezien in het dashboard):**
- Adverteerder Decathlon NL, **contract-ID 1318, status ACTIVE, aangemeld en actief sinds 2026-11-26**. Beloning **CPS 5,1%** van het netto verkoopbedrag per "Qualified Sale"; het retourvenster staat op 0 dagen. De vergoeding speelt geen rol in de volgorde of het advies en staat niet in de site (regel "Commerce").
- Het contract (Affiliate Marketing Agreement, februari 2026, aanvulling 2026-11-26) bepaalt onder meer: de commissie hangt af van de "Incrementality" die Odyssey bepaalt; Decathlon mag de vergoeding aanpassen en het contract zonder opzegtermijn beëindigen; de samenwerking moet duidelijk worden vermeld; **niet bieden op merknamen van Decathlon als zoekwoord**; logo's niet aanpassen en het merk niet vermengen met ons eigen; geen bots of kunstmatig verkeer; op verzoek cijfers over bereik en kliks aanleveren. **Bijlage 1: voor productgegevens (prijs, specificaties, beeld) moet de productfeed van Odyssey worden gebruikt en regelmatig worden gesynchroniseerd.** Dat past bij onze opzet: alle Decathlon-gegevens komen uit die feed, wekelijks, en een prijs ouder dan 14 dagen verdwijnt vanzelf.

**Links:** Odyssey meet met UTM-tags op de eigen productpagina van de winkel, geen omleiding: `https://www.decathlon.nl/p/<slug>/<id>/<variant>?utm_source=Odyssey_Partnerships&utm_medium=affiliate&utm_campaign=2715`, zoals de URL Builder in het dashboard en de productfeed ze maken. Wij voegen `utm_content` toe met de plek op de site, zoals het sub-ID bij de andere winkels. Alleen een echte productpagina (`/p/…`), nooit een zoek- of categoriepagina. Geen API-token nodig; de `artemis`-links uit de documentatie van Odyssey zijn niet gebruikt.

**Feed (gezien via de handmatige controle van stap 1, 2026-11-26):** XML, 63.212 regels, één per maat of lengte, met per regel een **EAN**, prijs, link en verzendkosten (€3,95). Wat een product is, zegt het categoriepad ("Hockey>Hockeysticks>…"); veld of zaal kan alleen de naam zeggen. Het voorraadveld is bij maar 2 van de 66 stickregels gevuld en de betekenis is niet gedocumenteerd.

**Wat is gebouwd (alleen sticks; schoenen volgen in een volgende stap):**
1. **Links en winkel** (`src/lib/retailers.ts`): `RetailerId` `decathlon`, `decathlonTrackingUrl`, `isDecathlonProductPage`, het winkelrecord, verzendkosten en de partnervermelding overal waar de winkels staan (footer, Over ons, methodiek, clubs, artikel, catalogus en lijsten, productmelding).
2. **Feed** (`src/catalog/decathlonFeed.ts`): rijen per pagina samenvoegen, alleen de stickcategorie, geen keepersticks, lengtes in inches, de lengtes die niet uitverkocht zijn. Een voorraadveld met "geen" telt als uitverkocht; een leeg veld telt als "in het assortiment", en het rapport toont wat het veld echt zegt, zodat we de betekenis kunnen bijstellen.
3. **Koppelen** (`scripts/decathlon-feed.ts`, `npm run decathlon:feed`): eerst op **EAN** via de PassaHockey-feed (zekere koppeling), dan op naam; een twijfelgeval krijgt nooit een knop en staat in het rapport om met de hand te bevestigen (`src/catalog/offers/decathlonConfirmed.ts`). Nooit op een gok, nooit op alleen een naam zonder dat merk, model, bow en modeljaar kloppen.
4. **Alleen bij Decathlon:** `noindex`-pagina's in `src/catalog/imported/decathlon.ts`, met dezelfde import als de andere winkels. Merken die niet in onze catalogus staan (de eigen merken van Decathlon, zoals Kipsta, en Dita) worden overgeslagen en in het rapport genoemd; dat een merk erbij komt is een apart besluit.
5. **Wekelijkse sync:** een nieuwe stap in `passa-sync.yml` na Daka, met de feed-URL uit het GitHub-secret `ODYSSEY_FEED_URL` (die URL heeft een handtekening en wordt nooit afgedrukt). De eerste echte gegevens komen met de eerstvolgende sync-PR; tot dan staan de bestanden leeg.

**Verzendkosten:** altijd €3,95, bronnen de productfeed en de productpagina (gratis verzending voor **Members** vanaf €60 en gratis retourneren, gezien door de eigenaar op 2026-11-26). We nemen niet aan dat een bezoeker Member is, zodat een totaal nooit te laag is. De verzendpagina van Decathlon zelf (`help.decathlon.nl`) was voor ons niet te lezen (HTTP 403). De retourtermijn is nog niet nagekeken en staat zo in het artikel.

**Black Friday-pagina:** Decathlon staat erop als "nog niet nagekeken" (decathlon.nl is voor ons niet te lezen, de eigenaar heeft de actiepagina nog niet bekeken).

**Verkooprapport:** nog niet. Odyssey heeft een Data API met een bearer-token (rapportage per `utm_content`); dat token zou een GitHub-secret worden en is een apart besluit.

**Privacyverklaring: niet gewijzigd (alleen op opdracht van de eigenaar).** Er komt een voorstel in een eigen PR. **Volgorde:** de eerste sync-PR met Decathlon-knoppen mag pas worden gemerged nadat de privacytekst is bijgewerkt, want met die knoppen verwijst de site naar een nieuwe partij die UTM-tags meegeeft.

**Gecontroleerd:** lint, typecheck en alle tests (nieuw: `src/catalog/decathlonFeed.test.ts` met 25 tests en vier gevallen in `offers.test.ts`; bestaande tests voor de lijsten van winkels zijn bijgewerkt). Het script is gedraaid op een lokale nagemaakte feed van ruim 10.000 regels: het vond de stickpagina's, importeerde de merken uit onze catalogus en meldde de rest. **Niet gecontroleerd:** de echte feed met dit script (de feed-URL staat alleen in GitHub), de koppeling op EAN met echte PassaHockey-gegevens, en hoe het voorraadveld echt werkt. De eerste sync-PR laat dat zien.

**Voorstel voor de privacyverklaring (versie 1.8; niet doorgevoerd, alleen op opdracht van de eigenaar):**
1. In de zin over productfoto's en logo's: "(bol.com, PassaSports, Plutosport, HockeyCity en Daka)" wordt "(bol.com, PassaSports, Plutosport, HockeyCity, Daka en Decathlon)".
2. In de zin "Als je doorklikt naar …": "Decathlon" erbij. Onze links bevatten alleen de plek op onze site; dat blijft zo (`utm_content`).
3. Een nieuwe alinea na die over Daka: "De links naar Decathlon lopen via het affiliatenetwerk Odyssey Partnerships. Onze link gaat rechtstreeks naar decathlon.nl en bevat vier markeringen in het adres: de naam van het netwerk, het soort verwijzing (affiliate), een campagnenummer en de plek op onze site. Decathlon en Odyssey Partnerships gebruiken die markeringen om een aankoop aan ons toe te schrijven; daarvoor kunnen op decathlon.nl cookies of vergelijkbare technieken worden gebruikt, volgens het cookiebeleid van Decathlon. Koop je iets, dan verwerkt Decathlon je bestelling volgens zijn eigen privacybeleid. Wij zien alleen kliks en aankopen, zonder gegevens over wie je bent."
4. De test `privacy.test.ts` (alle partnerwinkels en het netwerk erachter) krijgt Decathlon en Odyssey Partnerships erbij.
**Nog te controleren door de eigenaar vóór het doorvoeren:** hoe Odyssey Partnerships precies meet (cookies, welke gegevens) staat niet in de documentatie die wij konden lezen; de tekst hierboven is daarom bewust algemeen. Controleer het privacybeleid van Odyssey en vul aan als dat meer zegt.

**Aanvulling (2026-11-26, na de eerste review van de eigenaar):**
- **"Winkelprijzen van 5 partnerwinkels" op `/zaalsticks`:** dat getal wordt berekend uit de winkels die voor minstens één zaalstick een aanbod hebben. Tot de eerste sync zijn er nog geen Decathlon-gegevens, dus het blijft 5; zodra een zaalstick een Decathlon-knop heeft, staat er 6. Geen tekst om aan te passen.
- **Het aantal zaalsticks (158 van 14 merken) is gedaald door de sync van 2026-11-25, niet door deze wijziging.** Gemeten op de commits van de syncs: op 2026-11-18 180 zaalsticks (29 met de hand gecontroleerd, 114 uit PassaHockey, 2 Plutosport, 22 HockeyCity, 13 Daka), op 2026-11-25 158 (31, 88, 3, 21, 15). De PassaHockey-import daalde met 26: de feed noemt alleen sticks die op voorraad zijn, dus uitverkochte sticks verdwijnen. Decathlon voegt pas sticks toe bij de eerste sync.
- **Merken van Decathlon:** de merkenpagina toont alleen merken met een profiel in `src/content/brands.ts` (en sticks in de catalogus); een nieuw merk in de feed verschijnt dus niet vanzelf. Welke merken Decathlon voert is nog niet bekend (de controle gaf alleen voorbeelden). De controle van de feed telt daarom nu per merk de productpagina's van sticks en schoenen en zegt of het merk in onze catalogus staat; het categoriepad van de feed bepaalt wat een stick of schoen is (een sticktas of ijshockeyschaats telt niet meer mee). Het importrapport noemt de ontbrekende merken met aantallen. Een merk toevoegen vraagt een profiel met bronnen van de eigen merksite (regel "Merkpagina's"); dat volgt zodra we de lijst kennen.

**Bewust niet:** schoenen (volgen), sticks van merken die niet in de catalogus staan, een knop bij een twijfelgeval, een Member-verzendprijs, een vergoeding of commissie in de site, een Odyssey-API-token, wijzigingen aan de privacyverklaring.

**Betrokken bestanden:** `src/lib/retailers.ts`, `src/catalog/{decathlonFeed,index,types,feedDates,plutosportImport}.ts`, `src/catalog/offers/{index,decathlon,decathlonConfirmed}.ts`, `src/catalog/imported/decathlon.ts`, `scripts/decathlon-feed.ts`, `package.json`, `.github/workflows/passa-sync.yml`, `src/content/{articles/waar-koop-je-een-hockeystick,blackFriday,methodiek,partnerLinks,linkPolicy,clubs,veld,zaal,catalogLists}.ts`, `src/content/schoenenwijzer/resultCopy.ts`, `src/components/{layout/Footer,ui/ProductNotice,catalog/ProductDetail,catalog/ImportedSticks,stickwijzer/RecommendationCard,zaal/IndoorFinder}.tsx`, `src/app/{over-ons,methodiek}/page.tsx`, `CLAUDE.md`, `docs/analytics.md` en de tests.

## 2026-11-26 — Decathlon: merken Korok en Dita op de merkenpagina
- **Aanleiding:** de eigenaar vroeg of de merkenpagina is aangepast op de merken die Decathlon voert (nee, dat was nog niet gebeurd). De controle van de feed (workflow "Decathlon-feedcontrole", 2026-11-26) telde per merk de productpagina's: Korok 12 sticks, Dita 9 sticks, adidas 2 sticks en 6 schoenen, Grays 3 schoenen, Asics 1 schoen. Alleen adidas en Grays staan al in de catalogus.
- **Gekozen:** de merken **Korok** en **Dita** zijn toegevoegd aan de merklijst (`brandSchema`), met een profiel in `src/content/brands.ts` en de naam in de Decathlon-feed (`korok`). Ze verschijnen op `/merken` zodra de eerste Decathlon-sync sticks van die merken importeert; de pagina toont alleen merken met sticks in de catalogus. Asics volgt bij de stap voor schoenen.
- **Bronnen (bijgewerkt na opmerking eigenaar):** beide merken hebben geen eigen site meer: Dita is door Decathlon overgenomen en Korok is een huismerk van Decathlon. De bron is het persbericht van Decathlon van 9 december 2019 (`decathlon-united.media/media/decathlon-hockey-dita`) en voor Korok ook de mediapagina `…/sportfolios/korok-dita.html`. Overgenomen, met bronvermelding in de tekst: Dita is volgens het persbericht in 1896 opgericht en in de jaren tachtig door de familie Kruize naar Nederland gebracht, Decathlon bereikte overeenstemming over de overname van All Weather Sports, en de levering aan hockeyspeciaalzaken blijft bij All Weather Sports; het Korok-assortiment is door Decathlon zelf ontwikkeld. Niet overgenomen: wie nu de eigenaar of verdeler is (de bron is van 2019, de afronding en datum staan er niet in) en een oprichtingsjaar of herkomst van Korok. Eerder gevonden jaartallen voor Dita (1891) staan niet in een bron en zijn niet gebruikt. Het gezochte adres van Dita (ditahockey.com) verwees naar een domeinverkoper.
- **Gevolg:** de vraag "wat is je huidige merk" in de stickwijzer biedt Korok en Dita nu ook aan, net als elk ander merk in de lijst. Sticks van deze merken blijven `noindex` tot ze met de hand zijn verrijkt, zoals alle feedsticks.
- **Open:** Asics (schoenen) volgt bij de schoenenstap.

## 2026-11-26 — Privacyverklaring 1.8: Decathlon en Odyssey Partnerships
**Opdracht eigenaar (2026-11-26):** "Privacy is goed, dus pas de tekst toe": het voorstel uit de entry "Decathlon als zesde partner" is doorgevoerd.

- **Wat staat er nu in** (sectie "Afbeeldingen en links van derden"): Decathlon staat bij de winkels waarvan we productfoto's en logo's laden en bij de zin over doorklikken. Een nieuwe alinea na die over Daka zegt dat de links via Odyssey Partnerships lopen, rechtstreeks naar decathlon.nl gaan met vier markeringen in het adres (netwerk, soort verwijzing, campagnenummer, plek op onze site), dat Decathlon en Odyssey die gebruiken om een aankoop aan ons toe te schrijven, dat daarvoor op decathlon.nl cookies of vergelijkbare technieken kunnen worden gebruikt volgens het cookiebeleid van Decathlon, en dat wij alleen kliks en aankopen zien. Versie 1.8, datum 2026-11-26.
- **Wat niet klopt als we het anders schrijven:** er staat niet dat Odyssey zelf cookies plaatst of welke gegevens het netwerk precies vastlegt; dat staat niet in de documentatie die we konden lezen. De tekst blijft daarom algemeen. Controleer bij gelegenheid het privacybeleid van Odyssey en meld het als er meer in staat.
- **Tests:** `privacy.test.ts` en `shoe-advice/wizard.test.ts` kennen versie 1.8 en de nieuwe alinea.
- **Volgorde:** hiermee is de voorwaarde uit de vorige entry vervuld. De eerste PassaHockey-sync met Decathlon-knoppen mag na deze PR worden gemerged.
- **Betrokken bestanden:** `src/content/privacy.ts`, `src/content/privacy.test.ts`, `src/shoe-advice/wizard.test.ts`.

## 2026-11-26 — Decathlon: carbonpercentage uit de titel lezen (gevonden in de eerste sync)
- **Aanleiding:** de eerste Decathlon-sync (PR #324) importeerde 22 sticks, maar elk niveau was op de prijs geschat, met de zin "carbonpercentage onbekend". Het percentage staat bij de meeste sticks gewoon in de titel ("Korok Fh995 … 95% carbon"). De importfunctie gaf de import een lege specificatietekst en een lege beschrijving mee, en de carbonlezer leest alleen die twee. Gevolg: dezelfde 30% carbon was bij de ene stick "beginner" en bij de andere "gevorderd", en een hogere prijs gaf een hoger niveau. Dat is tegen de regel van de eigenaar van 2026-11-08 (het niveau volgt alleen het carbonpercentage, nooit de prijs).
- **Gekozen:** de import krijgt de titel als specificatietekst en de beschrijving uit de feed. Het carbonpercentage, de bron ("Decathlon vermeldt een carbonpercentage van …") en het niveau volgen dan dezelfde regels als bij de andere winkels, inclusief de controle op een onwaarschijnlijk percentage bij een lage prijs. De naammatching leest deze velden niet en verandert niet.
- **Gevolg voor de lopende sync:** PR #324 bevat de verkeerde niveaus. Volgorde: deze PR mergen, #324 sluiten zonder te mergen en de workflow "PassaHockey-sync" opnieuw starten.
- **Test:** `decathlonFeed.test.ts` controleert dat uit de titel 85% carbon wordt gelezen.
- **Betrokken bestanden:** `src/catalog/decathlonFeed.ts` (+ test).

## 2026-11-26 — Decathlon: schoenen
**Opdracht eigenaar (2026-11-26):** "Bouw het punt van de schoenen eerst" (vervolg op de Decathlon-entry hierboven).

- **Wat de feed heeft:** 10 schoenpagina's (adidas 6, Grays 3, Asics 1), met een EAN op elke regel, de maat als EU-maat ("42") en het categoriepad `Hockey>Hockeyschoenen>…`. Dat pad zegt niets over veld of zaal. De eerder genoemde ±49 waren regels, geen pagina's. De proefrun op de echte feed (zelfde dag) gaf: 4 pagina's met een gedeelde EAN bij een model dat we al tonen, 6 alleen bij Decathlon.
- **Gekozen (zelfde regels als Daka en HockeyCity):**
  - Koppelen alleen op **EAN**, nooit op naam. Dezelfde naam als een model dat we al tonen zonder gedeelde EAN wordt niet geïmporteerd en staat in het rapport.
  - Veld of zaal alleen als de titel het zegt ("indoor", "zaal"); de categorie van Decathlon is geen bron. Alle overige eigenschappen blijven onbekend, het model is `noindex` tot het met de hand is verrijkt, en de maten hebben de bron "productfeed van Decathlon" met datum.
  - **Voorraad:** een pagina telt als leverbaar als een regel niet "geen voorraad" zegt (dezelfde keuze als bij sticks). Een **maat** staat alleen in "Maten op voorraad" als de feed een voorraad boven nul noemt; een leeg voorraadveld zegt niets over die maat. Zonder bevestigde maat zegt de rij "maat kiezen bij de winkel": geen belofte van directe levering.
  - Prijs: de laagste prijs van de regels die niet uitverkocht zijn; verzendkosten €3,95 volgens `SHIPPING`.
- **Techniek:** `decathlonShoes` (`src/catalog/decathlonFeed.ts`) levert modellen in de vorm van de gedeelde schoenimport; `buildShoeImport` kreeg een `decathlon`-feed (naamcontrole tegen alle andere winkels van de run en tegen wat we al tonen). Nieuw bestand `src/catalog/shoes/importedDecathlon.ts`; de weekly sync neemt het mee in de PR. Het script `decathlon:feed` schrijft nu ook de schoenen en toont per schoenpagina wat ermee gebeurt.
- **Proefrun:** de workflow "Decathlon-feed (controle)" draait nu ook het importscript zonder te schrijven en zet het rapport in de samenvatting. Zo is te zien wat de sync zou doen vóór er een PR is.
- **Namen:** Decathlon schrijft titels in kleine letters; het model krijgt hoofdletters per woord ("Stealth 1.0 Zwart/Oranje"). De slug volgt de titel en blijft stabiel.
- **Bewust niet:** een merkprofiel voor ASICS (schoenmerken zijn vrije tekst in de schoencatalogus, er is geen merkenpagina voor schoenen), Member-prijzen, een knop bij een naamgelijkenis, veld of zaal op een gok.
- **Test:** `decathlonFeed.test.ts` (schoenlezer), `shoes/feedImport.test.ts` (import, EAN-koppeling, naam zonder EAN, gedeelde EAN met een andere winkel), `workflows.test.ts` (volgorde en paden van de sync, proefrun schrijft niets).
- **Betrokken bestanden:** `src/catalog/{decathlonFeed,shoeFeed}.ts`, `src/catalog/shoes/{feedImport,index,types,importedDecathlon}.ts`, `src/catalog/offers/index.ts`, `scripts/decathlon-feed.ts`, `.github/workflows/{passa-sync,decathlon-feed-check}.yml`, `CLAUDE.md` en de tests.

## 2026-11-26 — Stickwijzer linkt naar de gids "welke hockeystick kopen"
- **Aanleiding:** het kansenrapport meldde dat `/blog/hockeystick-kopen`, `/kennis` en `/stickwijzer` concurreren met `/kennis/hoe-kies-je-de-juiste-hockeystick`. De blog en `/kennis` linkten al naar de gids, de stickwijzer niet.
- **Wat (akkoord eigenaar):** één zin met link onder de uitleg van de drie routes op `/stickwijzer`. Titel, vragen en adviesregels zijn niet gewijzigd.
- **Meten:** SEO-meting van 2026-12-09. Eén interne link zal de positie waarschijnlijk weinig veranderen.
- **Betrokken bestanden:** `src/app/stickwijzer/page.tsx`.

## 2026-11-26 — Kansenrapport kijkt of de interne link al bestaat (`seo-kansen-v4`)
- **Aanleiding:** drie aanbevelingen "voeg een interne link toe" op één dag, terwijl de links er (op één na) al stonden. En een daling las als een daling van de hele pagina, terwijl de cijfers van één zoekterm waren.
- **Wat (opdracht eigenaar):** het maandscript leest de concurrerende live pagina's en telt alleen links binnen `<main>`. Alle links aanwezig: geen aanbeveling maar "bewust niet" (een echte daling blijft actie A). Ontbreekt er een: de aanbeveling en het issue noemen die pagina. Is een pagina niet te lezen, dan blijft het algemene advies. Elke aanbeveling bewaart de vorige periode van de zoekterm, alleen in het versleutelde rapport.
- **Gevolg:** al open issues blijven open; sluit ze met de hand.
- **Betrokken bestanden:** `src/seo/{opportunities,issues,links}.ts` (+ tests), `scripts/seo-opportunities.ts`, `docs/marketing/dagbericht.md`.

## 2026-11-27 — KPI Performance, stap 1: botfilter dat wel filtert
- **Aanleiding:** de analyse voor KPI Performance (Fase 0, 2026-11-26) liet zien dat het botfilter niets deed: het keek naar `$raw_user_agent`, en die eigenschap ontbreekt op alle pageviews. Partner-CTR over 12 tot en met 25 november: ongeveer 4% ongefilterd, ongeveer 11% met filter.
- **Besluit eigenaar (2026-11-27, "akkoord met alle voorstellen"):** eerst de meting herstellen, daarna een klein MVP als hoofdtab "KPI" in de Marketingstudio. Botfilter: technische botkenmerken eruit; bezoek van buiten Europa niet meetellen en apart tonen. Targets privé in de studio; ze worden ingevoerd zoals opgegeven en eind januari 2027 herijkt. Omzet-KPI wordt goedgekeurde commissie (in het MVP nog "voorlopig"). Gebruik van de vergelijker: `offer_compare_click`, `product_card_click`, `indoor_selection`, `versus_view`, `catalog_block_click`. Decathlon in de verkooprapportage: later apart.
- **Gebouwd:** `src/analytics-report/visitorFilter.ts` en `LIVE_VISITORS` in `hogql.ts`, gebruikt door de dagcijfers, het Conversie-rapport en het SEO-kansenrapport. Uitleg in `docs/analytics.md`.
- **Gevolg:** bezoekcijfers in die rapporten dalen vanaf nu sterk. Dat is de meting, niet het verkeer. De tracking en de publieke site zijn niet veranderd.
- **Nog niet:** het aantal uitgefilterde sessies is nog nergens zichtbaar; dat komt met de KPI-tab.
- **Betrokken bestanden:** `src/analytics-report/{hogql,visitorFilter,conversion}.ts` (+ test), `src/seo/funnel.ts` (+ test), `scripts/{daily-metrics,conversion-report,seo-opportunities}.ts`, `docs/analytics.md`.

## 2026-11-27 — KPI Performance, MVP: tabblad "KPI" in de Marketingstudio
- **Besluit eigenaar (2026-11-27, "akkoord met alle voorstellen"):** één hoofdtab "KPI" met Overzicht, Traffic, Engagement, Conversie en Omzet. In fase 2 gaan de oude tabbladen Conversie en Verkoop hierin op.
- **Hergebruik:** workflow Dagcijfers, de versleuteling, de geplande taak Dagbericht en de bestaande studio. Geen nieuwe agent, geen nieuwe dienst, geen extra kosten.
- **Definities:** een bezoek is een sessie met een paginaweergave, op de Amsterdamse begindag, na het bezoekersfilter. Partner-CTR is het deel van de bezoeken met minstens één partnerklik. Percentages komen uit totalen.
- **Status:** groen vanaf 100% van het target tot de laatste volledige dag, oranje 85 tot 99%, rood daaronder. Optellende KPI's naar rato van de dagen, percentages tegen het volle target. Grijs zonder target, bij ontbrekende of onvolledige cijfers, bij verkoop onder 10 orders en (aanname van de bouwer) bij een percentage over minder dan 30 gevallen. Prognose alleen voor klikken en bezoeken, vanaf dag 10, rechtgetrokken zonder seizoen.
- **Targets:** collectie `targets` in de studio (lezen admin, schrijven owner), met versies. Niet in deze repo.
- **Verkoop:** per kalendermaand, voorlopig (inclusief nog te beoordelen orders). Indicatieve partnerconversie is orders gedeeld door bezoeken met een partnerklik (het rekenmodel achter de targets); affiliateconversie is orders per geregistreerde klik, zonder Daka.
- **Na het mergen:** de studio opnieuw publiceren met `kpi.js` en `kpi-tab.js` en de databaseregel voor `targets`, daarna de targets invoeren.
- **Betrokken bestanden:** `src/kpi/*`, `scripts/{daily-metrics,daily-sales}.ts`, `src/marketing/dailyMetrics.ts`, `social/studio/{index.html,kpi.js,kpi-tab.js,README.md}`, `.github/workflows/dagcijfers.yml`, `docs/marketing/dagbericht.md` en de tests.


## 2026-11-30 — Homepage: Black Friday-deel verwijderd
**Opdracht eigenaar (2026-11-30):** het Black Friday-deel van de homepage halen en de rest omhoog schuiven.

- **Weg van de homepage:** de campagnekaart onder de hero (`CampaignBand`) en de snelkoppeling "Black Friday" in het zoekblok. Het zoekblok volgt nu direct op het zaalblok.
- **Blijft:** de pagina `/black-friday-hockey`, de campagneconfiguratie en de link in de donkere balk bovenaan op de telefoon. Die balk staat op alle pagina's en verdwijnt vanzelf na 30 november (`lastDay`).
- **Voor volgend jaar:** de homepage toont de kaart niet meer vanzelf. `CampaignBand` blijft in de code staan en kan met één regel in `HomePage` terug.
- **Betrokken bestanden:** `src/components/home/{HomePage,QuickFind}.tsx` en `HomePage.zaalblok.test.ts`.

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
