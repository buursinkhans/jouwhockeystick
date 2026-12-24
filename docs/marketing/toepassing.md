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

`npm run --silent kennis -- selecteer <kanalen, komma> <formaat>` geeft per kanaal de instructies die gelden voor dit merk, kanaal en formaat (de scope-tag in het bestand). Een kanaal zonder instructies staat onder `ontbreekt`: dat is een signaal, geen stilte. Het commando draait eerst dezelfde integriteitscontrole als de Kwaliteitscontrole op het exportbestand (opbouw, hashes, scope-tags) en stopt met exit 4 als die niet slaagt: een kapot of bewerkt bestand levert nooit instructies. De uitvoer bevat `kennisselectie` met de hash van het gebruikte bestand; dat komt in `leerpoort.kennisselectie` van het item. Het commando heeft geen geïnstalleerde pakketten nodig (zoals `marketing:budget`). Een uiting op meerdere kanalen krijgt de instructies van elk kanaal; elke combinatie moet gedekt zijn. Formaat: beeld (beeld, carrousel), video (reel, short, video), artikel.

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

`npm run --silent kennis -- toepassing <item.json> <kanalen> <formaat> [concept|goedkeuring|publicatie]` (exit 3 als iets de stap blokkeert) toetst:
- elke geldende instructie is per kanaal gedekt (toegepast of niet van toepassing met reden); een onbekend id wordt geweigerd;
- elke verwijzing in `waar` bestaat en bevat tekst;
- tegen afvinken: dezelfde toelichting bij meerdere instructies, de instructietekst als toelichting, en veel `nvt`;
- losse regels die een machine kan zien (nu: één hoofdactie);
- getallen in de uiting staan bij `feiten` met bron (productdata, aantallen en bronfeiten mogen); een gemeten resultaat dat niet voor deze uiting is gemeten, is een prestatieclaim en geblokkeerd;
- gemelde tegenstrijdige kennis wacht op de eigenaar.

Een veldverwijzing bewijst dat de instructie is verwerkt, niet dat ze goed is verwerkt. Creatieve kwaliteit blijft het oordeel van de eigenaar bij goedkeuring. 

## Bestaande en nieuwe uitingen

- **Bestaand** (aangemaakt vóór `leerpoortVerplichtVanaf`): de Learning Gate blijft optioneel. Zonder gate geen bevinding en geen blokkade; met een gate wordt hij wel getoetst.
- **Nieuw** (aangemaakt op of na die datum): de gate is verplicht. Bij het concept is een ontbrekende gate een herinnering (P1); bij goedkeuring en publicatie blokkeert ze (P0). Hetzelfde geldt voor een ontbrekende of mislukte `kennisselectie` en een exportbestand dat na de selectie is gewijzigd.
- `leerpoortVerplichtVanaf` staat in `marketing/sites/jouwhockeystick.json` en is nu `null`: er is dus nog niets verplicht. Alleen de eigenaar zet daar een datum; dat is de live-activering.
- **Beschermd** (besluit eigenaar 2026-12-22): een uiting die vóór `leerpoortVerplichtVanaf` is goedgekeurd (`metricoolAkkoord.op` eerder dan die datum) blijft doorgaan, ook met een onvolledige gate. Alleen bevindingen over de volledigheid van de gate (`GATE_COMPLEETHEID`: gate ontbreekt of is ongeldig, kennisselectie, niet-verwerkte of niet-gecontroleerde instructies) worden advies (P1, met de toevoeging "beschermd"). Harde kwaliteitscontroles blijven blokkeren: prestatieclaims, tegenstrijdige kennis, onbekende of ongeldige verwijzingen, mechanische regels en een uiting die na de controle is gewijzigd. Een nieuwe uiting wordt nooit beschermd (`isBeschermd` in `toepassing.ts`).
- Bij publicatie vraagt een nieuwe uiting bovendien een controle van de gerenderde uiting: `leerpoortControle {door, op}` op het item, door de eigenaar bij het goedkeuren in de Studio. De controle bewaart een vingerafdruk van wat de kijker ziet (`inhoud`, `inhoudsHash` in `toepassing.ts`, gelijk aan `social/studio/leerpoort.js`). Verandert de inhoud daarna, ook zonder nieuwe wijzigingsdatum, dan vervalt de controle (`controle-verouderd`); een schrijfactie op kanaalvelden (`kanalen`, `metricool`) telt niet. Een controle zonder vingerafdruk (van vóór deze wijziging) valt terug op de datum: meer dan 5 minuten na de controle gewijzigd.
- De Publiceerder draait de controle met fase `publicatie` en plant een nieuwe uiting die blokkeert niet in (zie `publiceerder.md`).

