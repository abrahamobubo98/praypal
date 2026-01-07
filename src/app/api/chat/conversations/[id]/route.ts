import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query } from 'node-appwrite';
import { DATABASE_ID, COLLECTIONS, ChatConversation } from '@/lib/database/config';

// GET - Get a single conversation with its messages
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { account } = await createSessionClient();
        const user = await account.get();

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        // Get the conversation
        const conversation = await databases.getDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            id
        );

        // Verify ownership
        if ((conversation as unknown as ChatConversation).userId !== user.$id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Get messages
        const messagesResponse = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.CHAT_MESSAGES,
            [
                Query.equal('conversationId', id),
                Query.orderAsc('$createdAt'),
                Query.limit(200),
            ]
        );

        return NextResponse.json({
            conversation,
            messages: messagesResponse.documents,
        });
    } catch (error) {
        console.error('Failed to fetch conversation:', error);
        return NextResponse.json(
            { error: 'Conversation not found' },
            { status: 404 }
        );
    }
}

// PATCH - Update conversation (bookmark, title)
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { account } = await createSessionClient();
        const user = await account.get();

        const body = await request.json();
        const { isBookmarked, title } = body;

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        // Get the conversation to verify ownership
        const conversation = await databases.getDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            id
        );

        if ((conversation as unknown as ChatConversation).userId !== user.$id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Build update data
        const updateData: Record<string, unknown> = {};
        if (typeof isBookmarked === 'boolean') {
            updateData.isBookmarked = isBookmarked;
        }
        if (title && typeof title === 'string') {
            updateData.title = title.trim().substring(0, 100);
        }

        if (Object.keys(updateData).length === 0) {
            return NextResponse.json(
                { error: 'No valid update fields provided' },
                { status: 400 }
            );
        }

        const updated = await databases.updateDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            id,
            updateData
        );

        return NextResponse.json({ conversation: updated });
    } catch (error) {
        console.error('Failed to update conversation:', error);
        return NextResponse.json(
            { error: 'Failed to update conversation' },
            { status: 500 }
        );
    }
}

// DELETE - Delete a single conversation
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const { account } = await createSessionClient();
        const user = await account.get();

        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        // Verify ownership
        const conversation = await databases.getDocument(
            DATABASE_ID,
            COLLECTIONS.CHAT_CONVERSATIONS,
            id
        );

        if ((conversation as unknown as ChatConversation).userId !== user.$id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // Delete all messages in the conversation
        const messages = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.CHAT_MESSAGES,
            [
                Query.equal('conversationId', id),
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
            id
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
