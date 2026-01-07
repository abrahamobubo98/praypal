import { Client, Account, Users } from 'node-appwrite';
import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE = 'appwrite-session';
const USER_ID_COOKIE = 'appwrite-user-id';

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json();

        if (!email || !password) {
            return NextResponse.json(
                { error: 'Email and password are required' },
                { status: 400 }
            );
        }

        const apiKey = process.env.APPWRITE_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: 'Server configuration error: API key not set' },
                { status: 500 }
            );
        }

        // Create admin client WITH API key - required to get session.secret
        const client = new Client()
            .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
            .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
            .setKey(apiKey);

        const account = new Account(client);

        // Create email/password session - secret is only returned with API key
        const session = await account.createEmailPasswordSession(email, password);

        console.log('[auth/login] Session created for user:', session.userId);
        console.log('[auth/login] Session secret exists:', !!session.secret);
        console.log('[auth/login] Session secret length:', session.secret?.length || 0);

        if (!session.secret) {
            console.error('[auth/login] Session secret is empty!');
            return NextResponse.json(
                { error: 'Failed to create session' },
                { status: 500 }
            );
        }

        // Fetch user data using the same admin client
        const users = new Users(client);
        const user = await users.get(session.userId);
        console.log('[auth/login] User fetched:', user.$id, user.name);

        // Build response with explicit Set-Cookie headers
        const maxAge = 60 * 60 * 24 * 30; // 30 days
        const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

        const sessionCookieValue = `${SESSION_COOKIE}=${session.secret}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
        const userIdCookieValue = `${USER_ID_COOKIE}=${session.userId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;

        console.log('[auth/login] Setting cookies:');
        console.log('  Session cookie:', sessionCookieValue.substring(0, 50) + '...');
        console.log('  UserId cookie:', userIdCookieValue);

        const responseBody = JSON.stringify({
            success: true,
            userId: session.userId,
            user: user,
        });

        // Use array of tuples to properly handle multiple Set-Cookie headers
        return new Response(responseBody, {
            status: 200,
            headers: [
                ['Content-Type', 'application/json'],
                ['Set-Cookie', sessionCookieValue],
                ['Set-Cookie', userIdCookieValue],
            ],
        });
    } catch (error) {
        console.error('Login error:', error);
        const message = error instanceof Error ? error.message : 'Login failed';
        return NextResponse.json({ error: message }, { status: 401 });
    }
}
