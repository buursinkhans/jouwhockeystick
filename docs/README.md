# Documentatie — jouwhockeystick.nl

Alle afspraken en handboeken op één plek. Begin bij `CLAUDE.md` in de root: daar staan de regels die altijd gelden. Dit overzicht vertelt waar de rest staat.

## Fundament

| Document | Waarvoor |
|---|---|
| [`spec/keuzehulp-instructie-v1.1.md`](spec/keuzehulp-instructie-v1.1.md) | De specificatie van de stickwijzer: routes, vragen, adviesregels en bronnen. **Leidend**; afwijkingen leggen we vast in de decision log. |
| [`stickwijzer/vergelijking-v12-v13.md`](stickwijzer/vergelijking-v12-v13.md) | Vaste testprofielen, oude en nieuwe regels naast elkaar (`npm run stickwijzer:bench`). |
| [`spec/hockeyschoenen-keuzemodel.md`](spec/hockeyschoenen-keuzemodel.md) | Het keuzemodel voor hockeyschoenen: vragen, beslisregels, productmodel, resultaatpagina en acceptatietests van de sectie `/hockeyschoenen` (issue #100). **Leidend**; afwijkingen leggen we vast in de decision log. |
| [`winkels.md`](winkels.md) | De zeven partnerwinkels: programma's en ID's, koppelregels per winkel, feeds en bestanden. Verplaatst uit `CLAUDE.md` op 2026-12-12. |
| [`spec/prijsvergelijking.md`](spec/prijsvergelijking.md) | Prijsvergelijking per stick: spelregels, gegevensmodel, koppelen tussen winkels en de architectuurkeuze. Besloten 2026-10-26, fase 1 gebouwd 2026-10-27. |
| [`spec/marketing-studio-intelligence-center.md`](spec/marketing-studio-intelligence-center.md) | Ontwerp (2026-12-06) van het Intelligence Center in de Marketingstudio: architectuur, informatie-indeling, opslag en beveiliging, AI-reviewformaat en voorstel voor opdracht 05 en 06. Niets gebouwd. |
| [`audits/posthog-2027-phase04-results.md`](audits/posthog-2027-phase04-results.md) en [`-handover.md`](audits/posthog-2027-phase04-handover.md) | PostHog-programma opdracht 04: meetgaten, KPI-register, funnels en herbruikbare queries voor ChatGPT. |
| [`spec/dagcijfers-eigen-klok.md`](spec/dagcijfers-eigen-klok.md) | Onderzoek en voorstel (nog geen besluit): waarom de dagcijfers in de Marketingstudio uren achterlopen en hoe het Dagbericht de workflow zelf kan starten. |
| [`spec/marketing-studio-fase05-ontwerp.md`](spec/marketing-studio-fase05-ontwerp.md) | Ontwerp en bouwafwijkingen van het Intelligence Center in de Marketingstudio (opdracht 05): schermen, datastromen, affiliatestatussen, snapshots. Goedgekeurd en gebouwd. |
| [`audits/posthog-2027-phase05-results.md`](audits/posthog-2027-phase05-results.md) en [`-handover.md`](audits/posthog-2027-phase05-handover.md) | Opdracht 05: wat gebouwd is, netwerkdekking, tests, kosten, en de instructies om de Studio veilig bij te werken en de validatie te doen. |
| [`audits/posthog-2027-ingebruikname.md`](audits/posthog-2027-ingebruikname.md) | Ingebruikname fase 02 t/m 05 (2026-12-07): productiestatus, nulmeting van de meetmomenten, resultaat per workflow en query, netwerkdekking, controlegetallen voor de onafhankelijke validatie en advies voor de Studio. |
| [`audits/marketing-studio-acceptatie-2026-12-07.md`](audits/marketing-studio-acceptatie-2026-12-07.md) | Functionele acceptatie van de Marketingstudio (2026-12-07): periodeknop, targets, kolommen Ontwikkeling en Realisatie, validatiepoort, Google CTR en positie, bronactualiteit en navigatie; per bevinding oorzaak, correctie en test. |
| [`audits/zoektermen-top-posities-2026-12-07.md`](audits/zoektermen-top-posities-2026-12-07.md) | Relevante zoektermen in de top 3, 10 en 20 uit Search Console (zoekterm-v1): definitie, drempel, dekking, historie en validatie. |
| [`spec/marketing-studio-ai-management-review.md`](spec/marketing-studio-ai-management-review.md) | Fase 06: managementreview met ChatGPT, importformaat, ChatGPT-prompt, actiemanagement, evaluatiemethodiek en privacy. |
| [`markt-trends.md`](markt-trends.md) | Markt & Trends (2026-12-13): maandelijkse Google Trends-analyse via SerpApi (€ 0, hoogstens 200 aanvragen per maand), zoekwoordenlijst, methode en betrouwbaarheid, signalen, advies, beheer en de stappen voor de eigenaar. Onderdeel van de Marketingstudio en de managementreview. |
| [`audits/posthog-2027-phase06-results.md`](audits/posthog-2027-phase06-results.md) en [`-handover.md`](audits/posthog-2027-phase06-handover.md) | Fase 06: resultaten, tests, beperkingen en overdracht (eerste review, publiceren, terugval). |
| [`analytics.md`](analytics.md) | Meten: events, wat een shop-klik uit de stickwijzer vastlegt, eigen bezoeken uitsluiten (`?intern=aan`), en wat het verkooprapport mist | Wie metingen of rapporten wijzigt |
| [`source-policy.md`](source-policy.md) | Bronbeleid: hoe we claims onderbouwen, bronnen vermelden en de catalogus elk kwartaal controleren. Bindend voor content, productdata en advies. |
| [`schrijfstijl.md`](schrijfstijl.md) | Schrijfstijl zonder AI-patronen: harde regels en wat je vermijdt. Geldt voor alle Nederlandse tekst; komt uit de skill vermijd-ai-schrijfstijl. |
| [`merkinstructie.md`](merkinstructie.md) | Logo, kleuren, typografie en tone of voice. `scripts/build-brand-assets.mjs` bouwt de logobestanden hieruit. |
| [`designsysteem.md`](designsysteem.md) | Hoe pagina's eruitzien: kleurrollen, typeschaal, breedtes, kaarten, foto's en wat we bewust niet doen. Volgt de merkinstructie. |
| [`business-model.md`](business-model.md) | Verdienmodel en strategie. De actuele situatie staat in sectie 5; de partnerprogramma's per winkel in sectie 5a; hockeyschoenen in sectie 5b. |
| [`decision-log.md`](decision-log.md) | Elke wijziging aan adviesregels, catalogus of afspraken, met de reden. Bevat de lopende maand, nieuwste onderaan; oudere maanden staan ongewijzigd in [`decision-log/`](decision-log/). |
| [`beveiliging.md`](beveiliging.md) | Beveiliging: de wekelijkse controle en hoe agents met tekst van buiten omgaan. Met [`beveiliging/injectietest.md`](beveiliging/injectietest.md), een test die de eigenaar zelf uitvoert. |
| [`verkeersmonitor.md`](verkeersmonitor.md) | Dagelijkse verkeerscontrole (fase 1, besluit 2026-12-21): geplande Claude-taak met Netlify Observability, vaste regels voor security, beschikbaarheid en crawlers, hartslag en waakhond, kosten en beperkingen. Met de taakprompt. |

## Handboeken per agent of taak

| Handboek | Wie of wat | Wanneer |
|---|---|---|
| [`content-agent.md`](content-agent.md) | Artikelen en blogs schrijven: toon, opbouw, bronnen | Bij elke contentopdracht (issue met label `content-brief`) |
| [`review-agent.md`](review-agent.md) | Tweede paar ogen bij pull requests over content of catalogus | Bij elke PR die `src/content/` of `src/catalog/` raakt |
| [`catalogus-aanvuller.md`](catalogus-aanvuller.md) | Populaire sticks toevoegen die nog niet in de catalogus staan | Wekelijks (dinsdag) |
| [`catalogus-verrijker.md`](catalogus-verrijker.md) | De 20 populairste geïmporteerde PassaHockey-sticks verrijken en vrijgeven voor Google | Wekelijks (donderdag) |
| [`catalogus-hercontroleur.md`](catalogus-hercontroleur.md) | Productdata elk kwartaal opnieuw controleren | Wekelijks, voor de sticks die aan de beurt zijn |
| [`orchestrator.md`](orchestrator.md) | Leest alle rapporten en zet het beste werk uit | Wekelijks (maandag) |
| [`instagram.md`](instagram.md) | Instagram-posts voorstellen in de huisstijl | Via de Instagram-studio |
| [`instagram-community.md`](instagram-community.md) | Volgers en clubs zoeken voor @jouwhockeystick (alleen voorstellen) | Via de Instagram-studio |
| [`club-outreach.md`](club-outreach.md) | Clubs helpen aan stickmateriaal voor nieuwe leden (nu op pauze) | Op verzoek |
| [`video.md`](video.md) | Uitlegvideo's maken in code (Remotion, map `video/`) | Issue met label `video-brief` |
| [`marketing/README.md`](marketing/README.md) | Marketingmachine: taakverdeling, Social-studio naar Metricool, meten, GEO-meting en weekrapport | Social-planner en de eigenaar |
| [`marketing/bouwplan-2.0.md`](marketing/bouwplan-2.0.md) | Bouwplan Social-machine 2.0: goedkeuren met één tik, renderen in GitHub Actions, fasen en status | De eigenaar en elke bouwsessie |
| [`marketing/geo.md`](marketing/geo.md) | GEO: zichtbaarheid in de AI-functies van Google, bron, rekenregels en grenzen | De eigenaar en elke bouwsessie |
| [`marketing/contentlijn-welke-hockeystick-kopen.md`](marketing/contentlijn-welke-hockeystick-kopen.md) | Contentlijn "Welke hockeystick kopen?": subthema's, seizoen, planning van vier weken, briefs en meetroutine | Social-planner, Onderzoeker, Weekrapport en de eigenaar |
| [`marketing/kaders.md`](marketing/kaders.md) | Harde randvoorwaarden, kwaliteitsnormen, tijdelijke prioriteiten en werkhypotheses van de marketingmachine | Social-planner, Onderzoeker, Weekrapport en de eigenaar |
| [`marketing/merkstem.md`](marketing/merkstem.md) | Merkstem per doelgroep en kanaal, en de redactiecontrole (`npm run marketing:check`) | Elke social- of campagnetekst |
| [`marketing/pilot-zaalhockey.md`](marketing/pilot-zaalhockey.md) | Eerste campagne: tien zaalhockey-items, nog niet goedgekeurd | Goedkeuring door de eigenaar |
| [`marketing/dagbericht.md`](marketing/dagbericht.md) | Dagcijfers (PostHog, Search Console, Bing) en het dagbericht in Agent-orkest | Geplande taak Dagbericht en de eigenaar |

## Rapporten zonder eigen handboek

Deze workflows lezen alleen en maken een rapport, meestal als issue. De orchestrator leest ze mee.

| Workflow | Wat het doet |
|---|---|
| `search-console.yml` | Kansen per zoekopdracht uit Google Search Console |
| `bing-webmaster.yml` | Maandag 05:47 UTC: kliks, vertoningen, CTR en positie uit Bing Webmaster Tools naast de week ervoor, de top 20 zoekvragen en pagina's, en zoekvragen die groeien; één issue per week ("Bing-rapport <week>", label `bing`). Met de hand: GitHub → Actions → *Bing-rapport* → *Run workflow*. Toont ook per belangrijke pagina of die indexeerbaar is en wanneer Bing haar crawlde; rood bij een blokkade. Indexstatus en citaties in Copilot staan niet in de API |
| `security.yml` | Maandag: beveiliging van de live site, kwetsbaarheden en nieuwere versies van pakketten, sleutels in de code; opent een PR met veilige updates (zie [`beveiliging.md`](beveiliging.md)) |
| `verkeer-waakhond.yml` | Dagelijks 13:17 UTC: controleert de hartslag van de Verkeersmonitor en maakt of sluit één issue met label `beveiliging` (zie [`verkeersmonitor.md`](verkeersmonitor.md)) |
| `indexatie.yml` | Maandag 06:17 UTC: elke sitemappagina bij Google (URL Inspection), het aantal pagina's in de index van Bing en de belangrijkste pagina's. Eén issue, label `indexatie`; bij een alarm toegewezen aan de eigenaar |
| `storingen.yml` | Twee keer per dag: mislukte automatiseringen worden een issue met label `storing`, toegewezen aan de eigenaar; dicht na een geslaagde run |
| `indexnow.yml` | Na elke deploy: meldt nieuwe en gewijzigde pagina's uit de sitemap bij Bing en andere IndexNow-zoekmachines, ook pagina's die nog nooit gemeld zijn (lijst in het artifact `indexnow-gemeld`). Met de hand: GitHub → Actions → *IndexNow* → *Run workflow*, kies `all` voor de hele sitemap of `changed` voor de laatste commit |
| `technical-seo.yml` | Crawlt de live sitemap op technische SEO-problemen, en controleert of AI-crawlers (OAI-SearchBot, GPTBot, PerplexityBot, ClaudeBot) en Bingbot de site kunnen lezen |
| `sales-report.yml` | Kliks en bestellingen per plek (en bij bol.com per stick) bij bol.com, PassaHockey, HockeyCity, Plutosport (Awin), Daka en Jumbo Sports (Daisycon) en Decathlon (Odyssey); alleen aantallen, want de repo is openbaar. Zie [`analytics.md`](analytics.md) |
| `conversion-report.yml` | Stickwijzer-trechter, afhaken per vraag, winkelkliks en bezoekers uit AI-assistenten per pagina (PostHog) |
| `marktverkenning.yml` | Nieuwe hockeypagina's bij concurrenten |
| `passa-sync.yml` | Woensdag: importeert de PassaHockey-productfeed opnieuw (prijzen, voorraad, nieuwe en verdwenen sticks), werkt de Plutosport-koppelingen, de bol.com-prijzen, de hockeyschoenen uit beide feeds (`src/catalog/shoes/imported.ts`) de HockeyCity-koppelingen (`src/catalog/offers/hockeyCity.ts`) en de koppelingen van Daka, Decathlon en Jumbo Sports (`src/catalog/offers/daka.ts`, `decathlon.ts`, `jumbo.ts`) bij en opent één PR |
| `instagram-token.yml` | Elke maand: ververst het Instagram-token in Netlify en start een nieuwe deploy |
| `catalog-health.yml` | Welke sticks aan hun kwartaalcontrole toe zijn |
| `bol-feed-check.yml` | Testrun: zoekt elke stick op in de bol.com-feed |
| `plutosport-feed.yml` | Met de hand: leest de Plutosport-feed (Awin), koppelt de hockeysticks aan de catalogus en meet de overlap tussen de winkels (fase 0 van `spec/prijsvergelijking.md`) |
| `publicatie.yml` | Dagelijkse live-zetting: bouwt de site hooguit één keer per dag, bij gepland artikel, nieuwe wijzigingen op main of een live build ouder dan 10 dagen |
| `ci.yml` | Lint, typecheck, tests en build bij elke pull request |

## Overig

- [`archief/`](archief/): documenten die niet meer gelden maar bewaard blijven, zoals de pitch voor een lokale winkelpartner en het voorstel voor het herontwerp van de stickpagina ([`archief/pdp-herontwerp.md`](archief/pdp-herontwerp.md), 2026-11-22, nooit besloten).
- `video/teksten/`: uploadteksten per video.
- `.github/ISSUE_TEMPLATE/`: sjablonen voor content- en videobriefs.
