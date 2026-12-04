import { describe, expect, it } from 'vitest';
import { isHockeyShoe, isIndoorShoePath, modelExclusion, parsePassaShoes, shoeExclusion, shoeRule, type ShoeModel } from '../shoeFeed';
import { buildShoeImport, newIndoor, shoeReportLines } from './feedImport';

// The broader indoor rule and the exclusions (decision log 2026-12-03). Names and category paths are
// copied from the PassaHockey feed of 2026-12-03.
const SKY_ELITE = { name: 'Asics Sky Elite FF 4 Dames', paths: ['Volleybal > Volleybalschoenen', 'Handbal > Handbalschoenen', 'Korfbal > Korfbalschoenen', 'Schoenen'], ean: '4573690504883' };
const GEL_PEAKE = { name: 'ASICS Gel-Peake 3', paths: ['Hockey > Hockeyschoenen', 'Korfbal > Korfbalschoenen', 'Schoenen'], ean: '4571633940712' };

function passaXml(o: { name: string; paths: string[]; ean?: string; url: string }) {
  const prop = (name: string, value: string) => `<property name="${name}"><value>${value}</value></property>`;
  const [first, ...rest] = o.paths;
  return `<product><name>${o.name}</name><price>99.95</price><URL>https://tc.tradetracker.net/?c=1&amp;r=${encodeURIComponent(o.url)}</URL><description>x</description><properties>${prop('categoryPath', first!)}${rest.map((p) => prop('subcategories', p)).join('')}${prop('brand', o.name.split(' ')[0]!)}${prop('size', '40')}${prop('availability', 'in stock')}${prop('stock', '3')}${o.ean ? prop('EAN', o.ean) : ''}</properties></product>`;
}
const parse = (...products: Parameters<typeof passaXml>[0][]) => parsePassaShoes(`<products>${products.map(passaXml).join('')}</products>`);
const run = (models: ShoeModel[]) => buildShoeImport({ passa: models, pluto: [] }, [], '2026-12-03');

describe('the indoor rule: any indoor or court shoe counts as indoor (owner, 2026-12-03)', () => {
  it('ASICS Sky Elite FF, a volleyball shoe without "hockey" in the feed, comes in as indoor', () => {
    const [model] = parse({ ...SKY_ELITE, url: 'https://www.passasports.nl/asics-sky-elite-ff-4-dames-1052a092-100' });
    expect(model).toBeDefined();
    expect(model!.excluded).toBeUndefined();
    const result = run([model!]);
    expect(result.shoes[0]!.category).toMatchObject({ value: 'zaal', source: 'partner-shop' });
    expect(result.shoes[0]!.category).toMatchObject({ sourceLabel: expect.stringContaining('Volleybal > Volleybalschoenen') });
    expect(result.decisions[0]).toMatchObject({ category: 'zaal', rule: 'zaalsport-categorie' });
    expect(newIndoor(result.decisions)).toHaveLength(1);
  });

  it('counts volleyball, handball, badminton, squash and futsal shoe paths, not basketball (2026-12-04), tennis, padel or korfbal', () => {
    for (const path of ['Volleybal > Volleybalschoenen', 'Handbal > Sale > Handbalschoenen', 'Badminton > Badmintonschoenen', 'Squash > Schoenen', 'Zaalvoetbal > Futsalschoenen']) {
      expect(isIndoorShoePath(path), path).toBe(true);
    }
    for (const path of ['Basketbal > Basketbalschoenen', 'Tennis > Tennisschoenen', 'Padel > Padelschoenen', 'Korfbal > Korfbalschoenen', 'Schoenen', 'Volleybal > Volleybalkleding', 'Running > Hardloopaccessoires > Schoenaccessoires en slippers']) {
      expect(isIndoorShoePath(path), path).toBe(false);
    }
  });

  it('takes "indoor", "zaal", "court" or "futsal" in the name as indoor; "court" and "futsal" are new', () => {
    expect(shoeRule([], 'Brabo Tribute Indoor')).toEqual({ discipline: 'zaal', rule: 'naam: indoor of zaal' });
    expect(shoeRule([], 'Asics Upcourt 6 Heren')).toEqual({ discipline: 'zaal', rule: 'naam: court of futsal' });
    expect(shoeRule([], 'Joma Top Flex Futsal')).toEqual({ discipline: 'zaal', rule: 'naam: court of futsal' });
  });

  it('keeps needing a field claim for field: the general hockey-shoe path is no source, and an indoor shoe is never field', () => {
    expect(shoeRule(GEL_PEAKE.paths, GEL_PEAKE.name)).toEqual({ discipline: 'onbekend', rule: 'geen bron' });
    expect(shoeRule(['Hockey > Schoenen > Veldhockey'], 'ASICS Gel-Peake 3')).toEqual({ discipline: 'veld', rule: 'hockey-veldcategorie' });
    expect(shoeRule(['Hockey > Schoenen > Veldhockey'], 'Asics Court Hunter FF')).toEqual({ discipline: 'onbekend', rule: 'veld én zaal' });
  });

  it('takes an indoor shoe without hockey only with an EAN', () => {
    const [model] = parse({ ...SKY_ELITE, ean: undefined, url: 'https://www.passasports.nl/asics-sky-elite-ff-4-dames-1052a092-100' });
    expect(model!.excluded).toBe('zaalschoen zonder EAN');
    expect(run([model!]).shoes).toHaveLength(0);
    // A hockey shoe needs no EAN, as before.
    expect(parse({ ...GEL_PEAKE, ean: undefined, url: 'https://www.passasports.nl/asics-gel-peake-3-1113a057-100' })[0]!.excluded).toBeUndefined();
  });

  it('does not take sports shoes in general: no hockey or indoor shoe path, no shoe', () => {
    expect(isHockeyShoe(['Running > Hardloopschoenen', 'Schoenen'], 'Nike Pegasus 41')).toBe(false);
    expect(isHockeyShoe(['Tennis > Tennisschoenen'], 'Asics Gel-Resolution 9 Clay')).toBe(false);
  });
});

