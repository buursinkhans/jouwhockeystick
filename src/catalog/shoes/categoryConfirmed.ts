import type { ShoeCategory } from './types';

/**
 * Field or indoor of a feed model, confirmed by hand by the owner (decision log 2026-12-04). Kept apart from
 * the generated import files, so the weekly sync does not overwrite it. Only for models the feeds leave
 * unknown; a shop's own field or indoor category goes first. Keyed on the slug, which carries the article
 * code and stays stable.
 */
export const SHOE_CATEGORY_CONFIRMED: Readonly<Record<string, { value: ShoeCategory; checkedAt: string; note: string }>> = {
  'osaka-ryu-ftw00049': { value: 'veld', checkedAt: '2026-12-04', note: 'Osaka Ryu (zonder "Court") is een veldschoen.' },
};
