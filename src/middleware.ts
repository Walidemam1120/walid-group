import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Before a database is connected the app cannot render any page, so send every
 * request to a plain setup page instead of a stack trace. It switches itself off
 * the moment DATABASE_URL exists.
 */
export function middleware(request: NextRequest) {
  if (process.env.DATABASE_URL) return NextResponse.next();
  const { pathname } = request.nextUrl;
  // Pages that never touch the database keep working before it is connected.
  const open = pathname === '/setup' || pathname === '/login' || pathname === '/favicon.ico'
    || pathname.startsWith('/_next') || pathname.startsWith('/web/') || pathname.startsWith('/pi/');
  if (open) return NextResponse.next();
  return NextResponse.rewrite(new URL('/setup', request.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|validation-key\\.txt).*)'] };
