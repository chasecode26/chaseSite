import Link from 'next/link'
import { SearchDialog } from './search-dialog'
import { ThemeToggle } from './theme-toggle'
import { siteConfig } from '@/lib/config'

const nav = [
  { href: '/', label: '首页' },
  { href: '/posts', label: '文章' },
  { href: '/courses', label: '课程' },
  { href: '/about', label: '关于' },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label={siteConfig.name}>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent2 text-sm font-bold text-white shadow-sm"
          >
            {siteConfig.author.slice(0, 1)}
          </span>
          <span className="text-[15px] font-semibold tracking-tight transition-colors group-hover:text-accent">
            {siteConfig.name}
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 text-sm md:flex" aria-label="主导航">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-muted transition-colors hover:bg-soft hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchDialog />
          <ThemeToggle />
        </div>
      </div>

      {/* 移动端导航：不做抽屉，直接铺一行，避免首屏被遮挡 */}
      <nav
        aria-label="移动端导航"
        className="flex items-center gap-1 overflow-x-auto border-t border-line px-4 py-2 text-sm md:hidden"
      >
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-md px-3 py-1 text-muted transition-colors hover:bg-soft hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
