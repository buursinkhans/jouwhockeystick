# Dagcijfers: waarom de Studio achterloopt, en een eigen klok

Status: onderzoek en voorstel van 2026-12-23. Er is nog geen besluit. De instructie van de geplande taak Dagbericht (`docs/marketing/dagbericht.md`, "Instructie voor de geplande taak") en de rechten van die taak zijn niet gewijzigd.

## Aanleiding

Op 2026-12-23 om ongeveer 19:30 Nederlandse tijd toonde het tabblad Vandaag "Vandaag tot 11:14", sitecijfers van di 22 dec en Google t/m zo 20 dec. De eigenaar verwachtte actuelere cijfers.

## Bevinding

1. **De workflow *Dagcijfers* start structureel uren te laat.** Gepland is 03:17 en 13:17 UTC. Gemeten op de runs van 2026-12-04 tot en met 2026-12-23: de ochtendrun start rond 06:00 tot 11:00 UTC, de middagrun rond 17:00 tot 23:00 UTC. Vandaag 10:13 UTC (6,9 uur te laat), gisteren 10:21 en 19:54 UTC. De vertraging is de laatste week groter dan begin december. Andere geplande workflows hebben hetzelfde (*Geplande publicatie* van 04:03 UTC startte op 2026-12-23 om 11:21 UTC). Dit is de wachtrij van GitHub Actions voor `schedule`, niet iets in onze workflow.
2. **De geplande taak Dagbericht is wel op tijd** (2026-12-23: 16:03:27 UTC) en kopieert wat er dan staat.
3. **Gevolg.** De kopie van 16:03 UTC (17:03 NL) pakt het ochtendbestand van 10:13 UTC (11:13 NL). De middagrun, die de update "vandaag tot nu" moest leveren, komt tussen 18:00 en 22:00 UTC binnen en wordt pas de volgende ochtend gekopieerd. Het avondbestand heeft als `dag` de dag voor de run, dus de kopie van 07:03 NL laat sitecijfers zien die twee dagen oud zijn. In de praktijk is er één verse update per dag, rond 17:03.
4. **Google.** `GSC_LAG_DAYS = 3` (`scripts/daily-metrics.ts`) is bewust. Search Console loopt zelf ongeveer 2 tot 3 dagen achter. Of de derde dag nodig is als marge is niet gemeten. Dit is de enige vertraging die normaal is.

De aanname van 2026-12-07 ("vroeg genoeg om een late GitHub-start op te vangen") ging uit van enkele uren vertraging.

## Voorstel A: één klok

Laat de taak Dagbericht eerst zelf de workflow starten en pas daarna kopiëren, in plaats van op een cron te wachten die niet op tijd is:

1. `gh workflow run dagcijfers.yml --ref main` (de taak start al op deze manier andere workflows, zoals de Publiceerder).
2. Wachten tot de run klaar is (de run duurt ongeveer 1,5 minuut; time-out bijvoorbeeld 8 minuten), via `gh api repos/buursinkhans/jouwhockeystick/actions/workflows/dagcijfers.yml/runs?event=workflow_dispatch&per_page=1`.
3. Daarna de bestanden ophalen en publiceren zoals nu.
4. Mislukt starten of wachten: doorgaan met het bestand dat er staat en de statusregel `OK` vervangen door `GESTOPT` met de reden (alleen in de ochtendrun een pushmelding, zoals nu).

De cron van Dagcijfers blijft staan als vangnet. De workflow gebruikt al een `concurrency`-groep, dus een late cron-run en een start door de taak botsen niet. Let op: de netwerken (`AFFILIATE_REGISTER`) worden nu één keer per dag gevraagd, in de cron van 03:17 UTC of bij `workflow_dispatch`. Start de taak de workflow twee keer per dag met de hand, dan vraagt hij de netwerken twee keer.

Nodig voor A (besluit van de eigenaar): de taakinstructie aanpassen, de taak laten klonen met `add_repo` en `push`-toegang (workflows starten), en `AFFILIATE_REGISTER` laten volgen op een invoer (bijvoorbeeld `register`) op `workflow_dispatch`.

## Gebouwd: B, zichtbaar als het toch oud is

Het tabblad Vandaag (`social/studio/index.html`) zegt bij "Vandaag tot HH:MM" hoeveel uur geleden dat was zodra het meer dan 4 uur is. De bestaande waarschuwingen (bestand ouder dan 20 uur, kopie ouder dan 16 uur, document ouder dan 26 uur) vingen dit niet op, omdat het bestand zelf wel vers genoeg was.

## Niet gedaan

- Geen wijziging aan `dagcijfers.yml`, de cron-tijden of de taakinstructie.
- `GSC_LAG_DAYS` blijft 3.
