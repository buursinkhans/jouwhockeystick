import type { Article } from '@/content/types';
import { nlDate } from '@/lib/dates';

export function ArticleMeta({ article }: { article: Article }) {
  return (
    <p className="text-sm text-lijngrijs">
      Door {article.author} · gepubliceerd op{' '}
      <time dateTime={article.publishedAt}>{nlDate(article.publishedAt)}</time>
      {article.updatedAt !== article.publishedAt && (
        <>
          {' '}
          · gewijzigd op{' '}
          <time dateTime={article.updatedAt}>{nlDate(article.updatedAt)}</time>
        </>
      )}
    </p>
  );
}
