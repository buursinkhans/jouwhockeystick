# Ingebruikname fase 02 t/m 05: rapport (2026-12-07)

Voor de eigenaar en voor de onafhankelijke validatie door ChatGPT. Alles hieronder is vastgesteld in GitHub, in PostHog (alleen dagen en aantallen rijen) of in de publiek leesbare metadata van de versleutelde bestanden. Waar de sleutel nodig is, staat er dat het niet vast te stellen was. Er zijn geen cijfers aangenomen en er zijn geen affiliate-klikken gemaakt.

Labels: **[FEIT]** vastgesteld, **[AANNAME]** niet vastgesteld, **[AANBEVELING]** voorstel.

## 1. Productiestatus

| Controle | Uitkomst |
|---|---|
| PR #394 en #395 gemerged na geslaagde checks | **Ja** [FEIT]: #394 om 08:40 UTC, #395 om 08:45 UTC op 2026-12-07; alle vijf checks geslaagd of neutraal |
| `version.txt` | Nog `65cfdd05…`, gebouwd 2026-12-05 13:12 UTC [FEIT, 09:05 UTC] |
| Netlify-deployment van fase 02 t/m 05 | **Nog niet gebeurd.** Er is vandaag geen run van *Geplande publicatie* geweest; de laatste was 2026-12-06 13:13 UTC |
| Livegang van fase 02, 03 en 04 | **Niet vast te stellen**: ze zijn nog niet live |

**Waarom nog niet live [FEIT]:** de workflow staat op 04:03 UTC, maar de scheduler van GitHub start hem op wisselende tijden. De laatste runs waren op 2026-12-01 22:28, 12-03 03:40, 12-04 05:06, 12-05 13:11 en 12-06 13:13 UTC; op 12-02 en tot nu toe op 12-07 was er geen. "Eén build per dag om 04:03" is in de praktijk dus "ongeveer één per dag, op een onvoorspelbaar moment, soms een dag niet". Ik heb de frequentie en het schema niet aangeraakt en geen handmatige publicatie gestart (beleid, `CLAUDE.md`).

**Gevolg:** privacyfix, `retailer_impression`, `retailer_click` met de nieuwe eigenschappen, de eerste volle meetdag en `COMPARISON_DEFINITION_FROM` zijn **nog niet controleerbaar**. `MEASUREMENT_MOMENTS` en `COMPARISON_DEFINITION_FROM` zijn daarom **niet gewijzigd**.

## 2. Meetmomenten: de nulmeting (PostHog, alleen dagen)

De handmatige querycontrole (Q10) toont per event en eigenschap de eerste en laatste dag, zonder aantallen. Stand 2026-12-07 [FEIT]:

| Waarneming | Eerste dag | Laatste dag |
|---|---|---|
| `retailer_click` | 2026-10-06 | 2026-12-06 |
| `offer_block_view` | 2026-10-29 | 2026-12-06 |
| `quiz_start` | 2026-10-06 | 2026-12-04 |
| `product_card_click` (alleen zaalsticks) | 2026-11-09 | 2026-11-30 |
| `catalog_filter` | 2026-12-05 | 2026-12-05 |
| `retailer_impression` en beide `trigger`-waarden | niet waargenomen | niet waargenomen |
| `retailer_click`: `presentedCount`, `pricedCount`, `clickType` | niet waargenomen | niet waargenomen |
| `catalog_filter`: `changed` | niet waargenomen | niet waargenomen |
| `product_card_click`: `productSlug`, `productType`, `brand`, `adviceRole` en de pagina's `sticks`, `hockeyschoenen`, `zoeken`, `stickwijzer`, `schoenwijzer` | niet waargenomen | niet waargenomen |
| `offer_block_view` met plek `schoenwijzer`; `quiz_start` met `quiz = schoen` | niet waargenomen | niet waargenomen |

Alles wat nieuw is, ontbreekt nog; dat past bij een productie die nog niet is bijgewerkt. Opvallend: de schoenwijzer is nooit gebruikt in de data (`quiz = schoen` niet gezien) en de stickwijzer niet sinds 2026-12-04. De eerste volle meetdag volgt zodra deze tabel de eerste dag van `retailer_impression` toont: dat is de dag na de livegang (Amsterdamse tijd).

## 3. Resultaat per workflow

| Workflow | Run | Resultaat |
|---|---|---|
| *Dagcijfers* (met de hand, 08:49 UTC) | 47783866281 | Alle stappen geslaagd; bestand opgeslagen en alleen versleuteld. Eindstap "Bron mislukt?" rood om **één bron**: organische sessies (HTTP 400, zie onderdeel 5). PostHog, Search Console en Bing: geslaagd. 5 maandsnapshots bijgewerkt |
| *Wekelijkse analyses* | 47784690906 | 24 van 28 analyses geslaagd; **mislukt:** Q01, Q02, Q11 en Q01-vorige (HTTP 400); paginakansen: 121 pagina's samengevoegd |
| *Dagcijfers* (tweede run, later op de ochtend) | 47787623061 | Zelfde uitkomst, één mislukte bron (organisch). `verkoop.json` bleef **even groot** (36.542 bytes): het register verdubbelt niet bij herhaald lezen |
| *Querycontrole* (vanaf de fix-branch) | 47785206859, 47785689462, 47786534429, 47786663382, 47787218327, 47787404461 | Eerste run 25 geslaagd en 3 mislukt (ORG, Q01, Q02); na de fix **alle 29 uitgevoerd**; Q10 gaf twee keer HTTP 504, na herschrijving 4,5 s |

