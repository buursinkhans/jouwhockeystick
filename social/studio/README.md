# Marketingstudio (was Social-studio)

De bron van de Marketingstudio, het ene dashboard van de eigenaar: https://claude.ai/artifact/WWvotNj8EKx9GCbapJtUe2. Ontwerp en fasen: [docs/marketing/bouwplan-2.0.md](../../docs/marketing/bouwplan-2.0.md), fase 2.

## Wat de pagina doet

Tabbladen bovenaan (sinds 2026-11-12, samengevoegd met Agent-orkest): **Vandaag** (dagcijfers, dagbericht en Vraag Noor, zie [dagbericht.md](../../docs/marketing/dagbericht.md); alle dagcijfers komen versleuteld binnen en openen met de sleutel van Verkoop, sinds 2026-11-14; het dagbericht schrijft Noor bij het eerste openen van de dag), **KPI** (sinds 2026-11-27, zie hieronder), **Verkoop** (per partner, versleuteld; zelfde document; sinds 2026-12-12 met de Winkelscore per winkel, zie [dagbericht.md](../../docs/marketing/dagbericht.md)), **Conversie** (sinds 2026-11-24: de laatste 7 dagen tegen de 7 ervoor voor het zoeken in de header, de merkpagina's en de reekspagina's; het deel `conversie` van dezelfde versleutelde dagcijfers, geopend door het tabblad Vandaag, zie [dagbericht.md](../../docs/marketing/dagbericht.md)), **SEO** (sinds 2026-11-25: het maandelijkse SEO-kansenrapport uit Search Console voor Nederland, het deel `seo` van dezelfde versleutelde dagcijfers, zie [dagbericht.md](../../docs/marketing/dagbericht.md)), **Social** (goedkeuren, hieronder), en **Stack**, **Eén post**, **Week** en **Ritme** (elf tabbladen; de cijfertoetsen 1 tot en met 9 wisselen de eerste negen) (de agentstructuur, met Presenteer voor demo's). De CSS van Social staat met CSS nesting onder `#view-social`, zodat de weergaven elkaar niet raken.

**Acceptatiecorrectie (2026-12-07):** één periodedefinitie in `kpi.js` voor alle kaarten en tabellen, targets per periode, aparte kolommen voor ontwikkeling en targetrealisatie, de validatiepoort ook voor de engagement-KPI's, en een vaste KPI-balk. Browsertest: `scripts/studio-browser-test.mjs` (vraagt playwright-core en Chrome buiten het project). Zie `docs/audits/marketing-studio-acceptatie-2026-12-07.md`.

**Management Overview (opdracht 05, 2026-12-07):** het onderdeel Overzicht van KPI begint met acht rijen in twee groepen (Groei & vindbaarheid, Commercie & rendement), uit `kpi-overview.js`; de definities komen uit het centrale register via `kpi-registry.js` (gegenereerd uit `src/kpi/registry.ts` met `npm run studio:registry`; een test faalt bij afwijking). Een cijfer uit een bron die nog niet gevalideerd is, toont geen getal. De overdracht (publiceren, controleren, terugdraaien) staat in `docs/audits/posthog-2027-phase05-handover.md`.

**Markt & Trends (2026-12-13):** onderdeel van het tabblad SEO (geen nieuw hoofdtabblad) en een korte samenvatting in KPI, Overzicht. Het deel `markt` van de versleutelde dagcijfers, getekend door `markt.js`; het gaat ook mee in het ene analysepakket voor ChatGPT. Zie [docs/markt-trends.md](../../docs/markt-trends.md).

**GEO (2026-12-29):** bovenaan het tabblad SEO (geen nieuw hoofdtabblad): AI-vertoningen, AI-klikken, AI-CTR, beide aandelen en het aantal URL's over 14, 30 of 90 dagen, met grafieken en de beste pagina's per soort. Het deel `geo` van de versleutelde dagcijfers (`src/seo/geo.ts`), getekend door `geo.js`; het gaat ook mee in het analysepakket. Zie [docs/marketing/geo.md](../../docs/marketing/geo.md).

**Zoektermen in de top (2026-12-07):** kaart op het tabblad Traffic met de relevante zoektermen in de top 3, 10 en 20 uit de wekelijkse analyse; zie [docs/audits/zoektermen-top-posities-2026-12-07.md](../../docs/audits/zoektermen-top-posities-2026-12-07.md).

**Managementreview en acties (opdracht 06, 2026-12-07):** in KPI, Overzicht: pakket voor ChatGPT samenstellen, review importeren met preview, actielijst en evaluatie. Logica in `kpi-review.js`, weergave en opslag in `kpi-review-tab.js`; reviews en acties staan in de collecties `reviews` en `acties`. Zie [docs/spec/marketing-studio-ai-management-review.md](../../docs/spec/marketing-studio-ai-management-review.md).

KPI Performance (decision log 2026-11-27) is het managementoverzicht, met vijf onderdelen: Overzicht (vijf kaarten, groei tegen plan, analyse, stand van de data, targets), Traffic, Engagement, Conversie en Omzet.

- `kpi.js` is de ene plek met de definities en rekenregels (formule, bron, aannames, beperkingen); `kpi-tab.js` tekent. Test: `src/kpi/studioKpi.test.ts`.
- De cijfers komen uit het versleutelde deel `kpi` van de dagcijfers (via het tabblad Vandaag) en uit `maanden` van het verkoopbestand (via het tabblad Verkoop). De tab opent zelf niets.
- Targets staan alleen in de database van de studio, collectie `targets` (lezen admin, schrijven owner), nooit in deze openbare repo. Elke wijziging is een nieuw document; de nieuwste `vastgelegd` telt. Alleen de eigenaar wijzigt ze; agents niet.
- Groen vanaf 100% van het target tot nu, oranje 85 tot 99%, rood daaronder. Grijs bij ontbrekende of onvolledige cijfers, zonder target, bij verkoop onder 10 orders en bij een percentage over minder dan 30 gevallen.

Social:

- Bovenaan staat één statusregel: groen als alles loopt, oranje als iets wacht, met de knop die het oplost.
- Daaronder staan de komende 14 dagen als kaarten. Elke kaart heeft een voorbeeld en de knoppen Goedkeuren en Aanpassen; na goedkeuren staat op dezelfde plek Intrekken.
- Drie tabs: Te keuren (met Alles goedkeuren), Kalender (iets laten maken op een lege dag) en Cijfers. Cijfers toont sinds 2026-12-12 de accounts (volgers en bereik uit Metricool), wat social op de site oplevert (bezoekers, stickwijzer-starts en winkelklikken per kanaal en per post, uit het deel `social` van de dagcijfers) en de planning; zie [dagbericht.md](../../docs/marketing/dagbericht.md).
- Goedkeuren schrijft `metricoolAkkoord: {op, v: 2}` en, bij een item met een Learning Gate, `leerpoortControle: {door: "mens", op, inhoud}` (de vingerafdruk van wat de kijker ziet, `leerpoort.js`); daarna start de Publiceerder ([publiceerder.md](../../docs/marketing/publiceerder.md)).
- Op de kaart staat bij een item met een Learning Gate het blok "Learning Gate": welke kennis, feedback en hypothese zijn toegepast en waar, en een waarschuwing als de uiting na jouw controle is gewijzigd (sinds 2026-12-22, `leerpoort.js`).
- Aanpassen wordt een opdracht `herschrijven` of `video_herschrijven` voor de Social-planner.
- De voorbeelden tekent de pagina zelf met `video/studio/slideart.js` en `videoart.js`, dezelfde code als de workflow `social-render.yml`. Een artifact mag geen beelden van GitHub laden.
- Wat al in Metricool staat, leest de pagina zelf via de Metricool-koppeling van de eigenaar, alleen lezen (getScheduledPosts).
- Tab Reacties: likes en reacties per post uit Metricool (getAnalyticsDataByMetrics, alleen lezen), met per post een knop naar de app van het kanaal en een knop Gedaan (`reacties/afgehandeld`). De geplande taak Reactie-wachter stuurt bij nieuwe reacties een pushmelding en houdt `reacties/stand` bij (decision log 2026-11-13).

## Publiceren (een claude.ai- of Claude Code-sessie)

Publiceer met de Artifact-tool naar de bestaande url, met:

- `file_path`: `social/studio/index.html`;
- `url`: `https://claude.ai/artifact/WWvotNj8EKx9GCbapJtUe2`;
- `files`: `{"slideart.js": "video/studio/slideart.js", "videoart.js": "video/studio/videoart.js", "kpi.js": "social/studio/kpi.js", "kpi-tab.js": "social/studio/kpi-tab.js", "kpi-registry.js": "social/studio/kpi-registry.js", "kpi-overview.js": "social/studio/kpi-overview.js", "kpi-review.js": "social/studio/kpi-review.js", "kpi-review-tab.js": "social/studio/kpi-review-tab.js", "markt.js": "social/studio/markt.js", "geo.js": "social/studio/geo.js", "bestand.js": "social/studio/bestand.js", "leerpoort.js": "social/studio/leerpoort.js"}` (alleen de bestanden die veranderd zijn; weglaten houdt de gepubliceerde versie);
- de bestaande capabilities. Laat je `capabilities` weg, dan blijven ze staan. Geef je ze opnieuw, dan in deze vorm: de `db`-regels van de collecties (`commands`, `posts`, `videos`, `plan`, `markt`, `state`, `community` en `accounts`: lezen view, schrijven owner; `feedback`: alleen owner; `dagbericht`, `ideeen`, `verkoop`, `targets`, `reviews` en `acties`: lezen admin, schrijven owner; `reacties`: lezen en schrijven owner), `user`, `sample` (Vraag Noor), en `mcp` met `Claude Code Remote` (`fire_trigger`) en `Metricool Social Media Management` (`getScheduledPosts`, `getAnalyticsDataByMetrics`).
