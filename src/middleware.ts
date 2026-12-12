import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_TOKEN = 'karateking_admin_auth_2026';

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  // ── Redirect helpers for mistyped /register/.../admin URLs ─────────────────
  if (pathname === '/register/admission/admin' || pathname.startsWith('/register/admission/admin/')) {
    return NextResponse.redirect(new URL('/admin/admissions', req.url));
  }
  if (pathname === '/register/admissions/admin' || pathname.startsWith('/register/admissions/admin/')) {
    return NextResponse.redirect(new URL('/admin/admissions', req.url));
  }
  if (pathname === '/admission/admin' || pathname.startsWith('/admission/admin/')) {
    return NextResponse.redirect(new URL('/admin/admissions', req.url));
  }
  if (pathname === '/register/belt-exam/admin' || pathname.startsWith('/register/belt-exam/admin/')) {
    return NextResponse.redirect(new URL('/admin/exams', req.url));
  }
  if (pathname === '/register/competition/admin' || pathname.startsWith('/register/competition/admin/')) {
    return NextResponse.redirect(new URL('/admin/competitions', req.url));
  }
  if (pathname === '/register/seminar/admin' || pathname.startsWith('/register/seminar/admin/')) {
    return NextResponse.redirect(new URL('/admin/seminars', req.url));
  }
  if (pathname === '/register/admin') {
    return NextResponse.redirect(new URL('/admin', req.url));
  }

  // ── Admin authentication (cookie-based — NO Basic Auth prompt) ─────────────
  if (pathname.startsWith('/admin')) {
    // Always allow the login page and its API to pass through
    if (pathname === '/admin/login' || pathname.startsWith('/api/admin/auth')) {
      return NextResponse.next();
    }

    const authCookie = req.cookies.get('admin_auth');
    if (authCookie?.value !== SESSION_TOKEN) {
      // Redirect to custom login page instead of sending WWW-Authenticate header
      const loginUrl = new URL('/admin/login', req.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/register/:path*', '/api/admin/auth'],
};
