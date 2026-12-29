# GEO: zichtbaarheid in de AI-functies van Google

Sinds 2026-12-29. Meet hoe vaak de site voorkomt in AI Overviews en AI Mode, naast de gewone zoekcijfers. Te zien in de Marketingstudio, tabblad SEO, bovenaan.

## Bron

Search Analytics API van Search Console, dezelfde property, login en leesrechten als de andere Google-cijfers. Soort `web`, met `scope: "generativeAi"` voor het AI-deel ([documentatie](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)). Google geeft klikken, vertoningen en CTR, per datum, pagina, land of apparaat. Geen zoektermen en geen posities.

## Hoe het loopt

De workflow *Dagcijfers* leest bij elke run de hele historie opnieuw (totaal en AI per dag, AI per pagina per dag) en zet die als deel `geo` in de versleutelde dagcijfers (`src/seo/geo.ts`). Daardoor is de eerste run meteen de historische import, komen correcties van Google vanzelf mee en kan niets dubbel tellen. Er is geen database of extra taak. Mislukt de aanroep (na twee nieuwe pogingen bij 429 of een serverfout), dan reizen de cijfers van de vorige keer mee met de reden erbij en wordt de run als mislukt gemeld.

## Rekenregels

- AI-cijfers zijn een deel van de Google-totalen. Nooit optellen.
- AI-CTR = AI-klikken / AI-vertoningen. Aandeel = AI / totaal, over dezelfde dagen. Altijd uit de totalen van de periode; zonder noemer geen percentage.
- De periode eindigt op de laatste dag met AI-cijfers. Vergeleken wordt alleen als beide periodes voor elke dag AI-cijfers hebben.
- Onder 30 gevallen staat een verandering als aantal, zonder percentage.
- Een dag zonder rij tussen de eerste en laatste AI-dag is nul; daarbuiten onbekend.
- Sommen per pagina wijken af van de totalen van de property. De KPI's komen uit de totalen.

## Grenzen

Alle landen. Google documenteert gegevens vanaf 18 mei 2026 en bewaart er ongeveer 16 maanden; de Studio draagt hooguit 430 dagen mee (per pagina 190).

![Voorbeeld van het GEO-deel, met verzonnen cijfers](geo-dashboard-voorbeeld.png)

Het beeld gebruikt verzonnen cijfers.
