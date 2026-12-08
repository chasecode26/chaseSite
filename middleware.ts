import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySession } from '@/lib/session-edge'

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/admin/login') return NextResponse.next()

  const ok = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value,
    process.env.SESSION_SECRET ?? '',
  )
  if (!ok) {
    return NextResponse.redirect(new URL('/admin/login', request.url), 302)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
