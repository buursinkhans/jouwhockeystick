# Markt & Trends (handboek)

Besluit eigenaar 2026-12-13. Gebouwd in de bestaande Marketingstudio, niet als apart dashboard. Dit handboek legt uit wat het doet, hoe je het beheert en waar de grenzen liggen. De methode staat in het deel "Methode en betrouwbaarheid".

## In gewone taal

Eén keer per maand (de 5e) haalt een automatische taak op hoe de zoekinteresse naar hockeysticks en hockeyschoenen in Nederland zich ontwikkelt. De uitkomst wordt naast onze eigen cijfers uit Search Console, PostHog en de catalogus gelegd. Je ziet het in de Studio bij **SEO, onderdeel Markt & Trends**, met een korte samenvatting bij **KPI, Overzicht**. Dezelfde gegevens zitten in het pakket dat je aan ChatGPT geeft voor de managementreview. Er is dus één review, niet twee.

Google Trends meet **relatieve** interesse, geen aantallen zoekopdrachten. Een index van 50 betekent "half zo veel als het hoogste punt in deze aanvraag". Het is nergens zoekvolume, omzetpotentieel of marktaandeel, en de Studio noemt het ook nergens zo.

## Hoe de maandelijkse analyse werkt

1. **De 5e om 06:41 UTC** (07:41 of 08:41 Nederlandse tijd) start de workflow *Markt & Trends* (`.github/workflows/markt-trends.yml`). Je kunt hem ook met de hand starten: GitHub → Actions → Markt & Trends → Run workflow.
2. De workflow leest het **geheugen** van vorige keren: het aantal gebruikte aanvragen deze maand, het runlogboek en de laatste geldige dataset. Dat staat versleuteld op de branch `social-state`.
3. `planRun` beslist wat nodig is. Is de analyse van de vorige maand al volledig met dezelfde zoekwoordenlijst, dan stopt de run zonder een aanvraag te doen ("overgeslagen"). Is een deel al binnen, dan wordt alleen de rest opgehaald.
4. Het script haalt per groep van hoogstens vijf zoektermen één tijdreeks op (vijf jaar, Nederland, Google Web Search) en voor een aantal termen de gerelateerde zoekopdrachten (top en stijgend).
5. Het leest Search Console (dezelfde maand, de maand ervoor en dezelfde maand vorig jaar, per cluster), de organische bezoekers en winkelklikken uit PostHog per landingspagina en het aantal actieve producten in de catalogus.
6. Het maakt het rapport en versleutelt alles met `VERKOOP_SLEUTEL`. De controle "Alleen versleuteld?" blokkeert het opslaan als er iets leesbaars in staat.
7. De dagelijkse run van de dagcijfers neemt het rapport mee (deel `markt`). De Studio ontsleutelt het in jouw browser, net als het SEO-rapport.

Per run wordt vastgelegd: tijdstip, bron en provider, analysemaand, aantal aanvragen en resterend budget, volledigheid (groepen en gerelateerde zoekopdrachten), foutmeldingen, laatste geslaagde update en de versie van de zoekwoordenlijst en de analyse. Je ziet dat in de Studio bij "Status van de laatste automatische update".

**Bij een fout** blijft de laatste geldige dataset staan. Een reeks die deze maand niet lukte, wordt uit een eerdere run overgenomen en als "overgenomen" gemarkeerd. De Studio toont dan een waarschuwing en de workflow staat in GitHub op rood.

## Kosten en budget

| | |
|---|---|
| Bron | SerpApi Google Trends API, gratis plan (250 zoekopdrachten per maand, 50 per uur; gelezen op 2026-12-13 op serpapi.com/pricing) |
| Eigen limiet | **200 aanvragen per maand**, inclusief herhalingen en handmatige runs. Een run gebruikt hooguit 40. |
| Een volledige run | 23 aanvragen: 15 tijdreeksen en 8 keer gerelateerde zoekopdrachten |
| Verwacht per maand | 23 bij één run, ruim onder de limiet; er is ruimte voor ongeveer acht volledige handmatige herhalingen |
| Extra kosten | € 0 |
| Automatische upgrade | Geen. Is het budget op, dan stopt de run en blijft de laatste dataset staan. |

Hoe het budget wordt bewaakt:

