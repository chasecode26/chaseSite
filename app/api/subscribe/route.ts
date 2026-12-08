import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '@/lib/db'
import { clientIp } from '@/lib/request-ip'
import { createRateLimiter } from '@/lib/rate-limit'

const bodySchema = z.object({
  email: z.string().trim().email('邮箱格式不正确').max(120, '邮箱过长'),
})

const limited = createRateLimiter({ limit: 5, windowMs: 60_000 })

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  if (limited(ip)) {
    return NextResponse.json({ error: '提交过于频繁，请一分钟后再试' }, { status: 429 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? '邮箱不合法' }, { status: 400 })
  }

  const email = parsed.data.email.toLowerCase()

  try {
    await prisma.subscriber.create({ data: { email } })
    return NextResponse.json({ ok: true, already: false, message: '订阅成功，有新文章会发给你' })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ ok: true, already: true, message: '这个邮箱已经在列表里了' })
    }
    return NextResponse.json({ error: '订阅失败，请稍后再试' }, { status: 500 })
  }
}
