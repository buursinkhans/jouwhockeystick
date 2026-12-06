# Opdracht 05: overdracht (Studio bijwerken, validatie en fase 06)

Voor de eigenaar en voor wie de Marketingstudio of de analyses verder bouwt. Resultaten: `posthog-2027-phase05-results.md`. Ontwerp: `docs/spec/marketing-studio-fase05-ontwerp.md`. Niets is gedeployed en de Studio is niet opnieuw gepubliceerd: dat doet u of een sessie met uw toestemming, volgens onderdeel 2.

Labels: **[FEIT]**, **[AANNAME]**, **[HYPOTHESE]**, **[AANBEVELING]**.

## 1. Wat u straks ziet, in gewone taal

Op het tabblad **KPI** (onderdeel Overzicht) staan bovenaan acht rijen. Vijf tonen meteen een getal. Drie zeggen "Nog niet gevalideerd": organische sessies en de goedgekeurde verkopen en commissie. Dat verandert pas als een controle is gedaan (onderdeel 4). Onder de rijen staat een uitklapbare sectie Datakwaliteit, met de bronnen, de verkeerskwaliteit en de momenten waarop de wijzigingen live gingen. De andere onderdelen (Traffic, Engagement, Conversie, Omzet) hebben extra tabellen die uit de wekelijkse analyse komen; tot die gevalideerd zijn staat er alleen waarom er nog niets staat.

## 2. De Studio veilig bijwerken (instructies voor het privé artifact)

**Wat verandert:** vier bestanden en de pagina zelf. De studiodatabase, de collecties (`targets`, `dagbericht`, `verkoop`, `ideeen`, `reacties` en de rest), de rechten, de koppelingen (Metricool, Claude Code Remote) en de bewaarde sleutel veranderen niet. Er is geen nieuwe collectie. [FEIT: de nieuwe code schrijft nergens; de bestaande test dat de KPI-tab alleen een nieuwe targetversie schrijft, is groen.]

**Voorwaarden voor het publiceren:**

1. De wijzigingen staan in main (de PR is gemerged).
2. De workflow *Dagcijfers* is minstens één keer met de hand gedraaid na de merge (onderdeel 3, stap 3), zodat het verkoopbestand een register bevat. De Studio werkt ook zonder, maar toont dan "Nog niet opgehaald".
3. Er is een kopie van het huidige artifact: lees het met de Artifact-tool (`action: "read"`) op `https://claude.ai/artifact/WWvotNj8EKx9GCbapJtUe2` en bewaar het opgeslagen bestand buiten de repository.

**Publiceren** (een claude.ai- of Claude Code-sessie, met de Artifact-tool, naar de bestaande url):

- `file_path`: `social/studio/index.html`
- `url`: `https://claude.ai/artifact/WWvotNj8EKx9GCbapJtUe2`
- `files`: `{"kpi-registry.js": "social/studio/kpi-registry.js", "kpi-overview.js": "social/studio/kpi-overview.js", "kpi.js": "social/studio/kpi.js", "kpi-tab.js": "social/studio/kpi-tab.js"}`. De andere bestanden (`slideart.js`, `videoart.js`) weglaten: ze blijven staan.
- `capabilities` **weglaten**: ze blijven dan staan, inclusief de database en de koppelingen. Alleen als een sessie ze toch opnieuw moet opgeven: de vorm staat in `social/studio/README.md`.
- Dit is een wijziging aan uw Studio: vraag uw toestemming vóór het publiceren; een agent doet dit niet op eigen gezag.

**Controleren na het publiceren** (vijf minuten):

1. Open de Studio, tabblad Vandaag, en typ zo nodig de sleutel (die staat al in uw privé deel).
2. Tabblad KPI › Overzicht: acht rijen in twee groepen, drie met "Nog niet gevalideerd" (of de getallen als de status al is omgezet).
3. De bestaande kaarten, de groeigrafiek en "Targets beheren" staan onder het kopje "Voortgang tegen targets" en werken zoals eerst. Targets openen en weer sluiten, niets opslaan.
4. Tabbladen Verkoop, Conversie, SEO en Social: ongewijzigd.
5. Uitklapsectie Datakwaliteit: de bronnen met hun stand.

**Terugdraaien:** publiceer de bewaarde kopie van stap 3 naar dezelfde url. De data in de database blijft; er is niets om terug te draaien. Het register en de snapshots staan in de versleutelde bestanden, niet in de Studio.

