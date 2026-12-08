# Stickpagina (PDP): herontwerp voor meer kliks, vertrouwen en sessiediepte

**Status:** voorstel van 2026-11-22, niets gebouwd. Wacht op de besluitpunten in §9.
**Uitgangspunt:** de pagina is al in fasen herontworpen (redesign fase 2, 4, 8 en UX-fase 2 en 4). Dit is geen herbouw maar een volgende stap op `ProductDetail.tsx`, `WhereToBuy.tsx` en `OfferRows.tsx`. De spelregels uit `CLAUDE.md` (Commerce) en `docs/spec/prijsvergelijking.md` blijven gelden; waar een gevraagd element daar tegenin gaat, staat dat bij het element.

## 1. Wat er al staat, en wat echt ontbreekt

| Gevraagd | Nu | Gat |
|---|---|---|
| Winkelprijsvergelijker | `WhereToBuy`, gesorteerd op totaalprijs, maatknoppen, badge "Laagste prijs" | Maatkeuze zit opgesloten in `OfferRows`; de rest van de pagina ziet hem niet |
| Voorraadindicatie | `stockLine` per winkel, `sizeStock` alleen in het advies | Op de stickpagina geen samenvatting per maat boven de rijen |
| Sticky koopblok | Alleen desktop (`lg:sticky`); mobiel staat het blok in de flow | Mobiel verdwijnt de prijs zodra je naar de specs scrolt |
| Vergelijken | Eén tekstlink onderaan de pagina; `CompareToggle` bestaat alleen op kaarten | Vergelijken is het diepste punt van de pagina, terwijl het de sessiediepte moet opleveren |
| Vergelijkbare sticks | `SimilarSticks`, 2 tot 3 stuks, kleine foto, link "Vergelijk naast elkaar" | Staat onderaan; geen prijs per stick |
| Trust | `sourceMixText`, `ProductFitAndSources`, voetregel in `OfferFoot` | Verspreid; de eerste schermen zeggen niet waarom je ons mag geloven |
| Bespaar-bedrag | Niet aanwezig, en bewust niet (Omnibus) | Zie §5 |
| Veel vergeleken met | Niet aanwezig | Er is geen gegevensbron op de server; zie §7 |

Conclusie: de grootste winst zit niet in nieuwe blokken maar in drie dingen: de maatkeuze delen met de hele pagina, een sticky balk op mobiel, en vergelijken hoger op de pagina zetten.

## 2. Volgorde van de secties

Eén DOM-volgorde voor alle schermen (semantisch, server-gerenderd); desktop zet het koopblok er in een tweede kolom naast, zoals nu.

1. Broodkruimels
2. **Header:** foto, merk, H1, één zin samenvatting, en direct daaronder de **kernfeiten-strook** (niveau, bow, carbon, lengtes) plus de knop "Vergelijk" (nieuw)
3. **Koopblok:** "vanaf €X incl. verzending", maatkeuze, voorraadregel, de winkelrijen, prijsverschil (indien besloten), voetregel met uitleg
4. **Past hij bij jou?** Sterke punten en aandachtspunten, met de link naar de stickwijzer (alleen veld)
5. **Vergelijk met** (nieuw, vervangt de tekstlink onderaan): 2 kaarten met prijs en een directe vergelijklink
6. Specificaties met bron per regel
7. Familietabel (alleen als de stick een familie heeft)
8. Vergelijkbare sticks (zonder dubbeling met 5: zie §6)
9. **Waarom je ons kunt vertrouwen** (bronnen, methode, wat we niet weten)
10. "Stel een vraag" (`/interesse`)

Waarom zo: de koper heeft drie vragen in vaste volgorde: wat is dit, wat kost het en waar, en is er iets beters of goedkopers. Pagina's als Pricewatch beantwoorden de tweede vraag binnen één scherm en de derde direct erna. Vergelijken staat nu na het lange specs-blok; wie dan nog leest, is al uitgehaakt.

## 3. Wireframes

Mobiel (375 px):

