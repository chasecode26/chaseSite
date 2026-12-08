'use client'

import { useEffect, useState } from 'react'

export function ViewTracker({ slug, initial }: { slug: string; initial: number }) {
  const [count, setCount] = useState(initial)

  useEffect(() => {
    const key = `view:${slug}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    fetch('/api/views', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ slug }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { count?: number } | null) => {
        if (typeof data?.count === 'number') setCount(data.count)
      })
      .catch(() => undefined)
  }, [slug])

  return <span>{count}</span>
}
