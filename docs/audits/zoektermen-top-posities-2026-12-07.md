# Zoektermen in de top 3, 10 en 20 (opdracht van 2026-12-07)

Wekelijkse analyse van Search Console: hoeveel relevante zoektermen staan in de top 3, top 10 en top 20 van Google. Definitie `zoekterm-v1`. De code staat in `src/seo/queryPositions.ts`, de instellingen in `src/seo/seoConfig.ts` (`QUERY_POSITIONS`), de kaart in de Studio op het tabblad Traffic.

## Wat wordt gemeten

- **Bron:** Search Console, per zoekterm (dimensie `query`), land en apparaat niet gefilterd, `dataState: final`.
- **Periode:** de laatste 28 beschikbare dagen. Search Console loopt ongeveer drie dagen achter, dus de periode eindigt drie dagen voor de run. Instelbaar: `windowDays`.
- **Drempel:** minimaal 5 vertoningen in die periode. Instelbaar: `minImpressions`.
- **Positie:** de gemiddelde positie over de periode, gewogen met de vertoningen. Dat is geen dagelijkse ranking.
- **Elke term telt één keer** in het totaal (hoofdletters en spaties worden samengevoegd). De top 10 omvat de top 3, de top 20 omvat de top 10. Daarnaast staan de losse groepen 1 t/m 3, 4 t/m 10, 11 t/m 20, 21 t/m 40 en boven 40.
- **Eigen merk** (`jouwhockeystick`) wordt apart gemeld en telt niet mee in het totaal.

## Wat telt als relevante zoekterm

Een term telt mee als hij aantoonbaar over hockey of onze producten gaat:

1. een hockeywoord in de term (hockey, stick, zaalstick, keeper, scheenbeschermer, enzovoort);
2. een merk uit de catalogus dat alleen met hockey wordt geassocieerd (bijvoorbeeld Grays, Brabo);
3. een specifiek catalogusmodel: merk plus modelnaam, of een modelcode los (letters en cijfers, zoals ac700 of ckf75). Een modelnaam van gewone woorden ("elite forged", "gold extreme") telt alleen samen met het merk of een hockeywoord, omdat 103 modelnamen in de catalogus los te algemeen zijn;
4. een dubbelzinnig merk alleen met hockeycontext: **adidas, nike, osaka, princess, stag, ritual, malik, cyclone** en de andere merken in `ambiguousBrands` tellen dus niet los. "osaka" of "adidas schoenen" telt niet, "osaka hockeystick" wel.

De modelherkenning komt uit de catalogus (816 producten bij het bouwen), zodat er geen grote handmatige woordenlijst nodig is. Wat we niet herkennen, telt niet mee en komt (maximaal 25, hoogste vertoningen eerst) in de lijst "Termen die we niet herkennen" voor beoordeling door de eigenaar.

### Clusters

Sticks, zaalsticks, junior, schoenen, productadvies, merken, modellen en commerciële intentie. Ze volgen uit woordregels (bestaande woorden in `INTENT_WORDS`, plus de catalogus). **Een term kan in meer clusters vallen; de clustertotalen tellen dus niet op** en de kaart zegt dat.

## Wat de kaart toont

Bron, meetperiode, drempel, definitie, dekking (aantal gelezen termen, termen boven de drempel, hun aandeel in alle vertoningen), of de lijst is afgekapt, de aantallen per top en positiegroep, per cluster, het eigen merk, de trend (alleen weken met dezelfde definitie en drempel) en de beperkingen.

## Volledigheid van het verzoek aan Search Console

- Het script leest in pagina's van 25.000 rijen (`startRow`) tot een pagina minder rijen geeft dan gevraagd. Bij 100.000 rijen stopt het en meldt "afgekapt"; dat staat dan zichtbaar op de kaart. Het wordt nooit stil weggelaten.
- Een tweede verzoek zonder dimensie geeft het totaal aantal vertoningen. Het aandeel van de gelezen termen daarin is de dekking.
- Search Console laat **geanonimiseerde zoektermen** weg uit de rijen per term (privacy). Het totaal telt ze wel mee, dus de dekking kan onder de 100% liggen. Dat is een beperking van de bron, geen fout.
- Het verlies is in drie oorzaken gesplitst en staat zo op de kaart: (1) afkapping door de API (de limiet van 100.000 rijen), (2) geanonimiseerde zoektermen (totaal minus alle gelezen termen; onbekend bij afkapping) en (3) termen onder de drempel (wel gelezen, niet meegeteld). Totaal en termen komen uit twee verzoeken op dezelfde property, met dezelfde periode, hetzelfde zoektype en `dataState: final`, dus ze zijn vergelijkbaar.
- Wat dit niet kan: de werkelijke dekking per cluster, en termen onder de ~5 vertoningen die Google niet teruggeeft.

## Historie en vergelijkbaarheid

Elke wekelijkse run voegt één regel per week toe (een tweede run in dezelfde week, bijvoorbeeld een handmatige, vervangt de eerste) (`historie`: einddatum, definitie, drempel, aantal, top 3, top 10, top 20), maximaal 52 weken. De workflow `inzicht.yml` haalt eerst het vorige versleutelde bestand op en het script opent het; is het er maar niet leesbaar, dan stopt de run met code 4 en wordt niets overschreven. Een trend vergelijkt alleen weken met dezelfde definitie en drempel: verandert een van beide, dan begint de vergelijking opnieuw. Mislukt alleen het lezen van Search Console, dan blijft de historie behouden.

## Validatie en targets

- Nieuwe registerregels SEO-09 (top 3), SEO-10 (top 10), SEO-11 (top 20): `niet_gevalideerd`. De aantallen staan op de kaart onder "Technisch, niet gecontroleerd" en de KPI-rijen tonen geen getal tot de eigenaar de herkenning heeft gecontroleerd. De poort is dus niet versoepeld.
- **Bestaande targets zijn niet gewijzigd** (document `t1795879970958`, versie 1 van 2026-11-28). Over de aansluiting: de targets zijn gesteld voordat de definitie bestond, dus er is nog geen nulmeting. Of de waarden passen bij `zoekterm-v1` kan pas na de eerste run en een inhoudelijke controle van de herkende termen. Er is geen target voor top 20. Tot die nulmeting is er geen oordeel mogelijk en rekent de Studio niet tegen het target; de rijen blijven "niet gevalideerd".

## Kosten en wat niet is veranderd

Geen nieuwe tooling, database, trackingevents of Netlify-deploy. De analyse draait in de bestaande wekelijkse workflow en het bestaande versleutelde bestand. Extra Search Console-verzoeken: ten minste twee per week (de pagina's met termen en het totaal), binnen de gratis API-quota.

## Tests

`src/seo/queryPositions.test.ts` (relevantieregels met de echte catalogus, eigen merk, dubbelzinnige merken, elke term één keer, cumulatieve toppen en banden, clusters niet additief, reviewlijst maximaal 25, afkapping, historie en vergelijkbaarheid, opslagvorm), de browsertest (kaart met synthetische gegevens, technische weergave, geen getal in de KPI-rij) en de bestaande Studio-tests.
