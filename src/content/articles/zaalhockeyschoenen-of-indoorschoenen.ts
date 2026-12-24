import { getCuratedShoes } from '@/catalog/shoes';
import { nonMarkingStatus } from '@/catalog/shoes/certainty';
import type { Article } from '../types';

// Counts come from the shoe catalog, so the text stays true when models change.
const indoor = getCuratedShoes().filter((s) => s.category.value === 'zaal');
const statuses = indoor.map((s) => nonMarkingStatus(s));
const confirmed = statuses.filter((s) => s === 'bevestigd').length;
const estimated = statuses.filter((s) => s === 'inschatting').length;
const unknown = statuses.filter((s) => s === 'onbekend').length;

export const zaalhockeyschoenenOfIndoorschoenen: Article = {
  slug: 'zaalhockeyschoenen-of-indoorschoenen',
  title: 'Zaalhockeyschoenen of gewone indoorschoenen?',
  intro:
    'Een zaalschoen hoeft niet "van hockey" te zijn. Waar het om gaat: een zool voor de zaal die geen strepen op de vloer achterlaat (non-marking), en een pasvorm die bij jouw voet past. Een gewone indoorschoen kan dus werken, maar alleen als je dat van de zool zeker weet. Onze tip: vraag het na bij de winkel en bij de zaal waar je speelt, want dat kan per zaal verschillen.',
  sections: [
    {
      heading: 'Moet het echt een zaalhockeyschoen zijn?',
      level: 2,
      body: [
        'Niet per se. Wat de zaal van een schoen vraagt, is een indoorzool en een zool die geen sporen nalaat. Of er "hockey" op de doos staat, zegt daar op zichzelf weinig over.',
        'Een veldschoen is daarentegen geen zaalschoen. Die is gemaakt voor kunstgras, met een zool voor die ondergrond. In de zaal is dat niet wat je wilt, ook niet als de schoen verder prima zit.',
        'Zoek je ook een stick voor de zaal? Daar lees je meer over in [kun je met een veldstick zaalhockeyen?](/kennis/veldstick-zaalhockey). Dit artikel gaat alleen over je schoenen.',
      ],
    },
    {
      heading: 'Wat betekent non-marking?',
      level: 2,
      body: [
        'Een non-marking zool laat geen zwarte of gekleurde strepen achter op de vloer van de zaal. Veel zalen vragen daarom om schoenen met zo’n zool. Of jouw zaal dat doet, kan per zaal verschillen. Wij stellen daar zelf geen regels voor op.',
        'Een zaalschoen zonder deze eigenschap kan dus een probleem zijn bij de beheerder, ook als hij verder goed bij je past.',
      ],
    },
    {
      heading: 'Hoe controleer je of een zool non-marking is?',
      level: 2,
      body: [
        'Het zekerst is om het na te vragen. Let daarbij op twee dingen:',
        {
          type: 'list',
          ordered: true,
          items: [
            'Vraag de winkel of het merk bevestigt dat deze schoen een non-marking zool heeft. Staat het bij het model in de omschrijving, dan is dat een goed teken.',
            'Vraag de zaal, de club of de beheerder wat ze verwachten. Sommige zalen zijn strenger dan andere.',
          ],
        },
        'Aan de kleur van de zool alleen kun je het niet zeker weten. Staat er niets over in de productinformatie, dan weet je het pas als iemand het bevestigt.',
      ],
    },
    {
      heading: 'Wat betekent "niet bevestigd dat de zool non-marking is"?',
      level: 2,
      body: [
        'Bij sommige zaalschoenen op onze site staat deze melding. Dan heeft het merk of de winkel niet gezegd dat de zool non-marking is, en kunnen wij het dus niet als feit tonen.',
        'Is de zool op de productfoto niet zwart, dan gaan we ervan uit dat hij non-marking is. Dat is onze eigen inschatting op basis van een foto, en dus geen bevestiging. Daarom staat erbij dat je het moet nagaan bij de winkel. Is er niet eens een foto om op te schatten, dan staat het model op "onbekend" en gaan we nergens van uit.',
        'Een inschatting of "onbekend" zegt dus niets over de kwaliteit van de schoen. Het zegt alleen dat jij het eerst even moet laten bevestigen voordat je ermee de zaal in gaat.',
      ],
    },
    {
      heading: 'En als je een gewone indoorschoen wilt gebruiken?',
      level: 2,
      body: [
        'Dat kan, bijvoorbeeld een zaalschoen voor een andere zaalsport. Kijk dan naar dezelfde dingen als bij een hockeyschoen: is het een schoen voor binnen, is de zool non-marking en past hij goed? Zonder hockeyvermelding nemen wij zo’n schoen alleen op als we hem aan de hand van het productnummer (EAN) zeker kunnen herkennen.',
        'Let ook op de pasvorm. In de zaal draai en stop je anders dan op het veld, en een indoorschoen voor een andere sport is voor andere bewegingen gemaakt. Wij zeggen niet dat het ene beter of veiliger is. We zeggen wel: laat de zool en de pasvorm de keuze bepalen, niet de naam op de doos.',
        'Heb je pijn of een blessure en twijfel je daarom over je schoenen? Daar kunnen wij geen advies over geven. Laat dat individueel beoordelen, bijvoorbeeld door een arts of podotherapeut.',
      ],
    },
    {
      heading: 'Wat staat er in onze catalogus?',
      level: 2,
      body: [
        `Van de ${indoor.length} zaalmodellen die we met de hand hebben nagelopen, bevestigt het merk of de winkel bij ${confirmed} dat de zool non-marking is. Bij ${estimated} is het onze inschatting op basis van de foto, en bij ${unknown} is het onbekend.`,
        'Per model zie je wat er bevestigd is, wie dat zegt en wanneer we het controleerden. Alle modellen vind je op [hockeyschoenen](/hockeyschoenen).',
        {
          type: 'productLinks',
          text: 'Wil je meteen kijken? Zo zie je alleen de zaalmodellen, met per model de status van de zool.',
          links: [{ label: 'Zaalhockeyschoenen vergelijken', to: { category: 'schoenen', filters: { type: 'zaal' } } }],
        },
      ],
    },
    {
      heading: 'Zo gebruik je dit',
      level: 2,
      body: [
        {
          type: 'list',
          ordered: true,
          items: [
            'Vraag de zaal of de club of ze iets eisen van de zool.',
            'Kies een schoen voor binnen en laat bevestigen dat de zool non-marking is.',
            'Controleer daarna de pasvorm, met de sokken die je echt draagt.',
          ],
        },
        'Lees ook [welke hockeyschoenen je nodig hebt](/kennis/welke-hockeyschoenen-heb-je-nodig), of doe de [schoenwijzer](/hockeyschoenen/wijzer): een paar vragen en je krijgt maximaal drie modellen, met de reden erbij. Past er geen enkel model, dan zeggen we dat eerlijk.',
        'Zoek je ook een stick? De [stickwijzer](/stickwijzer) werkt op dezelfde manier. Na het zaalseizoen loop je al je spullen langs met de [van zaal naar veld: checklist voor je hockeyspullen](/kennis/van-zaal-naar-veld).',
      ],
    },
    {
      heading: 'Over deze tekst',
      level: 2,
      body: [
        {
          type: 'note',
          text: 'Dit is onze eigen vertaling van productinformatie naar advies, geen medisch advies en geen garantie op een goede pasvorm. Wij testen de schoenen niet zelf, en zalen kunnen eigen regels hebben.',
        },
      ],
    },
  ],
  author: 'Redactie jouwhockeystick.nl',
  publishedAt: '2026-11-05',
  updatedAt: '2026-12-24',
  sources: [
    {
      label: 'Redactioneel uitgangspunt jouwhockeystick.nl: keuzemodel hockeyschoenen (voor de zaal zijn een indoorzool en een non-marking zool voorwaarden)',
    },
    {
      label: 'Modelgegevens en bronnen per schoen: de modelpagina’s onder /hockeyschoenen, met bron en controledatum per eigenschap',
    },
  ],
  metaDescription:
    'Zaalhockeyschoenen of gewone indoorschoenen? Waar het om gaat is een non-marking zool en een goede pasvorm. Zo controleer je dat en lees je onze melding.',
};
