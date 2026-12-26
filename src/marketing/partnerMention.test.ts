import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AFFILIATE_LINKS_ENABLED } from '@/lib/affiliateSwitch';
import { SOCIAL_SHOP_LINK_NOTE } from '@/content/partnerLinks';
import { RETAILERS } from '@/lib/retailers';

// The fixed social sentence must name every shop, stay identical everywhere and follow the affiliate switch.
describe('social shop-link sentence', () => {
  const { partnerlinkZin } = JSON.parse(readFileSync('marketing/sites/jouwhockeystick.json', 'utf8')) as {
    partnerlinkZin: string;
  };

  it('names every partner shop', () => {
    for (const { label } of Object.values(RETAILERS)) expect(partnerlinkZin).toContain(label);
  });

  it('says what the switch says: a fee when affiliate links are on, none when they are off', () => {
    expect(partnerlinkZin).toBe(SOCIAL_SHOP_LINK_NOTE);
  });

  it('matches the sentence in the Instagram instructions', () => {
    expect(readFileSync('docs/instagram.md', 'utf8')).toContain(partnerlinkZin);
  });

  it('asks for the hashtag #partnerlink only while affiliate links are on', () => {
    for (const file of ['docs/instagram.md', 'docs/marketing/social-planner.md']) {
      expect(readFileSync(file, 'utf8').includes('#partnerlink'), file).toBe(AFFILIATE_LINKS_ENABLED);
    }
  });
});
