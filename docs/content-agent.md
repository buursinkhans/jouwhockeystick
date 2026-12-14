# Content-agent — handboek

Dit handboek geldt voor iedereen die content schrijft voor jouwhockeystick.nl: de content-agent in GitHub (`@claude`), Claude in een sessie en de redactie zelf. Het komt bovenop `CLAUDE.md` en `docs/source-policy.md`; bij twijfel gaan die voor.

Lees ook [`docs/marketing/merkplatform.md`](marketing/merkplatform.md): voor wie we schrijven, de kernzin "Eerlijk, passend advies", de pijlers en de bewijszinnen. Een pagina die daar niet bij past, schrijven we niet.

## 1. Hoe een opdracht binnenkomt

Een opdracht is een GitHub-issue met het label `content-brief` (sjabloon: _Content-brief_). Daarin staan:

- **Onderwerp en hoofdvraag**: de vraag die de lezer stelt, in zijn eigen woorden.
- **Soort**: `kennis` (blijvende uitleg, `/kennis/…`) of `blog` (actueel of verhalend, `/blog/…`).
- **Doelgroep**: bijvoorbeeld ouders van een jeugdspeler, of een volwassen beginner.
- **Publicatiedatum** (optioneel): de dag waarop de pagina live moet. Leeg = direct na de merge.
- **Eventueel**: bronnen, zoekwoorden uit het Search Console-rapport, wat er zeker niet in moet.

De agent werkt de brief uit in één pull request en reageert in het issue met een samenvatting. Feedback komt als `@claude …` in de PR; de agent past de PR daarop aan. **De agent merget nooit zelf.**

## 2. Eerst controleren, dan schrijven

1. **Botst het onderwerp met een bestaande pagina?** Lees de titels en intro's van alle pagina's in `src/content/articles/`, `src/content/blogPosts/`, `src/content/zaal.ts` en de rolverdeling in `docs/decision-log.md` (2026-10-08, SEO-verbeteringen). Beantwoordt een bestaande pagina dezelfde hoofdvraag, schrijf dan geen nieuwe pagina, maar stel in het issue een uitbreiding van die pagina voor.
2. **Welke feiten zijn nodig, en waar komen ze vandaan?** Alleen uit bronnen die `docs/source-policy.md` §2 toestaat. Productgegevens komen altijd uit de catalogus (`src/catalog`), nooit uit eigen tekst.
3. **Kun je de hoofdvraag eerlijk beantwoorden met wat we hebben?** Zo niet: zeg dat in het issue en stop.

## 3. Regels voor de tekst

- **Hoofdvraag beantwoord in de intro, binnen 80 woorden**, in eigen bewoordingen.
- **Eén H1 (de titel), daaronder H2/H3.** Kopjes zijn vragen of duidelijke onderwerpen.
- **Toon: vriendelijk, persoonlijk en concreet.** Op de site schrijf je als de redacteur naast de lezer: rustig, helder en warm, zonder rapporttaal (registers voor site en social: `docs/marketing/merkstem.md`). Spreek de lezer aan met "je". Korte zinnen, af en toe een vraag aan de lezer, gewone hockeytaal (sleeppush, aanname) en geen jargon zonder uitleg. Warm, maar zonder uitroeptekens of superlatieven: enthousiasme laat je zien met een concreet voorbeeld.
- **Geen AI-patronen:** volg `docs/schrijfstijl.md` (hooguit één "niet X, maar Y" per tekst, geen gedachtestreepjes in lopende tekst, geen uitroeptekens, geen labels als "Goed nieuws:" of "Tip:"). Is de skill vermijd-ai-schrijfstijl beschikbaar, draai die dan over de tekst vóór de PR.
  - Wel: "Een stick die nu te lang is, maakt oefenen juist moeilijker, en daar gaat het plezier van af."
  - Niet: "Ons advies is om de huidige hanteerbaarheid zwaarder te laten wegen."
  - Vermijd zakelijke formuleringen als "redactionele inschatting", "doorgaans", "de geraadpleegde passages". Zeg het gewoon: "onze tip", "meestal", "is niet bekend".
- **Genuanceerd, ook als het luchtig is:** "kan mooi passen bij", "een fijn startpunt", "een logische keuze". Nooit "de beste", "gegarandeerd", "bewezen". Geen eigen testresultaten; wij testen niet zelf (zeg dat gewoon, bijvoorbeeld in een korte notitie onderaan).
- **Elke feitelijke claim is onderbouwd, maar de bron staat onderaan, niet in de tekst.** Zet bronnen alleen in `sources`; die verschijnen als lijst onder het artikel.
  - Niet in de tekst: "[Bron: …]"-links, "volgens Intersport …", "in openbare bronnen staat …", "een hockeywinkel noemt …".
  - Verwerk de onderbouwing subtiel. Spelregels stel je gewoon vast ("de kromming mag maximaal 25 mm zijn"); de FIH-regelboeken staan in `sources` (zie `ZAAL_SOURCES` in `src/content/zaal.ts`). Een merk mag je noemen als het over zijn eigen product gaat ("Grays maakt de GX1000 om de basis van hockey mee te leren").
  - Is het onze eigen vertaling naar advies, maak dat dan vriendelijk duidelijk ("onze tip", "wij zouden …"), en noem het in `sources` als redactioneel uitgangspunt.
  - Is iets onzeker, zeg dat eerlijk en kort ("zeker weten doen we het niet") in plaats van de bron te citeren.
