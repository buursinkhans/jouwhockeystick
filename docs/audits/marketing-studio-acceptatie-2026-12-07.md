# Functionele acceptatie en correctie Marketing Studio (2026-12-07)

Branch `fix/marketing-studio-kpi-acceptance`, uitgangspunt main op commit c42808a (PR #398). Gepubliceerde Studio-versie bij de test: 47 (`1796636712-756a`).

Alles hieronder is gecontroleerd in de code, in de private database (alleen gelezen, niets geschreven) en met een echte browsertest op synthetische cijfers. Waar iets een vermoeden is, staat dat erbij.

## Kort

De periodeknoppen werkten alleen voor de acht managementrijen. De oudere kaarten en tabellen kenden 14, 30 en 90 dagen niet en vielen stil terug op "Deze maand". Dat verklaart de identieke cijfers. De lege targets op Engagement kloppen met de database: voor december is alleen een target voor Google-klikken vastgesteld. De kolom "Verschil" was de ontwikkeling tegen de vorige periode, terwijl "10%" de targetrealisatie was; die twee stonden zonder uitleg naast elkaar. Engagement toonde percentages omdat die vier KPI's niet in het register stonden en de validatiepoort daardoor niet werd toegepast. Google CTR stond op "niet gevalideerd" omdat de gecombineerde registerregel nooit een status kreeg. De cijfers tot en met 5 december zijn geen storing: de Studio had de kopie van 7 december 06:03 UTC, de handmatige run kwam daarna.

## Bevindingen

### 1. Periodeknop en weergegeven periode liepen uit elkaar
- **Zichtbaar:** "14 dagen" ingedrukt, bovenaan "Deze maand: 1 dec t/m 5 dec".
- **Oorzaak (aangetoond):** `period()` in `social/studio/kpi.js` kende alleen kalenderperioden. `d14`, `d30` en `d90` vielen terug op `maand`. Alleen de acht managementrijen (`kpi-overview.js`) hadden een eigen rolling-berekening.
- **Soort:** rekenprobleem in de weergave. De brongegevens waren in orde.
- **Gecorrigeerd:** één periodedefinitie (`period`, `previous`, `windowFor`) die alle kaarten, tabellen, targets, vergelijkingen en het overzicht gebruiken. Een bron die achterloopt (Google) eindigt op haar eigen laatste dag; een rolling periode houdt haar lengte. De kop toont de periode én tot wanneer elke bron loopt. Kalendermaand-bronnen (partnerrapporten) worden bij een rolling periode niet stil omgerekend: de kaart zegt dat er alleen per kalendermaand gerekend kan worden.
- **Getest:** `src/kpi/studioAcceptance.test.ts` (alle acht periodes, 14/30/90 geven drie verschillende uitkomsten, overzicht en detail komen overeen) en de browsertest (knop en kop synchroon, 14/30/90 dagen: 34, 66 en 128 klikken in de testdata).
- **Open:** niets.

### 2. Dezelfde cijfers bij 90 dagen (1 klik, 442 vertoningen, target 10, -75% en +173%)
- **Oorzaak:** dezelfde als 1: alle drie de knoppen rekenden "Deze maand". Het target van 10 past bij een maandtarget van 100, tijdsevenredig tot en met de laatste Google-dag (vermoeden: 3 december; zonder de sleutel niet na te rekenen).
- **Gecorrigeerd en getest:** zie 1. Het target is nu per periode berekend uit de maandtargets.

### 3. Targets leeg op Engagement
- **Zichtbaar:** "Targets van 28 nov 2026", maar lege targetcellen.
- **Onderzocht:** de database bevat één targetversie (28 november 2026). Voor december staat alleen Google-klikken (ondergrens 50, target 100, ambitie 200). De engagementtargets en de meeste andere targets staan op maart, juni en september 2027. De lege cellen kloppen dus met wat de eigenaar vaststelde. Er is niets kwijt of overschreven.
- **Soort:** weergaveprobleem. "Geen target voor deze periode" naast "Targets van 28 nov" las als een fout.
- **Gecorrigeerd:** "Geen target ingesteld", met het eerstvolgende target erbij (bijvoorbeeld "mrt 2027: 25%"). Bestaande targets blijven zichtbaar, ook bij een niet-gevalideerde KPI, en worden nooit uit een gemeten waarde afgeleid. Er wordt niets geschreven; historische versies blijven staan.
- **Regels voor een target over een periode:** een absoluut maandtarget telt tijdsevenredig per dag, ook over een maandgrens. Een percentagetarget (conversie, engagement, CTR) is een niveau en wordt nooit verlaagd voor een korte periode; het telt alleen als elke maand in de periode dezelfde waarde heeft. Ontbreekt een maand, dan is er voor de periode geen target (geen half target).
- **Getest:** unit-tests en browsertest.

### 4. De kolom "Verschil"
- **Aangetoond:** "-75%" was de ontwikkeling tegen de vorige vergelijkbare periode en "10%" de targetrealisatie. Wie 1 tegen 10 ziet, leest -75% als afwijking van het target. Dat is -90%.
- **Gecorrigeerd:** kolommen KPI, Werkelijk, Target, Vorige periode, Ontwikkeling, Realisatie en Status. Ontwikkeling, targetrealisatie en afwijking van het target zijn drie aparte berekeningen. Percentages krijgen procentpunten; een vorige periode van nul geeft "nieuw" (nooit oneindige groei); twee keer nul geeft "gelijk".
- **Getest:** werkelijk 1, vorige 4, target 10 geeft -75% ontwikkeling, 10% realisatie en -90% afwijking.

### 5. Validatiepoort in de oudere tabellen
- **Zichtbaar:** op Engagement echte percentages en verschillen bij status "Niet beoordeeld".
- **Oorzaak (aangetoond):** Gebruik productvergelijker, Start Stickwijzer, Voltooiing Stickwijzer en Klik vanuit het wijzerresultaat stonden niet in het KPI-register. De poort liet alles zonder registerregel door als "bestaand". De definities zijn bovendien veranderd: het verkeersfilter op 2026-12-06 en de vergelijkactie op 2026-12-07.
- **Gecorrigeerd:** vier nieuwe detail-KPI's in het register (ENG-01 t/m ENG-04), alle vier `niet_gevalideerd`. De figuur "Bezoeken met partnerklik" deelt de status van CON-01. Daardoor tonen deze kaarten geen waarde, ontwikkeling, realisatie of trend; wel het target en de reden. De getallen staan in de afgescheiden technische validatie onderaan het Overzicht. "Niet beoordeeld" bestaat niet meer; elke kaart noemt één oorzaak: niet beschikbaar, nog niet gemeten, niet gevalideerd, technisch uitgevoerd maar niet gecontroleerd, geen target ingesteld, niet voor deze periode, onvolledige gegevens of te weinig waarnemingen.
- **Niet gewijzigd:** geen enkele bestaande validatiestatus. De voorlopige verkoopkaarten en de tabel per partner en maand zijn behouden; ze zijn zichtbaar als voorlopig.
- **Open:** deze vier KPI's blijven geblokkeerd tot iemand ze naast PostHog heeft gelegd. Dat is een menselijke controle.

### 6. Google CTR en gemiddelde positie
- **Oorzaak (aangetoond):** het register had één regel SEO-07 voor CTR én positie. SEO-02 en SEO-06 kregen bij de overgang een status, SEO-07 niet. Zonder status geldt "niet gevalideerd". Dat is een fout bij het bouwen van het nieuwe register, geen gewijzigde definitie. De positie heeft overigens nooit in de dagcijfers gestaan: alleen klikken en vertoningen. Wat eerder beschikbaar was, is de CTR.
- **Gecorrigeerd:** SEO-07 is nu alleen Google CTR (klikken gedeeld door vertoningen over de hele periode, geen gemiddelde van dagpercentages; formule gelijk aan die in KPI Performance sinds 2026-11-27) en staat als `bestaand` voor v1, net als SEO-02 en SEO-06. **Dit is een keuze die ik aan de eigenaar voorleg:** het is een overgang van de bestaande acceptatie, geen nieuwe controle. Wil de eigenaar dat niet, dan is het één regel in `KPI_VALIDATION` terugzetten. De positie is een eigen KPI (SEO-08), `niet_gevalideerd`. De dagcijfers bewaren vanaf de eerstvolgende run per dag de positie als vierde waarde. De positie voor een periode is gewogen met de vertoningen (zoals Search Console het rekent); oudere bestanden zonder positie geven "onbekend", nooit nul. Een gemiddelde positie is geen dagelijks vastgestelde ranking; dat staat in de definitie.
- **Een fout die de test ving:** het schema voor een dag accepteerde alleen gehele getallen en zou de positie (4,62) hebben geweigerd. Zonder die test was de eerstvolgende Dagcijfers-run daarop vastgelopen.
- **Getest:** CTR uit totalen (afwijkt aantoonbaar van het gemiddelde van dagpercentages), positie gewogen (afwijkt aantoonbaar van het ongewogen gemiddelde), onbekende positie bij oude bestanden, bestandsformaat met en zonder positie.
- **Open:** SEO-07 en SEO-08 vragen een vergelijking met het Search Console-portaal voor een volledig gevalideerde status.

### 7. Relevante zoektermen top 10 en top 3
Niet gebouwd. Reden: dit vraagt een beslissing van de eigenaar over wat een "relevante zoekterm" is. Wat er al is: de Search Console-integratie kan per zoekterm opvragen (`gscQuery` met dimensie `query`), maar de dagcijfers bewaren geen zoektermen, en het SEO-kansenrapport bewaart alleen de aanbevelingen (maximaal een paar tientallen), geen volledige lijst. Daarmee is geen betrouwbare telling te maken.

Voorstel, zonder nieuwe tooling en zonder nieuwe primaire KPI:
- **Relevante zoekterm:** een niet-merkgebonden zoekterm (merkregels uit `seoConfig.ts`) over hockeysticks of hockeyschoenen, veld of zaal, met intentie informatief of commercieel, met minimaal 10 vertoningen in de meetperiode. Geanonimiseerde zoekopdrachten bestaan niet in dit aantal. De eigenaar moet de onderwerpregels (welke woorden) vaststellen.
- **Zoekterm in top 10 of top 3:** gemiddelde positie van de zoekterm over de meetperiode, gewogen met vertoningen, over alle pagina's samen (eenmaal geteld per zoekterm, niet per pagina), van 1 tot en met 10 respectievelijk 3.
- **Meetperiode:** 28 dagen, tot en met de laatste Google-dag, wekelijks vastgelegd.
- **Opslag:** één telling per week in de versleutelde `inzicht`-lijn of in `seo.json`; geen lijst van zoektermen in de dagcijfers.
- **Beperking die blijft:** een gemiddelde positie uit Search Console is geen dagelijkse ranking; een ontwikkeling is pas betrouwbaar met minstens enkele weken historie. Die is er nog niet.
- **Beslissing nodig:** de woordenlijst en de minimumdrempel. Daarna is het een beperkte uitbreiding van `daily-metrics` of de wekelijkse run.

### 8. Gegevens tot en met 5 december
- **Aangetoond (database en branch gelezen):** de Studio-kopie voor 2026-12-05 is gemaakt op 7 december 06:03 UTC uit een bestand van 6 december 22:27 UTC. De handmatige Dagcijfers-run van 7 december 09:36 UTC staat op de branch `social-state` met dag 2026-12-06, maar de geplande taak Dagbericht kopieert pas om 07:03 en 17:03 Nederlandse tijd. Er is dus niets mis gegaan: de Studio loopt tot de volgende kopie achter op een handmatige run. Caching speelt geen rol.
- **Gecorrigeerd:** de tabel "Stand van de data" toont per bron de laatste meetdag, wanneer het bestand is gemaakt, wanneer de kopie in de Studio is gemaakt, en hoeveel dagen de bron achterloopt. Google loopt ongeveer drie dagen achter en dat staat er zo. De wekelijkse analyses tonen hun eigen analyseperiode en zijn niet de periode van de knop.
- **Open:** "laatste succesvolle verwerking per bron" kan niet worden getoond: het dagbestand bewaart alleen één tijdstip en per bron slaagde/mislukte. Voorstel: per bron het tijdstip van de laatste succesvolle ophaling opnemen (kleine uitbreiding van `daily-metrics`). De kopie van een handmatige run kan de eigenaar laten maken door de geplande taak Dagbericht te starten; dat heb ik niet gedaan.

### 9. Navigatie
- **Vastgesteld:** in Chrome op bureaublad, laptop (1024 px), telefoon (390 px) en 150% zoom overlapt de vaste navigatie de knoppen niet in rust. Wel schoof de KPI-balk bij scrollen onder de vaste navigatie, omdat alleen de hoofdnavigatie vast stond.
- **Gecorrigeerd:** vanaf 761 px blijft de balk met onderdeel- en periodeknoppen vast onder de hoofdnavigatie; de hoogte daarvan wordt gemeten (`--topbar-h`, ook bij zoom en bij wisselende breedte) en zit ook in `scroll-padding-top`, zodat een anker niet onder de balk verdwijnt. Op een smal scherm blijft de balk gewoon bovenaan staan en aanklikbaar. Donker thema en vormgeving zijn niet aangepast.
- **Vermoeden:** de overlap op de screenshots hoort bij een scrollpositie of breedte die ik niet kon nabootsen; de oplossing dekt beide.
- **Getest:** browsertest (geometrie en `elementFromPoint`) op vier formaten. Presentatiemodus is niet apart getest.

## Overzicht

### Gewijzigde KPI-definities
- SEO-07 heet nu "Google CTR" (CTR alleen; formule ongewijzigd, versie v1).
- SEO-08 "Google gemiddelde positie" is nieuw (`niet_gevalideerd`).
- ENG-01 t/m ENG-04 zijn nieuw in het register (`niet_gevalideerd`), met de definities die de Studio al gebruikte.
- Daggegevens van Search Console bewaren een vierde waarde (positie); oude bestanden blijven leesbaar.
- Geen primaire KPI toegevoegd; de acht primaire KPI's en de poort zijn ongewijzigd.

### Behoud van bestaande targets
Eén targetversie (28 november 2026) voor 13 maanden (december 2026 t/m december 2027): Google-klikken in elke maand en 18 KPI's in maart, juni en september 2027. Alleen gelezen en niet gewijzigd. De test bewijst dat lezen niets wijzigt; de browsertest telde nul schrijfacties.

### Kostenimpact
Geen. Geen nieuwe dienst, dependency of extra Netlify-deployment.

### Testresultaten
Zie de PR-beschrijving voor de laatste uitvoer: eenheidstests, typecheck, lint en de browsertest (`scripts/studio-browser-test.mjs`, vraagt playwright-core en Chrome buiten het project; geen dependency van het project).

### Resterende validaties
GRO-01, WIN-02, CON-01 (definitie gewijzigd op 2026-12-06 en 2026-12-07), SEO-01, SEO-07 (voorgelegd), SEO-08, AFF-01, AFF-02, ENG-01 t/m ENG-04 en alle analyses F1 t/m F7, Q01 t/m Q11, C01 t/m C09 en GP. De controlegetallen voor ChatGPT staan alleen in de private Studio.

### Bestanden in de private Studio die geactualiseerd moeten worden
`social/studio/index.html`, `kpi.js`, `kpi-tab.js`, `kpi-overview.js` en `kpi-registry.js`. Alleen die vijf; de mp3-bestanden, `slideart.js` en `videoart.js` en de declaratie blijven staan (publiceren zonder `capabilities`). Terugvalpunt: de Studio-versie `1796636712-756a`. De dagcijfers hoeven niet eerst te worden bijgewerkt: de oude Studio negeert de vierde waarde.

## Merge-aanbeveling
Mergen na een korte controle van de keuze over SEO-07 (zie 6). De wijziging raakt alleen de Studio en de dagcijfers-scripts, niet de publieke site, de tracking of de rangschikking. Na de merge draait de eerstvolgende Dagcijfers-run met de positie; publiceren van de Studio vraagt aparte toestemming.