- Elke HTTP-poging telt, ook een herhaling na een foutmelding en ook als SerpApi die niet in rekening brengt. Onze telling ligt dus altijd op of boven die van SerpApi.
- Een aanvraag krijgt hooguit het aantal pogingen dat de run nog heeft. Een run kan zijn eigen budget niet overschrijden.
- Voor een run vraagt het script het saldo op bij SerpApi (`account.json`, dat telt niet als zoekopdracht). Staat daar minder dan onze eigen telling, dan geldt het laagste.
- Een tweede run in dezelfde maand met dezelfde zoekwoordenlijst doet niets. Alleen "Opnieuw ophalen: ja" forceert een nieuwe poging, en het budget blijft gelden.

## Wat jij moet regelen

1. **Account bij SerpApi.** Ga naar serpapi.com → Sign up, kies het gratis plan (Free) en kies nergens een betaald plan. Controleer in je dashboard dat het plan op 250 zoekopdrachten per maand staat.
2. **Sleutel opslaan als secret.** Kopieer in SerpApi je API-sleutel (dashboard → Your Account → API Key). Ga in GitHub naar de repository → Settings → Secrets and variables → Actions → New repository secret. Naam: `SERPAPI_API_KEY`. Plak de sleutel bij Secret en kies Add secret. Plak de sleutel nergens anders, ook niet in een chat of issue.
3. **Eerste run starten.** GitHub → Actions → Markt & Trends → Run workflow (Opnieuw ophalen: nee). Na ongeveer een minuut staat het resultaat op `social-state`; de eerstvolgende run van de dagcijfers brengt het naar de Studio (of start Dagcijfers met de hand).
4. **De Studio opnieuw publiceren** vanuit main na het mergen, volgens `social/studio/README.md`. `markt.js` staat nu in de lijst met bestanden. Zonder die stap zie je het onderdeel niet.

Zonder `SERPAPI_API_KEY` draait de workflow toch: hij gebruikt dan de handmatige CSV-exports als terugval, doet nul aanvragen en zegt dat in het rapport.

## Zoekwoorden beheren (zonder code)

De lijst staat in `data/markt-trends/zoekwoorden.json`. Het zijn 75 termen in 6 clusters en 15 groepen. De opbouw:

- **Cluster**: een thema (algemeen, stickadvies, productcategorieën, hockeyschoenen, merken, seizoen), met de landingspagina's die erbij horen en wat de catalogus erbij aanbiedt.
- **Groep**: één Trends-aanvraag van hoogstens vijf termen. Alleen termen binnen dezelfde groep staan op dezelfde schaal. Zet daarom termen van ongeveer gelijke grootte bij elkaar: één grote term drukt kleine termen naar 0 of 1, en dan is er niets meer te lezen.
- **Term**: kleine letters. Optioneel een eigen `pagina` (een pad op de site) of `null` als er bewust nog geen pagina is. Een term zonder pagina met een herkenbaar zoekpatroon geeft het signaal "zoekvraag zonder landingspagina".

Een term toevoegen: zet hem in een groep met minder dan vijf termen, of maak een nieuwe groep (kost één aanvraag per maand extra). Voorstellen uit "Nieuwe zoekwoordkansen" in de Studio worden **nooit automatisch** gevolgd: jij beslist en laat ze via een kleine PR toevoegen. Een test controleert de vorm van het bestand, dubbele termen, de limiet van vijf per groep, dat een volledige run in het budget past en dat elke genoemde pagina bestaat.

Op de eerste CSV-exports (november en december 2026) zagen we wat kleine termen doen: `hockeystick kopen`, `beste hockeystick` en de meeste kleine merken staan het grootste deel van de tijd op 0. De lijst houdt ze toch aan, omdat ze met de tijd kunnen groeien, maar de analyse leest ze pas als hun patroon zich herhaalt (zie hieronder).

## Methode en betrouwbaarheid

**Wat is een feit, een interpretatie, een aanname en een hypothese?** De Studio scheidt ze in de samenvatting. Feiten zijn cijfers uit de bronnen. Interpretaties zijn mogelijke verklaringen. Aannames staan vast (zie boven). Hypotheses zijn nog te toetsen, zoals het voorbereidingsvenster van 8 tot 4 weken voor een seizoensgolf.

**Normalisatie.**

