import Link from 'next/link'
import { prisma } from '@/lib/db'
import { siteConfig } from '@/lib/config'
import { getVisibleCourses } from '@/lib/courses'
import { formatDate } from '@/lib/utils'
import { buttonClass } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { CourseCard } from '@/components/course-card'

export const revalidate = 300

export default async function HomePage() {
  const [articleCount, courses, recent, first] = await Promise.all([
    prisma.article.count({ where: { draft: false } }),
    getVisibleCourses(),
    prisma.article.findMany({
      where: { draft: false },
      orderBy: { publishedAt: 'desc' },
      take: 5,
      select: { slug: true, title: true, summary: true, category: true, publishedAt: true, readMinutes: true },
    }),
    prisma.article.findFirst({
      where: { draft: false },
      orderBy: { publishedAt: 'asc' },
      select: { publishedAt: true },
    }),
  ])

  const years = first ? Math.max(1, new Date().getFullYear() - first.publishedAt.getFullYear() + 1) : 1
  const stats = [
    { label: '篇文章', value: articleCount },
    { label: '门课程', value: courses.length },
    { label: '年更新', value: years },
  ]

  return (
    <div className="space-y-24">
      <section className="hero-glow -mx-4 rounded-3xl px-4 py-10 sm:-mx-6 sm:px-10 sm:py-16">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium tracking-wide text-muted">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent2" />
          {siteConfig.heroEyebrow}
        </p>

        <h1 className="text-gradient mt-6 max-w-3xl text-3xl font-bold leading-[1.2] tracking-tight sm:text-5xl">
          {siteConfig.heroTitle}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          {siteConfig.heroSubtitle}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/courses" className={buttonClass('default', 'lg')}>
            浏览课程
          </Link>
          <Link href="/posts" className={buttonClass('outline', 'lg')}>
            浏览文章
          </Link>
        </div>

        <dl className="mt-12 grid max-w-2xl grid-cols-3 gap-3 sm:gap-4">
          {stats.map((item) => (
            <div key={item.label} className="card-surface px-4 py-4">
              <dt className="stat-value text-2xl font-bold sm:text-3xl">{item.value}</dt>
              <dd className="mt-1 text-xs text-muted sm:text-sm">{item.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="courses" className="scroll-mt-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">Courses</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">课程精选</h2>
            <p className="mt-2 text-sm text-muted">每门课都围绕一个完整项目展开，按顺序读完能直接落地</p>
          </div>
          <Link href="/courses" className="text-sm font-medium text-accent hover:underline">
            全部课程 →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              slug={course.slug}
              title={course.title}
              subtitle={course.subtitle}
              chapterCount={course.chapterCount}
              price={course.price}
              entry={course.entry}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">Latest</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">最近更新</h2>
          </div>
          <Link href="/posts" className="text-sm font-medium text-accent hover:underline">
            全部文章 →
          </Link>
        </div>

        <div className="divide-y divide-line border-y border-line">
          {recent.map((post) => (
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
                <h3 className="mt-2 text-lg font-semibold leading-snug sm:text-xl">
                  <Link href={`/posts/${post.slug}`} className="transition-colors group-hover:text-accent">
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted">{post.summary}</p>
                <Link
                  href={`/posts/${post.slug}`}
                  className="mt-3 inline-block text-sm font-medium text-accent hover:underline"
                >
                  阅读全文 →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">Start here</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">三种打开方式</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              index: '01',
              title: '博客',
              desc: '按问题检索的短文，记录真实的排查过程与验证数据。',
              href: '/posts',
            },
            {
              index: '02',
              title: '课程',
              desc: '围绕一个完整项目展开的系列章节，按顺序读效果最好。',
              href: '/courses',
            },
            {
              index: '03',
              title: '路线图',
              desc: '从基础到架构的学习顺序，帮你知道下一篇该读什么。',
              href: '/about',
            },
          ].map((item) => (
            <Card key={item.title}>
              <CardContent className="flex h-full flex-col gap-2 p-6">
                <span className="chapter-index text-xs font-semibold text-accent2">{item.index}</span>
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{item.desc}</p>
                <Link href={item.href} className="mt-auto pt-3 text-sm font-medium text-accent hover:underline">
                  查看 →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="card-surface p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent2 text-xl font-bold text-white"
          >
            {siteConfig.author.slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">About</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">关于 {siteConfig.author}</h2>
            <p className="mt-1 text-sm text-muted">{siteConfig.authorRole}</p>
            <p className="mt-4 max-w-2xl text-muted">{siteConfig.authorBio}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {siteConfig.socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target={social.href.startsWith('http') ? '_blank' : undefined}
                  rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="rounded-lg border border-line bg-background px-3 py-1.5 text-sm transition-colors hover:border-accent hover:text-accent"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
