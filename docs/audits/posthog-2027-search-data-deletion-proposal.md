# Uitvoeringsvoorstel: de 72 events met zoektekst in PostHog

**Datum:** 2026-12-06 · **Status:** voorstel, **niets verwijderd of gewijzigd**, geen zoektekst gelezen. Hoort bij `posthog-2027-phase02-results.md`, onderdeel 9.

## 1. Wat het gaat om

- **72 events** van 5 (dag-)bezoekers in PostHog-project 296246, van 2026-11-04 tot en met 2026-12-03, allemaal op de live site. De zoektekst staat in het paginaadres (`$current_url`, bij enkele ook `$referrer`).
- **Afbakening zonder de tekst te lezen:** events waarvan een eigenschap het deel `/zoeken?` bevat, tussen 2026-11-04 en 2026-12-04. Controleer dit aantal vlak vóór de uitvoering opnieuw: het moet na de deploy van de fix niet meer groeien.
- **Per soort:** 19 `$web_vitals`, 16 `search_results`, 16 `$pageview`, 14 `$autocapture`, 4 `offer_compare_click`, en 1 elk van `$pageleave`, `$dead_click` en `retailer_click`.

## 2. Wat PostHog officieel ondersteunt

Bron: de documentatie "Controlling data storage" (gelezen 2026-12-06) en de lijst van API-eindpunten van PostHog.

| Mogelijkheid | Ondersteund? | Past bij 72 events? |
|---|---|---|
| **Events gericht anonimiseren of aanpassen** | Niet beschreven. Opgeslagen events veranderen niet; bewerken vooraf (transformaties) werkt alleen op nieuwe events | Nee |
| **Gericht verwijderen op criteria** (eigenschap, periode, eventnaam) | Ja, via **support**: "contact support" met project-ID, criteria (eventnaam, eigenschapfilter, periode of SQL-query) en het verwachte aantal. Support voert het uit, of zet gerichte event-verwijdering aan voor de organisatie | **Ja**, dit is het bedoelde pad |
| **Self-service Data Deletion Requests API** (`/api/projects/:project_id/data_deletion_requests/`, met een voorvertoning) | Het bestaat (lijst, aanmaken, detail, voorvertoning; leesrecht `data_deletion:read`). De pagina met velden, filters en plan-voorwaarden was niet te lezen voor mijn hulpmiddel | **Mogelijk.** Eerst controleren in de browser of de velden een eigenschapfilter toestaan en of het in dit plan (organisatie) beschikbaar is |
| **Persoon verwijderen met `delete_events`** | Ja, maar die events hebben geen persoon (we maken geen profielen). Het omweg-pad maakt eerst een profiel aan met een `$set`-event en verwijdert dan **alle** events van dat id | **Nee, afgeraden:** maakt profielen aan, tegen het uitgangspunt `identified_only`, en haalt ook de andere events van die ids weg |
| **Bewaartermijn verkorten** | Ja, maar per kalendermaand en voor alle events | Nee: te grof |

Eigenschappen van verwijderen in PostHog Cloud:

- **Asynchroon.** Event-verwijderingen draaien op rustige momenten (weekenden); de afsluittijd per batch ligt twee dagen vóór de run. Reken op dagen tot ruim een week.
- **Onomkeerbaar.**
- **Back-ups:** event-data blijft ongeveer twee weken in back-ups; die vallen buiten verwijderverzoeken.
- **Bekende kanttekening:** er is een openstaande melding bij PostHog dat een voltooide persoonsverwijdering een event kon laten staan. Controleer daarom na afloop zelf (zie 4).

## 3. Voorstel

**Stap 0 (nu, door de eigenaar):** besluit: laten staan, of verwijderen via support. Mijn advies: **verwijderen via support** (optie 2). De tekst kan alles bevatten, ook namen of adressen; de omvang is klein en het verlies voor de rapportage is verwaarloosbaar.

**Stap 1: voorbereiden (door mij, niets uitvoeren):**

1. Na de deploy van de fix: het aantal opnieuw tellen met de afbakening hierboven en controleren dat er na de livegang (plus één dag, voor open tabbladen met oude code) niets bij is gekomen.
2. Per dag en eventsoort de aantallen vastleggen die verdwijnen (alleen aantallen, geen inhoud), zodat de rapportcijfers van die dagen later te corrigeren zijn.

**Stap 2: het verzoek (door de eigenaar, uit het PostHog-account):**

- Aan PostHog support, project 296246: "Verwijder events waarvan een eigenschap `/zoeken?` bevat, tussen 2026-11-04 en 2026-12-04, naar verwachting 72 events. Het gaat om vrije zoektekst in paginaadressen die per ongeluk is meegestuurd (opgelost op <datum>). Graag voorvertoning van het aantal vóór de verwijdering."
- Alternatief als de self-service API voor dit plan beschikbaar is: eerst een voorvertoning, daarna het verzoek, met een tijdelijke sleutel met alleen `data_deletion:write` die daarna wordt ingetrokken. De bestaande rapportsleutel blijft alleen-lezen.

**Stap 3: controle na afloop (door mij, alleen aantallen):**

- Het aantal events met `/zoeken?` in de periode is 0.
- Het totaal van de andere events is niet gedaald met meer dan de 72 (geen bijschade).
- De KPI-winkelklikken van die dagen zijn met hoogstens 1 gedaald (45 wordt 44).

## 4. Gevolgen voor rapportages

- 1 winkelklik minder in de reeks (op 2026-11-26); de KPI-bezoeken met een klik verandert niet als dat bezoek er nog een had (niet gecontroleerd).
- Een handvol paginaweergaven en Web Vitals minder van 5 bezoekers; 16 `search_results`-events verdwijnen, dus het aantal zoekopdrachten in die periode is niet meer na te rekenen (alleen via de vastgelegde aantallen uit stap 1).
- 4 `offer_compare_click` van 2026-11-05 verdwijnen.

## 5. Wat de eigenaar beslist

1. Verwijderen via support (advies), via de self-service API na controle, of laten staan.
2. Wie het verzoek indient (de eigenaar, uit het account).
3. Of de aantallen uit stap 1 in het archief mogen blijven (alleen tellingen, geen tekst).