## 4. Resultaat per query (technisch uitgevoerd, niet inhoudelijk gevalideerd)

Aantal rijen, tijd in milliseconden; **dit zegt alleen dat de query draait** [FEIT].

| Groep | Uitkomst |
|---|---|
| Funnels F1 tot F7 (`groupArrayIf`, lambda's in `arrayFilter`, geneste niveaus) | alle zeven uitgevoerd, elk 1 rij (een aggregaatrij). **De HogQL-constructies zijn dus aanvaard** |
| Winkelanalyses C01 tot C09 | alle negen uitgevoerd, 0 rijen (er zijn nog geen vertoningen) |
| Q03 tot Q09 | uitgevoerd (Q03 0 rijen: geen nieuwe kaartkliks), Q07 8 rijen, Q09 2 rijen |
| Q10 | uitgevoerd in één scan, 1 rij (de tabel in onderdeel 2) |
| Q11 | **was mislukt** (HTTP 400, een niet-gegroepeerde kolom in een aggregatie), gecorrigeerd en uitgevoerd, 3 rijen |
| Q01, Q02 en organische sessies (ORG) | **waren mislukt**: HogQL eist drie argumenten bij `substring`; gecorrigeerd en uitgevoerd (Q01 12 rijen, Q02 8 rijen, ORG 3 rijen) |

Het foutbericht van PostHog bij een afgewezen query (HTTP 400) is alleen in de **handmatige** querycontrole zichtbaar gemaakt (alleen het veld `detail`, geschoond). Zonder dat was de oorzaak niet te vinden.

## 5. Technische correcties (nodig, klein, in een aparte PR)

PR vanaf `fix/ingebruikname-querydiagnose`. De dagelijkse en wekelijkse runs op main hebben deze fouten tot die PR is gemerged:

1. **`substring` met drie argumenten** in de kanaaluitdrukking (Q01, Q02, organische sessies). Zolang dit niet op main staat, ontbreekt het deel `organisch` en falen Q01, Q02 en Q01-vorige in de weekrun; het Overzicht toont dan "Update mislukt" bij organische sessies en geen organische kolommen bij de paginakansen.
2. **Q11:** een kolom die niet in de aggregatie stond.
3. **Q10** als één scan (17 scans gaven HTTP 504) en met alleen eerste en laatste dag in het log, zodat de meetmomenten na de livegang uit de workflow zelf te lezen zijn.
4. **Querycontrole** toont bij HTTP 400 het veld `detail` van PostHog en bevat de organische query.

Elke correctie heeft een test; de handover van fase 04 is bijgewerkt (een test houdt documentatie en code gelijk).

## 6. Resultaat per affiliatenetwerk

**Wat zonder sleutel vast te stellen was [FEIT]:** in beide runs staat in het openbare log **geen enkele netwerkfout** (geen "Transactieregister …"-regel voor Awin, TradeTracker, Daisycon of bol.com). Alle vier de aanroepen zijn dus technisch niet mislukt. `verkoop.json` is van 6.890 naar 36.542 bytes gegroeid (het deel `affiliate` en de snapshots bestaan nu) en bleef bij de tweede run gelijk.

**Wat niet vast te stellen was:** hoeveel transacties elk netwerk teruggaf, welke statussen erin zaten, welke onbekend zijn, of velden afweken van de verwachte namen, en de werkelijke dekking. Dat staat alleen in de versleutelde inhoud, en een netwerk dat technisch slaagt maar rijen met een onverwachte veldnaam teruggeeft, laat in het log geen spoor. Ik heb daarvoor bewust **geen telling in het openbare log** toegevoegd. De dekking is dus **onbekend**; verwacht wordt 6 van 7 winkels [AANNAME].

**Controle in uw privé Studio (de lezing zit al in de code):** open na het publiceren KPI › Overzicht › Datakwaliteit (per netwerk: bijgewerkt, mislukt of alleen totalen, met laatste succes) en KPI › Overzicht › Technische validatie › Affiliate (transacties per status, bestellingen, onbekende status). Zie de tabel in onderdeel 9.

## 7. Financiële dekking

Niet vast te stellen zonder de inhoud te lezen (zie onderdeel 6). Geen cijfer aangenomen. De Studio toont de dekking in elke affiliate-rij.

## 8. Validatiepoort en bestaande voorlopige kaarten

Er is **geen validatiestatus gewijzigd** [FEIT]: een technisch geslaagde query is niets meer dan dat. De oude kaarten "Verkopen" en "Affiliate-omzet" en de tabel "Per partner en maand" zijn ongewijzigd behouden.

## 9. Controlegetallen voor onafhankelijke validatie (alleen via een privé omgeving)

Er staan hier **bewust geen waarden**. Elke regel zegt wat u naast wat legt; de waarde komt uit de privé Studio, PostHog of het netwerkportaal en gaat alleen naar ChatGPT in een privé gesprek, nooit in de repository of een issue.

| # | Wat | Waar te lezen (privé) | Leg naast | Geslaagd als |
|---|---|---|---|---|
| 1 | Relevante sessies over 14 dagen | Studio › Technische validatie | PostHog: sessies met een paginaweergave, live site, bezoekersfilter (query `daysQuery`) | gelijk |
| 2 | Winkelklikken over 14 dagen | idem | PostHog: aantal `retailer_click`, zelfde filter | gelijk |
| 3 | Commerciële sessieconversie (teller en noemer) | idem | PostHog: sessies met een klik gedeeld door sessies | gelijk |
| 4 | Organische sessies over 14 dagen (na de fix) | idem | PostHog: sessies waarvan de eerste paginaweergave een verwijzer van Google, Bing of een andere zoekmachine had, zonder UTM | gelijk |
| 5 | Per netwerk: 10 transacties uit het portaal | Studio › Technische validatie › Affiliate | portaal van Awin, TradeTracker, Daisycon, bol.com | status en commissie per transactie gelijk |
| 6 | Maandtotaal goedgekeurde commissie, één maand | idem | maandoverzicht van het netwerk | gelijk |
| 7 | Eén bestelling met meerdere regels (bol.com) | idem | portaal | één bestelling, meerdere regels |
| 8 | Eerste dag van `retailer_impression` | workflow *Querycontrole* (Q10) | `version.txt` en de run *Geplande publicatie* | dag na de livegang |
| 9 | Eén funnel (F2) over één dag | Studio na de wekelijkse run | PostHog: handmatig dezelfde keten | gelijk |

## 10. Openstaande inhoudelijke validaties

Relevante sessies, winkelklikken en commerciële sessieconversie (definitie gewijzigd op 2026-12-06), organische sessies, goedgekeurde verkopen en commissie, en alle 28 weekanalyses. Daarna pas zet een gecontroleerde commit de status om (`docs/audits/posthog-2027-phase05-handover.md`, onderdeel 4).

## 11. Marketing Studio: gereedheid en back-up

- **Bestanden [FEIT]:** `index.html`, `kpi.js`, `kpi-tab.js`, `kpi-overview.js` en `kpi-registry.js` staan op main en zijn gelijk aan de geteste branch.
- **Back-up [FEIT]:** alle acht bestanden van versie `1796423949-18b7` zijn gelezen en bewaard in `_archief/studio-backup-2026-12-07-v1796423949-18b7/` (buiten de repository), met controlesommen die gelijk zijn aan die van het platform, de opgeslagen declaratie (database met 14 regels, Claude Code Remote, Metricool, sample, user) en `TERUGVAL.md`. De database zelf is bewust niet gekopieerd: ze blijft ongemoeid en bevat uw privégegevens.
- **Behouden bij publiceren [AANNAME tot de eerste publicatie]:** database, rechten, sleutel, mediabestanden (alleen `files` met de vijf bestanden meegeven), Metricool, Claude Code Remote en de geplande taken. De geplande cloudtaak is een aparte taak en wordt niet aangeraakt.
- **Advies [AANBEVELING]:** publiceer pas **na** het mergen van de correctie-PR en een nieuwe run van *Dagcijfers* en *Wekelijkse analyses*, zodat de Studio meteen het deel `organisch` en de gecorrigeerde analyses toont. Een eerdere publicatie is niet gevaarlijk (de Studio toont dan "Update mislukt" of "Nog niet opgehaald", geen verkeerd cijfer), maar u ziet dan een half beeld. De website-build is voor de Studio niet nodig. **Er is niets gepubliceerd; ik vraag uw toestemming vóór het publiceren.**

## 12. Wat nog moet gebeuren

1. De correctie-PR mergen (nodig voor organische sessies, Q01 en Q02 op main).
2. De build van *Geplande publicatie* afwachten; daarna Q10 draaien: de eerste en laatste dag van de nieuwe events zijn dan de meetmomenten. Vul `MEASUREMENT_MOMENTS` en zo nodig `COMPARISON_DEFINITION_FROM` in één gecontroleerde commit.
3. Het proefbezoek voor de privacyfix en het kijken naar `retailer_impression` en `retailer_click` (zonder partnerklik) na de livegang.
4. *Dagcijfers* en *Wekelijkse analyses* opnieuw draaien; de controles uit onderdeel 9 doen.
5. Uw toestemming voor het publiceren van de Studio.
6. **Aandachtspunt voor u:** het schema van *Geplande publicatie* draait in de praktijk op wisselende tijden en soms een dag niet (onderdeel 1). Of dat een probleem is, en wat eraan te doen is, is een besluit voor u; ik wijzig niets.
