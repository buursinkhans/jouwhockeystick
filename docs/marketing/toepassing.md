# Kennis toepassen: selectie, Learning Gate en controles

Ontwerpprincipe: **leren = optimaliseren van volgende marketinguitingen.** Code: `src/marketing/toepassing.ts` (+ test). Bron van de instructies: [optimalisatie.md](optimalisatie.md). Besluit en uitgangspunten: decision log 2026-12-14.

## Drie soorten kennis

| Soort | Wat | Mag het systeem zelfstandig |
|---|---|---|
| Operationele feedback | Recente feedback of een les uit de resultaten, verwerkt in de volgende uiting (`leerpoort.operationeel`, met bron) | Ja, zonder nieuwe permanente regel |
| Experimentele kennis | Een hypothese in gewone woorden met een toets (`leerpoort.hypothese`) | Formuleren en testen ja; nooit vrijgeven of als standaard toepassen |
| Permanente kennis | De vrijgegeven instructies in `optimalisatie.md` | Toepassen ja; nieuwe permanente standaarden en strategische wijzigingen blijven bij de eigenaar |

Er is geen apart geheugen: operationeel en experimenteel staan op het Studio-item zelf, permanent staat in het exportbestand.

## Selectie

`npm run --silent marketing:research -- selecteer <kanalen, komma> <formaat>` geeft per kanaal de instructies die gelden voor dit merk, kanaal en formaat (de scope-tag in het bestand). Een kanaal zonder instructies staat onder `ontbreekt`: dat is een signaal, geen stilte. Een uiting op meerdere kanalen krijgt de instructies van elk kanaal; elke combinatie moet gedekt zijn. Formaat: beeld (beeld, carrousel), video (reel, short, video), artikel.

## Learning Gate (veld `leerpoort` op het Studio-item)

De vier onderdelen, door de Social-planner of Content-agent ingevuld bij het maken, zichtbaar bij goedkeuring in het item:
1. `klantdoel`, `zakelijkDoel`, `functie4P`, `kernboodschap`, `vervolgstap`.
2. `behouden` (wat blijft uit eerdere uitingen, met bron) of `geenBehoudenReden`.
3. `toegepast` (per instructie) en `hypothese`, `operationeel`, `feiten`, `signalen`.
4. `meting` (kpi, moment, labels).

Per instructie in `toegepast` staat: `h` (het id uit het exportbestand), `status`, `hoe` (wat er concreet veranderde), `waar` (de plek in de uiting) of `nvt` met reden. De drie statussen:

- `voorgenomen`: gepland in het concept.
- `toegepast`: werkelijk verwerkt; `waar` wijst naar tekst die er staat.
- `gecontroleerd`: de gerenderde uiting is nagekeken (`gecontroleerd: {door: mens|render, op: datum}`).

Het proces vraagt per stap: concept mag `voorgenomen` zijn, **goedkeuring** vraagt `toegepast`, **publicatie** vraagt `gecontroleerd`.

## Wat de controle bewijst en wat niet

`npm run --silent marketing:research -- toepassing <item.json> <kanalen> <formaat> [concept|goedkeuring|publicatie]` toetst:
- elke geldende instructie is per kanaal gedekt (toegepast of niet van toepassing met reden); een onbekend id wordt geweigerd;
- elke verwijzing in `waar` bestaat en bevat tekst;
- tegen afvinken: dezelfde toelichting bij meerdere instructies, de instructietekst als toelichting, en veel `nvt`;
- losse regels die een machine kan zien (nu: één hoofdactie);
- getallen in de uiting staan bij `feiten` met bron (productdata, aantallen en bronfeiten mogen); een gemeten resultaat dat niet voor deze uiting is gemeten, is een prestatieclaim en geblokkeerd;
- gemelde tegenstrijdige kennis wacht op de eigenaar.

Een veldverwijzing bewijst dat de instructie is verwerkt, niet dat ze goed is verwerkt. Creatieve kwaliteit blijft het oordeel van de eigenaar bij goedkeuring. Een uiting zonder `leerpoort` wordt niet geblokkeerd.

## Grenzen

Een regel met een eigen controle (`MECHANISCH`) is gekoppeld aan de hash van de goedgekeurde regel: wijzigt de tekst, dan vervalt die controle tot ze is nagekeken. Tegenstrijdigheid tussen instructies detecteert het systeem niet; de maker meldt ze als signaal.
