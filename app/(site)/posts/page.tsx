import Link from 'next/link'
import { prisma } from '@/lib/db'
import { siteConfig } from '@/lib/config'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

// 带 searchParams 的页面本身按请求渲染，这里不做额外声明

type SearchParams = Promise<{ category?: string; tag?: string; page?: string }>

const PAGE_SIZE = 10

export default async function PostsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const category = siteConfig.categories.some((item) => item.value === params.category)
    ? params.category!
    : 'all'
  const tag = params.tag?.trim() || ''
  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1)

  const where = {
    draft: false,
    ...(category !== 'all' ? { category } : {}),
    ...(tag ? { tags: { some: { tag: { slug: tag } } } } : {}),
  }

  const [posts, total, allTags] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        slug: true,
        title: true,
        summary: true,
        publishedAt: true,
        readMinutes: true,
        category: true,
        tags: { select: { tag: { select: { name: true, slug: true } } } },
      },
    }),
    prisma.article.count({ where }),
    prisma.tag.findMany({
      where: { articles: { some: { article: { draft: false } } } },
      orderBy: { name: 'asc' },
      select: { name: true, slug: true, _count: { select: { articles: true } } },
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const buildHref = (nextPage: number) => {
    const search = new URLSearchParams()
    if (category !== 'all') search.set('category', category)
    if (tag) search.set('tag', tag)
    if (nextPage > 1) search.set('page', String(nextPage))
    const query = search.toString()
    return `/posts${query ? `?${query}` : ''}`
  }
  const switchCategory = (value: string) => {
    const search = new URLSearchParams()
    if (value !== 'all') search.set('category', value)
    if (tag) search.set('tag', tag)
    const query = search.toString()
    return `/posts${query ? `?${query}` : ''}`
  }

  return (
    <div>
      <header className="hero-glow -mx-4 rounded-3xl px-4 py-10 sm:-mx-6 sm:px-10 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">Posts</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">文章</h1>
        <p className="mt-4 max-w-2xl text-muted">
          共 <span className="stat-value font-semibold text-foreground">{total}</span> 篇 · 全部内容来自 content/ 目录下的 Markdown 原文
        </p>
      </header>

      <div className="mt-10 flex flex-wrap gap-2">
        {siteConfig.categories.map((item) => (
          <Link
            key={item.value}
            href={switchCategory(item.value)}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              category === item.value
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-surface text-muted hover:border-accent hover:text-accent'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href={switchCategory(category)}
          className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
            tag ? 'border-line text-muted hover:text-accent' : 'border-accent text-accent'
          }`}
        >
          全部标签
        </Link>
        {allTags.map((item) => (
          <Link
            key={item.slug}
            href={`/posts?${new URLSearchParams({
              ...(category !== 'all' ? { category } : {}),
              tag: item.slug,
            }).toString()}`}
            className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
              tag === item.slug
                ? 'border-accent2 text-accent2'
                : 'border-line text-muted hover:border-accent2 hover:text-accent2'
            }`}
          >
            {item.name} <span className="opacity-60">{item._count.articles}</span>
          </Link>
        ))}
      </div>

      <div className="mt-10 divide-y divide-line border-y border-line">
        {posts.length === 0 && <p className="py-12 text-center text-sm text-muted">当前筛选条件下没有文章</p>}
        {posts.map((post) => (
          <article
            key={post.slug}
            className="row-hover group grid gap-2 px-3 py-6 md:grid-cols-[120px_minmax(0,1fr)] md:gap-8"
          >
            <div className="text-xs text-muted md:pt-1.5">
              <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <Badge tone="accent">{post.category}</Badge>
                <span>{post.readMinutes} 分钟阅读</span>
              </div>
              <h2 className="mt-2 text-xl font-semibold leading-snug">
                <Link href={`/posts/${post.slug}`} className="transition-colors group-hover:text-accent">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm text-muted">{post.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {post.tags.map(({ tag: t }) => (
                  <Link
                    key={t.slug}
                    href={`/posts?tag=${encodeURIComponent(t.slug)}`}
                    className="text-xs text-accent2 hover:underline"
                  >
                    #{t.name}
                  </Link>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-3 text-sm" aria-label="分页">
          {page > 1 ? (
            <Link
              href={buildHref(page - 1)}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 hover:border-accent"
            >
              上一页
            </Link>
          ) : (
            <span className="rounded-lg border border-line px-3 py-1.5 opacity-40">上一页</span>
          )}
          <span className="text-muted">
            {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildHref(page + 1)}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 hover:border-accent"
            >
              下一页
            </Link>
          ) : (
            <span className="rounded-lg border border-line px-3 py-1.5 opacity-40">下一页</span>
          )}
        </nav>
      )}
    </div>
  )
}
