# Opdracht 05: Marketing Studio Intelligence Center (resultaten)

Datum: 2026-12-07. Branch `feature/marketing-studio-intelligence-center`, gebaseerd op main met #393. Eén PR, niet gemerged, niets gedeployed, de Studio niet opnieuw gepubliceerd. Geen fase 06. Ontwerp: `docs/spec/marketing-studio-fase05-ontwerp.md` (goedgekeurd). Overdracht en instructies: `posthog-2027-phase05-handover.md`.

Labels: **[FEIT]** aangetoond in code, test of documentatie; **[AANNAME]** niet aangetoond; **[HYPOTHESE]** te toetsen; **[AANBEVELING]** voorstel.

## 1. In gewone taal

De Studio heeft nu op het tabblad KPI een overzichtspagina met de acht hoofdcijfers in twee groepen. Elke rij toont waarde, verschil met de vorige periode, een trendlijntje, hoe oud het cijfer is en een kwaliteitslabel; klik erop voor de definitie. Een cijfer uit een query die nog niemand heeft gecontroleerd, staat er niet als getal maar als "Nog niet gevalideerd". Daarnaast houdt de Studio per affiliatetransactie bij wat de status is (in afwachting, goedgekeurd, afgekeurd, onbekend), zonder dezelfde verkoop twee keer te tellen, en legt hij elke maand een privé momentopname vast. De zwaardere analyses (funnels, klant- en winkelanalyses, groeikansen per pagina) draaien één keer per week.

**Wat u nog moet weten:** niets hiervan is nog tegen de echte netwerken of PostHog gedraaid. Productie draait nog op de oude build, dus de nieuwe events bestaan nog niet. De acht rijen tonen daarom vandaag: vijf echte cijfers (Google-vertoningen, Google-klikken, relevante sessies, winkelklikken en commerciële sessieconversie) en drie rijen met "Nog niet gevalideerd" (organische sessies, goedgekeurde verkopen, goedgekeurde commissie). Dat is de bedoeling van de validatiepoort, geen fout.

## 2. Status van de afhankelijkheden [FEIT, gecontroleerd 2026-12-06 23:15 UTC]

| PR | Stand | In productie? |
|---|---|---|
| #389, #390, #391, #392, #393 | alle gemerged (2026-12-06, 18:48 tot 22:11 UTC) | **Nee.** `version.txt` toont nog `65cfdd05`, gebouwd 2026-12-05 13:12 UTC. De eerstvolgende geplande build is 2026-12-07 04:03 UTC |
| #394 | open (productievalidatie, alleen documentatie) | n.v.t. |

- **Livegang, eerste waargenomen event en eerste volle meetdag** staan nu als "nog niet vastgesteld" in de Studio (`MEASUREMENT_MOMENTS` in `src/kpi/registry.ts`) en worden pas na de build ingevuld, in een gecontroleerde commit. Een geplande datum is nergens als bewezen livegang gebruikt.
- **`COMPARISON_DEFINITION_FROM` = `2026-12-07` is niet gewijzigd.** De regel van de handover van fase 02 is: de dag **na** de livegang. Bij een geslaagde build op 2026-12-07 is dat 2026-12-08. Dat is pas te bevestigen als de build er is; aanpassen zonder die vaststelling zou speculeren. De waarde staat in de registergegevens van de Studio (`vergelijkDefinitieVanaf`), zodat hij zichtbaar blijft.

## 3. Wat is hergebruikt

De Marketingstudio (privé artifact, database, tabbladen, `kpi.js`, `kpi-tab.js`, de eigen SVG-trend, chips en kaartstijl), de versleutelde dagcijfers en het verkoopbestand (`VERKOOP_SLEUTEL`, `seal.ts`), de geplande cloudtaak (kopieert dezelfde bestanden), de workflows *Dagcijfers*, *SEO-kansenrapport* en het patroon "deel in dagcijfers" (`seo`, `conversie`), `daysQuery` en de bestaande KPI-reeks, `partnerApi.ts` en de netwerkintegraties, `LIVE_VISITORS` en de vijf verkeersgroepen, `src/kpi/registry.ts` en `intelligence.ts` uit fase 04, de shopqueries uit fase 03, de interpretatiegrenzen. Geen nieuwe dienst, database, framework, tabblad of afhankelijkheid.

