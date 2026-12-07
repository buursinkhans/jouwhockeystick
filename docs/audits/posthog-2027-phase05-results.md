# Opdracht 05: Marketing Studio Intelligence Center (resultaten)

Datum: 2026-12-07. Branch `feature/marketing-studio-intelligence-center`, gebaseerd op main met #393. Eén PR, niet gemerged, niets gedeployed, de Studio niet opnieuw gepubliceerd. Geen fase 06. Ontwerp: `docs/spec/marketing-studio-fase05-ontwerp.md` (goedgekeurd). Overdracht en instructies: `posthog-2027-phase05-handover.md`.

Labels: **[FEIT]** aangetoond in code, test of documentatie; **[AANNAME]** niet aangetoond; **[HYPOTHESE]** te toetsen; **[AANBEVELING]** voorstel.

## 1. In gewone taal

De Studio heeft nu op het tabblad KPI een overzichtspagina met de acht hoofdcijfers in twee groepen. Elke rij toont waarde, verschil met de vorige periode, een trendlijntje, hoe oud het cijfer is en een kwaliteitslabel; klik erop voor de definitie. Een cijfer uit een query die nog niemand heeft gecontroleerd, staat er niet als getal maar als "Nog niet gevalideerd". Daarnaast houdt de Studio per affiliatetransactie bij wat de status is (in afwachting, goedgekeurd, afgekeurd, onbekend), zonder dezelfde verkoop twee keer te tellen, en legt hij elke maand een privé momentopname vast. De zwaardere analyses (funnels, klant- en winkelanalyses, groeikansen per pagina) draaien één keer per week.

**Wat u nog moet weten (na de eindreview van 2026-12-07):** niets hiervan is nog tegen de echte netwerken of PostHog gedraaid. Productie draait nog op de oude build. Een getal is pas een managementcijfer als een persoon het heeft gecontroleerd; `uitgevoerd` is dus **niet** genoeg. De acht rijen tonen daarom vandaag maar twee getallen: Google-vertoningen en Google-klikken (ongewijzigde bron, in gebruik sinds 27 november). De zes andere rijen zeggen "Nog niet gevalideerd": drie omdat hun definitie op 2026-12-06 veranderde (relevante sessies, winkelklikken, commerciële sessieconversie: nieuw verkeersfilter en middenklik), drie omdat ze nieuw zijn (organische sessies, goedgekeurde verkopen en commissie). Wat de bron wel berekende staat apart in de uitklapsectie "Technische validatie", zodat u het naast PostHog of het netwerkportaal kunt leggen. Dat is de bedoeling van de validatiepoort, geen fout.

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
| Validatiepoort | `KPI_VALIDATION`, `QUERY_VALIDATION`, `effectiveValidation`, `kpi.js`, `kpi-overview.js`, `kpi-tab.js` | Alleen `bestaand` en `gevalideerd` tonen een getal; `niet_gevalideerd` en `uitgevoerd` niet, ook niet in verdieping, trend, targets, SEO-kanslabels of financiële tabellen; het berekende staat alleen in de afgescheiden technische validatieweergave; een gewijzigde definitie ontvalideert zichzelf |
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

Alle acht hoofd-KPI's staan in het overzicht. Stand vandaag (effectieve registerstatus, na de eindreview):

| KPI | Bron | Status | Wat de Studio toont |
|---|---|---|---|
| Google-vertoningen, Google-klikken | Search Console | bestaand (definitie ongewijzigd) | getal |
| Relevante sessies, winkelklikken, commerciële sessieconversie | PostHog (dagquery) | **niet gevalideerd**: gecontroleerd onder de oude definitie, het verkeersfilter en de middenklik veranderden op 2026-12-06 | geen getal; het berekende getal in de technische validatie |
| Organische sessies | PostHog (nieuwe query) | niet gevalideerd | geen getal |
| Goedgekeurde affiliateverkopen en commissies | netwerken (nieuw register) | niet gevalideerd | geen getal; wel de dekking; de tabel in de technische validatie |

Analyses (weekrun): funnels F1 tot F7, analyses Q01 tot Q11 (fase 04), winkelanalyses C01 tot C09 (fase 03) en de paginakansen (GP), **28 in totaal, alle niet gevalideerd**: de tabellen blijven in het beheer verborgen en staan alleen in de technische validatie.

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

- **Typecheck:** schoon. **Lint:** 0 fouten, 3 bestaande waarschuwingen. **Build:** groen. **Tests:** 3185 groen in 205 bestanden (fase 04: 3088); zie onderdeel 15.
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

