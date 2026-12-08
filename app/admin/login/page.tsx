import type { Metadata } from 'next'
import { AdminLoginForm } from '@/components/admin-login-form'

export const metadata: Metadata = { title: '后台登录' }

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm py-16">
      <h1 className="text-2xl font-bold tracking-tight">后台登录</h1>
      <p className="mt-2 text-sm text-muted">请输入 ADMIN_PASSWORD 中配置的密码。</p>
      <div className="mt-8 rounded-xl border border-line p-6">
        <AdminLoginForm />
      </div>
    </div>
  )
}
