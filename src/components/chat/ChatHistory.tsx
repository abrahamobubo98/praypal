'use client';

import { useState, useEffect } from 'react';
import { ChatConversation } from '@/lib/database/config';

interface ChatHistoryProps {
    onSelectConversation: (id: string) => void;
    selectedConversationId: string | null;
    onNewChat: () => void;
    refreshTrigger?: number;
}

export default function ChatHistory({
    onSelectConversation,
    selectedConversationId,
    onNewChat,
    refreshTrigger,
}: ChatHistoryProps) {
    const [conversations, setConversations] = useState<ChatConversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'bookmarked'>('all');

    useEffect(() => {
        loadConversations();
    }, [filter, refreshTrigger]);

    const loadConversations = async () => {
        try {
            const params = new URLSearchParams();
            if (filter === 'bookmarked') {
                params.set('bookmarked', 'true');
            }

            const response = await fetch(`/api/chat/conversations?${params}`);
            if (response.ok) {
                const data = await response.json();
                setConversations(data.conversations);
            }
        } catch (err) {
            console.error('Failed to load conversations:', err);
        } finally {
            setLoading(false);
        }
    };

    const deleteConversation = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to delete this conversation?')) return;

        try {
            const response = await fetch(`/api/chat/conversations/${id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setConversations((prev) => prev.filter((c) => c.$id !== id));
                if (selectedConversationId === id) {
                    onNewChat();
                }
            }
        } catch (err) {
            console.error('Failed to delete conversation:', err);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days} days ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-4 border-b border-gray-200">
                <button
                    onClick={onNewChat}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Conversation
                </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex border-b border-gray-200">
                <button
                    onClick={() => setFilter('all')}
                    className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                        filter === 'all'
                            ? 'text-indigo border-b-2 border-indigo'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    All
                </button>
                <button
                    onClick={() => setFilter('bookmarked')}
                    className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
                        filter === 'bookmarked'
                            ? 'text-indigo border-b-2 border-indigo'
                            : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Bookmarked
                </button>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto">
                {loading ? (
                    <div className="p-4 space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="animate-pulse">
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                                <div className="h-3 bg-gray-100 rounded w-1/2" />
                            </div>
                        ))}
                    </div>
                ) : conversations.length === 0 ? (
                    <div className="p-4 text-center text-gray-500">
                        <p className="text-sm">
                            {filter === 'bookmarked'
                                ? 'No bookmarked conversations'
                                : 'No conversations yet'}
                        </p>
                        <p className="text-xs mt-1">
                            Start a new conversation to begin
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {conversations.map((conversation) => (
                            <button
                                key={conversation.$id}
                                onClick={() => onSelectConversation(conversation.$id)}
                                className={`w-full p-4 text-left hover:bg-gray-50 transition-colors group ${
                                    selectedConversationId === conversation.$id
                                        ? 'bg-indigo/5 border-l-2 border-indigo'
                                        : ''
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            {conversation.isBookmarked && (
                                                <svg className="w-4 h-4 text-gold flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                                </svg>
                                            )}
                                            <span className="font-medium text-gray-900 truncate">
                                                {conversation.title}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-xs text-gray-500">
                                                {formatDate(conversation.lastMessageAt)}
                                            </span>
                                            <span className="text-xs text-gray-400">
                                                {conversation.messageCount} messages
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={(e) => deleteConversation(conversation.$id, e)}
                                        className="p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                        title="Delete conversation"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
