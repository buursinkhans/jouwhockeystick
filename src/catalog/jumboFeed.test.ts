import { describe, expect, it } from 'vitest';
import { JUMBO_DAISYCON, RETAILERS, SHIPPING, isJumboProductPage, jumboTrackingUrl, shippingCostEur } from '@/lib/retailers';
import {
  isJumboShoe,
  isJumboStick,
  jumboImportModel,
  jumboPageUrl,
  jumboShoes,
  jumboStickMatches,
  jumboSticks,
  pagesToRead,
  parseJumboFeed,
  parseJumboPage,
  type JumboPages,
} from './jumboFeed';
import { matchStick, type StickMatch } from './plutosportFeed';
import { JUMBO_IMPORT, carbonFromText, toFeedProduct } from './plutosportImport';

// DEMO — GEEN WERKELIJKE DATA: synthetic rows and pages in the shape read on 2026-12-01.
const link = (slug: string) =>
  `https://ds1.nl/c/?si=3672&amp;li=1483374&amp;wi=441384&amp;pid=abc&amp;dl=${slug}%3Fchannable%3D02a1&amp;ws=`;

const row = (over: Record<string, string> = {}) => {
  const f: Record<string, string> = {
    brand: 'Grays',
    ean: '5039044472301',
    category_path: 'Sportartikelen|Lichaamssporten|Hockey en lacrosse',
    description: 'Grays DB 4 hockeystick met 30% carbon voor gevorderde spelers.',
    sku: '3453367183_0003',
    link: link('grays-db-4-3453367183'),
    price: '71.99',
    price_old: '79.99',
    price_shipping: '0',
    in_stock: 'true',
    in_stock_amount: '14',
    title: 'Grays DB 4',
    ...over,
  };
  const fields = Object.entries(f).map(([k, v]) => `<${k}><![CDATA[${v.replaceAll('&amp;', '&')}]]></${k}>`).join('');
  return `<product_info>${fields}<images><image><tag><![CDATA[detail]]></tag><location><![CDATA[https://www.jumbosports.com/media/b.png]]></location></image><image><tag><![CDATA[default]]></tag><location><![CDATA[https://www.jumbosports.com/media/a.png]]></location></image></images></product_info>`;
};
const shoe = (sku: string, ean: string, over: Record<string, string> = {}) =>
  row({
    brand: 'adidas',
    title: 'adidas Hockeystar',
    description: 'De adidas Hockeystar is een hockeyschoen met een stevige zool.',
    link: link('adidas-hockeystar-3453361988'),
    sku,
    ean,
    price: '71.99',
    ...over,
  });

const FEED = `<?xml version="1.0"?><datafeed>${[
  row(),
  row({ sku: '3453367183_0004', ean: '5039044472295' }),
  row({ sku: '3453367183_0005', ean: '5039044472288', in_stock_amount: '0' }),
  shoe('3453361988_0001', '4069987210808'),
  shoe('3453361988_0002', '4069987210136', { in_stock: 'false' }),
  row({ title: 'Grays Sleutelhanger Stick', sku: '3000002566_0000', link: link('grays-sleutelhanger-stick-3000002566') }),
  row({ category_path: 'Sportartikelen|Buitenrecreatie|Golf', link: link('legend-headcover-3453367293') }),
].join('')}</datafeed>`;
const rows = parseJumboFeed(FEED);

const config = (code: string, options: { label: string; products: string[] }[], sku: Record<string, string>) =>
  `<script>function init(){ const c = initConfigurableOptions('240485', ${JSON.stringify({
    attributes: { '777': { code: 'dimensions_jumbo_color', options: [{ label: 'Red {"x"}', products: Object.keys(sku) }] }, '789': { code, options } },
    sku,
  })}); }</script>`;
const STICK_HTML = config(
  'dimensions_length_hockeysticks',
  [
    { label: '33 Inch', products: ['1'] },
    { label: '36.5 Inch', products: ['2'] },
    { label: '37,5 Inch', products: ['3'] },
  ],
  { '1': '3453367183_0003', '2': '3453367183_0004', '3': '3453367183_0005' },
);
const SHOE_HTML = config(
  'dimensions_size_shoes',
  [
    { label: '36 2/3', products: ['1'] },
    { label: '38', products: ['2'] },
  ],
  { '1': '3453361988_0001', '2': '3453361988_0002' },
);
const pages: JumboPages = new Map([
  ['https://www.jumbosports.com/grays-db-4-3453367183', parseJumboPage(STICK_HTML)!],
  ['https://www.jumbosports.com/adidas-hockeystar-3453361988', parseJumboPage(SHOE_HTML)!],
]);

