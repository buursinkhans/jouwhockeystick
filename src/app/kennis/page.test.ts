import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getAllArticles } from '@/content';
import KennisIndexPage, { metadata } from './page';

const html = renderToStaticMarkup(createElement(KennisIndexPage));

describe('/kennis', () => {
  it('has the title and canonical of 2026-12-10', () => {
    expect(metadata.title).toEqual({ absolute: 'Kennisbank: hockeysticks & hockeyschoenen | JouwHockeystick.nl' });
    expect(metadata.alternates?.canonical).toBe('/kennis');
    expect(metadata.description).toMatch(/hockeymateriaal\.$/);
  });

  it('links every published article', () => {
    for (const article of getAllArticles()) expect(html).toContain(`href="/kennis/${article.slug}"`);
  });

  it('keeps the theme anchors under their new names', () => {
    for (const id of ['stick-kiezen', 'zaalhockey', 'hockeyschoenen', 'kopen']) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain('Kopen &amp; vergelijken');
  });

  it('shows the two cards before the first theme', () => {
    const firstTheme = html.indexOf('id="stick-kiezen"');
    for (const href of ['/kennis/hoe-kies-je-de-juiste-hockeystick', '/stickwijzer']) {
      const at = html.indexOf(`href="${href}"`);
      expect(at).toBeGreaterThan(-1);
      expect(at).toBeLessThan(firstTheme);
    }
  });
});
