import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookieOptions: { secure: request.nextUrl.protocol === 'https:' },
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
  matcher: ['/', '/staff/:path*', '/participants/:path*', '/checkin', '/staff-checkin', '/in-session', '/qr-management', '/log', '/superior-admin/:path*'],
};