## Goedkeuren en publiceren: wie controleert, waar het staat, wat tegenhoudt

1. **Social-planner** maakt het item en vult de Learning Gate (voorgenomen of toegepast), nooit `gecontroleerd`.
2. **Eigenaar in de Marketingstudio** ziet op de kaart het voorbeeld van de gerenderde uiting en het blok "Learning Gate" (klantdoel, kennisselectie, per instructie wat er veranderde en waar). Met de tik op Goedkeuren legt de studio `leerpoortControle {door: "mens", op}` op het item vast. Dit is de controle van de gerenderde uiting, door de eigenaar, in het studio-item zelf. Geen tweede database of dashboard.
3. **Publiceerder** draait bij elk goedgekeurd item `kennis -- toepassing … auto publicatie` (STAP 1b van `publiceerder.md`). Een nieuwe uiting zonder Learning Gate, met een mislukte of verouderde kennisselectie, of zonder controle (of met een wijziging ná de controle) wordt niet ingepland en krijgt `fout` "Learning Gate: …". Bestaande uitingen blijven doorgaan.

Volgorde van live gaan, per stap met akkoord van de eigenaar: (a) deze PR's mergen, (b) de aanpassing van de Studio-pagina publiceren (`studio-leerpoort.diff`, toont het blok en schrijft `leerpoortControle`), (c) pas daarna `leerpoortVerplichtVanaf` op een datum zetten. Wordt (c) vóór (b) gedaan, dan kan een nieuwe uiting niet worden gecontroleerd en blijft ze hangen.

De Studio bewaart extra velden al: items worden met `update` per veld bijgewerkt en de planner schrijft het hele document, dus `leerpoort` en `leerpoortControle` gaan niet verloren. Zichtbaar zijn ze pas na (b).

## Meetrijpheid: wanneer is een resultaat rijp

Besluit eigenaar 2026-12-22 (pilot 8 tot 12 weken). Eén tabel voor alle routines, zodat 7, 30 en andere termijnen niet door elkaar lopen. Code: `RESULT_AFTER_DAYS` en `CONFIRM_AFTER_DAYS` in `src/marketing/learning.ts`.

| Wat | Rijp na | Wat het mag zeggen |
|---|---|---|
| Resultaat van een social-uiting in `state.resultaten` | 7 dagen online, meting `gemeten` | Telt mee in de basislijn (mediaan van 8 weken, minstens 3 eerdere resultaten). Een eerste lezing, geen oordeel. |
| Les (`marketing:research -- lessen`) | Minstens 5 uitingen per variant en 20% verschil | Signaal om te toetsen. Geen bewijs, ook niet met herhaling. |
| Gepaarde test (`abtest.ts`) | Beide uitingen 7 dagen online, zelfde weekdag en tijd, 7 tot 14 dagen uit elkaar | Eén paar is een aanwijzing. |
| Hypothese van een uiting | De termijn in de eigen `toets`: standaard **7 dagen** (eerste lezing) of **30 dagen** (bevestigende lezing) | `open` (met reden) of `aanwijzing`; nooit `bewezen`. Een ander getal in de toets wordt gemeld als afwijkend. Eerder oordelen kan niet: de code houdt de uitkomst `open` tot de termijn. |
| Kennisartikel of websiteverbetering (Search Console) | 4 weken (eerste venster) en 8 weken (tweede) na het live gaan; de SEO-routine meet bestaande aanbevelingen na 28 dagen | Zoekprestatie in woorden, met aantallen en de beperking dat seizoen meespeelt. |
| Actie uit de managementreview | Op de `evaluateOn` van de actie | Uitkomst volgens het reviewschema, ook `onvoldoende_gegevens`. |
| Strategische aanname (`aanname` in de kennisomgeving) | Elke maandreview; de kwartaalreview vervangt de maandreview | Herbevestigen, aanscherpen, toetsen, stoppen of onzeker laten. |

