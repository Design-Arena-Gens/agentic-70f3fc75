import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJwt } from './lib/auth';

const PUBLIC_PATHS = new Set(['/api/v1/auth/login', '/api/v1/auth/register']);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith('/api/v1')) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const authHeader = request.headers.get('authorization');

  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json(
      {
        success: false,
        error: 'Unauthorized'
      },
      {
        status: 401
      }
    );
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyJwt(token);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-auth-user', JSON.stringify(payload));
    return NextResponse.next({
      request: {
        headers: requestHeaders
      }
    });
  } catch (error) {
    console.error('JWT verification failed', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Unauthorized'
      },
      {
        status: 401
      }
    );
  }
}

export const config = {
  matcher: ['/api/v1/:path*']
};
