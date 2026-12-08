import { promises as fs } from 'node:fs'
import path from 'node:path'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/db'
import { AdminEditor } from '@/components/admin-editor'
import { saveArticleAction } from '@/app/admin/actions'

export const dynamic = 'force-dynamic'

type Params = Promise<{ id: string }>

export default async function EditPostPage({ params }: { params: Params }) {
  const { id } = await params
  const article = await prisma.article.findUnique({
    where: { id: Number(id) },
    select: { id: true, slug: true, filePath: true },
  })
  if (!article || !Number.isInteger(Number(id))) notFound()

  let initial = ''
  try {
    initial = await fs.readFile(path.join(process.cwd(), article.filePath), 'utf8')
  } catch {
    notFound()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">编辑：{article.slug}</h1>
      <p className="mt-2 text-sm text-muted">保存后磁盘上的 .md 文件与数据库会同时更新，前台刷新即可看到正文变化。</p>
      <div className="mt-6">
        <AdminEditor id={article.id} slug={article.slug} initial={initial} action={saveArticleAction} />
      </div>
    </div>
  )
}