describe('Jumbo Sports links and shipping (decision log 2026-12-01)', () => {
  const page = 'https://www.jumbosports.com/grays-db-4-3453367183';
  it('accepts product pages only', () => {
    expect(isJumboProductPage(new URL(page))).toBe(true);
    for (const other of ['https://www.jumbosports.com/hockey', `${page}?q=1`, 'https://www.example.com/grays-db-4-3453367183', 'http://www.jumbosports.com/grays-db-4-3453367183']) {
      expect(isJumboProductPage(new URL(other)), other).toBe(false);
    }
  });
  it('builds the Daisycon link with the placement as sub id, without the feed pid', () => {
    const url = new URL(jumboTrackingUrl(page, 'productpagina')!);
    expect(url.origin + url.pathname).toBe('https://ds1.nl/c/');
    expect(Object.fromEntries(url.searchParams)).toEqual({ si: JUMBO_DAISYCON.programId, li: '1483374', wi: '441384', ws: 'productpagina', dl: 'grays-db-4-3453367183' });
    expect(RETAILERS.jumbosports.getUrl({ productName: 'x', brand: 'Grays', placement: 'productpagina' })).toBeNull();
  });
  it('charges €4,99 up to and including €40 and nothing above', () => {
    expect(shippingCostEur(SHIPPING.jumbosports, 39.99)).toBe(4.99);
    expect(shippingCostEur(SHIPPING.jumbosports, 40)).toBe(4.99);
    expect(shippingCostEur(SHIPPING.jumbosports, 40.01)).toBe(0);
  });
});

describe('parseJumboFeed', () => {
  it('reads hockey rows only, with the clean product page and never the old price', () => {
    expect(rows).toHaveLength(6);
    expect(rows[0]).toMatchObject({ url: 'https://www.jumbosports.com/grays-db-4-3453367183', sku: '3453367183_0003', priceEur: 71.99, shippingEur: 0, inStock: true, imageUrl: 'https://www.jumbosports.com/media/a.png' });
    expect(JSON.stringify(rows)).not.toContain('79.99');
  });
  it('counts a row without stock as not in stock', () => {
    expect(rows[2]?.inStock).toBe(false);
    expect(rows[4]?.inStock).toBe(false);
  });
  it('takes the page from the dl parameter and refuses anything else', () => {
    expect(jumboPageUrl(link('grays-db-4-3453367183').replaceAll('&amp;', '&'))).toBe('https://www.jumbosports.com/grays-db-4-3453367183');
    expect(jumboPageUrl('https://ds1.nl/c/?dl=hockey')).toBeNull();
    expect(jumboPageUrl('nonsense')).toBeNull();
  });
});

describe('parseJumboPage', () => {
  it('maps every article number to its length', () => {
    expect(parseJumboPage(STICK_HTML)?.get('3453367183_0004')).toEqual({ lengthInches: 36.5 });
    expect(parseJumboPage(STICK_HTML)?.get('3453367183_0005')).toEqual({ lengthInches: 37.5 });
  });
  it('maps every article number to its shoe size', () => {
    expect(parseJumboPage(SHOE_HTML)?.get('3453361988_0001')).toEqual({ shoeSize: '36 2/3' });
  });
  it('gives null for a page without a configuration or with a broken one', () => {
    expect(parseJumboPage('<html>36.5 inch</html>')).toBeNull();
    expect(parseJumboPage("initConfigurableOptions('1', {broken})")).toBeNull();
  });
});

describe('recognising products', () => {
  it('sticks and shoes by title and the start of the description; accessories are neither', () => {
    expect(isJumboStick(rows.slice(0, 3))).toBe(true);
    expect(isJumboShoe(rows.slice(3, 5))).toBe(true);
    expect(isJumboStick(rows.slice(5))).toBe(false);
    expect(isJumboStick(parseJumboFeed(row({ title: 'Grays Keeper Stick' })))).toBe(false);
    // "BALLING" is a brand, not a ball.
    expect(isJumboStick(parseJumboFeed(row({ title: 'BALLING Neo 25 Probow', brand: 'BALLING' })))).toBe(true);
    expect(isJumboShoe(parseJumboFeed(shoe('3000000162', '8717953126009', { title: 'Shoefresh Schoenverfrisser' })))).toBe(false);
  });
  it('reads only the pages of sticks and shoes that have variants', () => {
    expect(pagesToRead(rows)).toEqual(['https://www.jumbosports.com/grays-db-4-3453367183', 'https://www.jumbosports.com/adidas-hockeystar-3453361988']);
  });
});