## 13. Eindreview (2026-12-07): bevindingen en correcties

Gerichte eindcontrole op deze branch, op verzoek van de eigenaar, zonder nieuwe architectuur of functionaliteit.

**1. Validatiepoort**

| Bevinding | Correctie |
|---|---|
| `uitgevoerd` toonde nog een getal met waarschuwing [FEIT, afwijking van de afspraak] | Nu geen getal: alleen `bestaand` en `gevalideerd` tonen een waarde. `uitgevoerd` en `niet_gevalideerd` tonen niets in de rij, het verschil, de trend of de verdieping |
| De poort zat alleen in het Overzicht; de kaarten, targets en de groeigrafiek van de Studio rekenden met dezelfde ongepoorte functie [FEIT] | De poort zit nu in `K.value()` zelf (`kpi.js`): kaarten, trend, targets, grafiek en tabellen volgen automatisch. De ongepoorte `valueRaw` bestaat alleen voor de technische weergave |
| Tabellen van weekanalyses, de statustabel in Omzet en de paginatabel met kanslabels toonden getallen bij `uitgevoerd` of `niet_gevalideerd` [FEIT] | Alleen nog bij `gevalideerd`/`bestaand`. De paginakansen (GP) hebben een eigen poort; de weekrun gebruikt Q01 alleen als die gevalideerd is |
| Technisch uitgevoerde resultaten hadden geen eigen plek | Nieuwe uitklapsectie "Technische validatie · geen managementcijfers" in het Overzicht, met de berekende waarden, de statustabel en de analysetabellen, expliciet niet als managementcijfer |
| Gevalideerd met een kleine steekproef: alleen ratio's hadden het label | Nu ook goedgekeurde verkopen onder 10 bestellingen: "Indicatief (weinig waarnemingen)" |
| **Bestaande KPI's met gewijzigde definitie gelden als gevalideerd** [FEIT: `bestaand` gold voor elke versie] | Elke status heeft nu `voorVersie`. Een status voor een andere definitieversie dan de huidige wordt automatisch `niet_gevalideerd` (`effectiveValidation`). Gevolg: relevante sessies (v3, filter van 2026-12-06), winkelklikken (v2, middenklik) en commerciële sessieconversie (v2, filter) zijn niet gevalideerd tot een persoon ze controleert. Search Console is ongewijzigd en blijft zichtbaar |

Bewust niet gepoort: de oude kaarten "Verkopen" en "Affiliate-omzet" en de tabel "Per partner en maand" in Omzet. Dat zijn de bestaande verkoopcijfers uit de netwerkrapporten (open plus goedgekeurd, expliciet "voorlopig"), geaccepteerd sinds 2026-11-12 en geen van de acht hoofd-KPI's. Ze beweren niets over goedgekeurd. Beslissen of ze op termijn verdwijnen is aan u.

**2. Affiliate Financial Intelligence**

| Vraag | Bevinding en correctie |
|---|---|
| Kan bol.com meerdere bestelregels per bestelling geven? | Ja (`orderItemId` binnen `orderId`). De sleutel `bol:programma:orderId-orderItemId` houdt regels uit elkaar en voorkomt dubbeltelling; getest met een bestelling van drie regels, twee keer gelezen |
| Verkopen, bestellingen, regels en transacties | Voorheen gelijkgesteld. **Nu gescheiden:** `aantal` is het aantal transactieregels, `bestellingen` het aantal unieke bestellingen. Een verkoop is een bestelling; AFF-01 en de snapshots tellen bestellingen. Een bestelling met regels in twee statussen telt één keer in elke status |
| Daisycon-deelcommissies | Elk deel is een eigen regel met eigen status en commissie, onder één bestelling; een deel zonder id krijgt zijn positie; een deel zonder commissie is onbekend, niet nul |
| **Goedgekeurd voor uitbetaling is uitbetaald?** | **Ja, dat was een fout [FEIT]:** bol's `approvedForPayment` werd `uitbetaald: 'ja'`. Nu `gestart` (betaalproces gestart); alleen `ja` telt als uitbetaald. De Studio toont beide apart |
| Annuleringen en negatieve correcties | Annulering = statuswijziging naar afgekeurd (getest). Een regel met negatieve commissie of orderwaarde is een **correctie**: het bedrag verrekent in de status, maar de regel telt niet als verkoop. Apart totaal "correcties" |
| Gedeeltelijke dekking en uitval van een netwerk | Dekking was al zichtbaar. Nieuw: per netwerk een `laatsteSucces`-dag; een netwerk dat faalde of meer dan twee dagen geleden slaagde geeft "Niet volledig actueel" met de naam en de dag, in de rij, de verdieping en de datakwaliteit. De vorige betrouwbare gegevens blijven staan, maar worden nergens als volledig actueel gepresenteerd |

