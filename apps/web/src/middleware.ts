import { NextResponse, type NextRequest } from 'next/server';

/**
 * Edge-level auth gate:
 *   - For /dashboard/*, /account/*, /admin/*: if no session marker → redirect to /login.
 *   - Full role check happens server-side (admin layout) via /auth/me.
 *
 * About `cs_session`:
 *   This is a presence-only marker cookie (value `1`, no JWT, no role data,
 *   no PII). It exists purely so the Next.js edge middleware can detect a
 *   logged-in browser without leaking cookies that the real refresh cookie
 *   cannot deliver here.
 *
 *   The real refresh token is HttpOnly and `Path=/api/v1/auth` (set by the
 *   API), so the browser never sends it on frontend paths like /dashboard
 *   — checking for it at the edge produces a redirect loop.
 *
 *   Real authentication is still enforced by the API: every protected
 *   request carries the in-memory bearer access token, and protected pages
 *   server-render against `/auth/me`. The marker is just a UX gate.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get('cs_session'));
  if (!hasSession) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', pathname + search);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/account/:path*', '/admin/:path*'],
};
