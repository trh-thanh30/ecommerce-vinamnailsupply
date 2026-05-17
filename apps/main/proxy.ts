import { NextRequest, NextResponse } from 'next/server';

const MAINTENANCE_PATH = '/maintenance';

function isMaintenanceEnabled() {
  return process.env.MAINTENANCE_MODE === 'true';
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isMaintenanceEnabled() || pathname.startsWith(MAINTENANCE_PATH)) {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL(MAINTENANCE_PATH, request.url));
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};
