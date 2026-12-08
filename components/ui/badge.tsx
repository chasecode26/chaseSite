import * as React from 'react'
import { cn } from '@/lib/utils'

export function Badge({
  className,
  tone = 'neutral',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'accent' | 'accent2' }) {
  const tones = {
    neutral: 'bg-soft text-muted border-line',
    accent: 'bg-accent-soft text-accent border-transparent dark:bg-blue-950 dark:text-blue-300',
    accent2: 'bg-accent2-soft text-accent2 border-transparent dark:bg-teal-950 dark:text-teal-300',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium leading-5',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}
