# Uploadteksten — Welke lengte hockeystick? (pilot)

Bronpagina: `/kennis/hockeystick-lengte-tabel`. Alle maten in de video komen uit `LENGTH_GUIDE` (`src/advice-engine/sizeAdvice.ts`). Verandert die tabel, render de video dan opnieuw en vervang hem.

Bestanden (uit de run *Video renderen*, download *video-renders*):

| Bestand | Waar |
|---|---|
| `hockeystick-lengte-uitleg.mp4` (16:9, ±46 s, met muziek) | YouTube (gewone video) |
| `hockeystick-lengte-thumbnail.png` (1280 × 720) | YouTube-thumbnail van de gewone video |
| `hockeystick-lengte-short.mp4` (9:16, ±24 s, met muziek) | YouTube Shorts, en Reels/TikTok als je onze eigen muziek houdt |
| `hockeystick-lengte-short-zonder-muziek.mp4` (9:16, alleen geluidseffecten) | Reels/TikTok als je in de app zelf muziek kiest |

---

## YouTube — gewone video

**Titel**
Welke lengte hockeystick past bij je kind? De lengtetabel in 1 minuut

**Beschrijving**
```
Welke lengte hockeystick heeft je kind nodig? Meet de lengte zonder schoenen en zoek de maat in de tabel. Twijfel je? Kies dan de kortere maat: koop een kinderstick niet op de groei.

Jouw maat én sticks die in die maat te krijgen zijn: doe de gratis stickwijzer → https://jouwhockeystick.nl/youtube

De hele lengtetabel met uitleg → https://jouwhockeystick.nl/kennis/hockeystick-lengte-tabel?utm_source=youtube&utm_medium=video&utm_campaign=lengte-tabel

0:00 Meten en drie voorbeelden
0:20 De hele tabel
0:30 Twijfel, volwassenen en de stickwijzer

De tabel is onze eigen richtlijn, geen officiële norm; maattabellen van merken verschillen. Wij testen sticks niet zelf.
Bronnen: FIH Rules of Hockey (maximale sticklengte), maattabel van Grays (ter vergelijking), redactionele richtlijn van jouwhockeystick.nl.

Op jouwhockeystick.nl staan partnerlinks naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Koop je via zo'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies.

#hockey #hockeystick #jeugdhockey
```

**Tags:** hockeystick lengte, hockeystick kind, welke hockeystick, hockeystick maat, lengtetabel hockeystick, jeugdhockey, hockey ouders

---

## YouTube Shorts

**Titel**
Welke lengte hockeystick past bij je kind? #hockey #shorts

**Beschrijving**
```
Meet zonder schoenen, zoek de maat, en twijfel je: kies de kortere. Jouw maat én passende sticks in de gratis stickwijzer: jouwhockeystick.nl/youtube

Op de site staan partnerlinks naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Koop je via zo'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies.
```

Koppel bij *Gerelateerde video* de gewone video, zodat kijkers doorklikken naar de hele tabel.

---

## Instagram/Facebook Reel en TikTok

Gebruik dezelfde Short. Onderschrift volgens `docs/instagram.md` §4 en §9:

```
Welke lengte hockeystick past bij je kind? 📏
Meet de lengte zonder schoenen en zoek de maat. Twijfel je tussen twee maten? Kies de kortere: een stick op de groei maakt aannemen en dribbelen lastiger.
Je maat én sticks die passen vind je in de stickwijzer. Link in bio.

Op de site staan partnerlinks naar bol.com, PassaHockey, Plutosport, HockeyCity, Daka, Decathlon en Jumbo Sports. Koop je via zo'n link, dan krijgen wij een kleine vergoeding. Die speelt geen rol in ons advies.
#hockey #hockeystick #jeugdhockey #hockeyouders #hockeyseizoen #partnerlink
```

---

## Instellingen bij het uploaden (YouTube Studio)

- **Publiek → "Nee, het is niet gemaakt voor kinderen".** De video is voor ouders. "Gemaakt voor kinderen" zet reacties en meldingen uit en beperkt het bereik.
- **Betaalde promotie:** uit. De video bevat geen betaalde samenwerking; de partnerlink-vermelding staat in de beschrijving.
- **Gewijzigde of synthetische content:** "Nee" (animatie die we zelf hebben getekend, geen realistische AI-beelden).
- **Taal:** Nederlands. Ondertiteling is niet nodig: alle tekst staat in beeld.
- **Muziek:** zit er al in (ons eigen nummer, geen licentie nodig). YouTube kan bij het uploaden een melding over "copyright" geven bij automatische controles; dat is bij eigen muziek niet te verwachten. Krijg je toch een claim, betwist hem dan met: "Muziek zelf gemaakt voor jouwhockeystick.nl".
- **Andere muziek op Instagram/TikTok:** upload `hockeystick-lengte-short-zonder-muziek.mp4` → in de app **Audio/Muziek toevoegen** → kies een nummer. Zakelijke Instagram-accounts zien alleen rechtenvrije muziek; kies op TikTok liefst uit de *Commercial Music Library*. Zet het muziekvolume op ongeveer 50% zodat de geluidseffecten hoorbaar blijven.
- **Andere muziek op YouTube:** upload de video → YouTube Studio → **Editor** → **Audio** → kies een nummer uit de Audiobibliotheek. Dit vervangt of mengt met het bestaande geluid.
