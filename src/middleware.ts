import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED_PREFIXES = [
  '/staff',
  '/participants',
  '/checkin',
  '/staff-checkin',
  '/in-session',
  '/qr-management',
  '/log',
  '/superior-admin',
];

function isSessionSubdomainHost(hostHeader: string | null): boolean {
  if (!hostHeader) return false;
  const hostname = hostHeader.split(':')[0]?.toLowerCase() ?? '';
  const configured = (process.env.NEXT_PUBLIC_SESSION_SUBDOMAIN || 'session').trim().toLowerCase();
  if (!configured) return false;
  return hostname.startsWith(`${configured}.`);
}

function isProtectedPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Serve the standalone MUN Session app on its dedicated subdomain (e.g. session.example.com).
  if (isSessionSubdomainHost(request.headers.get('host'))) {
    if (
      pathname.startsWith('/_next') ||
      pathname.startsWith('/api') ||
      pathname.startsWith('/session') ||
      pathname === '/favicon.ico' ||
      pathname === '/manifest.webmanifest' ||
      pathname === '/robots.txt' ||
      /\.[a-z0-9]+$/i.test(pathname)
    ) {
      return NextResponse.next();
    }
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = pathname === '/' ? '/session/setup' : `/session${pathname}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  // Always allow standalone /session routes without Supabase authentication.
  if (pathname === '/session' || pathname.startsWith('/session/')) {
    return NextResponse.next();
  }

  if (!isProtectedPath(pathname)) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const cookieDomain = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN?.trim() || undefined;
  const supabase = createServerClient(url, key, {
    cookieOptions: {
      secure: request.nextUrl.protocol === 'https:',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies, headers) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (data?.claims.sub) {
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  const login = request.nextUrl.clone();
  login.pathname = '/auth/login';
  login.search = '';
  login.searchParams.set('redirect', request.nextUrl.pathname + request.nextUrl.search);
  const redirect = NextResponse.redirect(login);
  response.cookies.getAll().forEach(cookie => redirect.cookies.set(cookie));
  redirect.headers.set('Cache-Control', 'private, no-store');
  return redirect;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
