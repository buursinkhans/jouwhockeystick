# Opdracht 03: winkelvertoningen en commerciële inzichten (resultaten)

Datum: 2026-12-06 (bouw en tests). Branch `feature/posthog-retailer-impressions`. Opdracht 03 wordt pas gemerged nadat opdracht 02 in productie is gevalideerd. De werkelijke livegang is de eerste dagelijkse build na de merge en wordt pas dan vastgelegd in de overdracht (`posthog-2027-phase03-handover.md`, onderdeel 0). Geen dashboards, geen opdracht 04 of 05.

## 1. Managementsamenvatting

- **Gebouwd:** één nieuw event, `retailer_impression`: een winkelknop is in beeld geweest (minstens de helft, minstens een halve seconde, tabblad op de voorgrond). Het heeft dezelfde eigenschappen als `retailer_click`, uit één gedeelde functie, en gaat alleen naar PostHog.
- **Dekking:** alle winkelknoppen op de site lopen via twee componenten (`RetailerLink` en `ShopPromoLink`). Beide zijn aangesloten, dus productkaarten, de rijen van "Waar te koop", het stickadvies, het schoenadvies, catalogi, productpagina's, vergelijkpagina's, artikelblokken en actieknoppen zijn gedekt zonder per pagina te meten.
- **Snelle klik:** een klik voor de halve seconde geeft één vertoning met `trigger: click`, vlak vóór de klik. Elke klik heeft dus een vertoning en nooit twee.
- **Nieuw naast de klik:** `presentedCount` (hoeveel knoppen het blok toonde) en `pricedCount` (hoeveel winkels een actuele prijs hadden), zodat beschikbaar, gepresenteerd en met prijs te onderscheiden zijn. Ook toegevoegd aan `retailer_click`; verder is de klik ongewijzigd.
- **Schoenwijzer:** het advies stuurt nu ook `offer_block_view` (ontbrak).
- **Volume en kosten:** verwacht 1 tot 10 extra events per bezoek (3 als uitgangspunt). Onder 100.000 bezoeken per maand blijft het totaal onder de gratis 1 miljoen events van PostHog bij het verwachte scenario. Geen extra kosten verwacht bij de huidige omvang.
- **Niet gedaan:** geen wijziging aan winkelrangschikking, prijsvergelijking, SEO, deployment of PostHog-instellingen. De privacyverklaring kreeg wel één zin (versie 1.11, besluit eigenaar 2026-12-06, zie onderdeel 17).

## 2. Gekozen implementatieontwerp

De eenvoudigste oplossing die aan de eisen voldoet:

1. **Eén plek voor het meten:** `RetailerLink` en `ShopPromoLink` zijn de enige componenten die een winkelknop renderen (de klik komt er ook vandaan). Daar hangt één hook (`useRetailerImpression`) aan, geen meting per pagina of component.
2. **Eén observer voor de hele pagina** (`src/lib/analytics/impressions.ts`): één `IntersectionObserver` met drempel 0,5; per knop één kaart in een `Map` en één timer van 500 ms, alleen terwijl de knop in beeld is en het tabblad op de voorgrond staat. Geen scroll-listener, geen polling, geen timer per kaart buiten beeld.
3. **Eén functie voor de eigenschappen** (`retailerContext` in `retailerClick.ts`): klik en vertoning krijgen dezelfde eigenschappen uit dezelfde functie. De prijsfeiten komen uit `clickPriceFor` (opdracht 02), dus ook de vier standen van "laagste". Er is niets herberekend.
4. **Ontdubbeling in het geheugen van de pagina:** een set met sleutels (`impressionKey`), gewist bij een nieuwe paginaweergave. Geen opslag, cookie of ID.
5. **Bestemming:** `retailer_impression` staat in `POSTHOG_ONLY_EVENTS` in `trackEvent`. De bestaande architectuur blijft: één centrale functie, geen aparte route.
6. **Wachtrij:** vertoningen zijn "optioneel": ze nemen hoogstens 30 van de 50 plaatsen in de wachtrij tijdens het laden van PostHog, zodat ze `quiz_start` en klikken niet kunnen verdringen.

Waarom geen alternatief: een observer per component zou dezelfde logica vijf keer dupliceren en klik en vertoning uit elkaar laten lopen; een presentatie-ID was niet nodig (zie het onderdeel over de cookieloze grenzen in de overdracht). Er is geen nieuwe afhankelijkheid.

## 3. Meetdefinitie

