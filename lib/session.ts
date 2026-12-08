import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { SESSION_COOKIE, SESSION_MAX_AGE, verifySession } from './session-edge'

function secret() {
  return process.env.SESSION_SECRET ?? ''
}

/** 登录接口使用 node:crypto 生成 HMAC-SHA256 签名 */
export function createSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_MAX_AGE * 1000 }),
  ).toString('base64url')
  const signature = createHmac('sha256', secret()).update(payload).digest('hex')
  return `${payload}.${signature}`
}

export function verifyPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD ?? ''
  const a = Buffer.from(input)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function isAuthenticated() {
  const store = await cookies()
  return verifySession(store.get(SESSION_COOKIE)?.value, secret())
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_MAX_AGE,
}
