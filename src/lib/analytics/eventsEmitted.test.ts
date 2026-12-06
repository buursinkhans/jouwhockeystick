import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POSTHOG_INIT_OPTIONS } from './posthog';

const sent: Record<string, unknown>[] = [];
vi.mock('@/lib/analytics/track', () => ({ trackEvent: (event: Record<string, unknown>) => sent.push(event) }));

const { HeroCtaLink } = await import('@/components/home/HeroCtaLink');
const { HomeBlockLink } = await import('@/components/home/HomeBlockLink');
const { CampaignBarLink } = await import('@/components/campaign/CampaignBarLink');
const { TrackedCompareLink } = await import('@/components/compare/TrackedCompareLink');
const { ShoeBrandCardLink, ShoeFilterLink } = await import('@/components/shoes/ShoeBrandLinks');

/** The `onClick` of the element a component renders, called from inside a real render so hooks work. */
function clickOf(component: unknown, props: Record<string, unknown>) {
  let element!: ReactElement<{ onClick: () => void }>;
  const Probe = () => {
    element = (component as (p: unknown) => ReactElement<{ onClick: () => void }>)(props);
    return null;
  };
  renderToStaticMarkup(createElement(Probe));
  return element.props.onClick;
}

beforeEach(() => {
  sent.length = 0;
});

// P2-2 (decision log 2026-12-06): events that existed in the code but had not been seen in PostHog,
// tested apart from the traffic: each one sends exactly one event, with the properties in events.ts.
describe('events that were not seen in PostHog yet, tested in code', () => {
  it('homepage_hero_cta_click', () => {
    clickOf(HeroCtaLink, { ctaType: 'indoor', href: '/zaalsticks' })();
    expect(sent).toEqual([{ name: 'homepage_hero_cta_click', cta_type: 'indoor', source: 'homepage_hero', destination: '/zaalsticks' }]);
  });
  it('home_block_click', () => {
    clickOf(HomeBlockLink, { block: 'season', href: '/zaalsticks' })();
    expect(sent).toEqual([{ name: 'home_block_click', block: 'season', target: '/zaalsticks' }]);
  });
  it('campaign_link_click', () => {
    clickOf(CampaignBarLink, { href: '/black-friday-hockey' })();
    expect(sent).toEqual([{ name: 'campaign_link_click', source: 'bovenbalk', target: '/black-friday-hockey' }]);
  });
  it('compare_page_click', () => {
    clickOf(TrackedCompareLink, { placement: 'hero_strip' })();
    expect(sent).toEqual([{ name: 'compare_page_click', placement: 'hero_strip' }]);
  });
  it('shoe_brand_card_click and shoe_filter', () => {
    clickOf(ShoeBrandCardLink, { merk: 'asics', href: '/hockeyschoenen/merk/asics' })();
    clickOf(ShoeFilterLink, { page: 'overzicht', filter: 'type', value: 'zaal', href: '/hockeyschoenen?type=zaal' })();
    expect(sent).toEqual([
      { name: 'shoe_brand_card_click', merk: 'asics' },
      { name: 'shoe_filter', page: 'overzicht', filter: 'type', value: 'zaal' },
    ]);
  });
});

/** Every file under src, without tests. */
function sources(dir = 'src'): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('the events in events.ts and the code that sends them', () => {
  const names = [...readFileSync('src/lib/analytics/events.ts', 'utf8').matchAll(/name: '([a-z_]+)'/g)].map((m) => m[1]!);
  const code = sources().filter((file) => !file.endsWith('events.ts')).map((file) => readFileSync(file, 'utf8')).join('\n');
  // Events that no longer have a sender are not in the type; these ones the reports still read, from the past.
  const FROM_THE_PAST = ['indoor_selection', 'indoor_finder_start'];

  it('has a sender in the code for every event, so none is dead', () => {
    expect(names.length).toBeGreaterThan(30);
    for (const name of names) {
      const sender = new RegExp(`name: '${name}'|'${name}'|"${name}"`).test(code);
      expect(sender, `${name} is in events.ts and sent nowhere`).toBe(true);
    }
    for (const name of FROM_THE_PAST) expect(names).not.toContain(name);
  });

  it('sends a free-text search nowhere: only counts and lengths, no property named after typed text', () => {
    const calls = sources().flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/trackEvent\(\{[\s\S]*?\}\)/g)].map((m) => ({ file, call: m[0] })));
    expect(calls.length).toBeGreaterThan(40);
    for (const { file, call } of calls) {
      expect(call, file).not.toMatch(/\b(?:query|queryText|searchText|searchTerm|q|text|term)\s*[:,}]/);
    }
    const events = readFileSync('src/lib/analytics/events.ts', 'utf8');
    for (const name of ['search', 'search_no_results', 'search_results']) {
      const block = new RegExp(`name: '${name}';([\s\S]*?)\}`).exec(events)?.[1] ?? '';
      expect(block, name).not.toMatch(/\b(?:query|text|term)\s*[?:]/);
    }
  });
});

describe('autocapture policy (decision log 2026-12-06)', () => {
  it('stays on as a control, never on the search results page, with the cookieless and no-recording settings kept', () => {
    expect(POSTHOG_INIT_OPTIONS.autocapture).toEqual({ url_ignorelist: ['/zoeken'] });
    expect(POSTHOG_INIT_OPTIONS.cookieless_mode).toBe('always');
    expect(POSTHOG_INIT_OPTIONS.person_profiles).toBe('identified_only');
    expect(POSTHOG_INIT_OPTIONS.disable_session_recording).toBe(true);
    expect(JSON.stringify(POSTHOG_INIT_OPTIONS)).not.toMatch(/capture_copied_text/);
  });
});
