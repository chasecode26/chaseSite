'use server'

import { promises as fs } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { SESSION_COOKIE } from '@/lib/session-edge'
import { isAuthenticated } from '@/lib/session'
import { frontMatterSchema } from '@/lib/markdown'
import { syncArticleFile, updateArticleDraft } from '@/lib/content-sync'

const ROOT = process.cwd()

async function ensureAdmin() {
  if (!(await isAuthenticated())) throw new Error('未登录')
}

export async function logoutAction() {
  const store = await cookies()
  store.delete(SESSION_COOKIE)
  redirect('/admin/login')
}

export async function toggleDraftAction(formData: FormData) {
  await ensureAdmin()
  const id = Number(formData.get('id'))
  if (!Number.isInteger(id)) return
  const article = await prisma.article.findUnique({ where: { id }, select: { draft: true, slug: true } })
  if (!article) return
  await updateArticleDraft(id, !article.draft)
  revalidatePath('/admin')
  revalidatePath('/posts')
  revalidatePath(`/posts/${article.slug}`)
  revalidatePath('/')
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
}

export async function saveArticleAction(formData: FormData) {
  await ensureAdmin()
  const id = Number(formData.get('id'))
  const content = String(formData.get('content') ?? '')
  if (!Number.isInteger(id) || content.trim().length === 0) return

  const article = await prisma.article.findUnique({
    where: { id },
    select: { filePath: true, slug: true },
  })
  if (!article) return

  let parsed: ReturnType<typeof matter>
  try {
    parsed = matter(content)
    frontMatterSchema.parse(parsed.data)
  } catch {
    throw new Error('front matter 格式不合法：需要 title、date，tags 必须是数组')
  }

  const filePath = path.join(ROOT, article.filePath)
  await fs.writeFile(filePath, content, 'utf8')
  await syncArticleFile(filePath)
  revalidatePath('/admin')
  revalidatePath(`/posts/${article.slug}`)
  revalidatePath('/posts')
  revalidatePath('/')
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
}

const createSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字').max(120),
  slug: z.string().trim().regex(/^[a-z0-9][a-z0-9-]{1,60}$/, 'slug 只能用小写字母、数字和连字符'),
  category: z.enum(['go', 'ai', 'arch']),
  description: z.string().trim().max(240).optional().default(''),
})

export async function createArticleAction(formData: FormData) {
  await ensureAdmin()
  const parsed = createSchema.safeParse({
    title: formData.get('title'),
    slug: formData.get('slug'),
    category: formData.get('category'),
    description: formData.get('description'),
  })
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? '参数不合法')
  }

  const { title, slug, category, description } = parsed.data
  const filePath = path.join(ROOT, 'content', 'posts', category, `${slug}.md`)
  await fs.mkdir(path.dirname(filePath), { recursive: true })
  const flag = await fs
    .open(filePath, 'wx')
    .then((handle) => handle.close())
    .catch(() => null)
  if (!flag) throw new Error('该 slug 已存在同名文件')

  const body = `## 问题背景\n\n本文记录一次${title}相关的实际问题，从现象、定位到验证过程完整展开。\n\n## 结论\n\n把可复现的步骤和验证数据写在这里。\n`
  const initial = matter.stringify(body, {
    title,
    date: new Date().toISOString().slice(0, 10),
    description,
    tags: [],
    category,
    draft: true,
  })
  await fs.writeFile(filePath, initial, 'utf8')
  await syncArticleFile(filePath)

  const article = await prisma.article.findUnique({ where: { slug }, select: { id: true } })
  revalidatePath('/admin')
  revalidatePath('/posts')
  revalidatePath('/')
  revalidatePath('/rss.xml')
  revalidatePath('/sitemap.xml')
  if (article) redirect(`/admin/posts/${article.id}/edit`)
  redirect('/admin')
}
