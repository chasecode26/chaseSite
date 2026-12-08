import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { renderMarkdown } from '@/lib/markdown'
import { isAuthenticated } from '@/lib/session'

const bodySchema = z.object({ markdown: z.string().max(200_000) })

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: '未登录' }, { status: 401 })
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: '参数不合法' }, { status: 400 })

  try {
    const rendered = await renderMarkdown(parsed.data.markdown)
    return NextResponse.json({ html: rendered.html })
  } catch {
    return NextResponse.json({ error: 'Markdown 解析失败，请检查 front matter' }, { status: 400 })
  }
}
