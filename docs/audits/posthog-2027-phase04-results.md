# Opdracht 04: klant-, SEO- en managementinzicht (resultaten)

Datum: 2026-12-06. Branch `feature/posthog-customer-seo-intelligence`, gebaseerd op `origin/main` (commit `43aafda`). Eén afzonderlijke PR, niet gemerged, niets gedeployed. Geen opdracht 05 of 06 gestart. Labels: **[FEIT]** aangetoond, **[AANNAME]**, **[HYPOTHESE]**, **[AANBEVELING]**.

## 1. In gewone taal

De metingen van de eerdere fasen waren grotendeels in orde. Er waren drie echte gaten: de klik op een productkaart werd alleen op de zaalstickpagina gemeten, de filtermeting kon niet zien of een bezoeker iets koos of gewoon op "Toon sticks" drukte met de klaargezette waarden, en een getoond adviesproduct telde als "interesse". Die drie zijn opgelost, met kleine, privacyveilige wijzigingen. De rest is een gedeelde set definities en queries (KPI-register, zeven funnels, elf analyses) en een ontwerp voor het Intelligence Center en de AI-review. Er is geen dashboard gebouwd.

## 2. Status van de afhankelijkheden [FEIT]

PR #389, #390, #391 en #392 zijn alle gemerged (2026-12-06, 18:48 tot 21:05 UTC). Of ze **in productie** staan, is niet gecontroleerd: de eerstvolgende dagelijkse build brengt ze live. De handover van opdracht 03, onderdeel 0 (de werkelijke livegang), is nog niet ingevuld. Opdracht 04 hangt af van #391 (winkelvertoningen) voor alle vertoningsqueries; die geven pas data na de livegang.

## 3. Wat is hergebruikt

Events (`retailer_click`, `retailer_impression`, `offer_block_view`, `quiz_*`, `knowledge_to_product_click`, `length_*`, `search*`, `filtered_product_view`, `homepage_hero_cta_click`, `home_block_click`), het bezoekersfilter en de vijf verkeersgroepen (`LIVE_VISITORS`, `TRAFFIC_SEGMENT`), de AI-verwijzerlijsten (`AI_REFERRER_DOMAINS`, `AI_UTM_SOURCES`), `placementComponentSql`, de landing- en bronlogica van `src/kpi/data.ts`, de interpretatiegrenzen van opdracht 03, de bestaande Marketingstudio, het versleutelde dagcijfersbestand en de studiodatabase. Geen nieuwe dienst, afhankelijkheid, database of framework.

## 4. Meetgaten: wat werkte, wat een definitie vroeg, wat code vroeg

| Onderwerp | Stand | Actie |
|---|---|---|
| Winkelklik, vertoning, aanbodblok, homepage-events, zoek-events, content- en lengte-events | werkt | niets |
| Quiz versus advice (dubbele telling) | **definitie** [FEIT]: de stickwijzer stuurt `quiz_*` en `advice_*` voor dezelfde momenten; de schoenwijzer alleen `quiz_*` | `quiz_*` is canoniek (`WIJZER_CANONICAL_EVENTS`); controle in Q06; geen codewijziging |
| Getoond adviesproduct als interesse | **definitie** [FEIT]: `advice_product_viewed` stond in `PRODUCT_INTEREST_EVENTS` | eruit gehaald, apart benoemd als "getoond" |
| Productklik buiten `/zaalsticks` | **code** [FEIT]: `product_card_click` bestond alleen daar (`page: 'zaalsticks'`) | uitgebreid, zie onderdeel 5 |
| Productklik vanuit een advies | **code** [FEIT]: geen event voor een klik naar de productpagina vanuit het advies | zelfde event met `page` `stickwijzer` en `schoenwijzer` |
| Filter: gekozen of klaargezet | **code** [FEIT]: het formulier stuurt ook de klaargezette sticklengte en budget mee, zonder onderscheid | `changed`, zie onderdeel 5 |
| Filters uit een kennisartikel of advies | niet los te meten [FEIT] | alleen af te leiden: een gefilterde lijst zonder voorafgaand `catalog_filter` in dezelfde sessie. [AANNAME] |
| Zoeken, lengteadvies | werkt, geen vrije tekst of lichaamslengte | niets |
| Verkeersbron per sessie, AI-referral, AI-agent | werkt; kanaalindeling ontbrak als herbruikbare definitie | `trafficChannel` en `channelSql` |
| Merkpagina | werkt via `brand_stick_click` | bewust niet dubbel gemeten |
| Homepage-kaarten (uitgelichte sticks), Black Friday-pagina, gerelateerde schoenen op een modelpagina | geen kaartklik [FEIT] | bewust niet toegevoegd: alleen aantoonbare gaten; de volgende paginaweergave toont het alsnog |