- **Geen prijzen, lengtes, carbonpercentages of beschikbaarheid in vaste tekst.** Genereer ze uit de catalogus, zoals `src/content/articles/hockeystick-kinderen-en-beginners.ts` doet (`getFieldProducts`, `getIndoorProducts`, `stickListItem`, `formatEuro`). Zo blijven artikelen kloppen als de catalogus verandert.
- **Schrijf "aerial/scoopen"**, niet alleen "aerial": veel spelers kennen de techniek als scoopen.
- **Schrijf "sleeppush"**, niet "dragflick" (behalve in een letterlijk citaat van een merk of winkel).
- **Geen kortingsclaims** (EU Omnibus) en geen "review" in titels.
- **Onze zeven partnerwinkels zijn bol.com, PassaHockey** (de hockeywinkel van PassaSports)**, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports.** Hun koopknoppen komen uit de catalogus, niet uit de tekst. Een winkel als bron (ook PassaHockey, Plutosport, HockeyCity, Daka, Decathlon of Jumbo Sports) staat op de `nofollow`-lijst in `src/content/linkPolicy.ts`, met de tijdelijke uitzonderingen in `docs/source-policy.md` §8. Voeg geen hosts toe aan de lijst of haal ze eraf zonder besluit van de eigenaar.
- **Interne links:** minimaal één naar de stickwijzer (verplicht, test), en naar de verwante pagina's. Alleen naar pagina's die bestaan (test).
- **Artikelen over hockeyschoenen:** het keuzemodel (`docs/spec/hockeyschoenen-keuzemodel.md`) en de sectie Hockeyschoenen in `CLAUDE.md` zijn leidend. Modellen en eigenschappen komen uit `src/catalog/shoes` (met bron), nooit uit vaste tekst. Gebruik precies de slug uit de brief: `src/content/shoeArticles.ts` linkt de schoenpagina's en de schoenenwijzer dan vanzelf naar het artikel zodra het live staat. Link ook naar `/hockeyschoenen` en `/hockeyschoenen/wijzer`.

## 4. Technisch

- Een artikel is een `Article` (`src/content/types.ts`) in een eigen bestand: `src/content/articles/<slug>.ts` of `src/content/blogPosts/<slug>.ts`.
- Voeg het toe aan de lijst in `src/content/index.ts` (kennis) of `src/content/blog.ts` (blog). De sitemap en de overzichtspagina's volgen vanzelf.
- `author`: `Redactie jouwhockeystick.nl`.
- `publishedAt`: de **publicatiedatum** uit de brief (`YYYY-MM-DD`); staat er geen, dan de datum van vandaag. `updatedAt`: gelijk aan `publishedAt`. Ligt de datum in de toekomst, dan is de pagina tot die dag onzichtbaar op de live site (niet in overzichten, sitemap of `llms.txt`) en alleen in de Netlify-preview te zien, met een melding "Gepland voor …". Op de publicatiedatum bouwt de workflow _Geplande publicatie_ de site 's ochtends opnieuw (`src/content/schedule.ts`). Noem de datum in de PR-titel: `Content: <onderwerp> (#<issue>, live <datum>)`.
- Link alleen naar pagina's die uiterlijk op jouw publicatiedatum live staan (test). Een geplande pagina mag dus naar live pagina's linken, maar een live pagina niet naar een geplande (zet die link pas na de publicatiedatum).
- Vraagt de eigenaar in de PR om een andere datum (`@claude zet de publicatiedatum op …`), pas dan alleen `publishedAt` en `updatedAt` aan.
- Er staan geen externe links in de tekst (geen `[…](https://…)`, geen "[Bron:"); bronnen staan alleen in `sources`, en elk artikel heeft er minstens één (test). Interne links naar eigen pagina's mogen en moeten wel.
- `metaDescription`: uniek, inhoudelijk, maximaal 158 tekens.
- Raakt het artikel een bestaande pagina (bijv. een link of correctie), houd die wijziging klein.
- Voeg een korte regel toe aan `docs/decision-log.md`: wat, waarom dit onderwerp, en wat bewust niet.

## 5. Controle vóór de PR

Zelf draai je geen npm-commando's (beveiligingsreview 2026-11-13, `docs/beveiliging.md`). Lint, typecheck, tests en build draaien in de Kwaliteitscontrole (`ci.yml`) op je PR; is die rood, dan vraagt de eigenaar je om een fix. Controleer daarom zelf de links, de imports en de registratie in `src/content/index.ts` en `src/content/kennisThemes.ts`. Lees de tekst daarna nog één keer als ouder of speler: is de hoofdvraag beantwoord, staat er niets in wat we niet kunnen onderbouwen? En één keer op de harde regels uit `docs/schrijfstijl.md`.

Open de PR zelf met `gh pr create --base main` (titel `Content: <onderwerp> (#<issue>)`, met `Closes #<issue>` in de beschrijving). In de PR-beschrijving staan: de hoofdvraag, welke pagina's je op botsing hebt gecontroleerd, de bronnen, en wat je bewust hebt weggelaten.

## 6. Optimalisatie-instructies

Lees `docs/marketing/optimalisatie.md`. Elke regel begint met een scope-tag `[merk | kanalen | formaten]`. Pas de regels toe waarvan de tag past bij wat je maakt (merk jouwhockeystick of alle merken; kanaal `website`; formaat `artikel`). Het zijn werkwijzen, geen feiten: feiten komen uit de bronnen van `docs/source-policy.md`. Zonder passende regel noem je dat in de PR. Zet in de PR-beschrijving een kopje "Toegepaste instructies" met per regel de hash uit het bestand (na `h:`), wat je concreet deed en waar in de pagina; wat niet van toepassing was, met reden. Zelf geen npm-commando's: de controle op de Learning Gate draait de Social-planner voor posts en video's. Bij tegenstrijdige of ontbrekende kennis meld je dat in het issue. Voeg zelf geen regels toe aan het bestand.
