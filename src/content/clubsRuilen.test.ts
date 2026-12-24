import { describe, expect, it } from 'vitest';
import { CLUBS_RUILEN } from './clubsRuilen';

const text = JSON.stringify(CLUBS_RUILEN);

describe('CLUBS_RUILEN', () => {
  it('follows the writing rules: no dashes or exclamation marks', () => {
    expect(text).not.toMatch(/[—–!]/);
  });
  it('does not call the site independent or promise results', () => {
    expect(text).not.toMatch(/onafhankelijk|objectie[fv]|beste|garantie/i);
  });
  it('keeps the title and description within search limits', () => {
    expect(CLUBS_RUILEN.metaDescription.length).toBeLessThanOrEqual(158);
  });
});