```
┌───────────────────────────────┐
│ Home › Veldsticks › Naam      │
│ [foto 160]  MERK              │
│             Naam stick (H1)   │
│ Samenvatting in één zin       │
│ ┌ kernfeiten ───────────────┐ │
│ │ Gevorderd · Low bow · 70% │ │
│ │ carbon · 36,5" 37,5"      │ │
│ └───────────────────────────┘ │
│ [☐ Vergelijk deze stick]      │
├───────────────────────────────┤
│ vanaf €89,95 incl. verzending │
│ bij 3 partnerwinkels          │
│ Maat  (36,5") (37,5") (38,5") │
│ ✓ 37,5" op voorraad bij 2 van │
│   3 winkels volgens feeds,    │
│   gelezen op 20 nov           │
│ ┌ Laagste prijs ────────────┐ │
│ │ Bekijk prijs bij X  €89,95│ │
│ └───────────────────────────┘ │
│ ┌ Bekijk prijs bij Y  €93,90┐ │
│ ┌ Bekijk prijs bij Z  €99,00┐ │
│ Gesorteerd op prijs incl.     │
│ verzending · partnerlink      │
├───────────────────────────────┤
│ Sterke punten / aandachtspunt │
│ Vergelijk met  [kaart][kaart] │
│ Specificaties                 │
│ …                             │
├───────────────────────────────┤
│ ▲ sticky (alleen als het      │
│   koopblok uit beeld is)      │
│ vanaf €89,95 · 37,5" [Prijzen │
│                       bekijken]
└───────────────────────────────┘
```

Desktop (≥ 1024 px): zelfde volgorde, linkerkolom 1fr en rechterkolom 22 rem met het koopblok sticky (`lg:sticky lg:top-24`), zoals nu. Geen sticky balk op desktop: het koopblok blijft zelf in beeld.

## 4. Componentstructuur

Server components blijven de standaard (`CLAUDE.md`). Alleen wat state deelt wordt client: de maatkeuze en de sticky balk.

```
ProductDetail (server, bestaand)
├─ PdpHeader (server)            foto, merk, H1, samenvatting
│   ├─ KeyFacts (server)         uit catalogusdata, geen hardcoded claims
│   └─ CompareToggle (client, bestaand) + trackEvent compare_select
├─ PdpBuyProvider (client)       context: { size, setSize, now, offers }
│   ├─ BuyBox (client)           prijs, SizeSelector, StockSummary, PriceSpread
│   │   └─ WhereToBuy / OfferRows  leest size uit de context (nu: eigen useState)
│   └─ StickyBuyBar (client)     alleen < lg, IntersectionObserver op BuyBox
├─ ProductProsAndCons, ProductSpecTable, ...   (server, bestaand)
├─ CompareWith (server)          nieuw, zie §7
├─ SimilarSticks (server)        aangepast, zie §6
└─ TrustPanel (server)           nieuw, bundelt bestaande bronnen, zie §8
```

`PdpBuyProvider` neemt server-gerenderde children aan, dus de specs en de rest blijven in de eerste HTML (GEO/SEO). Prijzen staan al server-side in `OfferRows` (eerste render gebruikt `nowIso`); dat verandert niet.

### 4.1 Gedeelde maatkeuze

`OfferRows` houdt nu `size` zelf bij en leest `?maat=`. Dat gaat naar de context, zodat balk, voorraadregel en rijen dezelfde maat tonen. Schets (niet gecompileerd):

```tsx
'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { freshnessNow, type Offer } from '@/catalog/offers/sort';

type Buy = { size: number | null; setSize: (s: number | null) => void; now: Date; offers: readonly Offer[]; sizes: readonly number[] };
const BuyContext = createContext<Buy | null>(null);
export const useBuy = () => {
  const ctx = useContext(BuyContext);
  if (!ctx) throw new Error('useBuy outside PdpBuyProvider');
  return ctx;
};

export function PdpBuyProvider({ offers, sizes, nowIso, children }: { offers: readonly Offer[]; sizes: readonly number[]; nowIso: string; children: ReactNode }) {
  const [size, setSize] = useState<number | null>(null);
  const [now, setNow] = useState(() => new Date(nowIso));
  useEffect(() => {
    setNow(freshnessNow(nowIso, Date.now())); // zelfde regel als nu in OfferRows
    const asked = Number(new URLSearchParams(location.search).get('maat')?.replace(',', '.'));
    const match = sizes.find((s) => Math.abs(s - asked) < 0.01);
    if (match !== undefined) setSize(match);
  }, [nowIso, sizes]);
  return <BuyContext value={{ size, setSize, now, offers, sizes }}>{children}</BuyContext>;
}
```

### 4.2 Voorraadindicatie

