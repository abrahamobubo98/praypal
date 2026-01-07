'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { ChatConversation, ChatMessage } from '@/lib/database/config';

export default function ChatHistoryPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [conversations, setConversations] = useState<ChatConversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<ChatConversation | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [filter, setFilter] = useState<'all' | 'bookmarked'>('all');

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

    useEffect(() => {
        if (user) {
            loadConversations();
        }
    }, [user, filter]);

    const loadConversations = async () => {
        setLoadingConversations(true);
        try {
            const params = new URLSearchParams();
            if (filter === 'bookmarked') {
                params.set('bookmarked', 'true');
            }
            params.set('limit', '100');

            const response = await fetch(`/api/chat/conversations?${params}`);
            if (response.ok) {
                const data = await response.json();
                setConversations(data.conversations);
            }
        } catch (error) {
            console.error('Failed to load conversations:', error);
        } finally {
            setLoadingConversations(false);
        }
    };

    const loadMessages = async (conversationId: string) => {
        setLoadingMessages(true);
        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}`);
            if (response.ok) {
                const data = await response.json();
                setSelectedConversation(data.conversation);
                setMessages(data.messages);
            }
        } catch (error) {
            console.error('Failed to load messages:', error);
        } finally {
            setLoadingMessages(false);
        }
    };

    const toggleBookmark = async (conversationId: string, currentlyBookmarked: boolean) => {
        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isBookmarked: !currentlyBookmarked }),
            });

            if (response.ok) {
                setConversations((prev) =>
                    prev.map((c) =>
                        c.$id === conversationId
                            ? { ...c, isBookmarked: !currentlyBookmarked }
                            : c
                    )
                );
                if (selectedConversation?.$id === conversationId) {
                    setSelectedConversation((prev) =>
                        prev ? { ...prev, isBookmarked: !currentlyBookmarked } : null
                    );
                }
            }
        } catch (error) {
            console.error('Failed to toggle bookmark:', error);
        }
    };

    const deleteConversation = async (conversationId: string) => {
        if (!confirm('Are you sure you want to delete this conversation?')) return;

        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setConversations((prev) => prev.filter((c) => c.$id !== conversationId));
                if (selectedConversation?.$id === conversationId) {
                    setSelectedConversation(null);
                    setMessages([]);
                }
            }
        } catch (error) {
            console.error('Failed to delete conversation:', error);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const continueConversation = (conversationId: string) => {
        // Navigate to dashboard with the conversation loaded
        router.push(`/dashboard?conversation=${conversationId}`);
    };

    if (loading) {
        return (
            <div className="min-h-screen gradient-hero flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-indigo border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    return (
        <div className="min-h-screen gradient-hero">
            <DashboardHeader />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 gradient-indigo rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-2xl">✝️</span>
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Chat History</h1>
                            <p className="text-gray-500">
                                Your spiritual counsel conversations
                            </p>
                        </div>
                    </div>
                    <a
                        href="/dashboard"
                        className="px-4 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                    >
                        New Conversation
                    </a>
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-2 mb-6">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            filter === 'all'
                                ? 'bg-indigo text-white'
                                : 'bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        All Conversations
                    </button>
                    <button
                        onClick={() => setFilter('bookmarked')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                            filter === 'bookmarked'
                                ? 'bg-indigo text-white'
                                : 'bg-white text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        Bookmarked
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Conversations List */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                            <div className="p-4 border-b border-gray-200">
                                <h2 className="font-semibold text-gray-900">
                                    Conversations ({conversations.length})
                                </h2>
                            </div>

                            {loadingConversations ? (
                                <div className="p-6 space-y-4">
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} className="animate-pulse">
                                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                                            <div className="h-3 bg-gray-100 rounded w-1/2" />
                                        </div>
                                    ))}
                                </div>
                            ) : conversations.length === 0 ? (
                                <div className="p-8 text-center text-gray-500">
                                    <div className="text-4xl mb-3">💬</div>
                                    <p>
                                        {filter === 'bookmarked'
                                            ? 'No bookmarked conversations'
                                            : 'No conversations yet'}
                                    </p>
                                    <a
                                        href="/dashboard"
                                        className="inline-block mt-4 text-indigo hover:underline"
                                    >
                                        Start your first conversation
                                    </a>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
                                    {conversations.map((conversation) => (
                                        <button
                                            key={conversation.$id}
                                            onClick={() => loadMessages(conversation.$id)}
                                            className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                                                selectedConversation?.$id === conversation.$id
                                                    ? 'bg-indigo/5 border-l-4 border-indigo'
                                                    : ''
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        {conversation.isBookmarked && (
                                                            <svg
                                                                className="w-4 h-4 text-gold flex-shrink-0"
                                                                fill="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                                            </svg>
                                                        )}
                                                        <span className="font-medium text-gray-900 truncate">
                                                            {conversation.title}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                                        <span>{formatDate(conversation.lastMessageAt)}</span>
                                                        <span>{conversation.messageCount} messages</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Messages View */}
                    <div className="lg:col-span-2">
                        <div className="bg-white rounded-2xl shadow-lg overflow-hidden h-full">
                            {!selectedConversation ? (
                                <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center p-8">
                                    <div className="text-6xl mb-4">📜</div>
                                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                                        Select a Conversation
                                    </h3>
                                    <p className="text-gray-500 max-w-sm">
                                        Choose a conversation from the list to view the messages
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {/* Conversation Header */}
                                    <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                                        <div>
                                            <h2 className="font-semibold text-gray-900">
                                                {selectedConversation.title}
                                            </h2>
                                            <p className="text-sm text-gray-500">
                                                {formatDate(selectedConversation.$createdAt)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() =>
                                                    toggleBookmark(
                                                        selectedConversation.$id,
                                                        selectedConversation.isBookmarked
                                                    )
                                                }
                                                className={`p-2 rounded-lg transition-colors ${
                                                    selectedConversation.isBookmarked
                                                        ? 'text-gold bg-gold/10'
                                                        : 'text-gray-400 hover:text-gold hover:bg-gold/10'
                                                }`}
                                                title={
                                                    selectedConversation.isBookmarked
                                                        ? 'Remove bookmark'
                                                        : 'Bookmark'
                                                }
                                            >
                                                <svg
                                                    className="w-5 h-5"
                                                    fill={
                                                        selectedConversation.isBookmarked
                                                            ? 'currentColor'
                                                            : 'none'
                                                    }
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
                                                    />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() =>
                                                    deleteConversation(selectedConversation.$id)
                                                }
                                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete conversation"
                                            >
                                                <svg
                                                    className="w-5 h-5"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Messages */}
                                    {loadingMessages ? (
                                        <div className="p-8 flex items-center justify-center">
                                            <div className="w-8 h-8 border-4 border-indigo border-t-transparent rounded-full animate-spin" />
                                        </div>
                                    ) : (
                                        <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
                                            {messages.map((message) => (
                                                <div
                                                    key={message.$id}
                                                    className={`flex ${
                                                        message.role === 'user'
                                                            ? 'justify-end'
                                                            : 'justify-start'
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                                                            message.role === 'user'
                                                                ? 'bg-indigo text-white'
                                                                : 'bg-gray-100 text-gray-800'
                                                        }`}
                                                    >
                                                        <p className="whitespace-pre-wrap">
                                                            {message.content}
                                                        </p>
                                                        <p
                                                            className={`text-xs mt-2 ${
                                                                message.role === 'user'
                                                                    ? 'text-white/70'
                                                                    : 'text-gray-400'
                                                            }`}
                                                        >
                                                            {new Date(
                                                                message.$createdAt
                                                            ).toLocaleTimeString([], {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