describe('exclusions: studs, running, walking, lifestyle (owner, 2026-12-03)', () => {
  it('leaves out a football shoe with FG, with the reason, and imports nothing of it', () => {
    // A real title from the Daka feed of 2026-12-03.
    expect(shoeExclusion('Adidas Predator Club Velcro Fg Mg Kids')).toBe('noppen of studs (voetbal, rugby)');
    const model: ShoeModel = {
      shop: 'Daka', url: 'https://www.daka.nl/p/adidas-predator-club-velcro-fg-mg-kids-sku_1', name: 'Adidas Predator Club Velcro Fg Mg Kids', brand: 'adidas',
      discipline: 'onbekend', junior: true, sizes: ['33'], sizesInStock: ['33'], eans: [], priceMin: 40, priceMax: 40, inStock: true, categories: [],
      excluded: modelExclusion('Adidas Predator Club Velcro Fg Mg Kids', [], []) ?? undefined,
    };
    const result = buildShoeImport({ passa: [], pluto: [], daka: [model] }, [], '2026-12-03');
    expect(result.shoes).toHaveLength(0);
    expect(result.excluded).toEqual([{ shop: 'Daka', name: model.name, url: model.url, reason: 'noppen of studs (voetbal, rugby)' }]);
    expect(shoeReportLines(result).join('\n')).toContain('Adidas Predator Club Velcro Fg Mg Kids (Daka): noppen of studs');
  });

  it('names the other reasons, and leaves hockey and indoor shoes alone', () => {
    expect(shoeExclusion('Puma Velocity Nitro 4', ['Running > Hardloopschoenen'])).toBe('hardlopen');
    expect(shoeExclusion('Adidas Terrex Eastrail 3 Dames', ['Wandelschoenen'])).toBe('wandelen');
    expect(shoeExclusion('Adidas Court Bold Dames', ['Lifestyle|Sneakers'])).toBe('lifestyle of sneaker');
    expect(shoeExclusion('Adidas Rugby Malice SG')).toBe('noppen of studs (voetbal, rugby)');
    for (const name of ['ASICS Gel-Peake 3 Junior', 'Asics Sky Elite FF 4 Dames', 'adidas Fabela Rise Dames', 'Grays Flash 3.0', 'Adidas Super Sala 3 Indoor']) {
      expect(shoeExclusion(name), name).toBeNull();
    }
  });
});

describe('no basketball shoes (owner, 2026-12-04)', () => {
  it('does not let a basketball path or name bring a shoe in, but keeps one a shop also lists under volleyball', () => {
    expect(isIndoorShoePath('Basketbal > Basketbalschoenen')).toBe(false);
    expect(shoeExclusion('Basketbalschoenen Se100 Voor Kinderen')).toBe('basketbal');
    expect(isHockeyShoe(['Basketbal > Basketbalschoenen'], 'Kipsta Fast 900')).toBe(false);
    // As PassaHockey lists Nike Precision 8: also under hockey and volleyball.
    expect(isHockeyShoe(['Hockey > Hockeyschoenen', 'Volleybal > Volleybalschoenen', 'Basketbal > Basketbalschoenen'], 'Nike Precision 8')).toBe(true);
    expect(shoeRule([], 'Handbalschoenen Hb 500 Agility Wit').discipline).toBe('zaal');
  });

  it('shows no basketball shoe in the catalog, also not from the files of the last sync', async () => {
    const { getShoes } = await import('./index');
    expect(getShoes({ includeImported: true }).filter((s) => /basketbalschoen/i.test(s.model))).toEqual([]);
  });
});