- Perioden worden alleen vergeleken **binnen dezelfde reeks** (één term in één aanvraag): maand op maand, de laatste 90 dagen tegen de 90 ervoor en tegen dezelfde 90 dagen vorig jaar, en dezelfde maand vorig jaar.
- Een **cluster** vergelijken we met een verhouding (de mediaan van de verhoudingen van zijn leesbare termen). Een verhouding heeft geen schaal, dus termen uit verschillende aanvragen mogen zo worden gecombineerd. Clusters worden **niet op grootte** vergeleken.
- De enige grootte-vergelijking is de referentiegroep (één aanvraag met `hockeystick` als anker), en alleen voor termen die minstens de drempel halen (`MIN_LEVEL`).
- Het verloop per cluster in de grafiek deelt elke term eerst door zijn eigen gemiddelde (gemiddelde = 100), zodat een grote term een kleine niet overstemt.
- Het lopende, onvolledige deel van een periode telt nooit mee: SerpApi markeert die punten en ze worden weggelaten.

**Nullen en weinig zoekvolume.** Een 0 betekent "onder de drempel van Google". Een term wordt `te klein` als zijn patroon zich van jaar tot jaar niet herhaalt of hij op maar enkele maanden boven 0 komt. Die termen krijgen geen richting en tellen niet mee. Bij een laag niveau wordt de band voor "stabiel" breder, want één afrondingsstap op een waarde van 3 is al 33 procent.

**Incidentele pieken.** Een maand die minstens twee keer de mediaan van de twaalf maanden ervoor is, buiten de gewone piekmaanden, krijgt een lagere betrouwbaarheid en staat bij "mogelijke incidentele piek".

**Een grote term in dezelfde aanvraag** (zeer klein tegenover het maximum van de groep) staat apart als "verdrinkt": de afrondingsfout is dan te groot.

**Seizoen.** Uit vijf jaar volgt per cluster een gemiddeld jaarpatroon (gemiddelde maand = 100). De piekmaanden liggen minstens 10 procent boven dat gemiddelde. De verwachting voor de komende drie maanden is wat een gemiddeld jaar op die stap deed, met de laagste en hoogste waarde van de afgelopen jaren. Een golf telt alleen als hij naar een maand boven het gemiddelde stijgt met minstens 15 indexpunten. Het voorbereidingsvenster is 8 tot 4 weken voor de golf. Dit is een historische seizoensverwachting, geen voorspelling.

**Betrouwbaarheidsniveaus.**

| Niveau | Wanneer |
|---|---|
| hoog | groot en stabiel patroon, geen nullen, beide perioden minstens index 20 |
| middel | leesbaar, minstens index 8, hooguit 10 procent nullen |
| laag | klein of onrustig |
| onvoldoende data | patroon herhaalt zich niet, te weinig punten of een niveau onder `MIN_LEVEL` |

Een clusteruitkomst krijgt "laag" als de termen elkaar tegenspreken. Eén term alleen geeft hooguit "middel". De drempels staan bovenin `src/market/analysis.ts` en `src/seo/trends.ts` en zijn voorstellen die we na een paar maanden eigen data toetsen.

## De acht situaties

`src/market/signals.ts` vergelijkt per cluster de verandering van de zoekinteresse (analysemaand tegen de maand ervoor) met onze Google-vertoningen voor dezelfde zoekvragen:

1. Marktvraag stijgt en onze zichtbaarheid stijgt mee.
2. Marktvraag stijgt, maar onze zichtbaarheid blijft achter.
3. Marktvraag daalt en onze vertoningen dalen mee.
4. Marktvraag daalt, maar onze zichtbaarheid stijgt.
5. Marktvraag is stabiel, maar onze gemiddelde positie is minstens twee plaatsen slechter.
6. Zoekvraag zonder geschikte landingspagina (term met `pagina: null`, of een stijgende gerelateerde zoekopdracht die bij geen cluster past).
7. Toenemende zoekvraag (jaar op jaar of een komende seizoensgolf) bij minder dan vijf actieve producten.
8. Goede positie (10 of beter) en veel vertoningen, maar een lage doorklik in Google of weinig winkelklikken per organische bezoeker.

Een signaal is een **mogelijke verklaring of kans, geen bewezen oorzaak**. Het verschijnt niet als onze eigen vertoningen onder de 100 per maand liggen of als de markt-vergelijking onleesbaar is. Het gebruikt Search Console op clusterniveau (zoekopdrachten die bij het cluster passen), dus een kleine afwijking in de matching verschuift een cijfer licht.

## Maandelijks advies

