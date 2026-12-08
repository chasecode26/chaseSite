import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import type { CourseEntry } from '@/lib/config'

type CourseCardProps = {
  slug: string
  title: string
  subtitle: string
  chapterCount: number
  price?: string
  entry?: CourseEntry
}

/** 课程卡片：整卡可点，标签与难度信息来自 lib/config 的课程配置 */
export function CourseCard({ slug, title, subtitle, chapterCount, price, entry }: CourseCardProps) {
  const tags = entry?.tags ?? []

  return (
    <Link href={`/courses/${slug}`} className="card-surface group flex flex-col p-6">
      <div className="flex items-center justify-between gap-3">
        <Badge tone="accent2">{entry?.badge ?? '实战课'}</Badge>
        <span className="text-xs text-muted">{chapterCount} 个章节</span>
      </div>

      <h3 className="mt-4 text-xl font-semibold leading-snug tracking-tight transition-colors group-hover:text-accent">
        {title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{subtitle}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {entry?.level && <span className="chip">难度 · {entry.level}</span>}
        {entry?.duration && <span className="chip">周期 · {entry.duration}</span>}
        {tags.map((tag) => (
          <span key={tag} className="chip">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-sm">
        <span className="font-medium text-accent">
          查看详情
          <span aria-hidden="true" className="ml-1 inline-block transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </span>
        {price && <span className="text-muted">{price}</span>}
      </div>
    </Link>
  )
}
