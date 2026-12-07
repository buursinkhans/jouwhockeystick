# Opdracht 05: ontwerp Marketing Studio Intelligence Center

**Status (2026-12-07): goedgekeurd door de eigenaar en gebouwd in PR voor opdracht 05. Zie `docs/audits/posthog-2027-phase05-results.md` en `-handover.md`.** De tekst hieronder is het ontwerp zoals het ter goedkeuring lag; de afwijkingen bij de bouw staan in het volgende blok.

**Afwijkingen bij de bouw (feiten uit de documentatie van de netwerken en uit de code):**

- **bol.com levert wél een status per bestelregel.** De Affiliate Reporting API v2 heeft een orderrapport (`order-report`) met `status` (voorbeelden Open, Geaccepteerd, Geweigerd), `statusFinal`, `approvedForPayment` en `commission`. Onderdeel 5.1 hieronder zegt "geen status"; dat was onjuist. Het register leest dit orderrapport; het is nog niet tegen de echte API gedraaid. Verwachte dekking: 6 van 7 winkels.
- **Odyssey (Decathlon)** geeft in `per-content` totalen met `accepted_commission`, `pending_commission` en `rejected_commission`, maar geen transacties; de eenheid is niet beschreven. Decathlon blijft onbekend tot een echt antwoord is gezien.
- De statustabel staat in KPI › Omzet, niet in het tabblad Verkoop, en de paginatabel in KPI › Traffic, niet in het tabblad SEO (één plek per cijfer, geen dubbel scherm). De tabbladen Verkoop en SEO zijn ongewijzigd.
- De organische sessies zijn een aparte query in een eigen deel (`kpi.organisch`); AI-referrals per platform zitten in analyse Q02 (kolom `ai_platform`).
- Het register wordt één keer per dag aan de netwerken gevraagd (ochtendrun); de twee middagruns hergebruiken het register en rekenen alleen de samenvattingen opnieuw uit.
- **Eindreview (2026-12-07):** `uitgevoerd` toont geen getal meer (alleen `gevalideerd` en `bestaand`); technisch berekende resultaten staan in een afgescheiden technische validatieweergave; een status geldt voor één definitieversie, dus een gewijzigde definitie ontvalideert zichzelf; een verkoop is een bestelling (regels en bestellingen zijn gescheiden); goedgekeurd voor uitbetaling is niet uitbetaald; een netwerk dat uitvalt geeft "niet volledig actueel" met zijn laatste succes; een onleesbaar vorig verkoopbestand wordt nooit door een leeg bestand vervangen en het origineel van een snapshot heeft een zegel; foutberichten bewaren alleen onze eigen tekst.
- Zes SEO-kanscategorieën met uitgeschreven criteria (`src/seo/pageOpportunities.ts`) vervangen de vier kanslabels van onderdeel 3.3.
 Datum 2026-12-06. Branch `feature/marketing-studio-intelligence-center`, gebaseerd op de branch van PR #393 (fase 05 bouwt op het KPI-register en de queries daarvan).

Labels: **[FEIT]** aangetoond in code, data of GitHub; **[AANNAME]** niet aangetoond; **[HYPOTHESE]** te toetsen; **[AANBEVELING]** voorstel; **[BESLUIT NODIG]** de eigenaar kiest.

## 0. In het kort

- De Studio blijft wat hij is. Het tabblad **KPI** wordt de managementpagina: acht hoofdcijfers in twee rijen, elk met waarde, verschil met de vorige periode, trend, hoe oud het cijfer is en een kwaliteitslabel. Verdieping klapt open; er komen geen nieuwe tabbladen.
- De bestaande onderdelen **Traffic, Engagement, Conversie en Omzet** (in KPI) en de tabbladen **SEO** en **Verkoop** krijgen elk één gerichte uitbreiding.
- Nieuw onder de motorkap: (1) een **transactieregister** per affiliatenetwerk met uniforme statussen (in afwachting, goedgekeurd, afgekeurd, onbekend, en apart uitbetaald), versleuteld in het bestaande verkoopbestand; (2) **maandsnapshots**, versleuteld; (3) één wekelijkse run voor de zware analyses; (4) een **validatiepoort**: een cijfer uit een query die nog niet tegen PostHog is gecontroleerd, staat in de Studio als "voorlopig, niet gevalideerd" en telt niet als definitief managementcijfer.
- Kosten: geen nieuwe dienst, geen nieuwe betaalde tooling. Een paar extra minuten GitHub Actions per week (gratis bij een openbare repository) en enkele extra PostHog-leesvragen.