Een winkelvertoning: minstens 50% van de winkelknop binnen het scherm, minstens 500 ms aaneengesloten, het document zichtbaar. Volledige definitie, onderbouwing van de drempels en het onderscheid tussen beschikbare, gepresenteerde, zichtbare en aangeklikte aanbieders: handover, onderdeel 2.

Onderbouwing in het kort: de knoppen zijn 44 tot 56 px hoog, dus 50% is leesbaar en aantikbaar; 500 ms sluit snel scrollen uit (in de browsertest registreerde een scrol van twaalf stappen van 60 ms alleen de knoppen op de plek waar de pagina stilstond); de drempels zijn voorgesteld, niet overgenomen uit een standaard, en het aandeel `trigger: click` (query 11) laat zien of ze te streng zijn.

## 4. Gewijzigde bestanden

Nieuw:

- `src/lib/analytics/impressions.ts`: de gedeelde observer en de ontdubbeling.
- `src/lib/analytics/useRetailerImpression.ts`: de hook.
- `src/lib/analytics/impressions.test.ts`: 23 tests (zichtbaarheid, ontdubbeling, snelle klik).
- `src/components/offers/offerImpressionContext.test.ts`: 9 tests (productkaart, rijen, gelijke context voor klik en vertoning).
- `docs/audits/posthog-2027-phase03-results.md` en `-handover.md`.

Gewijzigd:

- `src/lib/analytics/events.ts`: `RetailerCommercial` (gedeeld type), `retailer_click` en het nieuwe `retailer_impression`.
- `src/lib/analytics/retailerClick.ts`: `retailerContext`, `impressionKey`, `ShopOffer`.
- `src/components/ui/RetailerLink.tsx` en `src/components/campaign/ShopPromoLink.tsx`: gedeelde context, hook, `ref`; de klik gebruikt dezelfde context.
- `src/components/offers/OfferRows.tsx` en `OfferCardSummary.tsx`: `presentedCount` en `pricedCount` meegeven.
- `src/components/schoenenwijzer/ShoeAdviceView.tsx`: `offer_block_view` toegevoegd.
- `src/lib/analytics/track.ts` en `posthogClient.ts`: alleen naar PostHog en een lagere grens in de wachtrij.
- `src/components/ui/RetailerLink.test.ts` en `src/lib/analytics/track.test.ts`: aangepast en uitgebreid.
- `docs/analytics.md`, `docs/decision-log.md`.

Niet gewijzigd: `src/catalog/offers/sort.ts` (rangschikking, badges, "laagste"), `src/lib/retailers.ts`, SEO-bestanden, `netlify.toml`, privacytekst.

## 5. Gedekte commerciële componenten

