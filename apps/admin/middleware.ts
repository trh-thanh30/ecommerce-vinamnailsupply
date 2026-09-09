import { NextRequest, NextResponse } from 'next/server';

const MAINTENANCE_PATH = '/maintenance';

function isMaintenanceEnabled() {
  return process.env.MAINTENANCE_MODE === 'true';
}

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isMaintenanceEnabled() && !pathname.startsWith(MAINTENANCE_PATH)) {
    return NextResponse.rewrite(new URL(MAINTENANCE_PATH, request.url));
  }

  // const refreshToken = request.cookies.get('refresh_token');

  // // 1. If visiting login page and already has refresh token, redirect to dashboard
  // if (pathname.startsWith('/login')) {
  //   if (refreshToken) {
  //     return NextResponse.redirect(new URL('/', request.url));
  //   }
  //   return NextResponse.next();
  // }

  // // 2. Protect all other routes (dashboard)
  // if (!refreshToken) {
  //   // Redirect to login if no refresh token
  //   const loginUrl = new URL('/login', request.url);
  //   // loginUrl.searchParams.set('from', pathname);
  //   return NextResponse.redirect(loginUrl);
  // }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     * - auth/asset-beside.svg (auth illustration)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|auth/asset-beside.svg).*)',
  ],
};