**Waarom niet 26 dagen.** De proefitems van 22 december noemden "7 en 26 dagen" in hun meetmoment. Dat getal staat nergens in het ontwerp (Blueprint: 7 dagen, eventueel 14 of 30) en de seed in `marketing-motor` gebruikt 7 en 30. Gebruik in nieuwe uitingen 7 of 30. De code oordeelt een hypothese op de termijn die de toets zelf noemt en markeert elk ander getal als `afwijkendeTermijn`, zodat de Onderzoeker het kan melden in plaats van stilzwijgend te accepteren.

**Kleine aantallen.** Bij de huidige volumes (honderden weergaven per video) is `onbeslist` de normale uitkomst. Dat is een geldige uitkomst en telt als leren.

### Leesdatum van een resultaat

Een resultaat bewaart naast `datum` (publicatie) ook `gemetenOp`: de dag waarop de waarde uit de bron is gelezen. De gemeten periode is het verschil. Een waarde die na 8 dagen is gelezen telt niet als 30-dagenresultaat, hoe oud de uiting nu ook is. Een resultaat telt pas mee (`ripe`) als het na minstens 7 dagen is gelezen. Een hypothese met een termijn boven 7 dagen blijft `open` zolang beide resultaten niet na die termijn zijn gelezen of de leesdatum ontbreekt; de reden zegt dan dat het resultaat opnieuw gelezen moet worden. De Onderzoeker zet `gemetenOp` op de dag van het lezen. `waarde` blijft de eerste lezing, die de basislijn en de lessen voedt. Voor een hypothese met een termijn boven 7 dagen komt een tweede lezing in `bevestiging` (`waarde` en `gemetenOp`); de vergelijking gebruikt die voor beide uitingen. De getoonde index van zo'n vergelijking is de latere waarde gedeeld door de basislijn van eerste lezingen: bruikbaar om de twee te vergelijken, niet als index op zichzelf. Het origineel van een hypothese staat in `leerpoort.meting.labels.origineel` of `.vergelijk`.

## Grenzen

Een regel met een eigen controle (`MECHANISCH`) is gekoppeld aan de hash van de goedgekeurde regel: wijzigt de tekst, dan vervalt die controle tot ze is nagekeken. Tegenstrijdigheid tussen instructies detecteert het systeem niet; de maker meldt ze als signaal.

## Van observatie naar permanente kennis

Een inzicht wordt nooit automatisch permanent. De route heeft vijf stappen en elke stap heeft een eigenaar.

1. **Observatie.** De Onderzoeker of het Weekrapport ziet een patroon in eigen cijfers. Het staat als signaal in het rapport, met aantal uitingen en meetmoment. Een signaal is geen bewijs.
2. **Hypothese.** Een signaal dat een vervolgtest verdient, wordt een hypothese met toets en termijn (7 of 30 dagen, zie Meetrijpheid). Status `open`; na een gepaarde test hooguit `aanwijzing`. Nooit `bewezen`.
3. **Kandidaat.** Terugkerende aanwijzingen over meerdere meetmomenten kan de Onderzoeker voorstellen als kennisitem met status `kandidaat` in de privé-repo `marketing-motor` (`kennis/items/`). Dat gebeurt via een pull request daar.
4. **Akkoord.** Alleen de eigenaar zet een item op `geaccordeerd`, door die pull request te mergen. Een hypothese kan nooit geaccordeerd of vrijgegeven worden; alleen een inzicht of kwaliteitsstandaard kan dat.
5. **Vrijgave.** Alleen een geaccordeerd, vrijgegeven item komt in `docs/marketing/optimalisatie.md` en kan door routines worden toegepast. De exportcontrole in `marketing-motor` bewaakt dat er niets privés meekomt.

**Terugkijken.** De maandelijkse Management Review (in een kwartaalreview vervangen door de kwartaalversie) bevestigt, vervangt of trekt elk geaccordeerd item in op basis van nieuwe cijfers en tegenbewijs. Een ingetrokken item verdwijnt bij de volgende export.

**Wat niet mag.** Geen promotie door een routine, geen akkoord zonder eigenaar, geen vrijgave van een hypothese, en geen privécijfers in de publieke repo.
