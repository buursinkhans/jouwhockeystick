import type { Metadata } from 'next';
import { absoluteUrl, pageMetadata, SITE_NAME } from '@/lib/site';
import { notFound } from 'next/navigation';
import { getAllArticles, getArticleBySlug } from '@/content';
import { ArticleBody } from '@/components/article/ArticleBody';
import { ArticleProductTracking } from '@/components/article/ArticleProductTracking';
import { themeOf } from '@/content/kennisThemes';
import { ArticleMeta } from '@/components/article/ArticleMeta';
import { SourceList } from '@/components/article/SourceList';
import { ScheduledNotice } from '@/components/article/ScheduledNotice';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { authorJsonLd, jsonLdHtml } from '@/lib/jsonLd';

export function generateStaticParams() {
  return getAllArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return {};
  }
  return pageMetadata({
    title: article.seoTitle ?? article.title,
    description: article.metaDescription,
    path: `/kennis/${slug}`,
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    author: authorJsonLd(article.author),
    publisher: { '@type': 'Organization', name: SITE_NAME },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    description: article.metaDescription,
    mainEntityOfPage: absoluteUrl(`/kennis/${article.slug}`),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Kennisbank', href: '/kennis' },
          { label: article.title, href: `/kennis/${article.slug}` },
        ]}
      />
      <ScheduledNotice article={article} />
      <h1 className="text-3xl font-bold">{article.title}</h1>
      <div className="mt-2">
        <ArticleMeta article={article} />
      </div>
      <div className="mt-6">
        <ArticleProductTracking sourcePage={`/kennis/${article.slug}`} sourcePageType="kennis" category={themeOf(article.slug)}>
          <ArticleBody article={article} />
        </ArticleProductTracking>
      </div>
      <SourceList sources={article.sources} />
    </div>
  );
}
