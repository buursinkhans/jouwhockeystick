import type { Article, ArticleBlock } from '@/content/types';
import { BowProfileFigure } from './BowProfileFigure';
import { StickPriceExamples } from './StickPriceExamples';
import { InlineText } from './InlineText';
import { ProductLinks } from './ProductLinks';
import { LengthCalculator } from '@/components/length/LengthCalculator';
import Link from '@/components/ui/Link';

/** Body text a size up on a wide screen, where the column is wider. */
const PROSE = 'leading-relaxed text-inkt/80 lg:text-[1.0625rem]';

/** Tables and the calculator are wider than the text column on a wide screen, evenly on both sides. */
const WIDE = 'lg:-mx-16';

function Block({ block }: { block: ArticleBlock }) {
  if (typeof block === 'string') {
    return (
      <p className={`mt-3 ${PROSE}`}>
        <InlineText text={block} />
      </p>
    );
  }

  switch (block.type) {
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List
          className={`mt-3 space-y-1.5 pl-6 ${PROSE} ${
            block.ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {block.items.map((item) => (
            <li key={item}>
              <InlineText text={item} />
            </li>
          ))}
        </List>
      );
    }
    case 'table':
      return (
        <div className={`mt-5 overflow-x-auto rounded-xl border border-rand ${WIDE}`}>
          <table className="w-full text-left text-sm sm:text-base">
            <thead className="bg-krijt">
              <tr>
                {block.columns.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="px-3 py-2 align-bottom font-semibold sm:px-5 sm:py-3"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr
                  key={row.map((cell) => (typeof cell === 'string' ? cell : cell.text)).join('|')}
                  className="border-t border-rand even:bg-krijt/50"
                >
                  {row.map((cell, index) => (
                    <td
                      key={index}
                      className="px-3 py-2 align-top text-inkt/80 sm:px-5 sm:py-3"
                    >
                      {typeof cell === 'string' ? (
                        <InlineText text={cell} />
                      ) : (
                        <>
                          <InlineText text={cell.text} />
                          <span className="block text-xs text-lijngrijs sm:ml-2 sm:inline sm:text-sm">{cell.note}</span>
                          {cell.links && (
                            // Stacked on a phone, side by side where the column has room.
                            <span className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:gap-x-5">
                              {cell.links.map((link) => (
                                <Link
                                  key={link.href}
                                  href={link.href}
                                  data-component="lengtetabel"
                                  className="py-1 whitespace-nowrap text-veld underline underline-offset-2 hover:text-inkt"
                                >
                                  {link.label}
                                </Link>
                              ))}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'callout':
      return (
        <p role="note" className="mt-4 rounded-2xl border border-rand bg-krijt p-4 text-sm leading-relaxed text-inkt">
          <InlineText text={block.text} />
        </p>
      );
    case 'note':
      return (
        <p className="mt-6 border-t border-rand pt-4 text-sm leading-relaxed text-lijngrijs">
          <InlineText text={block.text} />
        </p>
      );
    case 'productLinks':
      return <ProductLinks block={block} />;
    case 'lengthCalculator':
      return (
        <div className={WIDE}>
          <LengthCalculator />
        </div>
      );
    case 'figure':
      return <BowProfileFigure />;
    case 'stickPrices':
      return <StickPriceExamples />;
  }
}

export function ArticleBody({ article }: { article: Article }) {
  return (
    <div className="max-w-none space-y-6">
      <p className="lead">
        <InlineText text={article.intro} />
      </p>
      {article.sections.map((section) => {
        const Heading = section.level === 2 ? 'h2' : 'h3';
        const headingClass =
          section.level === 2
            ? 'text-2xl font-bold mt-8'
            : 'text-xl font-semibold mt-6';
        return (
          <div key={section.heading}>
            <Heading id={section.id} className={section.id ? `${headingClass} scroll-mt-24` : headingClass}>
              {section.heading}
            </Heading>
            {section.body.map((block, index) => (
              <Block key={index} block={block} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
