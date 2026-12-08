import type { Metadata } from 'next'
import { getVisibleCourses } from '@/lib/courses'
import { CourseCard } from '@/components/course-card'

export const revalidate = 300

export const metadata: Metadata = {
  title: '课程',
  description: '围绕完整项目展开的实战课程，按顺序读完可直接落地。',
}

export default async function CoursesPage() {
  const courses = await getVisibleCourses()

  return (
    <div>
      <header className="hero-glow -mx-4 rounded-3xl px-4 py-10 sm:-mx-6 sm:px-10 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent2">Courses</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">课程</h1>
        <p className="mt-4 max-w-2xl text-muted">
          每门课围绕一个真实项目展开：给出可运行的代码基线、改造前后的验证数据，以及一条从「能跑」到「能上线」的路径。
        </p>
        <p className="mt-6 text-sm text-muted">
          当前开放 <span className="stat-value font-semibold text-foreground">{courses.length}</span> 门
        </p>
      </header>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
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

      <p className="mt-10 text-xs text-muted">
        课程内容来自 content/courses/ 下的 Markdown；展示哪些课程、顺序与卡片标签在 lib/config.ts 的 courseCatalog 中配置。
      </p>
    </div>
  )
}
