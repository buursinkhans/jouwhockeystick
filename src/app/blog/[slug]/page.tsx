import type { Metadata } from 'next';
import { absoluteUrl, pageMetadata, SITE_NAME } from '@/lib/site';
import { notFound } from 'next/navigation';
import { getAllBlogPosts, getBlogPostBySlug } from '@/content/blog';
import { ArticleBody } from '@/components/article/ArticleBody';
import { ArticleProductTracking } from '@/components/article/ArticleProductTracking';
import { ArticleMeta } from '@/components/article/ArticleMeta';
import { SourceList } from '@/components/article/SourceList';
import { ScheduledNotice } from '@/components/article/ScheduledNotice';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { authorJsonLd, jsonLdHtml } from '@/lib/jsonLd';

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return {};
  }
  return pageMetadata({
    title: post.seoTitle ?? post.title,
    description: post.metaDescription,
    path: `/blog/${slug}`,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    author: authorJsonLd(post.author),
    publisher: { '@type': 'Organization', name: SITE_NAME },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    description: post.metaDescription,
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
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
          { label: 'Blog', href: '/blog' },
          { label: post.title, href: `/blog/${post.slug}` },
        ]}
      />
      <ScheduledNotice article={post} />
      <h1 className="text-3xl font-bold">{post.title}</h1>
      <div className="mt-2">
        <ArticleMeta article={post} />
      </div>
      <div className="mt-6">
        <ArticleProductTracking sourcePage={`/blog/${post.slug}`} sourcePageType="blog" category="blog">
          <ArticleBody article={post} />
        </ArticleProductTracking>
      </div>
      <SourceList sources={post.sources} />
    </div>
  );
}