describe('jumboSticks', () => {
  const [stick] = jumboSticks(rows, pages);
  it('takes lengths from the page, only for variants in stock', () => {
    expect(stick).toMatchObject({ name: 'Grays DB 4', brand: 'Grays', discipline: 'veld', junior: false, lengths: [33, 36.5], inStockPriceMin: 71.99 });
    expect(stick?.eans).toHaveLength(3);
  });
  it('guesses no length when the page does not say, also when the description names one', () => {
    const [unknown] = jumboSticks(parseJumboFeed(row({ description: 'Hockeystick, verkrijgbaar in 36.5" en 37.5".' })), new Map());
    expect(unknown?.lengths).toEqual([]);
    expect(unknown?.inStock).toBe(true);
  });
  it('calls a stick indoor when the shop calls it a zaalstick', () => {
    expect(jumboSticks(parseJumboFeed(row({ description: 'Deze zaalhockeystick is licht.' })), new Map())[0]?.discipline).toBe('zaal');
  });
  it('imports a stick with lengths as a feed stick with the shop as source, carbon from the text', () => {
    const model = jumboImportModel(stick!);
    expect(carbonFromText(`${model.specText} | ${model.description}`)).toBe(30);
    const result = toFeedProduct(model, '2026-12-01', JUMBO_IMPORT);
    if (!('product' in result)) throw new Error(result.skip.reason);
    expect(result.product).toMatchObject({ slug: 'grays-db-4', jumboProductUrl: 'https://www.jumbosports.com/grays-db-4-3453367183', feedImport: { feed: 'jumbosports' } });
    expect(result.product.discipline?.sourceLabel).toBe('Jumbo Sports omschrijft dit als hockeystick en noemt het geen zaalstick.');
  });
  it('does not import a stick whose lengths are unknown', () => {
    const [unknown] = jumboSticks(rows, new Map());
    expect('skip' in toFeedProduct(jumboImportModel(unknown!), '2026-12-01', JUMBO_IMPORT)).toBe(true);
  });
});

describe('jumboStickMatches', () => {
  const [stick] = jumboSticks(rows, pages);
  const match = (level: 'zeker' | 'twijfel', method: 'ean' | 'naam' = 'ean') => [{ slug: 'a', match: { level, method, model: stick, note: '' } as unknown as StickMatch<NonNullable<typeof stick>> }];
  it('gives a button for a certain match, with price and lengths', () => {
    expect(jumboStickMatches(match('zeker'), [stick!], {}).a).toEqual({ productUrl: stick!.url, method: 'ean', priceEur: 71.99, lengths: [33, 36.5] });
  });
  it('gives no button for a doubt or a rejected slug, and one for a hand-confirmed page', () => {
    expect(jumboStickMatches(match('twijfel'), [stick!], {})).toEqual({});
    expect(jumboStickMatches(match('zeker'), [stick!], {}, new Set(['a']))).toEqual({});
    expect(jumboStickMatches(match('twijfel'), [stick!], { a: stick!.url }).a?.method).toBe('handmatig');
  });
  it('links a stick without known lengths too, without lengths', () => {
    const [unknown] = jumboSticks(rows, new Map());
    const entry = jumboStickMatches([{ slug: 'a', match: { level: 'zeker', method: 'ean', model: unknown, note: '' } as unknown as StickMatch<NonNullable<typeof unknown>> }], [unknown!], {}).a;
    expect(entry).toEqual({ productUrl: unknown!.url, method: 'ean', priceEur: 71.99 });
  });
});

describe('jumboShoes', () => {
  it('takes sizes from the page and stock per size from the feed; field or indoor stays unknown', () => {
    const [found] = jumboShoes(rows, pages);
    expect(found).toMatchObject({ shop: 'JumboSports', name: 'adidas Hockeystar', sizes: ['36 2/3', '38'], sizesInStock: ['36 2/3'], discipline: 'onbekend', inStock: true });
    expect(found?.eans).toEqual(['4069987210136', '4069987210808']);
  });
  it('keeps a shoe without readable sizes, with its EANs', () => {
    const [found] = jumboShoes(rows, new Map());
    expect(found).toMatchObject({ sizes: [], sizesInStock: [] });
    expect(found?.eans).toHaveLength(2);
  });
});

