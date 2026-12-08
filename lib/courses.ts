import { prisma } from './db'
import { getCourseEntry, isCourseVisible, visibleCourses, type CourseEntry } from './config'

export type CourseSummary = {
  id: number
  slug: string
  title: string
  subtitle: string
  price: string
  status: string
  chapterCount: number
  entry: CourseEntry
}

/** 按配置顺序返回对外可见的课程；配置里关掉的课程不会出现 */
export async function getVisibleCourses(): Promise<CourseSummary[]> {
  const slugs = visibleCourses.map((course) => course.slug)
  if (slugs.length === 0) return []

  const rows = await prisma.course.findMany({
    where: { slug: { in: slugs }, status: 'published' },
    include: { chapters: { select: { id: true } } },
  })
  const bySlug = new Map(rows.map((row) => [row.slug, row]))

  return visibleCourses.flatMap((entry) => {
    const row = bySlug.get(entry.slug)
    if (!row) return []
    return [
      {
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        price: row.price,
        status: row.status,
        chapterCount: row.chapters.length,
        entry,
      },
    ]
  })
}

/** 课程详情：未在配置中启用的课程视为不存在 */
export async function getVisibleCourse(slug: string) {
  if (!isCourseVisible(slug)) return null
  const course = await prisma.course.findUnique({
    where: { slug },
    include: { chapters: { orderBy: { orderIndex: 'asc' } } },
  })
  if (!course) return null
  return { course, entry: getCourseEntry(slug)! }
}
