import Link from 'next/link'
import { prisma } from '@/lib/db'
import { siteConfig, visibleCourses } from '@/lib/config'
import { SubscribeForm } from './subscribe-form'

export async function SiteFooter() {
  const year = new Date().getFullYear()
  const slugs = visibleCourses.map((course) => course.slug)
  const courses = slugs.length
    ? await prisma.course.findMany({ where: { slug: { in: slugs } }, select: { slug: true, title: true } })
    : []
  const titles = new Map(courses.map((course) => [course.slug, course.title]))

  return (
    <footer className="mt-24 border-t border-line bg-soft/40">
      <div className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-semibold">新文章，一封邮件</p>
            <p className="mt-1 text-sm text-muted">只在有新内容时通知，不发广告；想退出随时说。</p>
          </div>
          <SubscribeForm />
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent2 text-xs font-bold text-white"
            >
              {siteConfig.author.slice(0, 1)}
            </span>
            <span className="font-semibold tracking-tight">{siteConfig.name}</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-muted">{siteConfig.authorBio}</p>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">课程</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {visibleCourses.map((course) => (
              <li key={course.slug}>
                <Link href={`/courses/${course.slug}`} className="text-muted transition-colors hover:text-accent">
                  {titles.get(course.slug) ?? course.slug}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">订阅与联系</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {siteConfig.socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target={social.href.startsWith('http') ? '_blank' : undefined}
                  rel={social.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="text-muted transition-colors hover:text-accent"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {year} {siteConfig.author} · 内容以 Markdown 原文为准
          </p>
          <p>{siteConfig.icp}</p>
        </div>
      </div>
    </footer>
  )
}
