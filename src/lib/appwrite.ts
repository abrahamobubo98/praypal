import { Client, Account, Databases, ID } from 'appwrite';

// Initialize Appwrite client
const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!);

// Export services
export const account = new Account(client);
export const databases = new Databases(client);
export { client, ID };

// Types
export interface User {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    name: string;
    email: string;
    emailVerification: boolean;
    phone: string;
    phoneVerification: boolean;
    status: boolean;
}

/**
 * Get the current logged-in user
 */
export async function getCurrentUser(): Promise<User | null> {
    try {
        const user = await account.get();
        return user as User;
    } catch {
        return null;
    }
}

/**
 * Create a new account and automatically log in
 * Returns the session secret for server-side cookie
 */
export async function createAccount(
    email: string,
    password: string,
    name: string
): Promise<{ user: User; sessionSecret: string }> {
    await account.create(ID.unique(), email, password, name);
    const sessionSecret = await login(email, password);
    const user = await getCurrentUser();
    if (!user) throw new Error('Failed to get user after registration');
    return { user, sessionSecret };
}

/**
 * Login with email and password
 * Returns the session secret for server-side cookie
 */
export async function login(email: string, password: string): Promise<string> {
    // Delete any existing session first to avoid "session is active" error
    try {
        await account.deleteSession('current');
    } catch {
        // No existing session, continue with login
    }
    const session = await account.createEmailPasswordSession(email, password);
    console.log('Session created:', { id: session.$id, hasSecret: !!session.secret });
    if (!session.secret) {
        throw new Error('Session created but no secret returned');
    }
    return session.secret;
}

/**
 * Logout the current user
 */
export async function logout(): Promise<void> {
    try {
        await account.deleteSession('current');
    } catch (error) {
        console.error('Logout error:', error);
    }
}

/**
 * Get the current session (used for syncing to server-side cookie)
 */
export async function getSession(): Promise<string | null> {
    try {
        const session = await account.getSession('current');
        return session.secret;
    } catch {
        return null;
    }
}
