import { promises as fs } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { prisma } from './db'
import { renderMarkdown, toDate } from './markdown'
import { slugify } from './utils'

export type SyncSummary = {
  created: number
  updated: number
  offline: number
  tags: number
}

type ParsedArticle = {
  slug: string
  title: string
  summary: string
  contentMd: string
  contentHtml: string
  category: string
  draft: boolean
  readMinutes: number
  publishedAt: Date
  filePath: string
  tags: string[]
}

const ROOT = process.cwd()
const POSTS_DIR = path.join(ROOT, 'content', 'posts')
const COURSES_DIR = path.join(ROOT, 'content', 'courses')

const toRel = (file: string) => path.relative(ROOT, file).replace(/\\/g, '/')

async function walkMarkdown(dir: string): Promise<string[]> {
  let entries: import('node:fs').Dirent[] = []
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const out: string[] = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walkMarkdown(full)))
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full)
  }
  return out
}

export async function parseArticleFile(filePath: string): Promise<ParsedArticle> {
  const raw = await fs.readFile(filePath, 'utf8')
  const rendered = await renderMarkdown(raw)
  const slug = path.basename(filePath, '.md')
  const folder = path.basename(path.dirname(filePath))
  const category = rendered.meta.category?.trim() || folder
  return {
    slug,
    title: rendered.meta.title,
    summary: rendered.summary,
    contentMd: raw,
    contentHtml: rendered.html,
    category,
    draft: rendered.meta.draft,
    readMinutes: rendered.readMinutes,
    publishedAt: toDate(rendered.meta.date),
    filePath: toRel(filePath),
    tags: rendered.meta.tags,
  }
}

function tagsInput(tags: string[], isUpdate: boolean) {
  // tags 是显式中间表 ArticleTag[]，须通过 tag 关系的 connectOrCreate 关联
  const create = tags.map((name) => ({
    tag: {
      connectOrCreate: {
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name) },
      },
    },
  }))
  return isUpdate ? { deleteMany: {}, create } : { create }
}

function articleUpsertArgs(record: ParsedArticle) {
  const common = {
    title: record.title,
    summary: record.summary,
    contentMd: record.contentMd,
    contentHtml: record.contentHtml,
    category: record.category,
    draft: record.draft,
    readMinutes: record.readMinutes,
    publishedAt: record.publishedAt,
    filePath: record.filePath,
  }
  return {
    where: { slug: record.slug },
    create: { slug: record.slug, ...common, tags: tagsInput(record.tags, false) },
    update: { ...common, tags: tagsInput(record.tags, true) },
  }
}

/** 单篇同步：后台保存文章后复用，保证「文件 → 数据库」只有一条路径 */
export async function syncArticleFile(filePath: string): Promise<'created' | 'updated'> {
  const record = await parseArticleFile(filePath)
  const existing = await prisma.article.findUnique({
    where: { slug: record.slug },
    select: { id: true },
  })
  await prisma.$transaction([
    prisma.article.upsert(articleUpsertArgs(record)),
    prisma.tag.deleteMany({ where: { articles: { none: {} } } }),
  ])
  return existing ? 'updated' : 'created'
}

async function syncCourses(files: string[]) {
  const courseDirs = new Set(files.map((file) => path.dirname(path.dirname(file))))
  const operations: PrismaPromiseLike[] = []

  for (const dir of courseDirs) {
    const indexFile = path.join(dir, 'index.md')
    let raw: string
    try {
      raw = await fs.readFile(indexFile, 'utf8')
    } catch {
      continue
    }
    const { data } = matter(raw)
    const slug = path.basename(dir)
    const chapterFiles = files
      .filter((file) => path.dirname(path.dirname(file)) === dir && path.basename(file) !== 'index.md')
      .sort((a, b) => path.basename(a).localeCompare(path.basename(b)))

    const chapters: {
      title: string
      slug: string
      orderIndex: number
      contentMd: string
      contentHtml: string
    }[] = []

    for (let i = 0; i < chapterFiles.length; i++) {
      const file = chapterFiles[i]
      const chapterRaw = await fs.readFile(file, 'utf8')
      const rendered = await renderMarkdown(chapterRaw)
      const base = path.basename(file, '.md')
      const order = Number.parseInt(base.match(/^(\d+)-/)?.[1] ?? '', 10)
      chapters.push({
        title: rendered.meta.title,
        slug: base.replace(/^\d+-/, ''),
        orderIndex: Number.isFinite(order) ? order : i + 1,
        contentMd: chapterRaw,
        contentHtml: rendered.html,
      })
    }

    const courseData = {
      title: String(data.title ?? slug),
      subtitle: String(data.subtitle ?? ''),
      price: String(data.price ?? ''),
      status: String(data.status ?? 'published'),
      cover: String(data.cover ?? ''),
    }

    operations.push(
      prisma.course.upsert({
        where: { slug },
        create: { slug, ...courseData, chapters: { create: chapters } },
        update: {
          ...courseData,
          chapters: {
            deleteMany: {},
            create: chapters,
          },
        },
      }),
    )
  }
  return operations
}

// Prisma 事务数组的元素类型由工具函数推导，这里仅作结构约束
type PrismaPromiseLike = ReturnType<typeof prisma.course.upsert>

/** 后台切换上下线时，先把状态写回 Markdown，再刷新数据库，保持文件唯一真源 */
export async function updateArticleDraft(id: number, draft: boolean) {
  const article = await prisma.article.findUnique({ where: { id }, select: { filePath: true } })
  if (!article) return
  const filePath = path.join(ROOT, article.filePath)
  const raw = await fs.readFile(filePath, 'utf8')
  const parsed = matter(raw)
  await fs.writeFile(filePath, matter.stringify(parsed.content, { ...parsed.data, draft }), 'utf8')
  await syncArticleFile(filePath)
}

/** 全量扫描 content/ 并以 slug 为唯一键 upsert；文件消失的文章只下线不删除 */
export async function syncAllContent(): Promise<SyncSummary> {
  const postFiles = await walkMarkdown(POSTS_DIR)
  const courseFiles = await walkMarkdown(COURSES_DIR)
  const records = await Promise.all(postFiles.map(parseArticleFile))
  const courseOps = await syncCourses(courseFiles)

  const existing = await prisma.article.findMany({ select: { slug: true } })
  const existingSlugs = new Set(existing.map((row) => row.slug))
  const currentSlugs = records.map((record) => record.slug)

  const created = records.filter((record) => !existingSlugs.has(record.slug)).length
  const updated = records.length - created
  const offline = await prisma.article.count({
    where: { slug: { notIn: currentSlugs }, draft: false },
  })

  const offlineOp = prisma.article.updateMany({
    where: { slug: { notIn: currentSlugs }, draft: false },
    data: { draft: true },
  })
  const orphanTagsOp = prisma.tag.deleteMany({ where: { articles: { none: {} } } })

  await prisma.$transaction([
    ...records.map((record) => prisma.article.upsert(articleUpsertArgs(record))),
    ...courseOps,
    offlineOp,
    orphanTagsOp,
  ])

  const tagCount = await prisma.tag.count()
  return { created, updated, offline, tags: tagCount }
}
