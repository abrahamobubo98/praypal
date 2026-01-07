import { NextRequest, NextResponse } from 'next/server';
import { createSessionClient } from '@/lib/server/appwrite';
import { Databases, Query, ID, Permission, Role } from 'node-appwrite';
import {
    DATABASE_ID,
    COLLECTIONS,
    COUNSEL_SYSTEM_PROMPT,
    ChatMessage,
} from '@/lib/database/config';

interface OpenAIMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export async function POST(request: NextRequest) {
    try {
        const { account } = await createSessionClient();
        const user = await account.get();

        const body = await request.json();
        const { conversationId, message } = body;

        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return NextResponse.json(
                { error: 'Message is required' },
                { status: 400 }
            );
        }

        const openaiApiKey = process.env.OPENAI_API_KEY;
        if (!openaiApiKey) {
            return NextResponse.json(
                { error: 'OpenAI API key not configured' },
                { status: 500 }
            );
        }

        // Get Appwrite client for database operations
        const client = (account as unknown as { client: unknown }).client;
        const databases = new Databases(client as never);

        let actualConversationId = conversationId;
        let conversationMessages: ChatMessage[] = [];

        // If no conversation ID, create a new conversation
        if (!conversationId) {
            try {
                // Generate a title from the first message (first 50 chars)
                const title = message.trim().substring(0, 50) + (message.length > 50 ? '...' : '');

                const newConversation = await databases.createDocument(
                    DATABASE_ID,
                    COLLECTIONS.CHAT_CONVERSATIONS,
                    ID.unique(),
                    {
                        userId: user.$id,
                        title,
                        lastMessageAt: new Date().toISOString(),
                        isBookmarked: false,
                        messageCount: 0,
                    },
                    [
                        Permission.read(Role.user(user.$id)),
                        Permission.update(Role.user(user.$id)),
                        Permission.delete(Role.user(user.$id)),
                    ]
                );
                actualConversationId = newConversation.$id;
            } catch (dbError) {
                console.error('Database not configured, using in-memory conversation:', dbError);
                actualConversationId = `temp_${Date.now()}`;
            }
        } else {
            // Fetch existing messages for context
            try {
                const messagesResponse = await databases.listDocuments(
                    DATABASE_ID,
                    COLLECTIONS.CHAT_MESSAGES,
                    [
                        Query.equal('conversationId', conversationId),
                        Query.orderAsc('$createdAt'),
                        Query.limit(50) // Limit context to last 50 messages
                    ]
                );
                conversationMessages = messagesResponse.documents as unknown as ChatMessage[];
            } catch {
                // Continue without history if database not available
            }
        }

        // Build messages array for OpenAI
        const openaiMessages: OpenAIMessage[] = [
            { role: 'system', content: COUNSEL_SYSTEM_PROMPT }
        ];

        // Add conversation history
        for (const msg of conversationMessages) {
            openaiMessages.push({
                role: msg.role,
                content: msg.content
            });
        }

        // Add the new user message
        openaiMessages.push({
            role: 'user',
            content: message.trim()
        });

        // Call OpenAI API
        const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${openaiApiKey}`,
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: openaiMessages,
                temperature: 0.7,
                max_tokens: 1000,
            }),
        });

        if (!openaiResponse.ok) {
            const errorData = await openaiResponse.json();
            console.error('OpenAI API error:', errorData);
            return NextResponse.json(
                { error: 'Failed to get response from AI' },
                { status: 500 }
            );
        }

        const openaiData = await openaiResponse.json();
        const assistantMessage = openaiData.choices[0]?.message?.content || 'I apologize, but I was unable to generate a response. Please try again.';

        // Save messages to database
        try {
            // Save user message
            await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.CHAT_MESSAGES,
                ID.unique(),
                {
                    userId: user.$id,
                    conversationId: actualConversationId,
                    role: 'user',
                    content: message.trim(),
                },
                [
                    Permission.read(Role.user(user.$id)),
                    Permission.update(Role.user(user.$id)),
                    Permission.delete(Role.user(user.$id)),
                ]
            );

            // Save assistant message
            await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.CHAT_MESSAGES,
                ID.unique(),
                {
                    userId: user.$id,
                    conversationId: actualConversationId,
                    role: 'assistant',
                    content: assistantMessage,
                },
                [
                    Permission.read(Role.user(user.$id)),
                    Permission.update(Role.user(user.$id)),
                    Permission.delete(Role.user(user.$id)),
                ]
            );

            // Update conversation metadata
            await databases.updateDocument(
                DATABASE_ID,
                COLLECTIONS.CHAT_CONVERSATIONS,
                actualConversationId,
                {
                    lastMessageAt: new Date().toISOString(),
                    messageCount: conversationMessages.length + 2,
                }
            );
        } catch (dbError) {
            console.error('Failed to save messages to database:', dbError);
            // Continue even if saving fails - we still have the response
        }

        return NextResponse.json({
            conversationId: actualConversationId,
            message: assistantMessage,
        });
    } catch (error) {
        console.error('Chat error:', error);
        return NextResponse.json(
            { error: 'Not authenticated' },
            { status: 401 }
        );
    }
}