## 4. Wat is gebouwd

| Onderdeel | Bestanden | Wat het doet |
|---|---|---|
| Eén register | `src/kpi/registry.ts` (uitgebreid), `studioRegistry.ts`, `social/studio/kpi-registry.js` (gegenereerd), `scripts/build-studio-registry.ts` | Definities, validatiestatus en meetmomenten voor de Studio uit één bron; een test faalt als het studiobestand afwijkt van het register of als `kpi.js` een andere naam draagt |
| Validatiepoort | `KPI_VALIDATION`, `QUERY_VALIDATION`, `kpi-overview.js` | Geen getal bij "niet gevalideerd"; "uitgevoerd" met label; "bestaand" en "gevalideerd" normaal |
| Management Overview | `social/studio/kpi-overview.js`, `kpi-tab.js`, CSS in `index.html` | Acht rijen in twee groepen, perioden 14/30/90 dagen, maand, kwartaal, jaar; trend, verschil, bron en peildatum, kwaliteitslabels, verdieping, plekken voor fase 06 |
| Organische sessies | `organicQuery` in `src/kpi/data.ts`, `daily-metrics.ts` | Nieuwe query in een eigen deel `organisch`, in een eigen try/catch: een fout raakt de bestaande reeks niet |
| Transactieregister | `src/affiliate/transactions.ts`, `register.ts`, `scripts/daily-sales.ts`, `partnerApi.ts` (`bolOrdersRaw`) | Eén rij per transactie, sleutel `netwerk:programma:id`, vier statussen, uitbetaald apart, historie, dekking; 120 dagen terugkijken, instelbaar |
| Maandsnapshots | `src/kpi/snapshots.ts`, `scripts/monthly-snapshot.ts` | Origineel bij maandafsluiting, actuele stand, verschil en correcties; ratio's uit teller en noemer |
| Wekelijkse analyses | `src/kpi/insight.ts`, `scripts/weekly-insight.ts`, `.github/workflows/inzicht.yml`, `shopQueries.ts` | F1 tot F7, Q01 tot Q11 en de winkelanalyses C01 tot C09, versleuteld; ingevoegd als deel `inzicht` in de dagcijfers |
| SEO-kansen per pagina | `src/seo/pageOpportunities.ts` | Zes categorieën met uitgeschreven criteria en instelbare drempels; Google en PostHog alleen op pad en periode samengevoegd |
| Handmatige querycontrole | `src/kpi/queryCheck.ts`, `scripts/query-check.ts`, `.github/workflows/querycontrole.yml` | Draait elke query één keer over drie dagen; logt alleen "uitgevoerd, N rijen" of de fout, nooit een waarde |
| Beveiliging | `.github/scripts/social-state-check.mjs` | De opschoonworkflow controleert nu ook `seo.json` en `inzicht.json` op versleuteling |

**Niet gebouwd (bewust):** een nieuw tabblad, een tweede dashboard, een importfunctie of AI-koppeling voor reviews, een actieagenda, tracking-events, wijzigingen aan de site, SEO, rangschikking, advieslogica of Netlify.

## 5. Beschikbare KPI's en analyses

Alle acht hoofd-KPI's staan in het overzicht. Stand vandaag (registerstatus):

| KPI | Bron | Status | Wat de Studio toont |
|---|---|---|---|
| Google-vertoningen, Google-klikken | Search Console | bestaand | getal |
| Relevante sessies, winkelklikken, commerciële sessieconversie | PostHog (dagquery) | bestaand | getal |
| Organische sessies | PostHog (nieuwe query) | niet gevalideerd | "Nog niet gevalideerd", geen getal |
| Goedgekeurde affiliateverkopen en commissies | netwerken (nieuw register) | niet gevalideerd | geen getal; wel de dekking en de status per transactie in KPI › Omzet, gemarkeerd |

Analyses (weekrun): funnels F1 tot F7 en analyses Q01 tot Q11 (fase 04), winkelanalyses C01 tot C09 (fase 03), groeikansen per pagina. **Alle 27 queries staan op "niet gevalideerd"**: tabellen blijven verborgen tot een persoon een controlegetal heeft vergeleken.