**3. Historische snapshots**

| Vraag | Bevinding en correctie |
|---|---|
| Kan de oorspronkelijke maandafsluiting ongemerkt worden overschreven? | **Ja, via een omweg [FEIT]:** was het vorige versleutelde bestand onleesbaar (andere sleutel, beschadigd), dan begon de run leeg en verving het de hele geschiedenis. Nu stopt de run zonder iets te schrijven (`readPrevious` onderscheidt geen bestand van een onleesbaar bestand; de controle staat vóór alle netwerkaanroepen). Daarnaast heeft het origineel een zegel (hash); een afwijkend origineel wordt niet aangeraakt en als "afwijkend" gemeld |
| Dubbele snapshots bij herhaalde runs | Nee (uniek op KPI, maand en definitieversie); getest met herhaalde runs |
| Late correcties | Wijzigen alleen de actuele stand; het verschil en de correcties staan erbij |
| Ontbrekend als nul | Nee. Een maand zonder volledige bron krijgt geen snapshot; een volledig register zonder goedgekeurde transacties is een gemeten nul (alleen dan) |
| Goedkeuringsdatum versus transactiedatum | Een verkoop hoort in de maand van de **registratie**. De observatiedagen (`eersteGezien`, `laatstGewijzigd`, de data in de historie) zijn onze eigen waarnemingsdagen. De eigen goedkeuringsdatum van het netwerk staat apart in `statusDatum` (alleen Awin `validationDate`, [AANNAME]), en wordt niet voor rapportage gebruikt. Getest: een goedkeuring in januari van een verkoop uit november blijft in november |

**4. Privacy en beveiliging**

- **Gevonden [FEIT]:** een SOAP-fout van TradeTracker en de foutdetails van Google en PostHog konden tekst van de andere kant in het openbare log zetten, en meerdere scripts printden het volledige foutbericht.
- **Gecorrigeerd:** één functie (`safeError`) bewaart alleen onze eigen tekst tot en met de HTTP-status, verwijdert adressen en tokenachtige tekst en alles wat na de status volgt. Alle nieuwe scripts en het register gebruiken die functie; een test controleert dat, ook voor mislukte netwerkaanroepen met een antwoord vol bedragen en een e-mailadres.
- Gecontroleerd en in orde: alle nieuwe workflows bewaren alleen versleutelde bestanden (controle vóór het opslaan), er is geen shelltracering, geen artifact-upload, geen `console.log` en geen waarde in een logregel; de opschoonworkflow controleert nu ook `seo.json` en `inzicht.json`.
- Niet te controleren zonder echte run: wat de netwerken in een antwoord sturen dat nooit in een fout terechtkomt.

**5. Productie en beheer**

- Productie: nog steeds `65cfdd05` (2026-12-05 13:12 UTC); de eerstvolgende geplande build is 2026-12-07 04:03 UTC. De drie fasen gaan samen live. De meetmomenten blijven daarom **leeg** in de Studio ("nog niet vastgesteld"); er is geen ingangsdatum aangenomen. `COMPARISON_DEFINITION_FROM` is niet gewijzigd.
- Het privé artifact is alleen-lezen onderzocht (niet gepubliceerd): versie `1796423949-18b7`; 8 bestanden (`index.html`, `kpi.js`, `kpi-tab.js`, `slideart.js`, `videoart.js`, drie mp3-bestanden); capabilities: database met 14 regels (`commands`, `posts`, `videos`, `plan`, `markt`, `state`, `community`, `accounts`, `feedback`, `dagbericht`, `ideeen`, `verkoop`, `reacties`, `targets`), twee MCP-servers (Claude Code Remote met `fire_trigger`, Metricool met `getScheduledPosts` en `getAnalyticsDataByMetrics`), `sample` en `user`. De tool-beschrijving zegt dat bij een nieuwe publicatie zonder `capabilities` de bestaande blijven staan en dat bestanden die u weglaat bewaard blijven; de database is een apart onderdeel van het artifact. Dat is de documentatie, niet iets wat ik heb uitgeprobeerd [AANNAME tot de eerste publicatie]. De sleutel staat niet in het artifact maar in uw privé deel van de database, en de geplande cloudtaak is een aparte taak: geen van beide wordt bij publicatie aangeraakt.
- Het gepubliceerde `index.html` is gelijk aan de repository (op de wikkel van het platform na). De gepubliceerde `kpi.js` en `kpi-tab.js` zijn **ouder dan main**: ze kennen Jumbo Sports en Decathlon en de nieuwe omschrijving van "Gebruik productvergelijker" nog niet. Publiceren brengt ze dus ook op main-niveau.
- PR #395 heeft geen mergeconflict met main (`MERGEABLE`, `CLEAN`, gecontroleerd 2026-12-07).