Gebruik de bestaande `sizeStock` en `sizeStockLine`; breng ze naar de stickpagina, boven de rijen, en laat ze meebewegen met de maatknop.

```tsx
export function StockSummary() {
  const { size, offers, now } = useBuy();
  if (size === null) return null; // zonder maat is er niets te zeggen
  const line = sizeStockLine(sizeStock(offers, { size, now }), size);
  if (!line) return null;
  return (
    <p role="status" className="mt-2 flex items-start gap-1.5 text-sm text-inkt/80">
      {line.tone === 'yes' && <CheckIcon size={16} className="mt-0.5 shrink-0 text-veld" />}
      {line.tone === 'none' && <AlertIcon size={16} className="mt-0.5 shrink-0 text-inkt/60" />}
      <span>{line.text}</span>
    </p>
  );
}
```

Onderbouwing: de ouder die een maat zoekt wil weten of die er is, niet of de stick er in het algemeen is. Spelregels blijven: alleen feeds van maximaal 14 dagen, bron en datum erbij, nooit een leverbelofte.
**Bewust niet:** "nog maar 2 op voorraad", tellers of "druk bekeken". De feeds geven geen aantallen, en kunstmatige schaarste is misleidend. Dit staat haaks op de merkwaarde "eerlijk".

### 4.3 Sticky koopblok mobiel

De balk verschijnt pas als het koopblok uit beeld is (anders dubbelt hij op), en verdwijnt weer als het terugkomt.

