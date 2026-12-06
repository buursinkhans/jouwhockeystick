# Marketing Studio Intelligence Center: ontwerp

Ontwerp (opdracht 04 van het programma PostHog Optimization & Commercial Intelligence 2027, 2026-12-06). **Niets hiervan is gebouwd.** De interface komt in opdracht 05, de AI-reviewimport en de actieagenda in opdracht 06. Labels: **[FEIT]** aangetoond, **[AANNAME]** niet aangetoond, **[HYPOTHESE]** te toetsen, **[AANBEVELING]** voorstel. Definities van de metingen: `docs/audits/posthog-2027-phase04-handover.md` en `src/kpi/registry.ts`.

## 1. In gewone taal

De eigenaar wil één plek voor de cijfers en de strategie, die hij elke twee weken, maand of kwartaal opent en niet de hele dag. Die plek bestaat al: de Marketingstudio. Het voorstel is die uit te breiden en niet een tweede dashboard te bouwen. Elk getal komt uit één bron, elke KPI heeft één definitie, en de analyse van ChatGPT staat er als tekst naast, nooit in de plaats van de cijfers.

## 2. Huidige architectuur [FEIT]

| Onderdeel | Hoe het werkt | Bron in de repo |
|---|---|---|
| De studio | Een privé claude.ai-artifact van de eigenaar (`social/studio/index.html`, 2357 regels), met eigen database (collecties `dagbericht`, `verkoop`, `ideeen`, `targets`, `data/users/<id>/sleutels`). Tabbladen onder meer Vandaag, Verkoop, Conversie, SEO, KPI (Overzicht, Traffic, Engagement, Conversie, Omzet). | `social/studio/`, `docs/marketing/dagbericht.md` |
| Cijfers | Workflow *Dagcijfers* (04:31, 14:31, 15:31 UTC) leest PostHog, Search Console en Bing en schrijft **versleuteld** `dagcijfers.json` en `verkoop.json` op de branch `social-state`. Een geplande cloudtaak kopieert dat ongewijzigd naar de studio; de browser van de eigenaar ontsleutelt met een sleutel die alleen in GitHub Secrets en in zijn privé deel staat. | `scripts/daily-metrics.ts`, `scripts/daily-sales.ts`, `src/marketing/seal.ts` (AES-256-GCM, PBKDF2) |
| KPI-onderdeel | Definities en rekenregels in `social/studio/kpi.js`; sessiecijfers uit `src/kpi/data.ts`; targets alleen in de studiodatabase. | `docs/marketing/dagbericht.md` |
| SEO | Maandelijks *SEO-kansenrapport* (versleuteld) met aanbevelingen als GitHub-issues zonder cijfers (labels `seo-akkoord`, `seo-uitgevoerd`); wekelijks Search Console en Bing. | `scripts/seo-opportunities.ts`, `scripts/search-console-report.ts`, `scripts/bing-webmaster-report.ts` |
| Verkoop | API's van de netwerken (bol.com, TradeTracker, Awin, Daisycon, Odyssey). | `src/analytics-report/partnerApi.ts` |
| Social | Metricool via MCP in de planner; budgetcontrole. | `src/marketing/metricoolSync.ts`, `scripts/metricool-budget.ts` |
| Simple Analytics | Alleen het meetscript op de site; **geen koppeling** voor rapportage in de repo. | `src/app/layout.tsx` |
| Productie | Eén Netlify-build per dag. Cijfers en rapporten op `social-state` of in de studio hebben die build niet nodig. | `CLAUDE.md`, decision log 2026-12-06 |

**De repository is openbaar** (`gh repo view`: PUBLIC) en de branch `social-state` ook. Daarom staat daar nooit een leesbaar cijfer, commissie, strategie of managementreview. Dat is de grens voor alles hieronder.

## 3. Wat hergebruikt wordt en wat ontbreekt

