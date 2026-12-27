import { describe, expect, it } from 'vitest';
import { seoProblems } from './seoBuild';

const SITE = 'https://jouwhockeystick.nl';
const sitemap = `<urlset><url><loc>${SITE}/</loc></url><url><loc>${SITE}/sticks</loc></url></urlset>`;
const page = (route: string, body: string, head = `<link rel="canonical" href="${SITE}${route === '/' ? '' : route}"/>`) => ({
  route,
  html: `<head>${head}</head><body>${body}</body>`,
});

describe('seoProblems', () => {
  it('passes pages that link each other and name themselves as canonical', () => {
    expect(seoProblems([page('/', '<a class="x" href="/sticks#lijst">Sticks</a>'), page('/sticks', `<a href="${SITE}/">Home</a>`)], sitemap, SITE)).toEqual([]);
  });

  it('flags a sitemap page that only a script or itself links to', () => {
    const problems = seoProblems(
      [page('/', '<script>"<a href=\\"/sticks\\">"</script>'), page('/sticks', '<a href="/sticks">Sticks</a><a href="/">Home</a>')],
      sitemap,
      SITE,
    );
    expect(problems).toEqual([`${SITE}/sticks: staat in de sitemap, maar geen enkele pagina linkt ernaartoe.`]);
  });

  it('flags a wrong canonical, noindex in the sitemap and a feed page without noindex', () => {
    const problems = seoProblems(
      [
        page('/', '<a href="/sticks">s</a>', `<link rel="canonical" href="${SITE}/x"/>`),
        page('/sticks', '<a href="/">h</a>', '<meta name="robots" content="noindex, follow"/>'),
        page('/aanbod/abc', ''),
      ],
      sitemap,
      SITE,
    );
    expect(problems).toEqual([
      `/: canonical is ${SITE}/x.`,
      '/sticks: staat in de sitemap én op noindex.',
      '/sticks: canonical is niet aanwezig.',
      '/aanbod/abc: feedpagina zonder noindex.',
    ]);
  });

  it('flags an empty sitemap', () => {
    expect(seoProblems([], '<urlset></urlset>', SITE)).toHaveLength(1);
  });
});
