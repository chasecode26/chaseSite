import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { clientIp } from '@/lib/request-ip'
import { createRateLimiter } from '@/lib/rate-limit'

const bodySchema = z.object({ slug: z.string().trim().min(1).max(200) })

// 单 IP 每分钟最多 30 次；正常阅读远低于此，脚本刷量会被挡住
const limited = createRateLimiter({ limit: 30, windowMs: 60_000 })
const BOT_UA = /bot|crawler|spider|headless|python-requests|curl|wget|httpclient|scrapy/i

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  if (limited(ip)) {
    return NextResponse.json({ error: '请求过于频繁' }, { status: 429 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: '参数不合法' }, { status: 400 })

  const { slug } = parsed.data
  const article = await prisma.article.findFirst({
    where: { slug, draft: false },
    select: { id: true, viewCount: true },
  })
  if (!article) return NextResponse.json({ error: '文章不存在' }, { status: 404 })

  // 跨站请求与爬虫只返回当前计数，不写入
  const userAgent = request.headers.get('user-agent') ?? ''
  const crossSite = request.headers.get('sec-fetch-site') === 'cross-site'
  if (crossSite || BOT_UA.test(userAgent)) {
    return NextResponse.json({ count: article.viewCount, skipped: true })
  }

  const ipHash = createHash('sha256')
    .update(`${ip}+${slug}`)
    .digest('hex')
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const seen = await prisma.pageView.findFirst({
    where: { articleId: article.id, ipHash, createdAt: { gte: since } },
    select: { id: true },
  })
  if (seen) return NextResponse.json({ count: article.viewCount })

  await prisma.$transaction([
    prisma.pageView.create({
      data: { path: `/posts/${slug}`, articleId: article.id, ipHash },
    }),
    prisma.article.update({
      where: { id: article.id },
      data: { viewCount: { increment: 1 } },
    }),
  ])

  return NextResponse.json({ count: article.viewCount + 1 })
}
