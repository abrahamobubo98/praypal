import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query, ID, Permission, Role } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS, Bookmark } from '@/lib/database/config';

// GET - Fetch all bookmarks for user
export async function GET() {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            const response = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                [
                    Query.equal('userId', user.$id),
                    Query.orderDesc('$createdAt'),
                    Query.limit(100)
                ]
            );

            return NextResponse.json({ bookmarks: response.documents });
        } catch {
            return NextResponse.json({ bookmarks: [] });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// POST - Create a new bookmark
export async function POST(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();
        const body = await request.json();

        const { book, chapter, verseStart, verseEnd, version, note, verseText } = body;

        if (!book || !chapter || !verseStart || !version || !verseText) {
            return NextResponse.json(
                { error: 'Missing required fields: book, chapter, verseStart, version, verseText' },
                { status: 400 }
            );
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            const data: Partial<Bookmark> = {
                userId: user.$id,
                book,
                chapter,
                verseStart,
                verseEnd: verseEnd || verseStart,
                version,
                note: note || '',
                verseText,
            };

            const bookmark = await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                ID.unique(),
                data,
                [
                    Permission.read(Role.user(user.$id)),
                    Permission.update(Role.user(user.$id)),
                    Permission.delete(Role.user(user.$id)),
                ]
            );

            return NextResponse.json({ bookmark });
        } catch (error) {
            console.error('Failed to create bookmark:', error);
            return NextResponse.json(
                { error: 'Failed to save bookmark. Database may not be configured.' },
                { status: 500 }
            );
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// DELETE - Remove a bookmark
export async function DELETE(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const bookmarkId = searchParams.get('id');

        if (!bookmarkId) {
            return NextResponse.json({ error: 'Bookmark ID required' }, { status: 400 });
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            // Verify ownership before deleting
            const bookmark = await databases.getDocument(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                bookmarkId
            );

            if ((bookmark as unknown as Bookmark).userId !== user.$id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
            }

            await databases.deleteDocument(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                bookmarkId
            );

            return NextResponse.json({ success: true });
        } catch (error) {
            console.error('Failed to delete bookmark:', error);
            return NextResponse.json({ error: 'Failed to delete bookmark' }, { status: 500 });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}

// PATCH - Update a bookmark (mainly for updating notes)
export async function PATCH(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();
        const body = await request.json();

        const { id, note } = body;

        if (!id) {
            return NextResponse.json({ error: 'Bookmark ID required' }, { status: 400 });
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        try {
            // Verify ownership before updating
            const bookmark = await databases.getDocument(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                id
            );

            if ((bookmark as unknown as Bookmark).userId !== user.$id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
            }

            const updated = await databases.updateDocument(
                DATABASE_ID,
                COLLECTIONS.BOOKMARKS,
                id,
                { note: note || '' }
            );

            return NextResponse.json({ bookmark: updated });
        } catch (error) {
            console.error('Failed to update bookmark:', error);
            return NextResponse.json({ error: 'Failed to update bookmark' }, { status: 500 });
        }
    } catch {
        return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
}