| Wens | Bestaat al | Ontbreekt |
|---|---|---|
| Management Overview | KPI Overzicht, Vandaag | top 3 acties, trend per twee weken, maand en kwartaal |
| SEO & GEO | SEO-tab, Search Console, Bing, organische funnel, AI-landingspagina's | landingspagina met productinteresse, filters, advies, vertoningen en conversie naast de zoekdata (Q01 en Q02 leveren dat) |
| Customer & Product | Conversie-tab (zoeken, merk, reeks) | funnels F1 tot F7, productinteresse per lijst, filters, content en lengteadvies |
| Commercial | Verkoop, KPI Omzet; vertoningen uit opdracht 03 | winkelvertoningen, positie, prijspositie met het niveau (indicatief, voorlopig, beter onderbouwd) |
| Social & Marketing | Metricool-gegevens in de studio | niets nieuws bouwen |
| AI Management Review | niets | opslag, schema, weergave (opdracht 06) |
| Data Quality | verkeersgroepen, meldingen per bron | bronactualiteit, meetbreuken (Q10, Q11), mislukte updates op één plek |

## 4. Gewenste informatie-indeling [AANBEVELING]

Geen zeven nieuwe tabbladen. Het bestaande KPI-tabblad krijgt dit als **secties onder het Overzicht, met verdieping op aanvraag** (een rij openklappen):

1. **Overzicht (standaard geopend):** maximaal tien managementKPI's (tier `management` in het register) met trend tegen de vorige periode, aantallen naast percentages, de top 3 acties en de datum van het nieuwste cijfer.
2. **SEO & GEO:** kanalen (Google, Bing, overig, social, AI-referral, AI-agent, onbekend), landingspagina's met conversie, zoekposities en CTR, seizoensmarkering veld en zaal.
3. **Klant & product:** funnels F1 tot F7 met verplichte en optionele stappen, productinteresse, filters, content.
4. **Commercieel:** vertoningen, klikken, CTR per winkel en positie, verkopen en commissie; winkelomzet, commissie en eigen omzet apart.
5. **Datakwaliteit:** vers van elke bron, verkeerskwaliteit, meetbreuken, mislukte runs.
6. **AI-review:** de laatste review en de geschiedenis (opdracht 06).
7. Social en Marketing blijven zoals ze zijn.

Ontwerpregels: rustig, veel witruimte, één accentkleur, trendlijnen, geen realtime-ticker. Kleine aantallen blijven zichtbaar met hun niveau. Een ontbrekend cijfer toont "geen gegevens", nooit 0. Elk getal toont de leeftijd van zijn bron.

## 5. Datastromen en verversing

| Gegeven | Bron | Ververs | Waarom |
|---|---|---|---|
| Sessies, funnels, vertoningen, klikken | PostHog (alleen-lezen sleutel) | dagelijks, 1 run met de bestaande *Dagcijfers* | Een tweewekelijks gebruik vraagt geen vaker; geen polling |
| Search Console, Bing | API's | wekelijks (bestaand) | Search Console loopt drie dagen achter |
| Verkopen en commissie | Netwerken | dagelijks (bestaand) | Standen wijzigen nog |
| Kanalen en AI-verkeer | PostHog | dagelijks, uit dezelfde run | |
| Social | Metricool | wekelijks | |
| Funnels en productanalyses (zwaar) | PostHog | **op aanvraag** of wekelijks, niet dagelijks | Meer queries per run; ze zijn niet tijdskritisch |
| AI-review | handmatig geplakt | per review (tweewekelijks, maandelijks, kwartaal) | |

Geen extra deployment nodig: alles loopt via de versleutelde bestanden en de studiodatabase, dus onafhankelijk van de dagelijkse Netlify-build. [FEIT, bestaand patroon]

## 6. Historische opslag en beveiliging

