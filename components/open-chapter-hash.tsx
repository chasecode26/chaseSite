'use client'

import { useEffect } from 'react'

/** 从搜索结果进入课程章节时，自动展开对应的 <details> 并滚动到它 */
export function OpenChapterHash() {
  useEffect(() => {
    const openTarget = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1))
      if (!hash) return
      const element = document.getElementById(hash)
      if (element instanceof HTMLDetailsElement) {
        element.open = true
        element.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
    }
    openTarget()
    window.addEventListener('hashchange', openTarget)
    return () => window.removeEventListener('hashchange', openTarget)
  }, [])

  return null
}