describe('PROTOUCH is no stick (owner, 2026-12-01)', () => {
  it('leaves its stickers out, whatever the description says', () => {
    const feed = parseJumboFeed(row({ brand: 'PROTOUCH', title: 'PROTOUCH Pods', description: 'Sticker voor op je hockeystick.' }));
    expect(isJumboStick(feed)).toBe(false);
    expect(isJumboStick(parseJumboFeed(row({ brand: 'Grays', title: 'Grays Stickers Set', description: 'Hockeystick stickers.' })))).toBe(false);
  });
});

describe('junior and senior sticks on one page (owner, 2026-12-01)', () => {
  // A page with lengths 33 (junior) and 36.5 in stock; the page itself counts as senior.
  const mixed = jumboSticks(rows, pages)[0]!;
  const ours = (junior: boolean) => ({ slug: 's', junior, eans: [mixed.eans[0]!], name: junior ? 'Grays DB 4 Junior' : 'Grays DB 4', brand: 'Grays', discipline: 'veld' as const });
  const match = (junior: boolean) => matchStick(ours(junior), [mixed], 'Jumbo Sports', { eanIsEnough: true });

  it('matchStick: an EAN is enough when asked, and still a doubt when not', () => {
    expect(match(true).level).toBe('zeker');
    expect(match(false).level).toBe('zeker');
    expect(matchStick(ours(true), [mixed], 'Jumbo Sports').level).toBe('twijfel');
  });
  it('gives a junior stick only the junior lengths and a senior stick the adult lengths of the page', () => {
    const junior = jumboStickMatches([{ slug: 's', match: match(true), junior: true }], [mixed], {}).s;
    const senior = jumboStickMatches([{ slug: 's', match: match(false), junior: false }], [mixed], {}).s;
    expect(junior?.lengths).toEqual([33]);
    // The page is senior, so a senior stick keeps every length, as before.
    expect(senior?.lengths).toEqual([33, 36.5]);
  });
  it('gives no button to a junior stick when none of the junior lengths is in stock', () => {
    const [adultOnly] = jumboSticks(rows, new Map([['https://www.jumbosports.com/grays-db-4-3453367183', new Map([['3453367183_0004', { lengthInches: 36.5 }]])]]));
    const found = jumboStickMatches([{ slug: 's', match: { ...match(true), model: adultOnly }, junior: true }], [adultOnly!], {}).s;
    expect(found).toBeUndefined();
  });
  it('keeps a button without lengths when the page names none', () => {
    const [unknown] = jumboSticks(rows, new Map());
    const found = jumboStickMatches([{ slug: 's', match: { ...match(true), model: unknown }, junior: true }], [unknown!], {}).s;
    expect(found).toEqual({ productUrl: unknown!.url, method: 'ean', priceEur: 71.99 });
  });
});

describe('carbon of a Jumbo Sports stick: a comparison never counts as the figure (decision log 2026-12-01)', () => {
  const carbon = (description: string) => {
    const [stick] = jumboSticks(parseJumboFeed(row({ description })), new Map());
    const model = jumboImportModel(stick!);
    return carbonFromText(`${model.specText} | ${model.description}`);
  };
  it('reads the percentage in the heading, also with a word in between', () => {
    expect(carbon('Y1 MR X Natural Carbon Hockeystick – 95% carbon middenvelder Thin Low Bow De Y1 MR X is een stick.')).toBe(95);
    expect(carbon('Naked Supreme 70 hockeystick – 70% Toray carbon voor kracht en touch. Met 70% Japans Toray carbon geeft hij stijfheid.')).toBe(70);
  });
  it('says nothing when a comparison names another figure than the stick’s own', () => {
    expect(carbon('Naked Supreme 70 hockeystick low bow – 70% Toray carbon. Het behoudt wat puur 100% carbon sticks soms missen.')).toBeNull();
    expect(carbon('Naked Supernova 70 hockeystick – 70% raw carbon. Meer stijfheid dan een 50% carbon stick.')).toBeNull();
  });
  it('does not read a figure of another material for carbon', () => {
    expect(carbon('TK P4 hockeystick – 30% carbon, 60% glasvezel en 10% aramide.')).toBe(30);
  });
});
