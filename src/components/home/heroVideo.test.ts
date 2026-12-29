import { existsSync, statSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeroMedia } from './HeroMedia';
import { HERO_VIDEO, heroVideoSrc, mayLoadHeroVideo, shouldPlayHeroVideo } from './heroVideo';

// next/image cannot size a static import in the test setup.
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => createElement('img', { alt }) }));

const ok = { reducedMotion: false, reducedData: false };

describe('hero video rules', () => {
  it('serves one file per screen size, both present and small', () => {
    expect(heroVideoSrc(true)).toBe(HERO_VIDEO.desktop);
    expect(heroVideoSrc(false)).toBe(HERO_VIDEO.mobile);
    for (const src of Object.values(HERO_VIDEO)) {
      expect(existsSync(`public${src}`)).toBe(true);
      expect(statSync(`public${src}`).size).toBeLessThan(600_000);
    }
  });

  it('loads nothing with reduced motion, data saving or a slow connection', () => {
    expect(mayLoadHeroVideo(ok)).toBe(true);
    expect(mayLoadHeroVideo({ ...ok, connection: { effectiveType: '4g' } })).toBe(true);
    expect(mayLoadHeroVideo({ ...ok, reducedMotion: true })).toBe(false);
    expect(mayLoadHeroVideo({ ...ok, reducedData: true })).toBe(false);
    expect(mayLoadHeroVideo({ ...ok, connection: { saveData: true } })).toBe(false);
    for (const effectiveType of ['slow-2g', '2g', '3g']) {
      expect(mayLoadHeroVideo({ ...ok, connection: { effectiveType } })).toBe(false);
    }
  });

  it('plays only when visible, in an active tab, not paused and not finished', () => {
    const playing = { inView: true, tabHidden: false, pausedByUser: false, ended: false };
    expect(shouldPlayHeroVideo(playing)).toBe(true);
    expect(shouldPlayHeroVideo({ ...playing, inView: false })).toBe(false);
    expect(shouldPlayHeroVideo({ ...playing, tabHidden: true })).toBe(false);
    expect(shouldPlayHeroVideo({ ...playing, pausedByUser: true })).toBe(false);
    expect(shouldPlayHeroVideo({ ...playing, ended: true })).toBe(false);
  });
});

describe('HeroMedia in the server rendered page', () => {
  const html = renderToStaticMarkup(createElement(HeroMedia));

  it('starts with the photo and asks for no video', () => {
    expect(html).toContain('alt="Jeugdspeelster dribbelt met de bal op een kunstgrasveld"');
    expect(html).toContain('preload="none"');
    expect(html).not.toContain('.mp4');
    expect(html).not.toContain('<button');
  });

  it('keeps the link to the stickwijzer, hidden from screen readers and the keyboard', () => {
    expect(html).toMatch(/<a [^>]*aria-hidden="true"[^>]*href="\/stickwijzer"|<a [^>]*href="\/stickwijzer"[^>]*aria-hidden="true"/);
  });
});