Het advies in de Studio is een eerste, regelgebaseerd voorstel (geen AI, geen betaalde API). Het kiest hooguit **drie** acties over alle signalen en seizoensgolven heen, gewogen op impact, inspanning, betrouwbaarheid, timing en de vijf strategische doelen. Alleen signalen met minstens "middel" kunnen een actie worden. Is er geen aanleiding, dan staat er **"niets wijzigen"** met de reden en de datum waarop het eerstvolgende voorbereidingsvenster opent. Elke actie noemt aanleiding, onderliggende gegevens, interpretatie, actie, verwachte impact, inspanning, betrouwbaarheid, meetbare succesindicator (met KPI-id) en evaluatiemoment.

De managementreview met ChatGPT blijft de plek voor het definitieve advies. De prompt vraagt het Trends-deel te combineren met de KPI's tot één review en over alle bronnen samen hoogstens drie acties te geven, of niets te wijzigen. Goedkeuring, het formaat van de JSON-import en de validatiepoort zijn niet gewijzigd. Een review kan het Trends-deel niet terug de Studio in schrijven: het schema weigert elk extra veld. Eerdere acties en hun uitkomsten staan al in het pakket en voorkomen dubbele aanbevelingen.

## Gebruik in de socialposts

Besluit eigenaar 2026-12-13. De Social-planner (een cloudtaak zonder sleutel) kan het versleutelde rapport niet openen. De maandelijkse workflow maakt daarom naast het rapport één **openbaar signaalbestand zonder cijfers**: `video/studio/state/markt-social.json` op de branch `social-state` (schema en regels: `src/market/socialSignals.ts`). De eigenaar vindt het goed dat dit bestand openbaar is.

**Wat erin staat.** Alleen woorden en data:

- per thema (zaal, veld, junior, stickadvies, schoenen) een richting (stijgend, stabiel, dalend) met betrouwbaarheid middel of hoog, en de live pagina's van dat thema. De richting komt uit de jaarvergelijking van de laatste 90 dagen van de leesbare termen (middel of hoog). Eén leesbare term is genoeg (dan hooguit "middel"); bij meer termen moet minstens tweederde dezelfde kant op wijzen. Voor zaal en veld telt ook de brede term `zaalhockey` of `veldhockey` mee, omdat die in de referentiegroep zit (geen extra aanvraag) en vaak groot genoeg is om te lezen. Zonder richting staat het thema onder `geenSignaal`, met de reden in woorden ("te weinig leesbare termen" of "termen spreken elkaar tegen"), zodat een leeg bestand te verklaren is;
- seizoensgolven van stickadvies en schoenen met het voorbereidingsvenster (8 tot 4 weken ervoor);
- zoekvraag zonder landingspagina, alleen termen uit onze eigen zoekwoordenlijst (nooit een ruwe gerelateerde zoekopdracht);
- geldig tot: 45 dagen na het rapport. Daarna negeert de planner het en zegt dat.

**Wat er nooit in staat.** Een cijfer (de workflow en een test blokkeren elk cijfer behalve datums), Search Console- of PostHog-gegevens, merken en merktermen, de acht situaties van de eigen prestaties.

**Wat de planner ermee doet.** Bij het vullen van lege dagen en in het kwartaalplan kiest hij bij gelijk passende pagina's de pagina van een stijgend thema of een golf in voorbereiding, en zet in `focus` één zin zonder cijfers. De contentlijn, nieuw gepubliceerde pagina's en aangevinkte voorstellen gaan eerst; ritme, zes-wekenregel en partnervermelding blijven. Het signaal komt **nooit in de tekst** van een post of video: geen trend, geen "veel gezocht", geen cijfer, geen merkkeuze.

**Controleren.** De planner draait `npm run marketing:research -- markt <signalen.json> <datum> <paginas.json>`. In zijn slotbericht staat of het signaal gold en waar het de doorslag gaf; dat zie je in het resultaat van de opdracht "plannen".

**Terugdraaien.** Verwijder in `docs/marketing/social-planner.md` stap 0d en de regel MARKTSIGNAAL, of verwijder het bestand van `social-state`: zonder bestand plant de planner zoals voorheen.

## Wat waar staat

