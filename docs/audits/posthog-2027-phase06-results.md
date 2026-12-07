# Fase 06: AI Management Review en actiemanagement, resultaten

Gebouwd op 2026-12-07 op de branch `feature/marketing-studio-ai-management-review`. Specificatie: [../spec/marketing-studio-ai-management-review.md](../spec/marketing-studio-ai-management-review.md). Overdracht: [posthog-2027-phase06-handover.md](posthog-2027-phase06-handover.md).

## Wat is gebouwd

- Binnen KPI, Overzicht (geen nieuw hoofdtabblad): de kaart **Managementcyclus** (laatste review, eerstvolgende review, wat op besluit wacht, te evalueren, achterstallig, de prioriteiten nu), en vier uitklapbare onderdelen: **Managementreview voorbereiden**, **Managementreview importeren**, **Acties** en **Eerdere reviews**.
- Voorbereiden: type kiezen (tweewekelijks, maand, kwartaal, vrij), pakket samenstellen met preview, ChatGPT-prompt en pakket kopiëren. Niets wordt verstuurd.
- Importeren: JSON plakken of bestand kiezen, controle met begrijpelijke fouten, preview, bevestigen of annuleren. Reviews en acties staan in de Studio-database (collecties `reviews` en `acties`).
- Actielijst met de negen statussen, goedkeuring alleen door de eigenaar, uitstel en afwijzing met reden, mogelijke duplicaten gemarkeerd, kopieerbare opdracht, uitgangswaarde bij goedkeuring en een evaluatievoorstel dat de eigenaar bevestigt.
- Eerdere reviews terugleesbaar, kiesbaar op datum, met JSON-export.

## Wat is hergebruikt

De periodekeuze, doelen, KPI-register en validatiepoort uit `kpi.js`, `kpi-overview.js` en `kpi-registry.js`; de zoektermanalyse en wekelijkse analyses uit het versleutelde deel `inzicht`; de Studio-database, het rechtenmodel en de bestaande stijl. Het reviewmodel versie 1 uit het ontwerp is behouden; alleen optionele velden zijn toegevoegd (zie de spec, onderdeel 5). De collectie `ideeen` is niet hergebruikt: ze bewaart Vraag Noor-antwoorden zonder goedkeuring, KPI of evaluatiedatum.

## Architectuurkeuzes

1. Eén validator in de browserbibliotheek in plaats van Zod: de Studio heeft geen bouwstap.
2. Eerst de acties schrijven en als laatste de review, omdat de pagina-database geen transacties heeft; een actie is alleen zichtbaar als haar review bestaat.
3. Een review wordt na opslag niet gewijzigd; correcties zijn een nieuwe review met `corrects`.
4. De evaluatie is een voorstel; de eigenaar bevestigt.
5. Socialmedia-informatie is niet opgenomen: er is geen betrouwbare, gestandaardiseerde bron in de Studio en er is geen nieuwe integratie gebouwd.

## Tests

Lokaal uitgevoerd met synthetische gegevens (geen testgegevens in de echte database):

- `src/kpi/studioReview.test.ts` (43 tests): pakket (periodes, vrijgegeven en niet-vrijgegeven KPI's, ontbrekende bronnen, verschillende bronperioden, geen technische controlegetallen, geen vertrouwelijke gegevens, zoektermen alleen als vrijgegeven), import (geldig, ongeldig JSON, schemaversie, ontbrekende velden, datums, KPI- en actie-id's, dubbel review-id, meer dan drie acties, 64 KB, vreemde velden, onveilige tekst, mislukte import zonder zichtbare resten), acties (alle statussen en overgangen, redenen, duplicaten, historische verwijzing, geen externe aanroep), evaluatie (geldige vergelijking, ontbrekende uitgangswaarde, gewijzigde definitie, onvoldoende gegevens, positief en negatief, uitvoering tegenover resultaat), ritme, en dat de documentatie gelijk is aan de code.
- `scripts/studio-browser-test.mjs`: echte Chrome met een in-memory database: sectie zichtbaar zonder extra tabblad, pakket, ongeldige en geldige import, preview zonder schrijven, vijandige tekst blijft tekst, opslaan, dubbele import geweigerd, goedkeuren, terugleesbaar, 390 en 1024 px zonder horizontale scroll, periodeknoppen onder de navigatie, presentatiemodus.
- Typecheck, lint, volledige suite met `--maxWorkers=3` en build: zie de PR.

## Beperkingen

- De pagina-database kent geen transacties; de volgorde van schrijven vangt een mislukte import op, een gelijktijdige tweede import met hetzelfde id vangt alleen de controle vooraf op.
- De evaluatie vergelijkt alleen KPI's met een vrijgegeven waarde; zolang de KPI's niet zijn gevalideerd, zal de Studio vaak "niet meetbaar" voorstellen. Dat is bedoeld.
- De collecties `reviews` en `acties` werken pas na publicatie met uitgebreide pagina-declaratie (zie de handover). Tot dan toont de sectie dat de database niet beschikbaar is voor deze collecties.
- Socialmedia-informatie ontbreekt in het pakket.
- Niets van deze fase is in productie gecontroleerd.

## Open datavalidaties

Onveranderd en buiten deze fase: GRO-01, WIN-02, CON-01, SEO-01, SEO-08, SEO-09 t/m SEO-11, ENG-01 t/m ENG-04, AFF-01 en AFF-02 en de analyses F, Q, C en GP.

## Kosten

Geen nieuwe structurele kosten: geen database, tooling, AI-API, events, extra deployments of agents. De eigenaar gebruikt zijn bestaande ChatGPT- en Claude-abonnementen.
