import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { visibleCourses } from '@/lib/config'

export const dynamic = 'force-dynamic'

const querySchema = z.object({
  q: z.string().trim().min(1, '关键词不能为空').max(100, '关键词最多 100 字'),
})

type PostRow = {
  slug: string
  title: string
  summary: string
  category: string
  snippet: string
  score: number
}

type ChapterRow = {
  courseSlug: string
  courseTitle: string
  chapterSlug: string
  chapterTitle: string
  snippet: string
  score: number
}

export type SearchHit = {
  kind: 'post' | 'chapter'
  slug: string
  title: string
  summary: string
  snippet: string
  category?: string
  courseSlug?: string
}

/** 片段来自 Markdown 原文，先转义再放回 <mark>，避免正文里的标签被当作 HTML 执行 */
function safeSnippet(raw: string) {
  return raw
    .replace(/<mark>/g, '\u0000')
    .replace(/<\/mark>/g, '\u0001')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\u0000/g, '<mark>')
    .replace(/\u0001/g, '</mark>')
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 从 Markdown 正文截取命中位置附近的一段，去掉 front matter 与语法符号后高亮关键词 */
function excerpt(markdown: string, keyword: string) {
  const plain = markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`_|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  const index = plain.toLowerCase().indexOf(keyword.toLowerCase())
  if (index < 0) return escapeHtml(plain.slice(0, 100)) + (plain.length > 100 ? '…' : '')

  const start = Math.max(0, index - 40)
  const end = Math.min(plain.length, index + keyword.length + 50)
  const raw = `${start > 0 ? '…' : ''}${plain.slice(start, end)}${end < plain.length ? '…' : ''}`
  return escapeHtml(raw).replace(new RegExp(escapeRegExp(escapeHtml(keyword)), 'gi'), (match) => `<mark>${match}</mark>`)
}

type PostShortRow = {
  slug: string
  title: string
  summary: string
  category: string
  contentMd: string
}

type ChapterShortRow = {
  courseSlug: string
  courseTitle: string
  chapterSlug: string
  chapterTitle: string
  contentMd: string
}

/**
 * trigram 分词至少要 3 个字符，中文双字词（如「配置」「缓存」）用 FTS 会零命中。
 * 这里对短词做 LIKE 回退，FTS5 仍是三字以上查询的主路径。
 */
async function shortQueryHits(keyword: string): Promise<SearchHit[]> {
  const escaped = keyword.replace(/[\\%_]/g, (char) => `\\${char}`)
  const like = `%${escaped}%`

  const [posts, chapters] = await Promise.all([
    prisma.$queryRaw<PostShortRow[]>`
      SELECT slug, title, summary, category, content_md AS contentMd
      FROM articles
      WHERE draft = 0
        AND (title LIKE ${like} ESCAPE '\\' OR summary LIKE ${like} ESCAPE '\\' OR content_md LIKE ${like} ESCAPE '\\')
      ORDER BY published_at DESC
      LIMIT 12
    `,
    prisma.$queryRaw<ChapterShortRow[]>`
      SELECT c.slug AS courseSlug, c.title AS courseTitle,
             cc.slug AS chapterSlug, cc.title AS chapterTitle, cc.content_md AS contentMd
      FROM course_chapters cc
      JOIN courses c ON c.id = cc.course_id
      WHERE c.status = 'published'
        AND (cc.title LIKE ${like} ESCAPE '\\' OR cc.content_md LIKE ${like} ESCAPE '\\')
      LIMIT 12
    `,
  ])

  const allowed = new Set(visibleCourses.map((course) => course.slug))

  return [
    ...posts.map((row) => ({
      kind: 'post' as const,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      category: row.category,
      snippet: excerpt(row.contentMd || row.summary, keyword),
    })),
    ...chapters
      .filter((row) => allowed.has(row.courseSlug))
      .slice(0, 8)
      .map((row) => ({
        kind: 'chapter' as const,
        slug: row.chapterSlug,
        title: row.chapterTitle,
        summary: row.courseTitle,
        courseSlug: row.courseSlug,
        snippet: excerpt(row.contentMd, keyword),
      })),
  ]
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({ q: request.nextUrl.searchParams.get('q') ?? '' })
  if (!parsed.success) {
    return NextResponse.json({ error: '关键词不合法', hits: [] }, { status: 400 })
  }

  const keyword = parsed.data.q
  if (keyword.length < 3) {
    try {
      return NextResponse.json({ hits: await shortQueryHits(keyword) })
    } catch {
      return NextResponse.json({ error: '检索失败', hits: [] }, { status: 500 })
    }
  }

  const ftsQuery = `"${keyword.replace(/"/g, '""')}"`

  try {
    const posts = await prisma.$queryRaw<PostRow[]>`
      SELECT a.slug, a.title, a.summary, a.category,
             snippet(article_fts, 2, '<mark>', '</mark>', '…', 12) AS snippet,
             rank AS score
      FROM article_fts
      JOIN articles a ON a.id = article_fts.rowid
      WHERE article_fts MATCH ${ftsQuery} AND a.draft = 0
      ORDER BY rank
      LIMIT 20
    `

    // 课程章节索引可能尚未迁移（旧库），失败时只返回文章结果
    let chapters: ChapterRow[] = []
    try {
      const rows = await prisma.$queryRaw<ChapterRow[]>`
        SELECT c.slug AS courseSlug, c.title AS courseTitle,
               cc.slug AS chapterSlug, cc.title AS chapterTitle,
               snippet(course_chapter_fts, 1, '<mark>', '</mark>', '…', 10) AS snippet,
               rank AS score
        FROM course_chapter_fts
        JOIN course_chapters cc ON cc.id = course_chapter_fts.rowid
        JOIN courses c ON c.id = cc.course_id
        WHERE course_chapter_fts MATCH ${ftsQuery} AND c.status = 'published'
        ORDER BY rank
        LIMIT 12
      `
      const allowed = new Set(visibleCourses.map((course) => course.slug))
      chapters = rows.filter((row) => allowed.has(row.courseSlug)).slice(0, 8)
    } catch {
      chapters = []
    }

    const postHits = posts.map((row) => ({
      kind: 'post' as const,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      category: row.category,
      snippet: safeSnippet(row.snippet),
      score: Number(row.score),
    }))

    const chapterHits = chapters.map((row) => ({
      kind: 'chapter' as const,
      slug: row.chapterSlug,
      title: row.chapterTitle,
      summary: row.courseTitle,
      courseSlug: row.courseSlug,
      snippet: safeSnippet(row.snippet),
      score: Number(row.score),
    }))

    const hits: SearchHit[] = [...postHits, ...chapterHits]
      .sort((a, b) => a.score - b.score)
      .slice(0, 20)
      .map((hit) =>
        hit.kind === 'post'
          ? {
              kind: 'post',
              slug: hit.slug,
              title: hit.title,
              summary: hit.summary,
              category: hit.category,
              snippet: hit.snippet,
            }
          : {
              kind: 'chapter',
              slug: hit.slug,
              title: hit.title,
              summary: hit.summary,
              courseSlug: hit.courseSlug,
              snippet: hit.snippet,
            },
      )

    return NextResponse.json({ hits })
  } catch {
    return NextResponse.json({ error: '检索失败', hits: [] }, { status: 500 })
  }
}