## 1. Stand van de afhankelijkheden [FEIT, 2026-12-06 avond]

| PR | Stand | In productie? |
|---|---|---|
| #389 opdracht 02 | gemerged 18:48 UTC | **Nee.** `version.txt` toont commit `65cfdd0`, gebouwd 2026-12-05 13:12 UTC |
| #390, #391 (opdracht 03), #392 | gemerged 20:57 tot 21:05 UTC | **Nee**, zelfde reden |
| #393 opdracht 04 | **open** | nee |

Gevolg: de eerstvolgende geplande build is 2026-12-07 04:03 UTC. Pas daarna kan de livegang worden vastgesteld. Dan zijn drie datums te onderscheiden, en de Studio toont ze los van elkaar:

| Begrip | Wat het is | Hoe vast te stellen |
|---|---|---|
| Livegang | de build met de wijziging staat live | `version.txt` (commit en bouwtijd) en de run *Geplande publicatie* |
| Eerste waargenomen event | eerste keer dat het nieuwe event of de nieuwe eigenschap in PostHog staat | query Q10 (fase 04) |
| Eerste volledige meetdag | de eerste Amsterdamse dag die helemaal na de livegang valt | de dag na de livegang |

**`COMPARISON_DEFINITION_FROM` = `2026-12-07`** [FEIT, code op main]. Het commentaar zegt zelf: "de eerste volle dag NA de dag dat dit live gaat". Live gaat het op 2026-12-07 rond 05:03 Amsterdamse tijd (als de build slaagt), dus de eerste volle dag is **2026-12-08**. Op 2026-12-07 tussen 00:00 en ongeveer 05:00 draaide nog de oude code. De fout is klein (een paar uur nacht), maar de reeks "Gebruik productvergelijker" maakt dan op de verkeerde dag zijn sprong. **[BESLUIT NODIG]** de datum na de livegang naar de werkelijke eerste volle dag zetten (een regel code plus decision log). Hetzelfde geldt voor `IMPRESSIONS_SINCE_DEFAULT` (#393, al 2026-12-08).

Geplande deploydatums worden nergens als bewezen livegang gebruikt.

## 2. Inventarisatie van de bestaande Studio [FEIT, code]

| Onderdeel | Wat er is | Besluit |
|---|---|---|
| Studio zelf | Privé claude.ai-artifact, `social/studio/index.html`, elf tabbladen: Vandaag, KPI, Verkoop, Conversie, SEO, Weekrapport, Social, Stack, Eén post, Week, Ritme | **Behouden.** Geen tabblad erbij |
| KPI | `kpi.js` (definities en rekenregels) en `kpi-tab.js` (tekenen); vijf onderdelen Overzicht, Traffic, Engagement, Conversie, Omzet; periodes Deze maand, Vorige maand, Dit kwartaal, Vorig kwartaal, Jaar tot nu; vijf kaarten (`PRIMARY`: Google-klikken, Websitebezoeken, Partner-CTR, Verkopen, Affiliate-omzet); targets in de studiodatabase; eigen SVG-grafieken | **Uitbreiden** tot de managementpagina |
| Definities | `kpi.js` heeft een **eigen lijst met definities** (`DEFS`, ruim twintig KPI's) naast `src/kpi/registry.ts` uit fase 04 | **Samenvoegen**: één bron (onderdeel 7) |
| Vandaag | Dagcijfers en dagbericht (Noor); opent de versleutelde dagcijfers met de bewaarde sleutel | Behouden; levert de cijfers aan KPI zoals nu |
| Verkoop | Per partner kliks, orders, conversie, orderwaarde, commissie (gisteren, 7 dagen, maand), versleuteld (`verkoop.json`) | **Uitbreiden** met statussen |
| Conversie | Zoeken, merkpagina's, reekspagina's (7 dagen tegen 7) | Behouden; funnels komen in KPI › Conversie, met een link vanaf hier |
| SEO | Maandelijks SEO-kansenrapport (Search Console, versleuteld), organische funnel per landingspagina | **Uitbreiden** met Bing, AI-referrals en de landingspaginatabel |
| Weekrapport, Social, Stack, Eén post, Week, Ritme | Social en agents | **Ongemoeid** |
| Dataroute | Workflow *Dagcijfers* (04:31, 14:31, 15:31 UTC) schrijft versleuteld `dagcijfers.json` en `verkoop.json` op `social-state` (openbaar); geplande cloudtaak kopieert ze ongewijzigd naar de studiodatabase; de browser van de eigenaar ontsleutelt | **Hergebruiken**, geen nieuwe route |

Twee bestaande onvolkomenheden die het ontwerp oplost [FEIT]:

- `kpi.js` beschrijft "Gebruik productvergelijker" nog met `versus_view` en `compare_page_view` als vergelijkactie, terwijl de definitie sinds opdracht 02 die twee juist uitsluit (`src/kpi/definitions.ts`). Dat is precies het risico van twee registers.
- "Affiliate-omzet" in `kpi.js` is de commissie, open plus goedgekeurd samen ("Goedgekeurd en voorlopig staan nog niet apart"). Dat wordt in fase 05 opgesplitst.

## 3. Schermvoorstel

Ontwerpregels: rustig, veel wit, één accentkleur, kleur alleen met betekenis (groen, oranje, rood alleen bij een target; grijs bij onvolledige of ongevalideerde cijfers, zoals nu). Aantallen staan altijd naast percentages. Eén periodekeuze bovenaan geldt voor de hele KPI-tab. Desktop eerst; op een telefoon worden de rijen onder elkaar gezet en klapt verdieping in.

### 3.1 KPI › Overzicht (de managementpagina, de "vijf minuten")

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ KPI   [Overzicht] Traffic  Engagement  Conversie  Omzet                               │
│ Periode: [14 d] [30 d] [90 d] [Maand] [Kwartaal] [Jaar]     vergeleken met: vorige 30 d│
│ Volledige dagen: 3 nov t/m 2 dec · Google t/m 29 nov (loopt 3 dagen achter)            │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ GROEI & VINDBAARHEID                                                                   │
│  Google-vertoningen      12.480   +18%  ▁▂▃▃▅▆   Search Console · t/m 29 nov   ›       │
│  Google-klikken             410   +11%  ▂▂▃▄▄▅   Search Console · t/m 29 nov   ›       │
│  Relevante sessies          930    +6%  ▃▃▄▃▅▅   PostHog · t/m gisteren        ›       │
│  Organische sessies         520   +14%  ▂▃▃▄▅▆   PostHog · t/m gisteren  VOORLOPIG ›   │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ COMMERCIE & RENDEMENT                                                                  │
│  Winkelklikken               61    −4%  ▄▃▅▃▄▃   PostHog · t/m gisteren        ›       │
│  Commerciële sessieconv.  4,9 %  (46 van 930)    ▃▄▄▃▄▄   PostHog            ›         │
│  Goedgekeurde verkopen        3   (4 van 7 netwerken met status)  netwerken · vandaag ›│
│  Goedgekeurde commissie   € ··   (4 van 7 netwerken)  ook: € ·· in afwachting   ›      │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ MANAGEMENTREVIEW (fase 06)          │ TOP 3 ACTIES (fase 06)                           │
│ Nog geen review. Komt in fase 06:   │ Nog geen acties.                                 │
│ JSON plakken vanuit ChatGPT.        │                                                  │
├───────────────────────────────────────────────────────────────────────────────────────┤
│ DATAKWALITEIT   ● Alles bijgewerkt behalve: Bing (laatste run 2 dagen oud)    ›        │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

(Getallen in de schetsen zijn verzonnen voorbeelden.)

Per rij:

- **Waarde** over de gekozen periode, berekend uit de echte dagcijfers (geen extrapolatie). Een ratio wordt altijd opnieuw berekend uit teller en noemer over de hele periode, nooit als gemiddelde van dagpercentages.
- **Verschil** met de vorige even lange periode met dezelfde bronvertraging (bij Google dus ook drie dagen eerder afgesneden). Bij Maand, Kwartaal en Jaar: tegen de vorige maand of het vorige kwartaal, en waar beschikbaar ook dezelfde periode een jaar eerder (seizoen; bestaat pas vanaf oktober 2027 [FEIT: de reeks begint 2026-10-06]).
- **Trend**: kleine lijn per week (14 en 30 dagen: per dag; kwartaal en jaar: per week of maand).
- **Bron en actualiteit**: bron en laatste dag waarvoor er cijfers zijn.
- **Kwaliteitslabel** alleen als het iets zegt: `VOORLOPIG` (query nog niet gevalideerd), `ONVOLLEDIG` (periode raakt een meetbreuk of een netwerk zonder status), `GEEN GEGEVENS`. Een gemeten nul toont gewoon `0`; "geen gegevens" toont een streep met de reden.
- **›** klapt de verdieping open: de definitie uit het register (teller, noemer, bron, beperkingen), een grotere grafiek, en per KPI de logische uitsplitsing (kanaal, landingspagina, winkel, netwerk).
- **Goedgekeurd** toont altijd de dekking ("4 van 7 netwerken met status") en daarnaast in kleine letters het bedrag in afwachting. Goedgekeurd is niet uitbetaald; dat staat in de verdieping.

Ruimte voor fase 06 is gereserveerd: twee lege vakken met een korte uitleg, zonder knop of import.

### 3.2 KPI › Traffic (uitbreiding)

Kanalen van de eerste paginaweergave: Google, Bing, overige zoekmachines, social, AI-referral (per platform: ChatGPT, Perplexity, Copilot, Gemini, Claude), campagne, eigen site, andere site, direct/onbekend. **AI-agents** (een assistent die zelf een pagina ophaalt) en het gefilterde verkeer staan in een aparte regel onder de tabel, niet tussen de sessies. Onder de tabel de vaste zin: "Gefilterde sessies zijn geen bewezen menselijke bezoekers. Een AI-referral bewijst geen citaat in een AI-antwoord."

### 3.3 SEO (tabblad, uitbreiding)

Eén tabel per landingspagina, op URL en periode samengevoegd (nooit per bezoeker):

```
Pagina                     Vertoningen  Klikken  CTR   Positie │ Org. sessies  Interesse  Vertoningen winkel  Winkelklikken  Conv. │ Kans
/kennis/welke-stick         3.100        62     2,0%   8,4    │     55          12            40                 4        7%   │ Lage CTR op kansrijke positie
/sticks                     1.900        80     4,2%   5,1    │     70          31            ...
```

Links Google (en Bing samengeteld als aparte kolom in de verdieping), rechts PostHog, met een duidelijke streep ertussen: **Google-klikken zijn geen sessies**. Kanslabels uit vaste regels [AANBEVELING; de drempels zijn een eerste voorstel]:

- Veel vertoningen, lage CTR: vertoningen in de bovenste 20% en CTR onder de mediaan van de site.
- Kansrijke positie: gemiddelde positie tussen 4 en 15.
- Groeiend verkeer: organische sessies minstens 25% hoger dan de vorige periode, met minstens 20 sessies.
- Weinig commerciële vervolgactie: minstens 30 organische sessies en een sessieconversie onder de helft van het sitegemiddelde.

Daaronder ongewijzigd het bestaande SEO-kansenrapport en de aanbevelingen (`seo-akkoord`). Indexeringsstatus uit de bestaande technische SEO-controle en Bing. Seizoensmarkering: een vaste band op de grafiek voor veld (aug–dec, mrt–jun) en zaal (dec–feb) [AANNAME: de seizoenen zoals de seizoensagenda ze noemt; te bevestigen].

### 3.4 KPI › Engagement en Conversie (uitbreiding)

- **Homepage**: als landingspagina, bezoeken, klik op de hero-routes en blokken (Q05).
- **Wijzers**: stickwijzer en schoenwijzer naast elkaar: gestart, afgerond, met aanbeveling (events én unieke sessies; alleen `quiz_*`), daarna **twee balken per funnel**: "bereikt na instap" (activiteit) en "strikte keten" (conversie), met direct en ondersteund apart (F2, F3).
- **Productinteresse**: top producten en merken (actief aangeklikt), filterbaar op veldstick, zaalstick, hockeyschoen, merk; "getoond" en "aangeklikt" in aparte kolommen (Q03, Q04).
- **Filters**: gekozen, alleen klaargezet, getoonde lijst (Q07). **Zoeken**: zoeksessies, zonder resultaat, direct en ondersteund (Q08). **Kennis en lengtetabel**: F4, F5 en Q09, met de lengtelijst als "verband in tijd".
- Elke funnel toont tussenstappen als optioneel; een klik zonder tussenstap telt als conversie, niet als uitval.

### 3.5 KPI › Omzet en tabblad Verkoop (uitbreiding)

Per winkel (Omzet, rij per winkel, verdieping per productcategorie, product, component, paginacategorie, positie, één of meer aanbieders):

```
Winkel       Vertoningen(viewport)  Klikken  per 100  Niveau        Aandeel vert./klik  Pos. 1  Laagste prijs  │ Verkopen (goedg./afw./open/onb.)  Commissie goedg.
PassaHockey        1.240              38      3,1    voorlopig      31% / 38%           62%       44%           │  2 / 0 / 1 / –                     € ··
Decathlon            310               4      1,3    indicatief      8% /  4%           ...                       │  – / – / – / 3                     onbekend
```

- Drie soorten vertoningen staan in de verdieping (viewport, door klik bevestigd, alle), met de juiste teller per maat (fase 03). Alleen dagen vanaf de eerste volledige meetdag van de vertoningen; klikken van daarvoor staan apart.
- Prijspositie in vier standen: aantoonbaar laagste, gedeeld laagste, niet de laagste, onbekend.
- Niveau (indicatief, voorlopig inzicht, beter onderbouwd) per rij; kleine aantallen blijven zichtbaar.
- PostHog en netwerken alleen samen per winkel en periode; geen claim dat een klik tot een bepaalde verkoop leidde.

Tabblad **Verkoop** krijgt per netwerk het statusoverzicht: geregistreerd, in afwachting, goedgekeurd, afgekeurd, onbekend, uitbetaald (alleen waar het netwerk dat geeft), elk met aantal en commissie, en "stand op <datum>".

### 3.6 Datakwaliteit (compact, onderaan Overzicht, verdieping op aanvraag)

| Regel | Inhoud |
|---|---|
| Bronnen | per bron (PostHog, Search Console, Bing, elk netwerk, Metricool, Simple Analytics als controle) de laatste geslaagde update en of de laatste run mislukte |
| Verkeer | de vijf groepen (development, ai_agent, technical, outside, visitor) met aandeel |
| Meetmomenten | per wijziging: livegang, eerste waargenomen event, eerste volledige meetdag |
| Validatie | per query: gevalideerd of nog niet, met datum |
| Mogelijke afwijkingen | Q11: dagen met aanbodblokken maar zonder vertoningen ("mogelijk", niet "fout") |
| Volume | events per maand tegen de gratis grens van PostHog |

Zes standen voor een getal, overal hetzelfde: **gemeten nul**, **geen gegevens**, **nog niet opgehaald**, **nog niet gevalideerd**, **onvoldoende data** (onder de interpretatiegrens), **mogelijke meetafwijking**.

## 4. De acht KPI's: definitie en bron [FEIT voor de definitie, uit `src/kpi/registry.ts`]

| # | KPI (id) | Teller / noemer | Bron in de Studio | Ververs | Klaar voor management? |
|---|---|---|---|---|---|
| 1 | Google-vertoningen (SEO-02) | som | `gsc`-dagen in de dagcijfers (bestaat) | dagelijks | ja |
| 2 | Google-klikken (SEO-06) | som | idem (bestaat) | dagelijks | ja |
| 3 | Relevante sessies (GRO-01) | som van sessies | kolom `sessies` van de KPI-dagen (bestaat, `daysQuery`) | dagelijks | ja |
| 4 | Organische sessies (SEO-01) | sessies met een zoekmachine als eerste bron | **nieuwe kolom** `organisch` in dezelfde dagquery | dagelijks | **na validatie** |
| 5 | Winkelklikken (WIN-02) | som `retailer_click` | kolom `klikken` (bestaat) | dagelijks | ja |
| 6 | Commerciële sessieconversie (CON-01) | `metKlik` / `sessies` | bestaande kolommen | dagelijks | ja |
| 7 | Goedgekeurde affiliateverkopen (AFF-01) | transacties met status goedgekeurd | **nieuw transactieregister** | dagelijks | na eerste run, met dekking |
| 8 | Goedgekeurde affiliatecommissies (AFF-02) | som commissie goedgekeurd | idem | dagelijks | idem |

Commissie per 1.000 relevante sessies (bestaat als "Omzet per 1.000 bezoeken") wordt **goedgekeurde commissie per 1.000 relevante sessies**, alleen getoond als beide kanten volledig zijn; anders "onvoldoende data".

## 5. Uniforme affiliatestatussen

### 5.1 Wat elk netwerk levert [FEIT uit code, tenzij anders vermeld]

| Netwerk (winkels) | Per transactie? | Status nu in de code | Uitbetaald | Uniforme status |
|---|---|---|---|---|
| Awin (Plutosport) | ja, transacties met `commissionStatus` | pending, approved, declined, deleted (`awinMoney`) | [AANNAME] het veld `paidToPublisher` in de Awin-transactie; te bevestigen bij de eerste run | volledig |
| TradeTracker (PassaHockey, HockeyCity) | ja, `getConversionTransactions` met `transactionStatus` en `reference` (gebruikt in `sales-diagnose.ts`) | nu alleen in de diagnose; de cijfers komen uit het campagnerapport (totaal) | [AANNAME] onbekend tot de velden gezien zijn | volledig, na overstap op de transactielijst |
| Daisycon (Daka, Jumbo Sports) | ja, export met transacties en `parts[].status` | `disapproved` wordt uitgesloten; open en approved samen | onbekend | volledig voor in afwachting, goedgekeurd, afgekeurd |
| bol.com | **nee**: het promotierapport geeft alleen totalen per dag (`items` met `orders`, `commission`) | geen | geen | **onbekend**, als totaal per dag |
| Odyssey (Decathlon) | **nee**: `per-content` geeft `conversions` en `returned_transactions` per label | geen | geen | **onbekend**; geretourneerd telt als afgekeurd waar het als aantal bekend is |

Gevolg: bij goedgekeurde verkopen en commissie is de dekking **5 van 7 winkels** (3 van 5 netwerken) [AANNAME: als Awin, TradeTracker en Daisycon de status leveren zoals de code verwacht]. Of bol.com een orderrapport met status heeft, wordt bij de bouw nagezocht; zonder bewijs blijft het onbekend.

### 5.2 Vertaling naar vier statussen plus uitbetaald

| Uniform | Awin | TradeTracker | Daisycon |
|---|---|---|---|
| In afwachting | pending | pending (en vergelijkbare waarden) | open |
| Goedgekeurd | approved | accepted | approved |
| Afgekeurd | declined, deleted | rejected | disapproved |
| Onbekend | elke andere of lege waarde | idem | idem |

Uitbetaald is een **aparte vlag** naast de status, alleen waar het netwerk dat geeft; anders "niet bekend". De oorspronkelijke netwerkstatus wordt altijd bewaard. Een waarde die we niet kennen wordt **onbekend** en komt in de datakwaliteitssectie, zodat de vertaling kan worden aangevuld.

### 5.3 Het transactieregister

Eén versleutelde lijst in het bestaande `verkoop.json` (zelfde sleutel, zelfde route; de geplande taak hoeft niets anders te doen):

| Veld | Inhoud |
|---|---|
| `sleutel` | `netwerk:programma:transactie-id`, bijvoorbeeld `awin:8342:123456`. Voorkomt dubbeltelling bij elke update |
| `netwerk`, `winkel`, `plek` | netwerk, winkel en sub-ID (de plek op de site) |
| `geregistreerd` | datum van de transactie bij het netwerk |
| `status`, `netwerkStatus`, `uitbetaald` | uniform, origineel, ja/nee/onbekend |
| `commissie`, `orderwaarde` | bedragen zoals het netwerk ze nu geeft (onbekend blijft leeg) |
| `eersteGezien`, `laatstGewijzigd` | wanneer wij hem voor het eerst zagen en wanneer de status of het bedrag voor het laatst veranderde |
| `historie` | korte lijst van (datum, status, commissie) bij elke wijziging |

Geen klantgegevens, geen productnaam van de koper, geen IP; alleen wat nodig is om te tellen.

Elke dagelijkse run:

1. Opent het vorige register (de sleutel staat al in de runner).
2. Haalt per netwerk de transacties op van een **terugkijkvenster van 120 dagen** op registratiedatum [AANBEVELING: late goedkeuringen bij Awin en TradeTracker kunnen weken duren; 120 dagen dekt dat ruim zonder alles opnieuw te halen].
3. Werkt bij op `sleutel`: nieuw wordt toegevoegd, een andere status of ander bedrag wordt een regel in `historie`. Een transactie die het netwerk niet meer geeft blijft staan met haar laatste stand (wordt niet verwijderd). Zo telt dezelfde verkoop nooit twee keer.
4. Voor bol.com en Odyssey: **totalen per dag vervangen**, niet optellen (status onbekend), zodat ook daar niets dubbel telt.

Rapportage: verkopen horen bij de maand van **registratie**, met de status van **vandaag** ("stand op 6 dec"). Een maand verandert dus nog als een verkoop later wordt goedgekeurd of afgekeurd; zie snapshots.

## 6. Historie en maandsnapshots

- PostHog-reeksen worden elke run opnieuw gelezen (430 dagen, bestaand). Daarvoor is geen snapshot nodig.
- Search Console bewaart 16 maanden; netwerkstatussen veranderen. Daarom een **maandsnapshot** per KPI, versleuteld in `dagcijfers.json` (een nieuw deel `snapshots`, op dezelfde manier als `seo` en `conversie`):
  `{ kpiId, periode, waarde, teller, noemer, bron, definitieversie, bijgewerkt, kwaliteit }`, uniek op `kpiId + periode + definitieversie`.
- Een maand wordt op de **4e van de volgende maand** vastgelegd (Google loopt drie dagen achter) [AANBEVELING].
- **Late correcties** [BESLUIT NODIG, voorstel A]: A. de snapshot blijft staan zoals vastgelegd, en de Studio toont ernaast "sindsdien gecorrigeerd: +1 goedgekeurd, −1 in afwachting" uit het register; B. de snapshot wordt overschreven. Voorstel A, omdat een kwartaalcijfer dat u eerder zag dan niet stil verandert.
- Een ratio over een kwartaal of jaar wordt uit opgetelde tellers en noemers berekend, nooit uit maandpercentages.

## 7. Eén register, geen tweede

- `src/kpi/registry.ts` blijft de enige bron. Een klein script maakt daaruit bij elke wijziging `social/studio/kpi-registry.js` (alleen definities, geen cijfers), en een test faalt als dat bestand niet overeenkomt met het register.
- `kpi.js` haalt naam, teller, noemer, bron, beperkingen en definitieversie uit dat bestand en houdt alleen de rekenregels. De KPI's van nu die geen register-id hebben (zoals Start Stickwijzer, Gebruik productvergelijker), krijgen eerst een id in het register; hun bestaande targets in de database blijven geldig via een vaste koppeltabel van oude sleutel naar id.
- Targets blijven alleen in de studiodatabase.

## 8. Datastromen

```
GitHub Actions (openbaar, gratis minuten)                         social-state (openbaar, alleen versleuteld)         Studio (privé)
───────────────────────────────────────                          ─────────────────────────────────────────          ─────────────────
Dagcijfers 3x per dag:  PostHog (dag-KPI's + organisch) ─┐
                         Search Console, Bing          ─┼─► dagcijfers.json  [kpi, gsc, conversie, seo, inzicht, snapshots] ─► kopie door de geplande taak ─► ontsleuteld in de browser
                         netwerken → transactieregister ─┴─► verkoop.json     [periodes, maanden, register]                     ─► idem
Weekrapport-analyses (nieuw, maandag): PostHog F1–F7, Q01–Q11  ─► inzicht.json (versleuteld) ─► door Dagcijfers ingevoegd als deel `inzicht`
SEO-kansen (maandelijks, bestaand)                              ─► seo.json (bestaand)
Querycontrole (nieuw, alleen met de hand): elke query één keer kort uitvoeren, in het log alleen "geslaagd / mislukt / aantal rijen"
```

- **Geen nieuwe Netlify-build**: alles loopt buiten de website om. De Studio wordt bijgewerkt door hem opnieuw te publiceren met de Artifact-tool (zoals nu).
- **Geen polling**: drie dagruns (bestaand), één weekrun, één maandrun (bestaand).
- **De geplande taak** kopieert nog steeds dezelfde twee bestanden ongewijzigd; geen nieuwe instructie [FEIT: de delen `seo` en `conversie` werken al zo].

## 9. Validatiepoort

Fase 04 leverde queries die **nog nooit in PostHog zijn uitgevoerd**. Daarom:

1. Elke query krijgt in het register een veld `validatie` met `niet gevalideerd` of `gevalideerd op <datum>`.
2. Een handmatige workflow **Querycontrole** voert elke query één keer uit over drie dagen en schrijft in het openbare log alleen of hij slaagde en hoeveel rijen er kwamen, nooit een waarde. Dat bewijst dat de HogQL werkt, niet dat de uitkomst klopt.
3. De eigenaar (of een sessie met de Studio open) legt bij een eerste run een paar cijfers naast een bekend aantal (bijvoorbeeld winkelklikken in PostHog zelf). Pas daarna zet een kleine PR `gevalideerd op <datum>`.
4. Tot dan: de Studio toont het cijfer met `VOORLOPIG`, zonder kleur en zonder target.

Van de acht KPI's hangt alleen **Organische sessies** aan een nieuwe query-uitbreiding; de andere zes PostHog- en Google-cijfers draaien al wekenlang in de bestaande dagcijfers [FEIT].

## 10. Beveiliging

- Geen nieuw openbaar bestand met cijfers: alles in de twee bestaande versleutelde bestanden (AES-256-GCM, sleutel alleen in GitHub Secrets en het privé deel van de studiodatabase).
- Het transactieregister bevat bedragen per transactie: versleuteld, zoals de bestaande bedragen. Geen persoonsgegevens.
- Logs en foutmeldingen noemen alleen netwerk en HTTP-status (bestaande regel); de nieuwe code volgt die regel en een test controleert dat een mislukte run geen bedrag of token in de melding zet.
- Geen API-sleutel in de Studio of in openbare bestanden; de Studio leest alleen ontsleutelde data.
- Tijdelijke bestanden in de runner worden niet als artefact opgeslagen.

## 11. Kosten [AANNAME, op basis van de huidige omvang]

| Post | Extra | Kosten |
|---|---|---|
| GitHub Actions | ~1 minuut per dagrun (register), ~5 minuten per weekrun, querycontrole met de hand | 0 (openbare repository) |
| PostHog | 1 extra kolom in een bestaande dagquery; 18 queries per week | 0 bij de huidige omvang; HogQL-leesvragen tellen niet als events [AANNAME, te bevestigen in de PostHog-voorwaarden] |
| Netwerk-API's | transactielijsten in plaats van of naast totalen, 3x per dag, 120 dagen venster | 0 |
| Opslag | enkele tientallen KB versleuteld op `social-state` | 0 |
| Claude | Studio opnieuw publiceren bij een wijziging; de geplande taak blijft gelijk | binnen het bestaande gebruik |
| Onderhoud | statusvertaling per netwerk bijwerken als een netwerk een nieuwe waarde invoert (wordt zichtbaar als "onbekend") | laag |

## 12. Implementatieplan (stap B, na goedkeuring)

Volgorde, elk deel met tests; één PR.

1. **Register uitbreiden**: `validatie` per KPI, ids voor de bestaande Studio-KPI's, koppeltabel oude sleutels; generator `social/studio/kpi-registry.js` en sync-test.
2. **Dagquery**: kolom `organisch` (sessies met een zoekmachine als eerste bron) in `daysQuery`; rest ongewijzigd. Tests op de query en de parsing.
3. **Transactieregister**: per netwerk een parser naar het uniforme formaat (Awin, TradeTracker via de transactielijst, Daisycon), totalen per dag voor bol.com en Odyssey; samenvoegen op sleutel met historie; maandtotalen per status; dekking. Synthetische tests: nieuw, statuswijziging, late goedkeuring, afwijzing, annulering, bedragcorrectie, uitbetaald, onbekende status, dubbele run, netwerk valt uit.
4. **Snapshots**: maandsnapshot op de 4e, uniek per sleutel, correcties naast de snapshot. Tests: geen dubbele snapshot, ratio uit teller en noemer, ontbrekend is geen nul.
5. **Weekrun** `inzicht.json`: funnels en Q01 tot Q11 uit `src/kpi/intelligence.ts`, versleuteld; ingevoegd door Dagcijfers. **Querycontrole**-workflow.
6. **Studio**: KPI › Overzicht met de acht rijen, periodes 14/30/90 dagen naast de bestaande, kwaliteitslabels, verdieping, datakwaliteit, lege vakken voor fase 06; uitbreidingen Traffic, Engagement, Conversie, Omzet, SEO, Verkoop. `kpi.js` leest definities uit `kpi-registry.js`. Uitbreiding `studioKpi.test.ts` voor periodes, vergelijking, ontbrekend versus nul, kleine aantallen, dekking.
7. **Documentatie**: resultaten en overdracht fase 05, spec, `docs/analytics.md`, `docs/marketing/dagbericht.md`, decision log, publicatie-instructie voor de Studio.

Wat niet verandert: de website, SEO, winkelvolgorde, advies, tracking-events, Netlify, de geplande taak.

## 13. Beslispunten voor de eigenaar

1. **Akkoord met dit ontwerp** als basis voor de bouw.
2. **Volgorde**: eerst #393 mergen (fase 05 bouwt erop), of fase 05 op de branch van #393 laten staan tot die gemerged is? [AANBEVELING: eerst #393 mergen]
3. **`COMPARISON_DEFINITION_FROM`**: na de livegang naar de werkelijke eerste volle dag zetten (verwacht 2026-12-08)?
4. **Late correcties** in snapshots: voorstel A (snapshot blijft, correctie ernaast) of B (overschrijven)?
5. **Terugkijkvenster** voor transacties: 120 dagen akkoord?
6. **Transactieregister met bedragen per transactie**, versleuteld in `verkoop.json`: akkoord?
7. **Kansdrempels** op de SEO-pagina (onderdeel 3.3) als eerste voorstel akkoord, bij te stellen na een maand?
8. **Validatie**: wie legt de eerste cijfers naast een bekend aantal, u in PostHog of een sessie met Claude met de Studio open?
