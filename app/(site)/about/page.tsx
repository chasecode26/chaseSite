import Link from 'next/link'
import type { Metadata } from 'next'
import { siteConfig } from '@/lib/config'
import { getVisibleCourses } from '@/lib/courses'

export const revalidate = 300

export const metadata: Metadata = {
  title: '关于',
  description: siteConfig.authorBio,
  alternates: { canonical: '/about' },
}

export default async function AboutPage() {
  const courses = await getVisibleCourses()

  return (
    <div className="mx-auto max-w-3xl">
      <header className="hero-glow -mx-4 rounded-3xl px-4 py-10 sm:-mx-6 sm:px-10 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">About</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">关于</h1>
        <div className="mt-6 flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent2 text-xl font-bold text-white"
          >
            {siteConfig.author.slice(0, 1)}
          </span>
          <div>
            <p className="text-lg font-semibold">{siteConfig.author}</p>
            <p className="text-sm text-muted">{siteConfig.authorRole}</p>
            <p className="mt-3 max-w-2xl leading-relaxed text-muted">{siteConfig.authorBio}</p>
          </div>
        </div>
      </header>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">这个站点怎么运作</h2>
        <p className="mt-3 leading-relaxed text-muted">
          所有正文都存放在 content/ 目录下的 Markdown 文件中，站点启动时由同步脚本把元数据、阅读时长与检索索引写入 SQLite。
          数据库可以随时删掉重建，内容本身不会因为数据库故障而丢失。
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">怎么读效率最高</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              index: '01',
              title: '解决具体问题',
              desc: '从文章列表按分类或标签筛选，直接定位排查过程。',
              href: '/posts',
              cta: '去文章列表',
            },
            {
              index: '02',
              title: '系统补工程能力',
              desc: '从课程第一章开始，按顺序读完并跑通代码。',
              href: '/courses',
              cta: '去课程',
            },
            {
              index: '03',
              title: '看我怎么取舍',
              desc: '读架构分类下的复盘文章，理解方案背后的约束。',
              href: '/posts?category=arch',
              cta: '看架构复盘',
            },
          ].map((item) => (
            <li key={item.index} className="card-surface flex flex-col p-5">
              <span className="chapter-index text-xs font-semibold text-accent2">{item.index}</span>
              <h3 className="mt-2 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
              <Link href={item.href} className="mt-auto pt-3 text-sm font-medium text-accent hover:underline">
                {item.cta} →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">在售课程</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {courses.map((course) => (
            <li key={course.slug}>
              <Link href={`/courses/${course.slug}`} className="text-accent hover:underline">
                {course.title}
              </Link>
              <span className="ml-2 text-muted">{course.entry.tags.join(' · ')}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">联系</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {siteConfig.socials.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target={social.href.startsWith('http') ? '_blank' : undefined}
              rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm transition-colors hover:border-accent hover:text-accent"
            >
              {social.label}
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