## 14. Resterende onzekerheden

1. Niets is tegen de echte netwerken of PostHog gedraaid; veldnamen van Awin (`paidToPublisher`, `validationDate`), TradeTracker en Daisycon en het bol-orderrapport zijn [AANNAME] tot de eerste run.
2. Late correcties van een netwerk ná de terugkijkperiode (standaard 120 dagen) zijn niet geverifieerd.
3. Decathlon: de eenheid van `accepted_commission` en `pending_commission` is onbekend.
4. Of de publicatie van de Studio alles bewaart, volgt uit de documentatie van de tool, niet uit een uitgevoerde publicatie.
5. De beheerdrempels (SEO-kansen, 120 dagen, 2 dagen verouderd voor een netwerk, 10 bestellingen indicatief) zijn startwaarden.
6. Met de nieuwe poort tonen op de dag van de livegang slechts twee van de acht rijen een getal. Dat is correct, maar het betekent dat het Overzicht pas volledig wordt na de validatie van de PostHog-rijen.

## 15. Eindstand en merge-aanbeveling

**Checks op de huidige stand van de branch (2026-12-07):** typecheck schoon; lint 0 fouten (3 bestaande waarschuwingen); build groen; 3220 tests groen in 206 bestanden (fase 04: 3088). De eindreview voegde gerichte regressietests toe voor: de poort in alle vier standen en in de studioberekening, definitie-ontvalidatie, technische weergave, regels en bestellingen (bol.com met meerdere bestelregels, Daisycon-delen), uitbetaald versus goedgekeurd voor uitbetaling, annuleringen en negatieve correcties, de datum van registratie versus waarneming versus goedkeuring, uitval van een netwerk, het onleesbare vorige bestand, het zegel van snapshots, en foutberichten zonder antwoordtekst. De Studio is opnieuw in een echte Chrome getest met synthetische cijfers (desktop 1280 en telefoon 390 breed, zonder horizontale overloop): twee getallen, zes keer "Nog niet gevalideerd", de technische weergave met de waarden, en na het omzetten van de statussen alle getallen.

**Vóór de merge noodzakelijk (gedaan):** de poort en de definitiecontrole; de scheiding van regels, bestellingen en uitbetaald; het beschermen van de snapshotgeschiedenis; veilige foutberichten; geen aangenomen ingangsdata; de PR heeft geen conflict (`MERGEABLE`, `CLEAN`).

**Pas na de merge en de eerste echte runs mogelijk:** de livegang en de meetmomenten vaststellen; *Dagcijfers* en *Wekelijkse analyses* met de hand draaien en het log nalopen; *Querycontrole*; de onzekere veldnamen van de netwerken controleren; de PostHog-rijen en de netwerkcijfers per stuk valideren en de statussen in een gecontroleerde commit omzetten; de Studio publiceren (met uw toestemming) en nalopen of Verkoop, de sleutel en de koppelingen werken; `COMPARISON_DEFINITION_FROM` zetten op de eerste volle dag als die afwijkt van 2026-12-07.

**Merge-aanbeveling:** **merge is verantwoord.** De wijziging raakt de website, SEO, rangschikking, tracking en Netlify niet, schrijft pas na de merge via workflows, en toont geen enkel niet-gecontroleerd cijfer als managementcijfer. Het risico zit niet in de code maar in wat nog niet is gedraaid: de netwerkaanroepen kunnen bij de eerste run anders antwoorden dan de documentatie zegt; dat leidt tot "onbekend" of een mislukte bron in het log, niet tot een verkeerd cijfer in de Studio. Aanbevolen volgorde: merge #394 (documentatie) en #395; wacht op de build van 2026-12-07; draai daarna de runs en de validatie uit de overdracht.
