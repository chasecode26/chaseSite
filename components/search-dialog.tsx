'use client'

import { useEffect, useRef, useState } from 'react'

type SearchHit = {
  kind: 'post' | 'chapter'
  slug: string
  title: string
  summary: string
  snippet: string
  category?: string
  courseSlug?: string
}

export function SearchDialog() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [active, setActive] = useState(0)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
      return () => {
        window.clearTimeout(timer)
        document.body.style.overflow = ''
      }
    }
  }, [open])

  useEffect(() => {
    if (!open || q.trim().length === 0) {
      setHits([])
      return
    }
    let cancelled = false
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`)
        const data = (await response.json()) as { hits?: SearchHit[] }
        if (!cancelled) {
          setHits(data.hits ?? [])
          setActive(0)
        }
      } catch {
        if (!cancelled) setHits([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [q, open])

  function go(hit: SearchHit) {
    setOpen(false)
    window.location.href =
      hit.kind === 'chapter'
        ? `/courses/${hit.courseSlug}#chapter-${hit.slug}`
        : `/posts/${hit.slug}`
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((value) => Math.min(value + 1, hits.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((value) => Math.max(value - 1, 0))
    } else if (event.key === 'Enter' && hits[active]) {
      event.preventDefault()
      go(hits[active])
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="搜索文章"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="hidden sm:inline">搜索</span>
        <kbd className="hidden rounded border border-line px-1 text-[10px] sm:inline">⌘K</kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh]"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-line bg-background shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="文章搜索"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="text-muted">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={inputRef}
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="搜索文章或课程章节，例如：内存泄漏"
                className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
                aria-label="搜索关键词"
              />
              <button onClick={() => setOpen(false)} className="text-xs text-muted hover:text-foreground" aria-label="关闭搜索">
                ESC
              </button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {loading && <p className="px-3 py-6 text-center text-sm text-muted">检索中…</p>}
              {!loading && q.trim() && hits.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-muted">没有找到匹配的文章</p>
              )}
              {!loading && !q.trim() && (
                <p className="px-3 py-6 text-center text-sm text-muted">输入关键词开始检索，支持中文片段</p>
              )}
              {hits.map((hit, index) => (
                <button
                  key={`${hit.kind}-${hit.slug}`}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(hit)}
                  className={`block w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                    index === active ? 'bg-soft' : 'hover:bg-soft'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="rounded border border-line px-1.5 py-0.5 text-[10px] font-medium text-muted">
                      {hit.kind === 'chapter' ? '课程' : '文章'}
                    </span>
                    <span className="block text-sm font-semibold">{hit.title}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {hit.kind === 'chapter' && hit.summary ? `${hit.summary} · ` : ''}
                    <span
                      className="[&_mark]:bg-accent-soft [&_mark]:font-semibold [&_mark]:text-accent"
                      dangerouslySetInnerHTML={{ __html: hit.snippet }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
