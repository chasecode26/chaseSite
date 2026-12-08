'use client'

import { useEffect } from 'react'

export function CodeCopy() {
  useEffect(() => {
    const figures = Array.from(
      document.querySelectorAll<HTMLElement>('figure[data-rehype-pretty-code-figure]'),
    )
    const cleanups: (() => void)[] = []

    for (const figure of figures) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'code-copy-btn'
      button.textContent = '复制'
      button.setAttribute('aria-label', '复制代码')
      const onClick = async () => {
        const code = figure.querySelector('code')?.textContent ?? ''
        try {
          await navigator.clipboard.writeText(code)
          button.textContent = '已复制'
        } catch {
          button.textContent = '复制失败'
        }
        window.setTimeout(() => {
          button.textContent = '复制'
        }, 1600)
      }
      button.addEventListener('click', onClick)
      figure.appendChild(button)
      cleanups.push(() => {
        button.removeEventListener('click', onClick)
        button.remove()
      })
    }

    return () => cleanups.forEach((cleanup) => cleanup())
  }, [])

  return null
}
