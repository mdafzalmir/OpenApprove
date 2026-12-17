import { NextResponse, type NextRequest } from 'next/server'

import { COOKIES } from '@/lib/constants/app'

/**
 * Early redirects only (UX). Real enforcement happens on the server:
 * workspace pages verify the session, and Payload's `access.admin` blocks client users.
 *
 * The JWT payload is decoded WITHOUT verifying the signature. That is safe here because
 * a forged token can only change which redirect a visitor sees, never what data they get.
 */

interface TokenClaims {
  role?: string
  exp?: number
}

function readClaims(token: string | undefined): TokenClaims | null {
  const part = token?.split('.')[1]
  if (!part) return null
  try {
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    const claims = JSON.parse(json) as TokenClaims
    if (typeof claims.exp === 'number' && claims.exp * 1000 < Date.now()) return null
    return claims
  } catch {
    return null
  }
}

/**
 * Payload's own sign-in pages are never redirected. A cookie left over from a deleted client
 * login (e.g. after `pnpm db:clean`) would otherwise bounce the owner away from
 * /admin/create-first-user. These pages show no data; Payload still blocks clients from the rest.
 */
const ADMIN_AUTH_PAGES = ['/admin/create-first-user', '/admin/login', '/admin/logout', '/admin/forgot', '/admin/reset']

function isAdminAuthPage(pathname: string): boolean {
  return ADMIN_AUTH_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const claims = readClaims(request.cookies.get(COOKIES.session)?.value)

  // First-run signup lives in the portal (/setup, always staff). /setup itself sends people to
  // /login once an account exists, so Payload's own create-first-user form is never shown.
  if (pathname === '/admin/create-first-user' || pathname.startsWith('/admin/create-first-user/')) {
    return NextResponse.redirect(new URL('/setup', request.url))
  }

  if (pathname.startsWith('/workspace') && !claims) {
    const url = new URL('/login', request.url)
    url.searchParams.set('next', `${pathname}${search}`)
    return NextResponse.redirect(url)
  }

  if (pathname.startsWith('/admin') && claims?.role === 'client' && !isAdminAuthPage(pathname)) {
    return NextResponse.redirect(new URL('/workspace', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/workspace/:path*', '/admin/:path*'],
}
