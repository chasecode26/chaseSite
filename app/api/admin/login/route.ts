import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createSessionToken, sessionCookieOptions, verifyPassword } from '@/lib/session'
import { SESSION_COOKIE } from '@/lib/session-edge'
import { clientIp } from '@/lib/request-ip'
import { createRateLimiter } from '@/lib/rate-limit'

const bodySchema = z.object({ password: z.string().min(1).max(200) })

// 进程内限流：单实例足够，多实例部署时需换成共享存储（README 中说明）
const limited = createRateLimiter({ limit: 5, windowMs: 60_000 })

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  if (limited(ip)) {
    return NextResponse.json({ error: '尝试次数过多，请一分钟后再试' }, { status: 429 })
  }

  const body = await request.json().catch(() => null)
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success || !verifyPassword(parsed.data.password)) {
    return NextResponse.json({ error: '密码错误' }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions)
  return response
}