## 6. Welke queries zijn onafhankelijk gevalideerd

**Geen.** De queries van fase 04 zijn nog niet door ChatGPT beoordeeld en nog nergens uitgevoerd; de shopqueries van fase 03 zijn alleen op syntax gecontroleerd. Wat bestaat is de poort, de handmatige workflow *Querycontrole* en een tweede stap (een controlegetal naast een bekend aantal). Welke status een query heeft, staat in `QUERY_VALIDATION`; wijzigen kan alleen met een gecontroleerde commit.

## 7. Financiële netwerkdekking

Uit de documentatie en code van de netwerken, gecontroleerd op 2026-12-06 [FEIT voor wat de documentatie zegt, AANNAME voor wat de echte antwoorden bevatten]:

| Netwerk (winkels) | Status per transactie | Uitbetaald | Opmerking |
|---|---|---|---|
| Awin (Plutosport) | ja (`commissionStatus`) | `paidToPublisher` [AANNAME] | Awin begrenst een aanvraag op 31 dagen: gesneden in vensters |
| TradeTracker (PassaHockey, HockeyCity) | ja (`transactionStatus`) | onbekend | Gebruikt tot nu toe alleen in een diagnose; de verkoopcijfers kwamen uit het campagnerapport |
| Daisycon (Daka, Jumbo Sports) | ja (per deel, `status`) | onbekend | Eén export bevat beide programma's: één aanroep per venster |
| **bol.com** | **ja, per bestelregel** (`order-report`: `status`, `statusFinal`, `approvedForPayment`, `commission`) | "goedgekeurd voor uitbetaling" (betaalproces gestart, geen bankbetaling) | **Het ontwerp zei: alleen totalen. Dat klopte niet.** Het orderrapport is nog niet tegen de echte API gedraaid |
| Odyssey (Decathlon) | **nee**: alleen totalen per `utm_content`, met `accepted_commission`, `pending_commission`, `rejected_commission`; eenheid (bedrag of aantal) niet beschreven; geen transacties | geen | Blijft **onbekend** tot een echt antwoord is gezien |

Verwachte dekking zodra alle netwerken hun status leveren: **6 van 7 winkels** (alles behalve Decathlon). Tot de eerste echte run is de dekking 0 en toont de Studio dat zo. Deelsdekking wordt in de rij, de verdieping en de tabel getoond en nooit als volledig resultaat; "goedgekeurd" is nergens "uitbetaald".

**Late correcties buiten de terugkijkperiode** [AANNAME, niet geverifieerd]: de documentatie van bol.com en Odyssey noemt geen termijn waarbinnen een status kan wijzigen. Het register leest 120 dagen terug (instelbaar tussen 30 en 730 via de repositoryvariabele `AFFILIATE_LOOKBACK_DAYS`); een handmatige run met een langere periode vangt oudere correcties op. Er is geen frequente volledige historische synchronisatie.

## 8. Testresultaten

- **Typecheck:** schoon. **Lint:** 0 fouten, 3 bestaande waarschuwingen. **Build:** groen. **Tests:** 3185 groen in 205 bestanden (fase 04: 3088); 97 nieuw.
- **Nieuwe tests:** statusvertaling per netwerk, geen dubbeltelling bij herhaald lezen, late goedkeuring, afwijzing na goedkeuring, financiële correctie, onbekende status, netwerk dat uitvalt (vorige rijen blijven), dekking, terugkijkvenster en vensters per aanvraag; snapshots (alleen na maandafsluiting, nooit twee keer, origineel en actueel, correctie, kwartaal uit tellers en noemers, geen cijfer vóór het register bestond); overzicht (perioden, vergelijking van gelijke stukken, bron-eigen laatste dag, ontbrekend versus nul, verouderd, indicatief, validatiepoort in alle vier standen, dekking, onbekende status); studio en register gelijk (een test faalt bij afwijking); querycontrole logt geen waarde; SEO-categorieën en drempels; de workflows (volgorde, eenmaal per dag naar de netwerken, geen tracing, geen waarde in het log); de opschoonworkflow weigert leesbare `seo.json` en `inzicht.json`; de nieuwe Studio-bestanden hebben geen netwerkaanroep, opslag of sleutel.
- **Browsertest van de Studio** (echte Chrome, synthetische cijfers): desktop 1280 en telefoon 390 breed zonder horizontale overloop; de acht rijen met de juiste waarden en labels; de poort toont "Nog niet gevalideerd" en daarna het getal met label na het omzetten van de status; Traffic met kanalen, AI-platform en paginatabel; Conversie en Omzet met funnels en winkelanalyses; een mislukte analyse staat als mislukt. Bestaande Studio-functionaliteit (targets, kaarten, groeigrafiek, analyse, partnerkaart) is ongewijzigd en de bestaande test blijft groen.
- **Niet kunnen uitvoeren:** (a) alle queries en netwerkaanroepen tegen de echte bronnen; (b) de Studio in de echte claude.ai-omgeving (de browsertest draaide lokaal met een nagebootste pagina; "claude is not defined" in die omgeving is verwacht); (c) de prestaties onder echte data: de browsertest gebruikte een reeks van ongeveer 107 dagen en bleef direct; de maximale reeks van 430 dagen is niet gemeten.

