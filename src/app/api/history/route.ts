import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query, ID, Permission, Role } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS, ReadingHistoryEntry } from '@/lib/database/config';

// GET - Fetch reading history for user
export async function GET(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            const response = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.READING_HISTORY,
                [
                    Query.equal('userId', user.$id),
                    Query.orderDesc('readAt'),
                    Query.limit(limit)
                ]
            );

            return NextResponse.json({ history: response.documents });
        } catch {
            return NextResponse.json({ history: [] });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// POST - Add a reading history entry
export async function POST(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();
        const body = await request.json();

        const { book, chapter, verse, version } = body;

        if (!book || !chapter || !version) {
            return NextResponse.json(
                { error: 'Missing required fields: book, chapter, version' },
                { status: 400 }
            );
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            // Check if we already have a recent entry for the same passage (within last hour)
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

            const existing = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.READING_HISTORY,
                [
                    Query.equal('userId', user.$id),
                    Query.equal('book', book),
                    Query.equal('chapter', chapter),
                    Query.greaterThan('readAt', oneHourAgo),
                    Query.limit(1)
                ]
            );

            // If we have a recent entry for this passage, just update the timestamp
            if (existing.documents.length > 0) {
                const updated = await databases.updateDocument(
                    DATABASE_ID,
                    COLLECTIONS.READING_HISTORY,
                    existing.documents[0].$id,
                    { readAt: new Date().toISOString() }
                );
                return NextResponse.json({ entry: updated, updated: true });
            }

            // Create new entry
            const data: Partial<ReadingHistoryEntry> = {
                userId: user.$id,
                book,
                chapter,
                verse: verse || null,
                version,
                readAt: new Date().toISOString(),
            };

            const entry = await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.READING_HISTORY,
                ID.unique(),
                data,
                [
                    Permission.read(Role.user(user.$id)),
                    Permission.update(Role.user(user.$id)),
                    Permission.delete(Role.user(user.$id)),
                ]
            );

            return NextResponse.json({ entry });
        } catch (error) {
            console.error('Failed to save reading history:', error);
            return NextResponse.json(
                { error: 'Failed to save history. Database may not be configured.' },
                { status: 500 }
            );
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// DELETE - Clear reading history (optionally specific entry)
export async function DELETE(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const entryId = searchParams.get('id');
        const clearAll = searchParams.get('clearAll') === 'true';

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            if (entryId) {
                // Delete specific entry
                const entry = await databases.getDocument(
                    DATABASE_ID,
                    COLLECTIONS.READING_HISTORY,
                    entryId
                );

                if ((entry as unknown as ReadingHistoryEntry).userId !== user.$id) {
                    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
                }

                await databases.deleteDocument(
                    DATABASE_ID,
                    COLLECTIONS.READING_HISTORY,
                    entryId
                );
            } else if (clearAll) {
                // Delete all history for user
                const allHistory = await databases.listDocuments(
                    DATABASE_ID,
                    COLLECTIONS.READING_HISTORY,
                    [Query.equal('userId', user.$id), Query.limit(1000)]
                );

                await Promise.all(
                    allHistory.documents.map(doc =>
                        databases.deleteDocument(
                            DATABASE_ID,
                            COLLECTIONS.READING_HISTORY,
                            doc.$id
                        )
                    )
                );
            }

            return NextResponse.json({ success: true });
        } catch (error) {
            console.error('Failed to delete history:', error);
            return NextResponse.json({ error: 'Failed to delete history' }, { status: 500 });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}
