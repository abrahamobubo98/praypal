import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE = 'appwrite-session';

// Routes that require authentication
const protectedRoutes = ['/dashboard', '/journal', '/settings', '/bookmarks', '/history', '/chat-history'];

// Auth routes (login, register) - redirect to dashboard if already authenticated
const authRoutes = ['/login', '/register'];

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const sessionCookie = request.cookies.get(SESSION_COOKIE);
    const isAuthenticated = !!sessionCookie?.value;

    // Check if current path is a protected route
    const isProtectedRoute = protectedRoutes.some((route) =>
        pathname.startsWith(route)
    );

    // Redirect unauthenticated users from protected routes to login
    if (isProtectedRoute && !isAuthenticated) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
    }

    // Check if current path is an auth route
    const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

    // Redirect authenticated users from auth routes to dashboard
    if (isAuthRoute && isAuthenticated) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        // Protected routes
        '/dashboard/:path*',
        '/journal/:path*',
        '/settings/:path*',
        '/bookmarks/:path*',
        '/history/:path*',
        '/chat-history/:path*',
        // Auth routes
        '/login',
        '/register',
    ],
};
