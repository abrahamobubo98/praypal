import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE = 'appwrite-session';
const USER_ID_COOKIE = 'appwrite-user-id';

export async function POST(request: NextRequest) {
    try {
        const { secret, userId } = await request.json();

        if (!secret) {
            return NextResponse.json({ error: 'No session secret provided' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const maxAge = 60 * 60 * 24 * 30; // 30 days

        cookieStore.set(SESSION_COOKIE, secret, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: maxAge,
        });

        if (userId) {
            cookieStore.set(USER_ID_COOKIE, userId, {
                path: '/',
                httpOnly: true,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
                maxAge: maxAge,
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error setting session cookie:', error);
        return NextResponse.json({ error: 'Failed to set session' }, { status: 500 });
    }
}

export async function DELETE() {
    try {
        const cookieStore = await cookies();
        cookieStore.delete(SESSION_COOKIE);
        cookieStore.delete(USER_ID_COOKIE);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error clearing session cookie:', error);
        return NextResponse.json({ error: 'Failed to clear session' }, { status: 500 });
    }
}
