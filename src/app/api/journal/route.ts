import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query, ID, Permission, Role } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS, JournalEntry } from '@/lib/database/config';

// GET - Fetch journal entries for user
export async function GET(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');
        const prayerType = searchParams.get('type');
        const answeredOnly = searchParams.get('answered') === 'true';

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            const queries = [
                Query.equal('userId', user.$id),
                Query.orderDesc('$createdAt'),
                Query.limit(limit)
            ];

            if (prayerType) {
                queries.push(Query.equal('prayerType', prayerType));
            }

            if (answeredOnly) {
                queries.push(Query.equal('isAnswered', true));
            }

            const response = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
                queries
            );

            return NextResponse.json({ entries: response.documents });
        } catch {
            return NextResponse.json({ entries: [] });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// POST - Create a new journal entry
export async function POST(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();
        const body = await request.json();

        const { title, content, prayerType, linkedVerse } = body;

        if (!title || !content || !prayerType) {
            return NextResponse.json(
                { error: 'Missing required fields: title, content, prayerType' },
                { status: 400 }
            );
        }

        const validTypes = ['gratitude', 'request', 'praise', 'confession', 'reflection', 'other'];
        if (!validTypes.includes(prayerType)) {
            return NextResponse.json(
                { error: 'Invalid prayer type' },
                { status: 400 }
            );
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            const data: Partial<JournalEntry> = {
                userId: user.$id,
                title,
                content,
                prayerType,
                linkedVerse: linkedVerse || null,
                isAnswered: false,
            };

            const entry = await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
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
            console.error('Failed to create journal entry:', error);
            return NextResponse.json(
                { error: 'Failed to save entry. Database may not be configured.' },
                { status: 500 }
            );
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// PATCH - Update a journal entry
export async function PATCH(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();
        const body = await request.json();

        const { id, title, content, prayerType, linkedVerse, isAnswered } = body;

        if (!id) {
            return NextResponse.json({ error: 'Entry ID required' }, { status: 400 });
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            // Verify ownership
            const entry = await databases.getDocument(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
                id
            );

            if ((entry as unknown as JournalEntry).userId !== user.$id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
            }

            const updateData: Partial<JournalEntry> = {};
            if (title !== undefined) updateData.title = title;
            if (content !== undefined) updateData.content = content;
            if (prayerType !== undefined) updateData.prayerType = prayerType;
            if (linkedVerse !== undefined) updateData.linkedVerse = linkedVerse;
            if (isAnswered !== undefined) {
                updateData.isAnswered = isAnswered;
                if (isAnswered) {
                    updateData.answeredAt = new Date().toISOString();
                }
            }

            const updated = await databases.updateDocument(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
                id,
                updateData
            );

            return NextResponse.json({ entry: updated });
        } catch (error) {
            console.error('Failed to update journal entry:', error);
            return NextResponse.json({ error: 'Failed to update entry' }, { status: 500 });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// DELETE - Remove a journal entry
export async function DELETE(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const entryId = searchParams.get('id');

        if (!entryId) {
            return NextResponse.json({ error: 'Entry ID required' }, { status: 400 });
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            // Verify ownership
            const entry = await databases.getDocument(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
                entryId
            );

            if ((entry as unknown as JournalEntry).userId !== user.$id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
            }

            await databases.deleteDocument(
                DATABASE_ID,
                COLLECTIONS.JOURNAL_ENTRIES,
                entryId
            );

            return NextResponse.json({ success: true });
        } catch (error) {
            console.error('Failed to delete journal entry:', error);
            return NextResponse.json({ error: 'Failed to delete entry' }, { status: 500 });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}