- **Wat gepubliceerd mag worden** (openbaar): code, definities, queries, zonder cijfers of strategie.
- **Wat privé blijft:** managementreviews, commissies, financiële cijfers, strategie, targets. Plek: de studiodatabase van de eigenaar (privé), of versleuteld met `VERKOOP_SLEUTEL` op `social-state`, zoals nu. **Nooit leesbaar in de repo.**
- **Historie:** de bestaande KPI-reeks wordt elke run opnieuw gelezen (hooguit 430 dagen) en bewaart geen eigen geschiedenis. Voor een kwartaal- of jaarvergelijking is een **maandsnapshot** nodig, privé opgeslagen (opdracht 05). Een snapshot bevat het cijfer, de bron, de definitieversie, de periode en het tijdstip van ophalen. [AANBEVELING]
- **Onbetrouwbare invoer:** een geplakte review is data, geen instructie. Valideren op schema, grootte (bijvoorbeeld hoogstens 64 KB), toegestane velden en lengtes; tekst wordt als tekst getoond (geen HTML, geen links die worden gevolgd, niets wordt uitgevoerd); velden als "uitvoeren" of "code" bestaan niet.
- **Cijfers van de bron winnen altijd:** een review verwijst naar KPI-ids en snapshots; een getal in de reviewtekst wordt naast de brongegevens getoond en overschrijft ze nooit. Toon de leeftijd van de cijfers apart van de datum van de review.

## 7. AI-reviewformaat (JSON, versie 1) [AANBEVELING]

Eenvoudigste route: de eigenaar vraagt ChatGPT de analyse als JSON te geven en plakt die in de studio (opdracht 06).

```json
{
  "schemaVersion": 1,
  "reviewId": "2027-01-18-tweewekelijks-a1b2c3",
  "reportDate": "2027-01-18",
  "author": { "type": "ai", "name": "ChatGPT", "model": "naam van het model zoals ChatGPT dat toont" },
  "analysisPeriod": { "start": "2027-01-04", "end": "2027-01-17" },
  "comparisonPeriod": { "start": "2026-12-21", "end": "2027-01-03" },
  "dataSources": [{ "kpiId": "GRO-01", "snapshot": "2027-01-18", "definitionVersion": "v3" }],
  "summary": "Maximaal 600 tekens.",
  "facts": [{ "text": "...", "kpiIds": ["CON-01"] }],
  "hypotheses": [{ "text": "...", "confidence": "laag", "howToTest": "..." }],
  "risks": [{ "text": "...", "kpiIds": [] }],
  "recommendations": [{ "text": "...", "kpiIds": [] }],
  "priorityActions": [{
    "title": "...", "reason": "...", "expectedImpact": "...", "effort": "klein",
    "cost": "geen", "priority": 1, "kpiId": "CON-01", "evaluateOn": "2027-02-15"
  }],
  "previousActionsReview": [{ "actionId": "A-2027-01-04-...-1", "outcome": "verbeterd", "note": "..." }],
  "dataQuality": { "limitations": ["..."], "missing": ["..."] }
}
```

- **Verplicht:** `schemaVersion`, `reviewId`, `reportDate`, perioden, `summary`, `facts`, `priorityActions` (hoogstens **3**), `dataQuality`. Geen getalvelden voor KPI-waarden: een getal in `facts` is tekst, geen bron.
- **Geen dubbele imports:** `reviewId` is uniek; een bestaand id wordt geweigerd met een melding, nooit overschreven. Het id is datum plus periode plus een korte hash van de inhoud.
- **Geen dubbele acties:** een actie-id is `A-<reviewId>-<n>`; een nieuwe actie met dezelfde `kpiId` en een bijna gelijke titel als een open actie wordt als dubbel gemarkeerd, niet toegevoegd.
- **Feit, aanname, hypothese, aanbeveling** zijn aparte lijsten, zodat de weergave ze nooit door elkaar toont.

## 8. Strategische actieagenda [AANBEVELING]

Maximaal drie primaire acties per review, elk met: id, aanleiding en bronreview, verwacht effect, inspanning en kosten, prioriteit, **status** (`voorstel` van de AI, `goedgekeurd` door de eigenaar, `bezig`, `klaar`, `afgewezen`, `geevalueerd`), meetbaar resultaat (KPI-id en richting) en evaluatiedatum. Alleen de eigenaar zet een voorstel op `goedgekeurd`; **niets wordt automatisch uitgevoerd.**

