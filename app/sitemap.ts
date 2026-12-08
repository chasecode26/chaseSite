import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/db'
import { visibleCourses } from '@/lib/config'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
  const now = new Date()

  let posts: { slug: string; updatedAt: Date }[] = []
  try {
    posts = await prisma.article.findMany({
      where: { draft: false },
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: 'desc' },
    })
  } catch {
    // 数据库还没初始化时只输出静态路由，避免构建失败
  }

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/posts`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/courses`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    ...posts.map((post) => ({
      url: `${base}/posts/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...visibleCourses.map((course) => ({
      url: `${base}/courses/${course.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
