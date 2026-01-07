'use server';

import { Client, Account, Users } from 'node-appwrite';
import { cookies } from 'next/headers';

const SESSION_COOKIE = 'appwrite-session';
const USER_ID_COOKIE = 'appwrite-user-id';

/**
 * Create an admin client and get the current user.
 * Uses the userId cookie + admin API key to fetch user data.
 * This is the recommended pattern for Appwrite SSR since setSession() doesn't work reliably.
 */
export async function createSessionClient() {
    const cookieStore = await cookies();
    const session = cookieStore.get(SESSION_COOKIE);
    const userId = cookieStore.get(USER_ID_COOKIE);

    if (!session?.value || !userId?.value) {
        throw new Error('No session');
    }

    const apiKey = process.env.APPWRITE_API_KEY;
    if (!apiKey) {
        throw new Error('No API key configured');
    }

    // Create admin client
    const client = new Client()
        .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
        .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
        .setKey(apiKey);

    // Also create a session-based client for operations that might work
    const sessionClient = new Client()
        .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
        .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
        .setSession(session.value);

    return {
        get account() {
            return new Account(sessionClient);
        },
        get client() {
            return client; // Return admin client for database operations
        },
        get userId() {
            return userId.value;
        },
        get users() {
            return new Users(client);
        },
    };
}

/**
 * Create an admin client (no user session, uses API key if available).
 * Used for operations that don't require user context.
 */
export async function createAdminClient() {
    const client = new Client()
        .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
        .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);

    // Optionally set API key if available
    if (process.env.APPWRITE_API_KEY) {
        client.setKey(process.env.APPWRITE_API_KEY);
    }

    return {
        get account() {
            return new Account(client);
        },
    };
}

/**
 * Get the current user from the session cookie (server-side)
 * Uses admin API to fetch user by ID stored in cookie
 */
export async function getLoggedInUser() {
    try {
        const { users, userId } = await createSessionClient();
        return await users.get(userId);
    } catch {
        return null;
    }
}
