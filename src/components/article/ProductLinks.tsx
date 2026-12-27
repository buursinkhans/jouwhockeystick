import Link from '@/components/ui/Link';
import { productTargetCount, productTargetHref } from '@/catalog/productLinks';
import type { ArticleBlock } from '@/content/types';

type Block = Extract<ArticleBlock, { type: 'productLinks' }>;

/**
 * The quiet step from advice to products: a short heading and plain text links
 * to filtered lists, with the number of results where it cannot differ from
 * the list. Server-rendered, so the links are in the HTML.
 */
export function ProductLinks({ block }: { block: Block }) {
  const links = block.links
    .map((link) => ({ label: link.label, href: productTargetHref(link.to), count: productTargetCount(link.to) }))
    .filter((link) => link.count !== 0);
  if (links.length === 0) return null;
  return (
    <div data-component="productblok" className="mt-4 border-l-4 border-rand pl-4">
      {block.title && <p className="font-semibold text-inkt">{block.title}</p>}
      {block.text && <p className="mt-1 text-sm leading-relaxed text-inkt/80">{block.text}</p>}
      <ul className="mt-1">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="inline-flex min-h-11 items-center gap-1 font-medium text-veld underline underline-offset-2 hover:text-inkt">
              {link.label}
              {link.count !== undefined && ` (${link.count})`}
              <span aria-hidden="true" className="inline-block">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
