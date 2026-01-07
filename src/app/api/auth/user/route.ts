import { Client, Users } from 'node-appwrite';
import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE = 'appwrite-session';
const USER_ID_COOKIE = 'appwrite-user-id';

export async function GET(request: NextRequest) {
    try {
        const sessionCookie = request.cookies.get(SESSION_COOKIE);
        const userIdCookie = request.cookies.get(USER_ID_COOKIE);

        if (!sessionCookie?.value || !userIdCookie?.value) {
            console.log('[auth/user] Missing session or user ID cookie');
            return NextResponse.json({ user: null });
        }

        console.log('[auth/user] Cookies found, fetching user:', userIdCookie.value);

        const apiKey = process.env.APPWRITE_API_KEY;

        if (!apiKey) {
            console.error('[auth/user] No API key configured');
            return NextResponse.json({ user: null });
        }

        // Use admin client to fetch user by ID
        const adminClient = new Client()
            .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
            .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
            .setKey(apiKey);

        const users = new Users(adminClient);
        const user = await users.get(userIdCookie.value);

        console.log('[auth/user] User fetched successfully:', user.$id, user.name);
        return NextResponse.json({ user });
    } catch (error) {
        console.error('[auth/user] Error fetching user:', error);
        return NextResponse.json({ user: null });
    }
}
