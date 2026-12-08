'use client'

import { useEffect, useMemo, useState } from 'react'
import { flattenToc, type TocItem } from '@/lib/toc'
import { cn } from '@/lib/utils'

export function TocNav({ toc }: { toc: TocItem[] }) {
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const items = useMemo(() => flattenToc(toc), [toc])

  useEffect(() => {
    if (items.length === 0) return
    setActive(items[0].id)
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-88px 0px -70% 0px', threshold: 0 },
    )
    for (const item of items) {
      const element = document.getElementById(item.id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [items])

  const list = (onNavigate?: () => void) => (
    <nav aria-label="文章目录" className="space-y-1 text-sm">
      {toc.map((item) => (
        <div key={item.id}>
          <a
            href={`#${item.id}`}
            onClick={onNavigate}
            className={cn(
              'block rounded py-1 transition-colors',
              item.depth === 2 ? 'font-medium' : 'pl-3 text-[13px]',
              active === item.id ? 'bg-soft text-accent' : 'text-muted hover:text-foreground',
            )}
          >
            {item.text}
          </a>
          {item.children.map((child) => (
            <a
              key={child.id}
              href={`#${child.id}`}
              onClick={onNavigate}
              className={cn(
                'block rounded py-1 pl-3 text-[13px] transition-colors',
                active === child.id ? 'bg-soft text-accent' : 'text-muted hover:text-foreground',
              )}
            >
              {child.text}
            </a>
          ))}
        </div>
      ))}
    </nav>
  )

  return (
    <>
      <aside className="sticky top-24 hidden max-h-[calc(100vh-8rem)] overflow-y-auto border-l border-line pl-5 lg:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">目录</p>
        {list()}
      </aside>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="打开文章目录"
        className="fixed bottom-5 right-5 z-30 rounded-full border border-line bg-background px-4 py-2 text-sm shadow-lg lg:hidden"
      >
        目录
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)} role="presentation">
          <div
            className="absolute right-0 top-0 h-full w-[80%] max-w-xs overflow-y-auto border-l border-line bg-background p-5"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="文章目录"
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold">文章目录</p>
              <button onClick={() => setOpen(false)} aria-label="关闭目录" className="text-sm text-muted">关闭</button>
            </div>
            {list(() => setOpen(false))}
          </div>
        </div>
      )}
    </>
  )
}
