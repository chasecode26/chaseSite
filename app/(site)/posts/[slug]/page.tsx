import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { TocNav } from '@/components/toc-nav'
import { CodeCopy } from '@/components/code-copy'
import { ViewTracker } from '@/components/view-tracker'
import { JsonLd } from '@/components/json-ld'
import { tocFromHtml } from '@/lib/toc'
import { siteConfig } from '@/lib/config'

export const revalidate = 300

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

type Params = Promise<{ slug: string }>

async function getArticle(slug: string) {
  return prisma.article.findFirst({
    where: { slug, draft: false },
    include: { tags: { include: { tag: true } } },
  })
}

/** 构建时预渲染已发布文章；数据库未初始化时退回按需生成，不阻断构建 */
export async function generateStaticParams() {
  try {
    const posts = await prisma.article.findMany({ where: { draft: false }, select: { slug: true } })
    return posts.map((post) => ({ slug: post.slug }))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const article = await getArticle(slug)
  if (!article) return { title: '文章不存在' }
  const url = `/posts/${slug}`
  return {
    title: article.title,
    description: article.summary,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title: article.title,
      description: article.summary,
      url,
      publishedTime: article.publishedAt.toISOString(),
      tags: article.tags.map((item) => item.tag.name),
      images: [{ url: '/og.png', width: 1200, height: 630, alt: article.title }],
    },
  }
}

export default async function PostDetailPage({ params }: { params: Params }) {
  const { slug } = await params
  const article = await getArticle(slug)
  if (!article) notFound()

  const [prev, next, related] = await Promise.all([
    prisma.article.findFirst({
      where: { draft: false, publishedAt: { lt: article.publishedAt } },
      orderBy: { publishedAt: 'desc' },
      select: { slug: true, title: true },
    }),
    prisma.article.findFirst({
      where: { draft: false, publishedAt: { gt: article.publishedAt } },
      orderBy: { publishedAt: 'asc' },
      select: { slug: true, title: true },
    }),
    prisma.article.findMany({
      where: {
        draft: false,
        id: { not: article.id },
        tags: {
          some: {
            tagId: { in: article.tags.map((item) => item.tagId) },
          },
        },
      },
      take: 3,
      orderBy: { publishedAt: 'desc' },
      select: { slug: true, title: true },
    }),
  ])

  // 目录 id 来自 rehype-slug 生成的正文标题，二者天然一致
  const toc = tocFromHtml(article.contentHtml)

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_220px]">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: article.title,
          description: article.summary,
          datePublished: article.publishedAt.toISOString(),
          dateModified: article.updatedAt.toISOString(),
          author: { '@type': 'Person', name: siteConfig.author },
          publisher: { '@type': 'Person', name: siteConfig.author },
          mainEntityOfPage: `${siteUrl}/posts/${slug}`,
          keywords: article.tags.map((item) => item.tag.name).join(','),
          inLanguage: 'zh-CN',
        }}
      />
      <article className="min-w-0">
        <Link href="/posts" className="text-sm text-muted transition-colors hover:text-accent">
          ← 返回文章列表
        </Link>

        <header className="mt-6 border-b border-line pb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Badge tone="accent">{article.category}</Badge>
            <time dateTime={article.publishedAt.toISOString()}>{formatDate(article.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>{article.readMinutes} 分钟阅读</span>
            <span aria-hidden="true">·</span>
            <span>
              <ViewTracker slug={article.slug} initial={article.viewCount} /> 次阅读
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{article.title}</h1>
          <p className="mt-4 border-l-2 border-accent2 pl-4 text-muted">{article.summary}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {article.tags.map(({ tag }) => (
              <Link
                key={tag.id}
                href={`/posts?tag=${encodeURIComponent(tag.slug)}`}
                className="chip transition-colors hover:border-accent2 hover:text-accent2"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        </header>

        <div className="md-body mt-8" dangerouslySetInnerHTML={{ __html: article.contentHtml }} />
        <CodeCopy />

        <nav className="mt-12 grid gap-3 border-y border-line py-5 text-sm sm:grid-cols-2" aria-label="上一篇下一篇">
          {prev ? (
            <Link href={`/posts/${prev.slug}`} className="card-surface p-4">
              <span className="block text-xs text-muted">上一篇</span>
              <span className="mt-1 block font-medium">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/posts/${next.slug}`} className="card-surface p-4 text-right sm:col-start-2">
              <span className="block text-xs text-muted">下一篇</span>
              <span className="mt-1 block font-medium">{next.title}</span>
            </Link>
          )}
        </nav>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-semibold">相关文章</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link href={`/posts/${item.slug}`} className="text-accent hover:underline">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      <TocNav toc={toc} />
    </div>
  )
}
