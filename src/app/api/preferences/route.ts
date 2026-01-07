import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query, ID, Permission, Role } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS, UserPreferences } from '@/lib/database/config';

// GET - Fetch user preferences
export async function GET() {
    try {
        const { client, userId } = await createSessionClient();
        const databases = new Databases(client);

        try {
            // Try to get existing preferences
            const response = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USER_PREFERENCES,
                [Query.equal('userId', userId)]
            );

            if (response.documents.length > 0) {
                return NextResponse.json({ preferences: response.documents[0] });
            }

            // Return default preferences if none exist
            return NextResponse.json({
                preferences: {
                    userId: userId,
                    fontSize: 'medium',
                    defaultVersion: 'kjv',
                }
            });
        } catch {
            // Database/collection might not exist yet, return defaults
            return NextResponse.json({
                preferences: {
                    userId: userId,
                    fontSize: 'medium',
                    defaultVersion: 'kjv',
                }
            });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// POST - Create or update user preferences
export async function POST(request: NextRequest) {
    try {
        const { client, userId } = await createSessionClient();
        const body = await request.json();

        const { fontSize, defaultVersion } = body;

        const databases = new Databases(client);

        try {
            // Check if preferences already exist
            const existing = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USER_PREFERENCES,
                [Query.equal('userId', userId)]
            );

            const data: Partial<UserPreferences> = {
                userId: userId,
                fontSize: fontSize || 'medium',
                defaultVersion: defaultVersion || 'kjv',
            };

            let preferences;
            if (existing.documents.length > 0) {
                // Update existing
                preferences = await databases.updateDocument(
                    DATABASE_ID,
                    COLLECTIONS.USER_PREFERENCES,
                    existing.documents[0].$id,
                    data
                );
            } else {
                // Create new
                preferences = await databases.createDocument(
                    DATABASE_ID,
                    COLLECTIONS.USER_PREFERENCES,
                    ID.unique(),
                    data,
                    [
                        Permission.read(Role.user(userId)),
                        Permission.update(Role.user(userId)),
                        Permission.delete(Role.user(userId)),
                    ]
                );
            }

            return NextResponse.json({ preferences });
        } catch {
            // Database might not be set up, return the data as-is
            return NextResponse.json({
                preferences: {
                    userId: userId,
                    fontSize: fontSize || 'medium',
                    defaultVersion: defaultVersion || 'kjv',
                },
                warning: 'Database not configured. Preferences saved locally.'
            });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}