```tsx
'use client';
export function StickyBuyBar({ targetId = 'koopblok' }: { targetId?: string }) {
  const { size, offers, now } = useBuy();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e && !e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);
  const price = lowestTotal(offers, { size, now });
  if (!visible || price === null) return null;
  return (
    <div className="fixed inset-x-0 bottom-[var(--compare-bar-h,0px)] z-30 border-t border-rand bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-header backdrop-blur-md lg:hidden print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <p className="min-w-0 text-sm">
          <span className="block text-lg font-bold">vanaf {euro(price)}</span>
          <span className="block truncate text-xs text-inkt/70">incl. verzending{size !== null && ` · ${inch(size)}`}</span>
        </p>
        <a href={`#${targetId}`} onClick={() => trackEvent({ name: 'pdp_block_click', block: 'sticky_bar' })} className={`${buttonBaseClasses} ${buttonVariantClasses.primary}`}>
          Bekijk prijzen
        </a>
      </div>
    </div>
  );
}
```

Onderbouwing: de knop scrolt naar het koopblok en verwijst dus niet rechtstreeks naar één winkel. Zo blijft alle nadruk bij de eerlijke rijen (alle rijen gelijk, besluit 2026-11-08) en kiest de balk geen winkel. Een directe link naar de goedkoopste winkel is te testen (de kaarten doen dat al in `OfferCardSummary`), maar is een besluit van de eigenaar (§9). Let op: `CompareBar` zit ook onderin (z-40). Hij zet `--compare-bar-h` op `<body>` zodat de balken stapelen, en `main` krijgt `pb-20` zodat de footer niet wordt afgedekt.

### 4.4 Winkelprijsvergelijker

De rijen blijven zoals ze zijn (sorteren op totaalprijs, gelijke rijen, dikkere rand en badge alleen volgens `isStrictlyLowest`). Wijzigingen:
- `id="koopblok"` op de buitenste wrapper (doel van de balk).
- `OfferRows` leest `size` uit `useBuy()` in plaats van uit eigen state; de maatknoppen verhuizen naar `SizeSelector` boven `StockSummary`.
- Op mobiel standaard alle winkels tonen (vijf rijen zijn korter dan één scherm); de "Toon nog N winkels" blijft alleen in het advies.

### 4.5 CTA-optimalisatie

| Plek | Nu | Voorstel |
|---|---|---|
| Rij | "Bekijk prijs bij [winkel]" | Blijft (besluit eigenaar 2026-11-08) |
| Balk | n.v.t. | "Bekijk prijzen" |
| Geen prijs | "Bekijk prijs" | "Bekijk de actuele prijs bij [winkel]" (staat in de spec) |
| Geen winkel | melding | Melding plus "Vergelijk met een stick die wel te koop is" (kaarten uit `CompareWith`) |
| Rij | min-h-14 | Behouden; 44 px doel is gehaald |

Geen urgentie-teksten, geen kleur- of grootteverschil tussen winkels op commissie, geen verborgen vervolgstap. Meten: `retailer_click` heeft al `position`, `offerCount` en `priceShown`; voeg de plek `productpagina-balk` toe aan `RetailerPlacement` voor kliks vanuit de balk, mocht de balk later direct doorlinken.

## 5. Bespaar-bedrag: niet als besparing, wel als prijsverschil

Een "bespaar €X" vraagt een referentieprijs, en die hebben we niet verifieerbaar (CLAUDE.md: geen kortingsclaims, EU-Omnibus; de "van"-prijs uit de feed is nooit een besparing, decision log 2026-10-26). Het woord "bespaar" en elke vergelijking met een richtprijs of doorgestreepte prijs vallen dus af.

Wat wel kan, en klopt: het verschil tussen twee actuele winkelprijzen.

> Tussen deze winkels zit €9,05 verschil, incl. verzending, gelezen op 20 november.

Voorwaarden: minstens twee winkels met actuele prijs, op voorraad, in de gekozen maat, en bekende verzendkosten bij alle; één regel onder de rijen, geen badge, geen kleur. Geen "bespaar", geen "goedkoopst". Dit is nieuw gedrag en een besluit voor de eigenaar (§9). Ik raad aan er een A/B-test van te maken en te letten op `retailer_click` per bezoeker én op klachten over prijzen.

```tsx
export function PriceSpread() {
  const { size, offers, now } = useBuy();
  const spread = priceSpread(offers, { size, now }); // nieuw in sort.ts; null als niet aan de voorwaarden voldaan
  if (!spread) return null;
  return <p className="mt-2 text-sm text-inkt/80">Tussen deze winkels zit {euro(spread.eur)} verschil, incl. verzending, {readLine([spread.readAt])}.</p>;
}
```

## 6. Vergelijkbare sticks

Eén module voor beide doelen is te vol: "Vergelijk met" (§7) is de actie, "Vergelijkbare sticks" blijft de SEO- en oriëntatielijst. Voorstel: dezelfde `getSimilarSticks`, maar:
- kaart krijgt `OfferSummary` (laagste totaalprijs, of de richtprijs als richtprijs gemarkeerd), zoals op `/sticks`;
- de vergelijkzin blijft uit catalogusdata;
- `CompareWith` neemt de eerste twee daarvan over en zet ze hoger op de pagina; `SimilarSticks` toont daarna de rest (geen dubbele stick).

## 7. "Veel vergeleken met"

**Probleem:** er is geen server-side bron. `compare_select` en `compare_open` gaan alleen naar analytics. Een module die "veel vergeleken" zegt zonder data is verzonnen sociaal bewijs, en dat valt onder "geen fake reviews" (CLAUDE.md, GEO/SEO).

Stappen:
1. **Nu bouwen:** `CompareWith`, kop "Vergelijk met", twee kaarten uit `getSimilarSticks` (bij voorkeur een andere prijsklasse of een ander bow-profiel, zodat het echt een keuze is), directe link `/vergelijk?a=…&b=…` en een `CompareToggle`. Geen "veel vergeleken"-claim.
2. **Later, met data:** een wekelijkse sync schrijft de top-3 paren per stick naar `src/catalog/compareStats.ts` (uit PostHog, alleen aggregaten, drempel bijvoorbeeld 20 vergelijkingen per paar, geen persoonsgegevens). Pas dan wordt de kop "Door bezoekers vaak naast deze stick gelegd". Verandert het privacy- of toestemmingsverhaal? Dan alleen op expliciete opdracht (CLAUDE.md).

```tsx
export function CompareWith({ current, picks }: { current: Product; picks: SimilarStick[] }) {
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="vergelijk-met" className="mt-10">
      <h2 id="vergelijk-met" className="text-xl font-bold">Vergelijk met</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {picks.map(({ product, comparison }) => (
          <li key={product.slug} className="card flex flex-col gap-2 p-4">
            <div className="flex items-start gap-3">
              <ProductImage product={product} className="h-16 w-16 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-veld">{product.brand}</p>
                <h3 className="font-bold">{product.name}</h3>
              </div>
            </div>
            <p className="text-sm text-inkt/80">{comparison}</p>
            <OfferSummary product={product} placement="productpagina" />
            <Link href={`/vergelijk?a=${current.slug}&b=${product.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-veld hover:underline">
              Vergelijk naast elkaar
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

(De klik op "Vergelijk naast elkaar" meten kan via een kleine client-wrapper rond de link, of via `compare_open` op `/vergelijk`.)

## 8. Trust-elementen

Beschikbaar en eerlijk, van het eerste scherm naar onderen:
1. **Bij het koopblok** (bestaat): "Gesorteerd op prijs incl. verzending", "we ontvangen een vergoeding, dat verandert de volgorde niet", "de winkel is de verkoper", gelezen-op-datum.
2. **Onder de kernfeiten:** een regel "Specs van [fabrikant of winkel], laatst gecontroleerd [datum]" uit `lastVerifiedAt` en `sourceMixText`.
3. **`TrustPanel` onderaan:** drie korte blokken (Waar komen de gegevens vandaan; Wat we niet weten, uit `evidenceGaps`; Hoe verdienen we geld) met links naar `/methodiek`. Het bundelt wat nu verspreid staat in `ProductFitAndSources`.
4. **Onafhankelijkheid:** "Vergoedingen spelen geen rol in advies of volgorde" als vaste zin, gelinkt naar `/methodiek`.

**Niet:** sterren, reviews, "getest door", keurmerken, "X mensen kozen deze", of een aantal verkochte sticks. We testen niet zelf en verkopen niet zelf. Structured data: alleen `Offer`/`AggregateOffer` bij zichtbare, actuele prijzen (bestaat al in `ProductDetail`).

## 9. Besluitpunten voor de eigenaar

1. **Prijsverschil-regel (§5):** wel of niet, en met welke tekst. Raad: ja, als A/B-test, zonder het woord "bespaar".
2. **Sticky balk (§4.3):** knop naar het koopblok (raad) of direct naar de bovenste winkel. De tweede is een nieuw, prijsgedreven nadrukpunt en vraagt een besluit naast 2026-11-08 en 2026-11-09.
3. **"Veel vergeleken met" (§7):** nu de neutrale module; de datavariant pas na een besluit over de PostHog-export en de privacytekst.
4. **Zaalsticks:** dat ze beter converteren staat niet in de repo en is hier niet nagemeten. Zaalsticks kunnen als eerste variant live (`getDiscipline(product) === 'zaal'`), zodat het effect meetbaar is.
5. **Volgorde:** §2 zet vergelijken hoger en voegt kernfeiten toe aan de header. Akkoord?

## 10. Meten

Nieuw event `pdp_block_click` met `block`: `sticky_bar`, `compare_with`, `compare_toggle`, `similar`, `trust_panel` (aan `src/lib/analytics/events.ts` toevoegen, met test). Bestaand: `retailer_click` (`position`, `offerCount`, `priceShown`), `offer_block_view`, `compare_select`, `compare_open`.

Maat per doel:
- **Meer partnerkliks:** `retailer_click` per sessie op de stickpagina, apart voor mobiel.
- **Meer vertrouwen:** geen directe maat. Gebruik de bounce vóór de eerste klik, `trust_panel`-klikken en het aandeel kliks op winkels buiten bol.com. Bewaak: kliks naar winkels waar de maat uitverkocht blijkt.
- **Meer vergelijkingen:** `compare_open` vanaf de stickpagina.
- **Sessiediepte:** pagina's per sessie na een stickpagina.

Neem eerst een baseline van twee weken en voer daarna één wijziging tegelijk door (balk, vergelijken hoger, prijsverschil), zodat het effect aan iets te koppelen is.

## 11. Voorgestelde bouwvolgorde

| PR | Inhoud | Risico |
|---|---|---|
| 1 | `PdpBuyProvider`, `SizeSelector`, `StockSummary` (gedrag gelijk, maat gedeeld) | Laag |
| 2 | `StickyBuyBar`, `--compare-bar-h` en het event | Laag, mobiel testen |
| 3 | `CompareWith` en `CompareToggle` in de header | Laag |
| 4 | `TrustPanel` en kernfeiten-regel | Laag |
| 5 | `PriceSpread` (na besluit 1) | Middel: nieuwe prijsclaim |
| 6 | Vergelijkdata uit analytics (na besluit 3) | Middel: privacy |

Elke PR: lint, typecheck, tests en build; tests voor `priceSpread`, `StockSummary` en de zichtbaarheid van de balk; decision log bijwerken; schrijfstijl nalopen op alle nieuwe Nederlandse tekst.
