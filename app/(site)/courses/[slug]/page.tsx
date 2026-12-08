import type { Metadata } from 'next'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import matter from 'gray-matter'
import { renderMarkdown } from '@/lib/markdown'
import { getVisibleCourse } from '@/lib/courses'
import { visibleCourses, siteConfig } from '@/lib/config'
import { JsonLd } from '@/components/json-ld'
import { OpenChapterHash } from '@/components/open-chapter-hash'
import { buttonClass } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export const revalidate = 300

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

type Params = Promise<{ slug: string }>

type Highlight = { name: string; desc: string }

/** 构建时预渲染已开放课程 */
export function generateStaticParams() {
  return visibleCourses.map((course) => ({ slug: course.slug }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const result = await getVisibleCourse(slug)
  if (!result) return { title: '课程不存在' }
  return {
    title: result.course.title,
    description: result.course.subtitle,
    alternates: { canonical: `/courses/${slug}` },
    openGraph: {
      title: result.course.title,
      description: result.course.subtitle,
      type: 'article',
      images: [{ url: '/og.png', width: 1200, height: 630, alt: result.course.title }],
    },
  }
}

export default async function CourseDetailPage({ params }: { params: Params }) {
  const { slug } = await params
  const result = await getVisibleCourse(slug)
  if (!result) notFound()
  const { course, entry } = result

  const indexPath = path.join(process.cwd(), 'content', 'courses', slug, 'index.md')
  let introHtml = ''
  let highlights: Highlight[] = []
  try {
    const raw = await fs.readFile(indexPath, 'utf8')
    const parsed = matter(raw)
    highlights = Array.isArray(parsed.data.highlights) ? (parsed.data.highlights as Highlight[]) : []
    introHtml = (await renderMarkdown(raw)).html
  } catch {
    introHtml = `<p>${course.subtitle}</p>`
  }

  const meta = [
    { label: '章节数', value: String(course.chapters.length) },
    { label: '状态', value: course.status === 'published' ? '连载中' : '筹备中' },
    { label: '难度', value: entry.level ?? '—' },
    { label: '周期', value: entry.duration ?? '—' },
    { label: '价格', value: course.price || '免费' },
  ]

  return (
    <div>
      <OpenChapterHash />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: course.title,
          description: course.subtitle,
          url: `${siteUrl}/courses/${slug}`,
          inLanguage: 'zh-CN',
          provider: { '@type': 'Person', name: siteConfig.author, url: siteUrl },
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'online',
            name: course.title,
          },
        }}
      />
      <Link href="/courses" className="text-sm text-muted transition-colors hover:text-accent">
        ← 返回课程列表
      </Link>

      <header className="hero-glow mt-6 -mx-4 rounded-3xl px-4 py-8 sm:-mx-6 sm:px-10 sm:py-12">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent2">{entry.badge}</Badge>
          <Badge tone={course.status === 'published' ? 'accent' : 'neutral'}>
            {course.status === 'published' ? '连载中' : '筹备中'}
          </Badge>
          {entry.tags.map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>

        <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {course.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{course.subtitle}</p>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {meta.map((item) => (
            <div key={item.label} className="card-surface px-4 py-3">
              <dt className="text-xs text-muted">{item.label}</dt>
              <dd className="mt-1 font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight">课程介绍</h2>
          <div className="md-body mt-4" dangerouslySetInnerHTML={{ __html: introHtml }} />

          <h2 id="course-chapters" className="mt-14 scroll-mt-24 text-2xl font-bold tracking-tight">
            章节大纲
          </h2>
          <p className="mt-1 text-sm text-muted">共 {course.chapters.length} 章 · 点击展开查看核心内容</p>
          <div className="mt-5 space-y-3">
            {course.chapters.map((chapter, index) => (
              <details
                key={chapter.id}
                id={`chapter-${chapter.slug}`}
                className="group card-surface scroll-mt-24 overflow-hidden"
                open={index === 0}
              >
                <summary className="flex cursor-pointer items-center gap-3 px-5 py-4 text-sm font-medium marker:content-none">
                  <span className="chapter-index flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-soft text-xs text-muted">
                    {String(chapter.orderIndex).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">{chapter.title}</span>
                  <span
                    className="text-xs text-muted transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  >
                    ▾
                  </span>
                </summary>
                <div
                  className="md-body border-t border-line px-5 py-5"
                  dangerouslySetInnerHTML={{ __html: chapter.contentHtml }}
                />
              </details>
            ))}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card-surface p-5 text-sm">
            <h2 className="text-lg font-semibold">课程信息</h2>
            <dl className="mt-4 space-y-3">
              {meta.map((item) => (
                <div key={item.label} className="flex justify-between gap-3">
                  <dt className="text-muted">{item.label}</dt>
                  <dd className="font-medium">{item.value}</dd>
                </div>
              ))}
            </dl>
            <Link href="#course-chapters" className={buttonClass('default', 'md', 'mt-6 w-full')}>
              从第一章开始
            </Link>
          </div>
        </aside>
      </section>

      {highlights.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">核心亮点</h2>
          <p className="mt-1 text-sm text-muted">
            {highlights.length} 个可验证的工程点，扫一遍就知道这门课覆盖什么
          </p>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {highlights.map((item, index) => (
              <Card key={item.name}>
                <CardContent className="flex gap-3 p-4">
                  <span className="chapter-index mt-0.5 text-xs font-semibold text-accent2">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{item.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="card-surface mt-14 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 className="text-lg font-semibold">准备好动手了吗？</h2>
          <p className="mt-1 text-sm text-muted">从第一章开始，按顺序读完并跑通每段代码。</p>
        </div>
        <Link href="#course-chapters" className={buttonClass('default', 'lg')}>
          从第一章开始
        </Link>
      </section>
    </div>
  )
}
