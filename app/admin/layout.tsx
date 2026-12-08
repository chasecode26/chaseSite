import Link from 'next/link'
import { logoutAction } from './actions'

// 鉴权统一由 middleware 处理（/admin/login 除外），避免登录页被布局重定向形成自循环
export const dynamic = 'force-dynamic'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-5 border-b border-line pb-4 text-sm">
        <span className="font-semibold">后台管理</span>
        <Link href="/admin" className="text-muted hover:text-accent">文章列表</Link>
        <Link href="/admin/posts/new" className="text-muted hover:text-accent">新建文章</Link>
        <Link href="/" className="text-muted hover:text-accent">查看站点</Link>
        <form action={logoutAction} className="ml-auto">
          <button type="submit" className="rounded-lg border border-line px-3 py-1.5 text-muted hover:border-accent hover:text-accent">
            退出登录
          </button>
        </form>
      </div>
      {children}
    </div>
  )
}
