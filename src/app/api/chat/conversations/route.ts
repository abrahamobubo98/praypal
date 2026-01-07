import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS } from '@/lib/database/config';

// GET - List user's chat conversations
export async function GET(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const bookmarkedOnly = searchParams.get('bookmarked') === 'true';
        const limit = parseInt(searchParams.get('limit') || '50');

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        const queries = [
            Query.equal('userId', user.$id),
            Query.orderDesc('lastMessageAt'),
            Query.limit(limit),
        ];

        if (bookmarkedOnly) {
            queries.push(Query.equal('isBookmarked', true));
        }

        const response = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            queries
        );

        return NextResponse.json({ conversations: response.documents });
    } catch (error) {
        console.error('Failed to fetch conversations:', error);
        return NextResponse.json({ conversations: [] });
    }
}

// DELETE - Delete a conversation and its messages
export async function DELETE(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const { searchParams } = new URL(request.url);
        const conversationId = searchParams.get('id');

        if (!conversationId) {
            return NextResponse.json(
                { error: 'Conversation ID required' },
                { status: 400 }
            );
        }

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        // Verify ownership
        const conversation = await databases.getDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            conversationId
        );

        if ((conversation as unknown as { userId: string }).userId !== user.$id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Delete all messages in the conversation
        const messages = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.CHAT_MESSAGES,
            [
                Query.equal('conversationId', conversationId),
                Query.limit(1000),
            ]
        );

        await Promise.all(
            messages.documents.map((msg) =>
                databases.deleteDocument(DATABASE_ID, COLLECTIONS.CHAT_MESSAGES, msg.$id)
            )
        );

        // Delete the conversation
        await databases.deleteDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            conversationId
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Failed to delete conversation:', error);
        return NextResponse.json(
            { error: 'Failed to delete conversation' },
            { status: 500 }
        );
    }
}
