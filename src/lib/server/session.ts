'use server';

import { cookies } from 'next/headers';

const SESSION_COOKIE = 'appwrite-session';

/**
 * Set the Appwrite session cookie (called after login)
 */
export async function setSessionCookie(secret: string): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, secret, {
        path: '/',
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 30, // 30 days
    });
}

/**
 * Clear the Appwrite session cookie (called on logout)
 */
export async function clearSessionCookie(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
}

/**
 * Check if a session cookie exists
 */
export async function hasSessionCookie(): Promise<boolean> {
    const cookieStore = await cookies();
    const session = cookieStore.get(SESSION_COOKIE);
    return !!session?.value;
}