| Wat | Waar |
|---|---|
| Zoekwoordenlijst | `data/markt-trends/zoekwoorden.json` (openbaar, zonder cijfers) |
| Analyse en regels | `src/market/` (`config`, `provider`, `state`, `run`, `analysis`, `signals`, `report`) |
| Maandscript | `scripts/market-trends.ts` (`npm run markt:trends`) |
| Workflow | `.github/workflows/markt-trends.yml` |
| Opslag | `video/studio/state/markt.json` op de branch `social-state`, **versleuteld** |
| Signalen voor de Social-planner | `src/market/socialSignals.ts`, `video/studio/state/markt-social.json` op `social-state` (openbaar, zonder cijfers) |
| Studio | `social/studio/markt.js` (SEO en KPI Overzicht), pakketdeel in `social/studio/kpi-review.js` |
| Handmatige terugval | `npm run trends:import` en `docs/seo-trends-import.md` (ongewijzigd) |

Het budget, het runlogboek en de dataset staan alleen in het versleutelde bestand. In de openbare repository staat dus geen enkel Trends-, Search Console- of PostHog-cijfer van de site. Het logboek van de workflow bevat één regel met aantallen aanvragen, nooit een waarde, zoekopdracht of sleutel.

## De bron wisselen

De analyse praat met een kleine interface (`TrendsProvider` in `src/market/provider.ts`): `timeseries`, `related` en `remaining`. SerpApi is de eerste implementatie. De officiële Google Trends API was in 2026 een alpha voor een beperkt aantal testers (zie `docs/seo-market-intelligence-plan.md`, A.6). Er staat een lege `GoogleTrendsOfficialProvider` klaar die zegt dat hij nog niet is aangesloten. Krijgt de eigenaar toegang, dan vult een ontwikkelaar die twee methoden en zet `MARKT_BRON=google-officieel`; de analyse, het rapport en de Studio veranderen niet.

## Terugval: handmatige CSV

Zonder `SERPAPI_API_KEY` of bij een volle limiet kan de eigenaar nog steeds exports uit trends.google.nl importeren (`docs/seo-trends-import.md`). De analyse leest de nieuwste export per thema als een groep en laat in het rapport zien dat de bron CSV is. Wat dan ontbreekt: gerelateerde zoekopdrachten, en de termen die niet in een export zitten.

## Beperkingen en risico's

- **Onofficiële koppeling.** SerpApi leest Google Trends uit; het is geen officiële Google-API. Eerder (2026-11-25) was het besluit "geen onofficiële koppeling". Dat is op 2026-12-13 bewust omgedraaid, op verzoek van de eigenaar, met een terugval op CSV en een provider-interface zodat de officiële API later kan komen. De voorwaarden van SerpApi en van Google kunnen veranderen en het gratis plan heeft geen juridische dekking (Legal US Shield zit alleen in betaalde plannen).
- **Amerikaanse dienst.** SerpApi bewaart zoekopdrachten 31 dagen. Wij sturen alleen zoekwoorden, nooit persoonsgegevens, bezoekersdata of Search Console-cijfers.
- **Relatieve index.** Zie boven. Vergelijkingen tussen aanvragen kunnen alleen via de verhoudingen of via de referentiegroep.
- **Kleine termen.** De meeste merktermen en veel koopzoekopdrachten liggen onder de drempel; de analyse leest ze dan niet. De lijst kan meegroeien, maar Google toont geen exacte aantallen.
- **Eigen data.** Search Console loopt ongeveer drie dagen achter en het matchen van zoekopdrachten op clusters gaat op woorden (`clusterMatcher`). Kleine aantallen schommelen sterk: onder 300 vertoningen is de betrouwbaarheid hoogstens "laag".
- **Vijf jaar historie** vangt geen nieuwe ontwikkelingen (een merk dat opkomt, een uitzonderlijk seizoen).
- **Eerste echte analyse.** De code en tests zijn gecontroleerd met synthetische gegevens en met de bestaande CSV-exports. Een controlerun met echte SerpApi-gegevens vraagt de sleutel en kon in de bouwomgeving niet gedaan worden.

## Beheer

- Een run mislukt? Open de run in GitHub → Actions → Markt & Trends. Het logboek zegt kort wat er misging (sleutel geweigerd, limiet, netwerk). De Studio blijft de laatste geldige dataset tonen, met een waarschuwing.
- Het budget is op? Wacht tot de volgende maand of verhoog `budget.maandLimiet` niet boven wat het SerpApi-plan toestaat. Het script gebruikt het laagste van beide.
- Zoekwoordenlijst wijzigen: PR met een aanpassing in `data/markt-trends/zoekwoorden.json`; de test `src/market/config.test.ts` zegt wat er niet klopt.