| Component | Dekking |
|---|---|
| `OfferRows` (tabel op de stickpagina, stickadvies, schoenpagina, schoenadvies, vergelijkpagina's) | via `RetailerLink`; alleen de open rijen zijn knoppen, dus een ingeklapte rij telt niet totdat hij open is en in beeld komt |
| `OfferCardSummary` (kaarten in catalogus, zaalsticks, schoenen, merkpagina's, artikelen) | via `RetailerLink`; één knop, dus alleen de gepresenteerde winkel; `offerCount` bevat alle beschikbare winkels, `presentedCount` is 1 |
| `WhereToBuy`, `ShoeWhereToBuy`, `ShoeLineCard` | gebruiken bovenstaande twee; geen eigen meting |
| Stickwijzer-advies en schoenwijzer-advies | idem; schoenwijzer krijgt `offer_block_view` |
| Productblokken in kennisartikelen, merkpagina's, vergelijkpagina's | idem (kaarten of rijen) |
| `ShopPromoLink` (actiepagina van een winkel) | eigen hook, `linkType: actie`, geen product |
| `OfferBlockView` | betekenis ongewijzigd; één keer per paginaweergave |

Gecontroleerd: `RetailerLink` komt alleen in `OfferRows` en `OfferCardSummary` voor; `retailer_click` wordt alleen verstuurd door `RetailerLink` en `ShopPromoLink`. Een nieuwe winkelknop buiten die twee zou dus ook geen klik sturen en valt meteen op.

## 6. Eventstructuur

Naam `retailer_impression`; eigenschappen, datatypes en toegestane waarden: handover, onderdeel 1. Samengevat: alle eigenschappen van `retailer_click` (zelfde namen en datatypes) plus `trigger` (`visible` of `click`). Eén toegevoegd paar op beide events: `presentedCount` en `pricedCount`. Geen volledige affiliate-URL, geen zoektekst, geen persistente ID.

Waarom de twee extra eigenschappen: zonder `presentedCount` is "positie 1 bij meerdere daadwerkelijk gepresenteerde aanbieders" niet te bepalen (een kaart met drie beschikbare winkels toont er één); zonder `pricedCount` kan "geen prijsvergelijking mogelijk" niet los van "niet de laagste" gelezen worden. `type vertoning` is `trigger`. Of er één aanbieder of een keuze is, volgt uit `offerCount` en `presentedCount`; er is geen apart veld voor.

## 7. Ontdubbelingslogica

Per paginaweergave hoogstens één vertoning per winkel, product, plek, positie en getoond bedrag. Tabel met alle situaties (terugscrollen, StrictMode, tabwissel, inklappen, maatkeuze, nieuwe paginaweergave): handover, onderdeel 3. Een gewijzigd bedrag of een gewijzigde positie is een andere vertoning, want de bezoeker ziet iets anders; een gewijzigd `offerCount` of `presentedCount` niet. Na de eindreview zitten ook de verzendkosten, de bekende verzendkosten, de prijsstand (`isStrictlyLowest`, `lowestTied`) en `pricedCount` in de sleutel, want ook dan ziet de bezoeker iets anders; een wissel van lengte of maat zonder ander getoond bedrag geeft geen nieuwe vertoning.

Geteste randen: de timer die in het midden van de halve seconde door een StrictMode-remount wordt onderbroken geeft precies één vertoning; een nieuwe pagina met knoppen wist de set, een pagina zonder knoppen daarna ook; elke terugkeer naar een eerder bezochte pagina telt als een nieuwe paginaweergave.

## 8. KPI-definities

Klikken per 100 vertoningen, vertoningsconversie, sessieconversie per winkel, conversie per positie (met één of meerdere aanbieders apart), prijsgerelateerde conversie en het aandeel in vertoningen en klikken: handover, onderdeel 4, met dertien geteste HogQL-queries in onderdeel 8. Belangrijkste keuzes: geen join tussen klikken en vertoningen (één `GROUP BY` met `countIf`), dezelfde filters en periode voor teller en noemer, een ontbrekende vertoning is geen nul, en "klikken per 100 vertoningen" is nadrukkelijk geen percentage unieke bezoekers.

## 9. Privacybeoordeling

- **Geen nieuwe gegevens:** de eigenschappen zijn die van `retailer_click`. Geen zoektekst, lichaamslengte, advies- of schoenwijzerantwoorden (vraag 7 blijft in de browser), geen volledige affiliate-URL, geen persoonlijke kenmerken.
- **Geen nieuwe identificatie:** de ontdubbeling staat in het geheugen van de pagina en wordt bij het verlaten gewist; er is niets opgeslagen en er is geen presentatie-ID.
- **Bestaande instellingen onaangeroerd:** cookieless mode, persistence, `person_profiles: identified_only`, IP-anonimisering, de schoonmaak van opdracht 02 (`before_send`) en de uitsluiting van intern en eigen geautomatiseerd verkeer. De eindtoets met de echte PostHog-bibliotheek (alle verzoeken lokaal onderschept, niets verstuurd) liet zien dat een zoekpagina-bezoek geen zoekterm in een event achterlaat.
- **Privacyverklaring:** aangevuld in versie 1.11 (2026-12-06, besluit eigenaar) met de zin "Om onze product- en prijsvergelijking te verbeteren, meten wij onder andere welke winkelaanbiedingen op het scherm zichtbaar zijn en welke links naar webwinkels worden aangeklikt." Geen claim van volledige anonimiteit.
- **Risico:** het verdachte verkeerssegment (opdracht 02) genereert ook vertoningen. Het filter in de queries houdt dat uit de rapportage; de ruwe vertoningen blijven in PostHog (query 9).

## 10. Performancebeoordeling

- Eén observer en één `Map` per pagina, ongeacht het aantal knoppen; per knop één effect en, alleen terwijl de knop half in beeld is, één timer. Op een lange cataloguspagina zijn dat tientallen geobserveerde elementen en hoogstens het aantal knoppen dat tegelijk op het scherm past aan timers.
- Geen scroll-listener, geen polling, geen netwerkverzoek bij de eerste weergave, geen extra render: de hook zet geen state.
- De HTML van de server is ongewijzigd: de knoppen en hun links staan in de eerste weergave, alleen de `ref` komt erbij. Er is geen client-only rendering bijgekomen.
- De wachtrij van PostHog bevat hoogstens 30 optionele events; de rest van de 50 plaatsen is voor belangrijke events.
- SEO-controle op de productiebuild: alle 193 adressen uit de sitemap vergeleken met de momentopname van opdracht 02: geen verschil in titel, omschrijving, canonical, H1, robots of structured data. Het enige verschil is een nieuw artikel dat sindsdien op main is gekomen (#131), met een iets hoger woordaantal op de kennisindex.

## 11. Eventvolume en kostenprognose

**Nulmeting (PostHog, 30 dagen tot 2026-12-06):** 4.567 events over 692 sessies, ongeveer 6,6 events per sessie, waarvan 3.680 eigen SDK-events (autocapture 1.668, web vitals 610). Slechts 66 sessies zagen een aanbodblok, gemiddeld 1,8 blok per sessie en 1,4 tot 1,8 winkels per blok. De mediane scroldiepte op overzichts- en productpagina's is 6 tot 7%. Een deel van de recente events komt van het verdachte verkeerssegment; het volume nu is dus een ruwe en deels opgeblazen basis.

**Aannames (gemarkeerd):** per bezoek (sessie) ontstaan 1, 3 of 10 extra `retailer_impression`-events (laag, verwacht, hoog). Onderbouwing: de meeste bezoekers scrollen weinig (dus 0 tot 2 knoppen); een bezoeker die door een catalogus bladert, ziet er 10 tot 20; de browsertest gaf 5 kaartknoppen bij zes scrolstappen met korte pauzes. De basis is 6,6 events per bezoek (met autocapture en web vitals); die groeit mee met het aantal bezoeken.

| Bezoeken per maand | Basis nu | Extra events (laag / verwacht / hoog) | Totaal (laag / verwacht / hoog) | Indicatieve kosten |
|---:|---:|---|---|---|
| 1.000 | 6.600 | 1.000 / 3.000 / 10.000 | 7.600 / 9.600 / 16.600 | 0 |
| 10.000 | 66.000 | 10.000 / 30.000 / 100.000 | 76.000 / 96.000 / 166.000 | 0 |
| 50.000 | 330.000 | 50.000 / 150.000 / 500.000 | 380.000 / 480.000 / 830.000 | 0 |
| 100.000 | 660.000 | 100.000 / 300.000 / 1.000.000 | 760.000 / 960.000 / 1.660.000 | 0 / 0 / ongeveer 33 dollar |

**Limieten (geverifieerd op 2026-12-06 in de PostHog-documentatie):** de eerste 1.000.000 events per maand zijn gratis; daarboven 0,00005 dollar per event tot 2.000.000, daarna 0,0000343. Het hoge scenario bij 100.000 bezoeken geeft 660.000 events boven de gratis grens, ongeveer 33 dollar per maand. De gratis grens wordt bij het verwachte scenario pas boven ongeveer 100.000 bezoeken per maand overschreden, bij het hoge scenario boven ongeveer 60.000. Aannames: alle events anoniem (geen persoonsprofiel), prijzen volgens de documentatie van die datum, geen ander gebruik van het PostHog-project.

**Beheersing:** geen sampling, geen vertoning van onzichtbare knoppen, geen scrollmeting, geen polling. Als het volume ooit richting de grens loopt, zijn de goedkopere opties in volgorde: autocapture en web vitals verlagen (samen ruim de helft van de huidige events), en pas daarna de vertoningen. Dat is een besluit voor later. Bewaking: query 12 (dagelijks en maandelijks volume). **Er worden bij de huidige of realistische bezoekersaantallen geen extra kosten verwacht.**

## 12. Testresultaten

- **Eenheids- en integratietests:** 3.000 tests groen in 194 bestanden, waarvan 50 nieuw (37 plus 13 na de eindreview: ontdubbeling en laagste-stand, privacyzin) (23 voor de observer en de ontdubbeling, 9 voor de context van knoppen en klikken, 5 voor de bestemming van het event) en twee bestaande testbestanden aangepast. Nieuw: zichtbaarheid (halve knop, korter dan 500 ms, tabblad op de achtergrond, tabwissel in het midden, ingeklapte knop), ontdubbeling (terugscrollen, re-render, StrictMode, remount, heropenen, andere winkel, product of plek, nieuw bedrag of positie, nieuwe paginaweergave), snelle klik (impressie eerst, nooit dubbel, herhaalde klik, zonder `IntersectionObserver`), context (productkaart met één van meerdere winkels, kaart met één winkel, ingeklapte rijen, gelijke eigenschappen voor klik en vertoning, rechterklik zonder event), bestemming (alleen PostHog, geen Simple Analytics-wachtrij, intern en geautomatiseerd verkeer uitgesloten, grens in de wachtrij).
- **Lint** (3 bestaande waarschuwingen, geen fouten), **typecheck** en **build:** groen.
- **Browsertest op de productiebuild**, met de echte PostHog-bibliotheek, de host omgezet naar localhost en alle PostHog-verzoeken lokaal onderschept (er is niets naar PostHog verstuurd); winkelhosts geblokkeerd, geen echte klik op een partnerlink: een catalogus (5 vertoningen na zes scrolstappen met pauzes, geen dubbele sleutel bij een tweede ronde), snel scrollen (alleen de knoppen op de eindplek), een stickpagina (vier rijen met de juiste positie, prijs en `presentedCount`), een snelle klik op een nog niet geziene rij (`trigger: click` vóór de klik, tweede klik zonder nieuwe vertoning), mobiel (375 breed), navigatie naar een product en terug (nieuwe paginaweergave telt opnieuw), en geen zoekterm in welk event dan ook.
- **SEO:** zie onderdeel 10.
- **Niet kunnen uitvoeren:** niets meer van de gevraagde browserflows; zie onderdeel 17 voor de complete stickwijzer- en schoenwijzerflow en voor wat daarin niet uitlokbaar was.

## 13. Historische compatibiliteit

Zie handover, onderdeel 7. `retailer_click` en `offer_block_view` blijven in betekenis gelijk; `presentedCount` en `pricedCount` zijn nieuw op de klik. De schoenwijzer telt vanaf de livegang mee in "Prijsvergelijking bekeken". De reeks vertoningen begint op de livegang.

## 14. Openstaande beperkingen

- PostHog-metingen blijven een ondergrens (blokkers, contextmenu, vertoning in de laatste halve seconde van een bezoek).
- Een knop die door een andere laag wordt bedekt telt als in beeld.
- Cookieloos: koppeling van vertoning en klik alleen binnen één sessie en dag.
- De steekproef is klein; de eerste weken geven richting, geen bewijs. De leesregels in de handover (indicatief, voorlopig inzicht, beter onderbouwd) zijn door de eigenaar vastgesteld; ze zijn geen statistische significantie en kleine aantallen blijven altijd zichtbaar.
- Het verdachte verkeerssegment blijft een vermoeden; het filter is een rapportagefilter.
- De drempels (50%, 500 ms) zijn voorgesteld en onbewezen voor deze site; query 11 helpt ze te beoordelen.
- Een winkelknop buiten `RetailerLink` en `ShopPromoLink` zou niet gemeten worden.

## 15. Validatieplan na deployment

Pas **na de eerste dagelijkse build na de merge**, en niet voor opdracht 02 in productie is gevalideerd:

1. Noteer de werkelijke livegang (`version.txt` en de run *Geplande publicatie*) in de handover, onderdeel 0.
2. Een dag na de livegang: queries 10, 11 en 12 uit de handover. Verwacht: vertoningen aanwezig, klikken zonder vertoning bijna nul, elk `trigger` zichtbaar.
3. Een proefbezoek op een gewone telefoon of laptop (niet `?intern=aan`), scrollend over een catalogus en een stickpagina, zonder te klikken op een partnerlink: de vertoningen komen binnen en bevatten dezelfde `placement`, `position` en prijsvelden als een klik daarna zou hebben.
4. Query 9: de verdeling van de vertoningen over de verkeersgroepen; de groep `visitor` hoort de commerciële rapportage te dragen.
5. Controleer dat `offer_block_view` met plek `schoenwijzer` binnenkomt.
6. Controleer het volume tegen de prognose (query 12) na een week.

## 16. Afhankelijkheden voor opdracht 04 en 05

- **Opdracht 04 (funnels):** de koppeling vertoning en klik werkt alleen binnen een sessie; geen funnel over dagen. De stappen "blok gezien" (`offer_block_view`), "knop gezien" (`retailer_impression`) en "klik" (`retailer_click`) zijn bruikbaar binnen één sessie. De steekproef bepaalt of een funnel zinvol is.
- **Opdracht 05 (dashboards):** gebruik de dertien queries uit de handover; toon altijd aantallen naast percentages, houd positie 1 bij één aanbieder gescheiden, en lees het bezoekersfilter als rapportagefilter, niet als bewijs van menselijke bezoekers.
- **Vragen voor de eigenaar:** besluit over de 72 events met zoektekst (opdracht 02). De leesregels en de privacyzin zijn besloten (onderdeel 17).

## 17. Eindreview (2026-12-06)

**Besluiten van de eigenaar.** (1) Drempel 50% en 500 ms aanvaard, met aparte registratie van vertoningen via zichtbaarheid (`trigger: visible`) en via een klik (`trigger: click`). (2) Leesregels: onder 100 vertoningen of onder 10 klikken is het *indicatief*; vanaf 100 vertoningen en 10 klikken *voorlopig inzicht*; vanaf 500 vertoningen en 30 klikken *beter onderbouwd*. Dit is geen statistische significantie en kleine aantallen worden nooit verborgen. (3) Eén zin erbij in de privacyverklaring (versie 1.11). (4) IndexNow krijgt een aparte PR; niet in #391.

**HogQL en `trigger`.** De queries in de handover onderscheiden nu: alle vertoningen, vertoningen via zichtbaarheid, vertoningen via een klik, klikken bij een zichtbare vertoning en klikken bij een klikvertoning. Elke verhouding heeft een eigen teller en noemer; nooit alle klikken gedeeld door alleen de zichtbare vertoningen. Het niveau (indicatief, voorlopig, beter onderbouwd) staat als kolom bij de hoofdverhouding.

**Extra ontdubbelingstests.** Een wissel van lengte of maat zonder andere prijs geeft geen nieuwe vertoning; een ander `presentedCount` of `offerCount` ook niet; andere verzendkosten, een andere prijsstand en een ander `pricedCount` wel; hetzelfde product in twee commerciële blokken telt apart per plek. Eén echte fout gevonden en gerepareerd: de sleutel miste de verzendkosten, de prijsstand en `pricedCount`, waardoor een zichtbare wijziging (bijvoorbeeld een nieuwe "laagste totaalprijs"-stand) niet als nieuwe vertoning telde. Verder geen extra events.

**Browsertests met de volledige flows** (productiebuild, echte PostHog-bibliotheek, alle PostHog-verzoeken lokaal onderschept, partnerhosts geblokkeerd, klik zonder navigatie):
- *Stickwijzer:* van start tot "Onze aanbevelingen": `quiz_start` en `quiz_complete` één keer; twee `offer_block_view` en twee vertoningen (positie 1, `presentedCount` 1, `pricedCount` 1, `adviceRank` 1 en 2, bedrag zoals getoond); geen dubbele vertoningen; een gesimuleerde klik gaf één `retailer_click` met dezelfde commerciële eigenschappen als de vertoning en geen tweede vertoning.
- *Schoenwijzer:* alle vragen tot "Jouw schoenadvies", inclusief de pasvraag "eigen inlegzolen of een brace": `offer_block_view` met plek `schoenwijzer` (twee blokken), drie vertoningen met de juiste positie, `offerCount`, `presentedCount`, `pricedCount` en de laagste-stand (bij twee winkels met bekende verzendkosten: de goedkoopste `isStrictlyLowest: true`, de ander `false`). Geen enkel event bevatte een antwoord uit de wijzer of een zoekterm. Klik: één `retailer_click`, geen extra vertoning.
- *Niet uitlokbaar:* een verborgen of ingeklapte rij. In de twee flows toonde elk advies hoogstens twee winkels, dus er was niets verborgen. De uitklapknop ("Toon nog N winkels") wordt in de productie-UI nergens gebruikt; alleen de link "Vergelijk alle N winkels" bestaat, en de rest wordt dan niet gerenderd en dus niet gemeten. Dat gedrag is gedekt door de unit-tests (`presentedCount` en `offerCount` op de knoppen) en de stickpagina-test uit onderdeel 12.
- Het enige verzoek buiten localhost was een productafbeelding van bol.com (geblokkeerd); geen enkele partnerlink of tracker is aangeroepen.

**Opdracht 02 in deze PR.** De correcties voor de laagste prijs zijn onderdeel van de branch (`clickPriceFor`, vier standen plus `isLowestShown`). Onbekende verzendkosten worden nooit als laagste bevestigd (`isStrictlyLowest` is dan afwezig, zie de stickwijzer: `shippingKnown` waar en alleen dan een stand); de vertoning en de klik gebruiken dezelfde functie, dus ze kunnen niet uiteenlopen (test "lowest-price consistency"). De volgorde van de winkels is ongewijzigd.

**IndexNow.** Aparte PR, buiten #391 (zie de decision log van 2026-12-06).