## 9. Kostenimpact en onderhoud [AANNAME op de huidige omvang]

| Post | Impact |
|---|---|
| Nieuwe tooling, database, hosting | geen |
| PostHog | één extra dagquery (organische sessies) en één weekrun van 28 leesvragen; leesvragen tellen niet als events [AANNAME, zie de PostHog-voorwaarden] |
| Netwerk-API's | circa 20 extra aanroepen per dag, alleen in de ochtendrun (vensters van 30 dagen over 120 dagen, één Daisycon-export voor twee programma's, één bol-token) |
| GitHub Actions | circa 1 tot 2 minuten extra per ochtendrun, circa 3 minuten per weekrun: gratis bij een openbare repository |
| AI-kosten | geen |
| Opslag | het register groeit met het aantal transacties (tientallen kilobytes versleuteld) |
| Onderhoud | een netwerk dat een nieuwe statuswaarde invoert, wordt zichtbaar als "onbekend" in de datakwaliteitssectie en vraagt één regel in de vertaaltabel |

## 10. Resterende beperkingen

Niets is tegen de echte bronnen gedraaid. Organische sessies, het register en alle weekanalyses wachten op validatie. Decathlon blijft onbekend. De Studio toont geen volumegebruik van PostHog (dat staat niet in de dagcijfers; de sectie zegt dat). Het tabblad Verkoop is niet gewijzigd: de statustabel staat in KPI › Omzet, zodat de cijfers op één plek staan [afwijking van het ontwerp, hieronder]. Het tabblad SEO is niet gewijzigd; de paginatabel staat in KPI › Traffic. Cookieloos: geen koppeling over dagen, geen individuele aankoopattributie. Kleine aantallen: richting, geen bewijs.

**Afwijkingen van het goedgekeurde ontwerp, alle in dezelfde richting (minder risico, minder dubbele schermen):**
1. bol.com krijgt wel een status per transactie (de documentatie zegt het; ontwerp zei totalen).
2. De statustabel staat in KPI › Omzet in plaats van in het tabblad Verkoop; het tabblad SEO is ongewijzigd.
3. AI-referrals per platform zitten in analyse Q02 (kolom `ai_platform`).
4. De organische kolom is een aparte query in een eigen deel, om de bestaande reeks niet te raken.
5. Het register wordt één keer per dag aan de netwerken gevraagd (ochtendrun), niet drie keer.

## 11. Benodigde productie- en Studio-validatie

Staat uitgewerkt in de overdracht (onderdeel 3 en 4). In het kort: na de build van 2026-12-07 de livegang vastleggen; de workflow *Dagcijfers* en *Wekelijkse analyses* met de hand draaien; *Querycontrole* draaien; per query een controlegetal vergelijken; pas daarna statussen omzetten; de Studio publiceren volgens de instructies; de eerste run van het register nalopen tegen de netwerkportalen.

## 12. Overdracht naar fase 06

De Studio heeft twee gereserveerde vakken (managementreview, top 3 acties) op het Overzicht; de bronnen van de review zijn de snapshots, het register en de KPI-ids. Het JSON-schema en de opslagvoorstellen staan in `docs/spec/marketing-studio-intelligence-center.md`. Er is niets van de importfunctie gebouwd.