## 3. Volgorde na de merge (en na de build van 2026-12-07)

1. **Livegang vaststellen** (alleen wat te meten is): `https://jouwhockeystick.nl/version.txt` en de run *Geplande publicatie*. Vul in `MEASUREMENT_MOMENTS` (`src/kpi/registry.ts`) per wijziging in: livegang, eerste waargenomen event (analyse Q10) en eerste volledige meetdag (de Amsterdamse dag na de livegang). Zet in dezelfde commit `COMPARISON_DEFINITION_FROM` (`src/kpi/definitions.ts`) op de eerste volle dag als die afwijkt (verwacht 2026-12-08) en schrijf de datum in de decision log: een bestaande test eist dat.
2. **Eerste proefbezoek** zoals de handovers van fase 02 en 03 voorschrijven.
3. **Workflow *Dagcijfers* met de hand starten** (Actions › Dagcijfers › Run workflow). Dit maakt het eerste transactieregister (looptijd 120 dagen), de eerste snapshots en de organische dagen. In het log staan alleen namen en aantallen; leg uw oog op "Transactieregister" en op "Bron mislukt?".
4. **Workflow *Wekelijkse analyses* met de hand starten.** Daarna draait hij elke maandag.
5. **Workflow *Querycontrole* met de hand starten** (laat het invoerveld leeg voor alle queries, of vul `F2,Q06` in). Het log zegt per query "uitgevoerd, N rijen" of de fout.
6. **De Studio publiceren** (onderdeel 2).
7. **Validatie** (onderdeel 4).

## 4. Validatie: van "niet gevalideerd" naar een cijfer

Een status verandert alleen in `src/kpi/registry.ts` (`KPI_VALIDATION`, `QUERY_VALIDATION`), in een commit die datum en controleur noemt, nooit door de Studio of een workflow.

| Status | Betekenis | Studio |
|---|---|---|
| `niet_gevalideerd` | nog nooit tegen de echte bron gedraaid, of nog niet gecontroleerd | geen getal; wel de reden |
| `uitgevoerd` | gedraaid, inhoud nog niet gecontroleerd | getal met label "Nog niet gecontroleerd", zonder kleur of target |
| `gevalideerd` | een persoon heeft een controlegetal naast een bekend aantal gelegd | getal, normaal; kleine aantallen blijven "indicatief" |
| `bestaand` | de bron draait al wekenlang in de Studio (KPI Performance) | getal, normaal |

**Per KPI**

- *Organische sessies:* draai de analyse; vergelijk het aantal sessies uit Google over een dag met PostHog (Sessions, filter op `$referring_domain` google). Een UTM-bron van Google of Bing telt als campagne en hoort er dus niet in.
- *Goedgekeurde verkopen en commissie:* leg de status van tien transacties uit het register naast het portaal van het netwerk (Awin, TradeTracker, Daisycon, bol.com); het totaal van een maand naast het maandoverzicht. Controleer ook dat een transactie die in het portaal "goedgekeurd" is, dat in het register is. Daarna `uitgevoerd` of `gevalideerd`.
- *Analyses (F, Q, C):* eerst *Querycontrole* (draait zij?), dan één controlegetal per analyse zoals de briefing in `posthog-2027-phase04-validatie-vooraf.md` beschrijft, en pas daarna de status.

**Wie:** ChatGPT beoordeelt de HogQL (syntax en betekenis), een persoon legt de controlegetallen. Claude (Sonnet) valideert de dataverwerking en de weergave in de Studio met de synthetische tests; dat is gedaan en kan opnieuw met `npx vitest run src/kpi src/affiliate`.

## 5. Gegevens, bestanden en wanneer ze verversen

