import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE = 'appwrite-session';
const USER_ID_COOKIE = 'appwrite-user-id';

export async function POST(request: NextRequest) {
    try {
        // Note: We skip calling Appwrite deleteSession since setSession doesn't work
        // The session will expire naturally or user can manage sessions in Appwrite console

        // Create response and clear both cookies
        const response = NextResponse.json({ success: true });
        response.cookies.delete(SESSION_COOKIE);
        response.cookies.delete(USER_ID_COOKIE);

        return response;
    } catch (error) {
        console.error('Logout error:', error);
        return NextResponse.json({ error: 'Logout failed' }, { status: 500 });
    }
}