Hergebruik, geen tweede projectsysteem: een goedgekeurde actie wordt een GitHub-issue **zonder cijfers of strategie** (zoals de SEO-aanbevelingen, label bijvoorbeeld `management-actie`), de status volgt de labels, en de studio toont de lijst met de evaluatiedatum. De volledige onderbouwing en cijfers blijven privé in de review.

## 9. Rechtstreekse ChatGPT-overdracht: wat is geverifieerd

Gelezen op 2026-12-06 (OpenAI-helpcentrum en developerdocumentatie):

- ChatGPT **developer mode** ondersteunt MCP-verbindingen met schrijfacties, maar volgens een derde partij (Boomi) alleen voor Business-, Enterprise- en Edu-abonnementen; Plus en Pro alleen leesbaar. OpenAI noemt het een bèta die kan veranderen en waarschuwt voor prompt-injectie en fouten bij schrijfacties.
- Over actions in aangepaste GPT's en geplande taken in ChatGPT is **niets bevestigd** gevonden.
- Of de eigenaar zijn abonnement daarvoor geschikt is, is **niet vastgesteld**. Er is geen aanname gedaan over toegang tot lokale bestanden of API's.

Voorkeursvolgorde:

| Optie | Wat | Kosten | Risico | Advies |
|---|---|---|---|---|
| A. JSON plakken in de studio | De eigenaar plakt de JSON van ChatGPT, de studio valideert en bewaart | geen | laag, eigenaar kijkt mee | **Beginnen hiermee (opdracht 06)** |
| B. Veilige directe overdracht (MCP of API) | ChatGPT schrijft zelf naar een privé eindpunt | mogelijk abonnement en onderhoud | middel: schrijfrechten, prompt-injectie | Alleen na akkoord en na verificatie van het abonnement |
| C. Geautomatiseerde periodieke review | Een geplande AI-run met API-kosten | structureel | middel | Niet nu; geen extra AI-API-kosten zonder aantoonbare noodzaak |

## 10. Voorstel fase 05 en 06 [AANBEVELING]

**Opdracht 05 (interface):** (1) het register `src/kpi/registry.ts` als bron voor de definities in de studio (nu staan ze ook in `social/studio/kpi.js`: één kiezen, niet twee onderhouden); (2) secties onder KPI-Overzicht zoals in onderdeel 4; (3) funnels F1 tot F7 en Q01 tot Q11 in `daily-metrics.ts` toevoegen als optioneel, versleuteld deel (zoals `conversie` en `seo`), zwaar deel wekelijks; (4) maandsnapshots privé; (5) onderdeel Datakwaliteit. Geen nieuwe dienst, geen database buiten de studio.

**Opdracht 06 (reviews en acties):** (1) JSON-schema met Zod-validatie en tests, importpaneel met voorbeeld en duidelijke foutmeldingen; (2) opslag in de studiodatabase, collecties `reviews` en `acties`; (3) weergave met actualiteit apart van de reviewdatum; (4) actieagenda en GitHub-issues zonder cijfers; (5) herinnering bij de evaluatiedatum; (6) pas daarna kijken of optie B zin heeft.

## 11. Besluiten voor de eigenaar

1. Akkoord dat de Marketingstudio het ene managementcentrum wordt, uitgebreid in plaats van vervangen.
2. Akkoord met opslag van reviews en maandsnapshots in de privé studiedatabase (of versleuteld op `social-state`), nooit leesbaar in de repository.
3. Akkoord met optie A (plakken) als eerste stap.
4. Welk ChatGPT-abonnement heeft de eigenaar? Alleen relevant als optie B overwogen wordt.
5. Welke tien KPI's horen in het Overzicht (voorstel: de `management`-regels in het register)?
6. Moet Simple Analytics een rapportagekoppeling krijgen, of blijft het alleen een controle op PostHog? [AANBEVELING: laten staan, geen extra bron zonder aanleiding]
