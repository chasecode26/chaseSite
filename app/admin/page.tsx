import Link from 'next/link'
import { prisma } from '@/lib/db'
import { formatDate } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { buttonClass } from '@/components/ui/button'
import { toggleDraftAction } from './actions'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const articles = await prisma.article.findMany({
    orderBy: { updatedAt: 'desc' },
    select: { id: true, slug: true, title: true, category: true, draft: true, updatedAt: true },
  })

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">文章列表</h1>
        <Link href="/admin/posts/new" className={buttonClass('default', 'sm')}>新建文章</Link>
      </div>
      <p className="mt-2 text-sm text-muted">共 {articles.length} 篇 · 保存内容时始终写回 content/ 目录</p>

      <div className="mt-6 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-soft text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">标题</th>
              <th className="px-4 py-3 font-medium">分类</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">更新时间</th>
              <th className="px-4 py-3 font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {articles.map((article) => (
              <tr key={article.id}>
                <td className="px-4 py-3">
                  <span className="font-medium">{article.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{article.slug}</span>
                </td>
                <td className="px-4 py-3 text-muted">{article.category}</td>
                <td className="px-4 py-3">
                  <Badge tone={article.draft ? 'neutral' : 'accent'}>
                    {article.draft ? '已下线' : '已发布'}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted">{formatDate(article.updatedAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/admin/posts/${article.id}/edit`} className="text-accent hover:underline">编辑</Link>
                    <form action={toggleDraftAction}>
                      <input type="hidden" name="id" value={article.id} />
                      <button type="submit" className="text-accent2 hover:underline">
                        {article.draft ? '上线' : '下线'}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
