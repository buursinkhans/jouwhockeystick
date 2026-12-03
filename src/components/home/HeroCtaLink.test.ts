import { describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/track', () => ({ trackEvent: (event: unknown) => trackEvent(event) }));
const { HeroCtaLink } = await import('./HeroCtaLink');

describe('HeroCtaLink (homepage_hero_cta_click, 2026-12-03)', () => {
  it('sends exactly one event per click, with the type, the source and the destination', () => {
    const element = HeroCtaLink({ ctaType: 'indoor', href: '/zaalsticks' }) as ReactElement<{ onClick: () => void; href: string }>;
    expect(element.props.href).toBe('/zaalsticks');
    element.props.onClick();
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith({ name: 'homepage_hero_cta_click', cta_type: 'indoor', source: 'homepage_hero', destination: '/zaalsticks' });
  });
});
