import { getAllArticles } from '@/content';
import { getAllBlogPosts } from '@/content/blog';
import { BLACK_FRIDAY } from '@/content/blackFriday';
import { HOCKEYSCHOENEN } from '@/content/hockeyschoenen';
import { brandFacts, catalogDeps, getIndexedShoeBrands, shoeBrandPath } from '@/catalog/shoes/brands';
import { brandMetaDescription, brandPageHeading } from '@/content/shoeBrands';
import { METHODE } from '@/content/methode';
import { ZAAL } from '@/content/zaal';
import { DEFAULT_DESCRIPTION, SITE_NAME, absoluteUrl } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * Plain-text overview of the pages worth reading, for AI crawlers that look
 * for /llms.txt. Generated from the same content the pages render, so it
 * never lists something that isn't visible on the site.
 */
export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${DEFAULT_DESCRIPTION}`,
    '',
    '## Keuzehulp en methode',
    `- [Stickwijzer](${absoluteUrl('/stickwijzer')}): keuzehulp met drie routes (start, ontwikkel, prestatie).`,
    `- [Schoenwijzer](${absoluteUrl('/hockeyschoenen/wijzer')}): pasadvies voor veld- en zaalhockeyschoenen, met wat je nog moet controleren.`,
    `- [${METHODE.h1}](${absoluteUrl('/methodiek')}): ${METHODE.kernzin}`,
    '',
    '## Kennis',
    ...getAllArticles().map(
      (article) =>
        `- [${article.title}](${absoluteUrl(`/kennis/${article.slug}`)}): ${article.metaDescription}`,
    ),
    ...getAllBlogPosts().map(
      (post) =>
        `- [${post.title}](${absoluteUrl(`/blog/${post.slug}`)}): ${post.metaDescription}`,
    ),
    '',
    '## Catalogus',
    `- [Veldhockeysticks](${absoluteUrl('/sticks')}): specificaties met bron en controledatum per stick.`,
    `- [${ZAAL.title}](${absoluteUrl('/zaalsticks')}): ${ZAAL.metaDescription}`,
    `- [${HOCKEYSCHOENEN.title}](${absoluteUrl('/hockeyschoenen')}): ${HOCKEYSCHOENEN.metaDescription}`,
    ...getIndexedShoeBrands().map(
      (brand) => `- [${brandPageHeading(brand.brand)}](${absoluteUrl(shoeBrandPath(brand.brand))}): ${brandMetaDescription(brand.brand, brandFacts(brand, catalogDeps()))}`,
    ),
    `- [${BLACK_FRIDAY.title}](${absoluteUrl(BLACK_FRIDAY.path)}): ${BLACK_FRIDAY.metaDescription}`,
    `- [Merken](${absoluteUrl('/merken')}): de merken in de catalogus.`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
