# Marketing Studio Intelligence Center: ontwerp

Ontwerp (opdracht 04 van het programma PostHog Optimization & Commercial Intelligence 2027, 2026-12-06). **Stand 2026-12-07: de Management Overview, het centrale register, de maandsnapshots, het transactieregister en de wekelijkse analyses zijn in opdracht 05 gebouwd. Het reviewformaat (onderdeel 7) en de actieagenda (onderdeel 8) zijn bewust nog niet gebouwd en komen in opdracht 06.** De getallen en feiten in onderdeel 2 en 9 zijn op 2026-12-06 aangevuld: bol.com heeft een orderrapport met status per bestelregel, en Odyssey geeft alleen totalen. De AI-reviewimport en de actieagenda komen in opdracht 06. Labels: **[FEIT]** aangetoond, **[AANNAME]** niet aangetoond, **[HYPOTHESE]** te toetsen, **[AANBEVELING]** voorstel. Definities van de metingen: `docs/audits/posthog-2027-phase04-handover.md` en `src/kpi/registry.ts`.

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

## 4. Gewenste informatie-indeling [AANBEVELING, aangescherpt na de review van 2026-12-06]

De bestaande Studio wordt **gericht uitgebreid**, zonder parallelle interface en zonder nieuwe tabbladen. Elke inhoudelijke sectie krijgt een plek in een tabblad dat er al is:

| Inhoud | Bestaand tabblad |
|---|---|
| Management Overview: de acht primaire KPI's, trends, top 3 acties | KPI, onderdeel Overzicht |
| SEO & GEO: Search Console, Bing, kanalen, landingspagina's met conversie, AI-referrals | SEO |
| Klant & product: funnels F1 tot F7, productinteresse, filters, content, zoeken | Conversie |
| Commercieel: winkelvertoningen, klikken, positie, verkopen, commissie | KPI (Omzet) en Verkoop |
| Social & Marketing | bestaande onderdelen, niets nieuws |
| AI Management Review: laatste review en geschiedenis | één sectie onder KPI, Overzicht (opdracht 06) |
| Datakwaliteit: bronactualiteit, verkeerskwaliteit, mogelijke meetafwijkingen, mislukte runs | één sectie onderaan KPI, Overzicht |

**De acht primaire management-KPI's** (definitief, eigenaar 2026-12-06; `tier: management` in `src/kpi/registry.ts`, door een test bewaakt):

1. Google-vertoningen (SEO-02)
2. Google-klikken (SEO-06)
3. Relevante sessies (GRO-01)
4. Organische sessies (SEO-01)
5. Winkelklikken (WIN-02)
6. Commerciële sessieconversie (CON-01)
7. Goedgekeurde affiliateverkopen (AFF-01)
8. Goedgekeurde affiliatecommissies (AFF-02)

Alle andere KPI's staan achter verdieping op aanvraag (een rij openklappen). Kanttekening [FEIT]: AFF-01 en AFF-02 zijn nog niet als "goedgekeurd" te leveren, want de huidige verkooprapporten tellen open en goedgekeurde verkopen samen en Decathlon geeft geen status per verkoop. Tot de status per transactie wordt bewaard (opdracht 05) toont het Overzicht dit als "nog niet beschikbaar" en niet als de stand open plus goedgekeurd.

Financiële begrippen staan apart en worden nooit opgeteld of verward: winkelomzet (FIN-01), eigen productverkopen (FIN-02: geen, geen eigen checkout), affiliatecommissie (AFF-02, AFF-05), eigen omzet (FIN-03: de commissie plus andere inkomsten, door de eigenaar aan te leveren), directe kosten (FIN-04) en operationeel resultaat (FIN-05). Geen eigen productverkopen betekent niet dat er geen eigen omzet is. FIN-03 tot FIN-05 hebben nog geen gekoppelde bron en worden niet getoond zolang ze niet betrouwbaar beschikbaar zijn; een ontbrekend deel is geen nul.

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

## 8. Strategische actieagenda [AANBEVELING, aangescherpt na de review]

Maximaal drie primaire acties per review, elk met: id, aanleiding en bronreview, verwacht effect, inspanning en kosten, prioriteit, **status** (`voorstel` van de AI, `goedgekeurd` door de eigenaar, `bezig`, `klaar`, `afgewezen`, `geevalueerd`), meetbaar resultaat (KPI-id en richting) en evaluatiedatum. Alleen de eigenaar zet een voorstel op `goedgekeurd`; **niets wordt automatisch uitgevoerd.**

**Waar een actie staat:**

- **Strategische en vertrouwelijke acties** (prijsstrategie, partnerafspraken, commissies, financiële keuzes, positionering) blijven **volledig privé**, in de studiedatabase. Ze komen niet als GitHub-issue, ook niet zonder cijfers, omdat de repository openbaar is en alleen al de titel strategie kan verraden.
- **GitHub-issues alleen voor geschikte technische taken** die openbaar mogen zijn (bijvoorbeeld "meet X op pagina Y", "corrigeer een rapportdefinitie"), zonder cijfers, strategie of namen van afspraken. Dezelfde werkwijze als de SEO-aanbevelingen.
- De studio toont beide in één lijst met de evaluatiedatum; bij een technische taak verwijst de privé-actie naar het issue.

Geen tweede projectsysteem.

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

**Opdracht 05 (interface):** (1) het register `src/kpi/registry.ts` als bron voor de definities in de studio (nu staan ze ook in `social/studio/kpi.js`: één kiezen, niet twee onderhouden); (2) secties onder KPI-Overzicht zoals in onderdeel 4; (3) de acht primaire KPI's als vaste kop van het Overzicht, en funnels F1 tot F7 en Q01 tot Q11 in `daily-metrics.ts` toevoegen als optioneel, versleuteld deel (zoals `conversie` en `seo`), zwaar deel wekelijks; (4) maandsnapshots privé; (5) onderdeel Datakwaliteit. Geen nieuwe dienst, geen database buiten de studio.

**Opdracht 06 (reviews en acties):** (1) JSON-schema met Zod-validatie en tests, importpaneel met voorbeeld en duidelijke foutmeldingen; (2) opslag in de studiodatabase, collecties `reviews` en `acties`; (3) weergave met actualiteit apart van de reviewdatum; (4) actieagenda en GitHub-issues zonder cijfers; (5) herinnering bij de evaluatiedatum; (6) pas daarna kijken of optie B zin heeft.

## 11. Besluiten van de eigenaar en wat nog openstaat

Besloten (review 2026-12-06): architectuur akkoord; de Studio wordt gericht uitgebreid, zonder parallelle interface of overbodige tabbladen; de acht primaire KPI's hierboven; vertrouwelijke strategische acties blijven privé en GitHub-issues alleen voor geschikte technische taken; JSON-import blijft de voorkeur voor ChatGPT-reviews.

Nog open:

1. Welk ChatGPT-abonnement heeft de eigenaar? Alleen relevant als optie B overwogen wordt.
2. Wat zijn de "andere inkomsten" en de directe kosten, en waar levert de eigenaar die aan (FIN-03 tot FIN-05), zonder dat ze in de repository komen?
3. Akkoord dat de status per transactie van de netwerken wordt bewaard, zodat AFF-01 en AFF-02 "goedgekeurd" kunnen tonen (opdracht 05)?
4. Simple Analytics: laten staan als controle op PostHog, of een rapportagekoppeling? [AANBEVELING: laten staan]