## 5. Wat is gebouwd

- **`product_card_click`** (`src/lib/analytics/cardClick.ts`, `CardClickTracking.tsx`): nu op `/sticks`, `/zaalsticks`, `/hockeyschoenen` (overzicht, merkpagina's, prijsladders), `/zoeken` en in beide adviezen. Nieuwe eigenschappen `productSlug`, `productType`, `brand` en, in een advies, `adviceRole`. Eén functie bouwt het event voor alle plekken. Oude events blijven geldig; ze hebben alleen geen slug, soort of merk.
- **`catalog_filter.changed`** (`src/lib/analytics/changedFields.ts`): de veldnamen die de bezoeker veranderde; leeg betekent "verstuurd met de waarden waarmee het formulier openging". Alleen namen.
- **Definities:** `src/kpi/definitions.ts` (interesse versus getoond, canonieke wijzerevents), `src/kpi/registry.ts` (KPI's met de velden uit de opdracht), `src/kpi/intelligence.ts` (kanaalindeling, interpretatieniveau, zeven funnels, elf analyses).
- **Documenten:** deze resultaten, `posthog-2027-phase04-handover.md` (queries exact uit de code, door een test bewaakt), `docs/spec/marketing-studio-intelligence-center.md`, `docs/analytics.md`, decision log, docs-index.

Niet gewijzigd: winkelrangschikking, advieslogica, SEO-metadata, websiteontwerp, PostHog-instellingen, deployment, `netlify.toml`.

## 6. Beschikbare analyses

Zeven funnels (F1 tot F7) en Q01 tot Q11: landingspagina en kanaal met conversie, AI-referral versus AI-agent versus onbekend, productinteresse en productlagen, homepage, wijzers, filters, zoeken, content en lengteadvies, ingangsdata, datakwaliteit. Wat direct bruikbaar is en wat nieuwe data vraagt: handover, onderdeel 6.

## 7. Testresultaten

- **Unit- en integratietests:** `src/kpi` en `src/lib/analytics`: 173 tests groen, waarvan nieuw: queries (structuur, filter één keer in teller én noemer, chronologie en dezelfde dag, geen vrije tekst, geen URL, geen persoonsidentificatie, kanaalindeling met 16 gevallen, interpretatiegrenzen), KPI-register (unieke ids, bestaande events, geen geld in PostHog, geen bedragen in het bestand), kaartklik (5), `changedFields` (4), definities (2), en een test dat de handover de queries exact bevat.
- **Typecheck:** schoon. **Lint:** 0 fouten, 3 bestaande waarschuwingen. **Build:** groen.
- **Gecontroleerde browsertest** (productiebuild, Chrome, alle niet-lokale hosts geblokkeerd, geen echte partnerklik, PostHog niet geladen op localhost; events gelezen uit de lokale wachtrij): `/sticks`, `/hockeyschoenen?type=veld`, `/zoeken?q=osaka` en `/zaalsticks` geven elk één `product_card_click` met de juiste slug, soort, merk en plek. Het filterformulier gaf `changed: ""` bij het onaangeroerde formulier (lengte 36,5 en budget 100 klaargezet) en `changed: "lengte"` na een wijziging. Geen zoektekst in een event. De geblokkeerde hosts waren alleen afbeeldingen en het meetscript.
- **Niet uitgevoerd:** (a) de queries zijn **niet tegen PostHog gedraaid** (geen leessleutel in deze omgeving); ze zijn alleen op structuur getest [FEIT]. (b) De klik op een adviesproduct in de stickwijzer en schoenwijzer is **niet in de browser** gedaan, alleen als code en typecontrole en de functie die het event bouwt; de wijzerflow is niet doorlopen. (c) Geen volledige SEO-regressie over de sitemap: de wijziging raakt alleen `data-`-attributen en omhullende elementen in client-code; titels, canonicals en structured data zijn niet aangeraakt, maar dat is niet vergeleken. (d) Vitest start niet in Git Bash in deze omgeving (oorzaak niet uitgezocht); alle tests zijn via PowerShell gedraaid. De `node_modules` zijn met `npm ci` gelijkgetrokken met het lock-bestand van main.

## 8. Privacy

Geen nieuwe persoonsgegevens: `productSlug`, `productType`, `brand`, `adviceRole`, `page` en `position` zijn openbare productfeiten of plekken. `changed` bevat alleen veldnamen. Geen zoektekst, lichaamslengte, adviesantwoord, volledige URL of identificatie; de queries lezen `$pathname` en nooit `$current_url`, `$referrer` of `distinct_id` (test). Bestaande instellingen (cookieloos, `identified_only`, schoonmaak in `before_send`) ongewijzigd. De privacyverklaring noemt al "welke links worden aangeklikt"; ik heb haar niet aangepast. [AANNAME: dit valt daaronder; beoordeling is aan de eigenaar]

## 9. Kosten en performance

Eventvolume: een kaartklik is één event per klik (eerder alleen zaalsticks); `catalog_filter` en vertoningen veranderen niet in aantal. Verwacht: enkele tientallen tot honderden extra events per maand bij de huidige omvang, ver onder de 1 miljoen gratis events [AANNAME, op basis van de nulmeting van opdracht 03]. Extra queries draaien alleen op aanvraag of wekelijks. Geen API-kosten, geen opslag buiten wat er al is. Performance: één klikafhandelaar per lijst, geen observer of timer; de adviesomhulling is een `div` zonder eigen vlak.

## 10. Resterende beperkingen

PostHog blijft een ondergrens (blokkers, contextmenu). Cookieloos: geen koppeling over dagen of met netwerkverkopen. Verkoop per pagina of kaart is niet te meten (netwerken kennen alleen het sub-ID). Filters uit artikelen of adviezen zijn alleen af te leiden. Het verdachte verkeerssegment blijft een vermoeden; `visitor` is een rapportagefilter. Simple Analytics heeft geen rapportagekoppeling. Kleine aantallen: richting, geen bewijs.

## 11. Benodigde productievalidatie

Na de eerste build na de merge (niet vóór opdracht 02 en 03 gevalideerd zijn): (1) livegang vastleggen in de handover, onderdeel 0; (2) Q10: eerste dag van `product_card_click` met `productSlug` en van `catalog_filter` met `changed`; (3) een proefbezoek op telefoon en laptop (niet `?intern=aan`) met een klik op een kaart in `/sticks`, de schoenpagina en een adviesproduct, en controleren of het event met de juiste eigenschappen in PostHog staat; (4) elke query uit de handover eerst met een korte periode draaien en een bekend aantal naast het resultaat leggen, vooral de funnels (de `maxIf`-vergelijking op tijdstempels is nog niet in PostHog uitgevoerd); (5) controleren dat het formulier zonder wijziging `changed` leeg stuurt; (6) na een week het volume vergelijken.

## 12. Architectuuradvies, ChatGPT-integratie en fase 05 en 06

Zie `docs/spec/marketing-studio-intelligence-center.md`: uitbreiden in plaats van een tweede omgeving; reviews en snapshots alleen privé (de repository en `social-state` zijn openbaar); beginnen met JSON plakken (optie A); rechtstreekse ChatGPT-overdracht alleen na verificatie van het abonnement (schrijfrechten blijken volgens een derde partij beperkt tot Business, Enterprise en Edu; niet bevestigd voor dit account).

## 13. Benodigde besluiten van de eigenaar

1. Akkoord dat de Marketingstudio het ene managementcentrum wordt (uitgebreid, niet vervangen).
2. Akkoord met privé opslag van reviews en maandsnapshots (studiodatabase of versleuteld), nooit leesbaar in de repository.
3. Akkoord met optie A (JSON plakken) als eerste stap; welk ChatGPT-abonnement is er?
4. Welke KPI's horen in het Overzicht? (voorstel: de `management`-regels in `registry.ts`)
5. Simple Analytics: laten staan als controle, of een rapportagekoppeling?
6. Akkoord dat de nieuwe kaartklik en `changed` onder de bestaande privacyzin vallen.

## 14. Aanvullende review (ChatGPT, 2026-12-06) en correcties

Architectuur akkoord. De volgende punten zijn verwerkt, zonder brede refactoring en zonder nieuwe tracking.

**Funnels.** De definitie is herschreven en bestaat nu in twee gelijke vormen: HogQL (`funnelQuery`) en een referentie in code (`evaluateFunnel`). Gevonden fouten in de eerste versie [FEIT]: (1) een stap moest strikt ná de instap liggen, waardoor een zoekactie die zelf het resultaat droeg of een vertoning in dezelfde milliseconde als haar klik de keten brak (nu: gelijke tijdstempels tellen als in volgorde); (2) de volgorde van de verplichte stappen onderling werd niet gelezen, alleen dat elke stap na de instap voorkwam (nu: gretige keten instap, start, afgerond, klik); (3) een optionele stap ná de klik kon als tussenstap tellen; (4) de lengtehulp-funnel schreef elke latere gefilterde lijst aan het lengteadvies toe. Nu staan "bereikt na instap" (activiteit) en "strikt chronologische conversie" in aparte kolommen. Nieuwe tests met concrete eventreeksen, ook onjuiste volgordes: klik vóór afronding, afronding vóór start, meerdere starts en afrondingen, directe klik vóór de afronding, schoenquiz in de stickfunnel, rechtstreekse klik zonder tussenstap, zoekactie met resultaat op dezelfde tijdstempel in beide volgordes, ontbrekend `resultCount`.

**Queries.**

| Query | Correctie |
|---|---|
| Q01, Q02 | `utm:google` en `utm:bing` zijn gemarkeerde campagnelinks (kanaal `campaign`), geen organisch verkeer; AI-UTM (`utm:chatgpt.com`, ook in hoofdletters) is `ai_referral`. Getest. |
| Q03 | Per `productSlug`; een onbekende positie telt niet mee in het gemiddelde (`avg` slaat NULL over) en `positie_bekend` toont op hoeveel klikken het rust. |
| Q04 | `adviesproduct_getoond` en `aanbodblok_getoond` zijn aparte kolommen. |
| Q06 | Events én unieke sessies. **Gevonden:** `quiz_start` heeft geen `route` (alleen de afronding heeft die); een route per start bestaat dus niet en staat nu als "onbekend". |
| Q07 | `filtered_product_view` is een getoonde lijst en geen bewijs van een keuze; een ontbrekend `resultCount` is "onbekend" in een eigen kolom, niet nul. |
| Q08 | Directe conversie (`fromSearch`) en ondersteunde conversie (elke klik op of na de eerste zoekactie, in tijdsvolgorde) apart. |
| Q09, F5 | Een latere gefilterde lijst met lengtefilter is een verband in tijd (`association`), geen bewijs; ontbrekend `resultCount` is onbekend. |
| Q10 | Eerste waarneming per event, per nieuwe eigenschap en per waarde (17 waarnemingen, onder meer `changed`, `trigger` `visible` en `click`, `productSlug`, de nieuwe `page`-waarden). |
| Q11 | Een mogelijke meetafwijking, geen bewezen meetbreuk; paginaweergaven en aanbodblokken staan als context, en "geen aanbodblokken" betekent dat er geen vertoningen te verwachten waren. |

**Ingangsdata en trigger.** `trigger: visible` komt overeen met de definitieve implementatie van opdracht 03 (`VISIBLE_RATIO = 0.5`, `VISIBLE_MS = 500`; een test leest de bron). De standaard-ingangsdatum voor vertoningen was **te vroeg** (2026-12-07): #391 is op 2026-12-06 om 20:58 UTC gemerged, de eerste dagelijkse build erna (04:03 UTC op 2026-12-07) brengt hem live, dus de eerste volle Amsterdamse dag is 2026-12-08. Gecorrigeerd; Q10 bevestigt het. [AANNAME tot Q10 is gedraaid]. Opgemerkt, niet aangepast: `COMPARISON_DEFINITION_FROM = '2026-12-07'` uit opdracht 02 rust op dezelfde aanname over de livegang en is ook geen volle dag als #389 pas op 2026-12-07 om 04:03 UTC live ging; controleer die datum bij de validatie van opdracht 02.

**Financiële definities.** AFF-04 ("eigen omzet: geen") was onjuist geformuleerd en is vervangen. Geen eigen productverkopen betekent niet dat er geen eigen omzet is. Nu aparte begrippen: winkelomzet (FIN-01), eigen productverkopen (FIN-02), affiliatecommissie (AFF-02 goedgekeurd, AFF-05 open of voorlopig), eigen omzet (FIN-03), directe kosten (FIN-04) en operationeel resultaat (FIN-05, alleen als betrouwbaar). Gevonden [FEIT]: de bestaande verkooprapporten tellen open plus goedgekeurde verkopen samen, dus "goedgekeurd" alleen is nog niet te leveren (AFF-01 en AFF-02: nieuwe data nodig; Decathlon geeft geen status). FIN-03 tot FIN-05 hebben geen gekoppelde bron.

**Marketing Studio.** Acht primaire management-KPI's vastgelegd en bewaakt door een test (Google-vertoningen en -klikken, relevante sessies, organische sessies, winkelklikken, commerciële sessieconversie, goedgekeurde verkopen en commissies); de rest is verdieping. De spec plaatst alles in bestaande tabbladen (geen nieuwe), houdt vertrouwelijke strategische acties volledig privé en gebruikt GitHub-issues alleen voor geschikte technische taken.

**Wat niet is gedaan en wat niet is geclaimd.** Er is **geen live HogQL-validatie** uitgevoerd. De order-regels zijn getest op de referentie-implementatie in code; of `groupArrayIf`, `arrayFilter` met een lambda, `UNION ALL` en `JSONHas` precies zo werken in HogQL is niet bevestigd. Tests: 3088 groen, typecheck schoon.
