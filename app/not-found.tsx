import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-24 text-center">
      <p className="text-sm font-medium uppercase tracking-widest text-accent">404</p>
      <h1 className="mt-3 text-3xl font-bold">这里没有内容</h1>
      <p className="mt-3 text-muted">文章可能已经下线，或者链接写错了。</p>
      <Link href="/posts" className="mt-6 inline-block text-accent hover:underline">去看看文章列表 →</Link>
    </div>
  )
}
