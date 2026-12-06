import { describe, expect, it } from 'vitest';
import { buildCardClick } from './cardClick';
import { changedFields } from './changedFields';

describe('buildCardClick (opdracht 04)', () => {
  it('describes a stick card on a list with public product facts only', () => {
    expect(buildCardClick({ page: 'sticks', filtered: true, position: 3, card: { slug: 'x-stick', checked: 'true', brand: 'Merk', type: 'stick' } })).toEqual({
      name: 'product_card_click', page: 'sticks', position: 3, checked: true, filtered: true, productSlug: 'x-stick', productType: 'stick', brand: 'Merk',
    });
  });
  it('tells shoes from sticks and keeps checked false for a feed model', () => {
    const click = buildCardClick({ page: 'hockeyschoenen', filtered: false, position: 1, card: { slug: 's', checked: 'false', type: 'schoen' } });
    expect(click).toMatchObject({ productType: 'schoen', checked: false });
    expect(click).not.toHaveProperty('brand');
  });
  it('adds the role only inside an advice', () => {
    expect(buildCardClick({ page: 'stickwijzer', filtered: false, position: 2, card: { slug: 'a', role: 'safe_choice' } })).toMatchObject({ adviceRole: 'safe_choice', position: 2 });
    expect(buildCardClick({ page: 'zoeken', filtered: false, position: 1, card: { slug: 'a' } })).not.toHaveProperty('adviceRole');
  });
  it('sends nothing for a card without a product', () => {
    expect(buildCardClick({ page: 'sticks', filtered: false, position: 1, card: {} })).toBeNull();
  });
  it('carries no address, text or shop link', () => {
    const click = buildCardClick({ page: 'zoeken', filtered: false, position: 1, card: { slug: 'a', brand: 'B' } })!;
    expect(Object.keys(click).sort()).toEqual(['brand', 'checked', 'filtered', 'name', 'page', 'position', 'productSlug', 'productType']);
  });
});

describe('changedFields', () => {
  const select = (name: string, value: string, preset: string, all = ['', '36.5', '37.5']) => ({
    name, type: 'select-one', value,
    options: all.map((v) => ({ value: v, defaultSelected: v === preset })),
  });
  it('does not count a value the form opened with (the preselected length and budget)', () => {
    expect(changedFields([select('lengte', '36.5', '36.5'), select('budget', '100', '100', ['', '100'])], ['lengte', 'budget'])).toEqual([]);
  });
  it('counts a field the visitor changed', () => {
    expect(changedFields([select('lengte', '37.5', '36.5'), select('budget', '100', '100', ['', '100'])], ['lengte', 'budget'])).toEqual(['lengte']);
  });
  it('starts a select without a preset option on its first option', () => {
    expect(changedFields([select('groep', '', '', ['', 'junior'])], ['groep'])).toEqual([]);
    expect(changedFields([select('groep', 'junior', '', ['', 'junior'])], ['groep'])).toEqual(['groep']);
  });
  it('ignores fields that are not filters and reports names only', () => {
    const out = changedFields([{ name: 'q', type: 'text', value: 'geheim', defaultValue: '' }, select('lengte', '37.5', '36.5')], ['lengte']);
    expect(out).toEqual(['lengte']);
    expect(JSON.stringify(out)).not.toContain('37.5');
  });
});