| Gegeven | Bron en run | Ververs | Waar (versleuteld) |
|---|---|---|---|
| Dagreeks sessies, klikken, conversie | PostHog, *Dagcijfers* | 3 keer per dag (bestaand) | `dagcijfers.json` deel `kpi.sessies` |
| Google-vertoningen en -klikken | Search Console, *Dagcijfers* | idem, loopt 3 dagen achter | `kpi.google` |
| Organische sessies | PostHog, *Dagcijfers* (eigen query, eigen fout) | idem | `kpi.organisch` |
| Transactieregister | netwerken, *Dagcijfers* | **1 keer per dag** (ochtendrun en met de hand) | `verkoop.json` onder `affiliate` |
| Maandsnapshots | uit bovenstaande, *Dagcijfers* (geen API) | dagelijks bijgewerkt, per maand vastgelegd op de 4e van de volgende maand | `verkoop.json` onder `snapshots` |
| Funnels, klant- en winkelanalyses, paginakansen | PostHog en Search Console, *Wekelijkse analyses* | maandag en met de hand | `inzicht.json`, ingevoegd in `dagcijfers.json` deel `inzicht` |
| SEO-kansenrapport | Search Console, *SEO-kansenrapport* | eerste maandag van de maand (bestaand) | `seo.json`, deel `seo` |
| Bing en social | bestaande runs | bestaand | ongewijzigd |
| Simple Analytics | alleen het meetscript op de site | n.v.t. | onafhankelijke controlebron, geen koppeling |

De geplande cloudtaak kopieert nog steeds dezelfde twee bestanden ongewijzigd; er is niets nieuws voor die taak. De repository en `social-state` zijn openbaar: de opschoonworkflow weigert nu ook een leesbare `seo.json` of `inzicht.json`.

**Instelbaar:** de repositoryvariabele `AFFILIATE_LOOKBACK_DAYS` (30 tot 730, standaard 120). Een eenmalige diepe controle: zet hem tijdelijk op 365, draai *Dagcijfers* met de hand en zet hem terug.

## 6. Statussen per netwerk en wat nog onzeker is

Zie de resultaten, onderdeel 7. Bij de eerste echte run controleert u deze punten (ze staan als [AANNAME] in de code):

1. Awin: bevat een transactie `paidToPublisher`? Zo niet, dan blijft uitbetaald "onbekend".
2. TradeTracker: heeft `getConversionTransactions` over een venster van 30 dagen de velden `ID`, `registrationDate`, `transactionStatus`, `commission` en `orderAmount` zoals de parser verwacht (`src/affiliate/transactions.ts`)? Het diagnosescript `sales-diagnose.ts` laat de ruwe vorm zien.
3. Daisycon: staat het transactie-id in `id` of `transaction_id`, en de datum in `date`? Zo niet, dan slaat de lezer rijen over en zegt het log dat het register leeg bleef.
4. bol.com: werkt `order-report` met hetzelfde token als het promotierapport, en komt een bestelregel met `status` terug?
5. Een status die we niet kennen verschijnt in de Studio als "met onbekende status" en in de lijst van onbekende netwerkstatussen van de samenvatting: voeg dan de vertaling toe in `transactions.ts`.

## 7. Wat fase 06 hergebruikt

- **Plekken in de Studio:** de twee gereserveerde vakken op het Overzicht ("Managementreview", "Top 3 acties").
- **Bronnen voor de review:** `kpi-registry.js` (definities en validatiestatus per KPI en query), de maandsnapshots in `verkoop.json` (peildatum en actuele versus oorspronkelijke stand), de weekanalyses. Een review verwijst naar KPI-ids en snapshots; getallen in de reviewtekst overschrijven de broncijfers nooit.
- **Opslag voor reviews en acties:** de studiodatabase (collecties `reviews` en `acties`), privé; geen GitHub-issue voor een vertrouwelijke actie, wel voor een geschikte technische taak zonder cijfers.
- **Schema en regels:** `docs/spec/marketing-studio-intelligence-center.md`, onderdelen 7 en 8.
- **Nog niet gebouwd:** de importfunctie (JSON plakken), validatie en weergave van reviews, de actieagenda.

## 8. Openstaande beslispunten

1. Toestemming om de Studio te publiceren (onderdeel 2).
2. Wie legt de eerste controlegetallen (onderdeel 4): u in PostHog en de netwerkportalen, of een sessie met u erbij?
3. De drempels voor de SEO-kansen (onderdeel "Criteria" in de tabel, ook in `PAGE_THRESHOLDS`): na één maand beoordelen; zet een herinnering op 2027-01-18.
4. Decathlon: is de eenheid van `accepted_commission` en `pending_commission` bedrag of aantal? Vraag het aan Odyssey of lees een echt antwoord; pas daarna kan Decathlon een status krijgen.
5. Of de netwerken ook transacties van ver vóór de terugkijkperiode corrigeren: vraag het per netwerk; tot dan is 120 dagen een startpunt.
