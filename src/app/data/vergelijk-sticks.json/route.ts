import { getAllProducts } from '@/catalog';
import { toStickOption } from '@/catalog/compareOptions';

/**
 * Every stick a visitor can pick on /vergelijk, as slug, name and brand. The
 * page renders only the hand-checked sticks and the chosen ones, and loads
 * this list once for the rest (src/components/compare/CompareForm.tsx).
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(getAllProducts(new Date(), { includeImported: true }).map(toStickOption), {
    // Data for the page, not a page for search results.
    headers: { 'X-Robots-Tag': 'noindex' },
  });
}
