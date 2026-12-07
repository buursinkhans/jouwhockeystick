# Fase 06: overdracht

## Eerste managementreview (stappen voor de eigenaar)

1. Open de Studio, tabblad KPI, onderdeel Overzicht, en klap **Managementreview voorbereiden** uit.
2. Kies het type (bijvoorbeeld Maandreview). Controleer in de tabel de periode en vergelijkingsperiode per KPI.
3. Kies **Pakket samenstellen**, lees de preview, kies **Kopieer ChatGPT-prompt**, plak die in ChatGPT, kies **Kopieer pakket** en plak dat er direct onder.
4. Plak het JSON-antwoord van ChatGPT bij **Managementreview importeren**, kies **Controleer** en lees de preview. Bevestig met **Bevestigen en opslaan** of annuleer.
5. Beoordeel de voorgestelde acties bij **Acties**; keur goed wat je wilt. Voer uit via Visual Studio, Claude Code of handmatig (knop **Kopieer als opdracht**).
6. Zet uitgevoerde acties op *uitgevoerd* en later *te evalueren*; bevestig de uitkomst op de evaluatiedatum.

## Publiceren (alleen met toestemming van de eigenaar)

1. **Back-up:** lees de live versie met de Artifact-tool en bewaar de HTML in `_archief` (zoals bij de eerdere publicaties). De terugvalversie is de versie die nu live staat (49, `1796643212-4a07`).
2. **Bestanden** (uit main, na de merge): `index.html` (nieuwe scripttags, container en stijl), `kpi-tab.js`, `kpi-review.js` (nieuw) en `kpi-review-tab.js` (nieuw). `kpi.js`, `kpi-overview.js` en `kpi-registry.js` zijn ongewijzigd.
3. **Declaratie:** de declaratie moet bij deze publicatie **expliciet** worden meegegeven, uitgebreid met twee regels: `reviews` en `acties`, lezen `admin`, schrijven `owner`. De overige 14 databaseregels, de twee MCP-servers (Claude Code Remote met `fire_trigger`, Metricool met `getScheduledPosts` en `getAnalyticsDataByMetrics`), `sample` en `user` blijven gelijk. Zie het publicatieblok in `social/studio/README.md`.
4. **Controle na publicatie:** lijst de bestanden (hash gelijk aan main), lees de declaratie (16 regels), open de Studio en doorloop met één fictieve review de import; verwijder die daarna alleen met jouw toestemming uit de database, of gebruik geen testgegevens in de echte database (aanbevolen: gebruik de eerste echte review).
5. **Terugval:** publiceer de back-up van de vorige versie. De collecties `reviews` en `acties` blijven bestaan en worden niet gelezen door de oude pagina.

## Beheer

- Drempels en teksten staan bovenin `social/studio/kpi-review.js` (5% en 30 voor de evaluatie, de prompt, de enumeraties). Een wijziging van het reviewmodel vraagt een nieuwe schemaversie.
- De documentatie bevat de prompt en het voorbeeld; een test faalt als ze van de code afwijken (`npm run` niet nodig: pas de code aan en vernieuw de spec met dezelfde tekst).
- Reviews en acties zijn privé: nooit in de repository, in logs of in issues.
