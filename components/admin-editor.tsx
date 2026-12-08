'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  id: number
  slug: string
  initial: string
  action: (formData: FormData) => Promise<void>
}

export function AdminEditor({ id, slug, initial, action }: Props) {
  const [content, setContent] = useState(initial)
  const [html, setHtml] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ markdown: content }),
        })
        if (!response.ok) return
        const data = (await response.json()) as { html?: string }
        if (!cancelled) setHtml(data.html ?? '')
      } catch {
        if (!cancelled) setMessage('预览生成失败')
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [content])

  return (
    <form action={action} onSubmit={() => setMessage('正在保存…')} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <label htmlFor="markdown" className="mb-2 block text-sm font-medium">
            Markdown 源码 · content/posts/{slug}.md
          </label>
          <textarea
            id="markdown"
            name="content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            spellCheck={false}
            className="h-[70vh] w-full resize-y rounded-lg border border-line bg-background p-4 font-mono text-[13px] leading-6 outline-none focus:border-accent"
          />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">实时预览</p>
          <div className="md-body h-[70vh] overflow-y-auto rounded-lg border border-line p-4" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit">保存到 Markdown 文件</Button>
        <span className="text-sm text-muted" role="status">{message}</span>
      </div>
    </form>
  )
}
