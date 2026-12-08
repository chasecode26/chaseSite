'use client'

import { useState } from 'react'

type Status = 'idle' | 'loading' | 'done' | 'error'

export function SubscribeForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'loading') return
    setStatus('loading')
    setMessage('')

    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = (await response.json()) as { ok?: boolean; message?: string; error?: string }
      if (response.ok && data.ok) {
        setStatus('done')
        setMessage(data.message ?? '订阅成功')
        setEmail('')
      } else {
        setStatus('error')
        setMessage(data.error ?? '订阅失败，请稍后再试')
      }
    } catch {
      setStatus('error')
      setMessage('网络异常，请稍后再试')
    }
  }

  return (
    <div className="w-full sm:max-w-sm">
      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor="subscribe-email" className="sr-only">
          邮箱地址
        </label>
        <input
          id="subscribe-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm outline-none transition-colors placeholder:text-muted focus:border-accent"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="h-10 shrink-0 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {status === 'loading' ? '提交中…' : '订阅'}
        </button>
      </form>
      <p
        aria-live="polite"
        className={`mt-2 min-h-[1.25rem] text-xs ${status === 'error' ? 'text-red-600 dark:text-red-400' : 'text-muted'}`}
      >
        {message}
      </p>
    </div>
  )
}
