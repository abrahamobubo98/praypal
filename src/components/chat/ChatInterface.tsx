'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { usePreferences } from '@/context/PreferencesContext';
import { FONT_SIZE_CLASSES, ChatMessage, ChatConversation } from '@/lib/database/config';

interface ChatInterfaceProps {
    conversationId: string | null;
    onConversationCreated: (id: string) => void;
    onNewChat: () => void;
}

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export default function ChatInterface({
    conversationId,
    onConversationCreated,
    onNewChat,
}: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [conversation, setConversation] = useState<ChatConversation | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const { fontSize } = usePreferences();

    // Load conversation messages when conversationId changes
    useEffect(() => {
        if (conversationId && !conversationId.startsWith('temp_')) {
            loadConversation(conversationId);
        } else {
            setMessages([]);
            setConversation(null);
        }
    }, [conversationId]);

    const loadConversation = async (id: string) => {
        try {
            const response = await fetch(`/api/chat/conversations/${id}`);
            if (response.ok) {
                const data = await response.json();
                setConversation(data.conversation);
                setMessages(
                    data.messages.map((msg: ChatMessage) => ({
                        id: msg.$id,
                        role: msg.role,
                        content: msg.content,
                        timestamp: new Date(msg.$createdAt),
                    }))
                );
            }
        } catch (err) {
            console.error('Failed to load conversation:', err);
        }
    };

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || isLoading) return;

        const userMessage = inputValue.trim();
        setInputValue('');
        setError(null);

        // Add user message to UI immediately
        const tempUserMessage: Message = {
            id: `temp_${Date.now()}`,
            role: 'user',
            content: userMessage,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, tempUserMessage]);

        setIsLoading(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    conversationId,
                    message: userMessage,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to send message');
            }

            const data = await response.json();

            // If this created a new conversation, notify parent
            if (!conversationId && data.conversationId) {
                onConversationCreated(data.conversationId);
            }

            // Add assistant response
            const assistantMessage: Message = {
                id: `assistant_${Date.now()}`,
                role: 'assistant',
                content: data.message,
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong');
            // Remove the optimistic user message on error
            setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
        } finally {
            setIsLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const toggleBookmark = async () => {
        if (!conversationId || conversationId.startsWith('temp_')) return;

        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    isBookmarked: !conversation?.isBookmarked,
                }),
            });

            if (response.ok) {
                const data = await response.json();
                setConversation(data.conversation);
            }
        } catch (err) {
            console.error('Failed to toggle bookmark:', err);
        }
    };

    const formatMessageContent = (content: string) => {
        // Simple markdown-like formatting for Bible verses
        // Match patterns like "John 3:16" or "Psalm 23:1-3"
        const versePattern = /\b(\d?\s?[A-Za-z]+)\s+(\d+):(\d+)(?:-(\d+))?\b/g;

        const parts = content.split(versePattern);

        return content.split('\n').map((line, i) => (
            <span key={i}>
                {line}
                {i < content.split('\n').length - 1 && <br />}
            </span>
        ));
    };

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 gradient-indigo rounded-full flex items-center justify-center shadow-md">
                        <span className="text-lg">✝️</span>
                    </div>
                    <div>
                        <h3 className="font-semibold text-gray-900">
                            {conversation?.title || 'New Conversation'}
                        </h3>
                        <p className="text-sm text-gray-500">
                            Your spiritual counsel companion
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={toggleBookmark}
                        disabled={!conversationId || conversationId.startsWith('temp_')}
                        className={`p-2 rounded-lg transition-colors ${
                            !conversationId || conversationId.startsWith('temp_')
                                ? 'text-gray-300 cursor-not-allowed'
                                : conversation?.isBookmarked
                                    ? 'text-gold bg-gold/10'
                                    : 'text-gray-400 hover:text-gold hover:bg-gold/10'
                        }`}
                        title={
                            !conversationId || conversationId.startsWith('temp_')
                                ? 'Send a message to bookmark this conversation'
                                : conversation?.isBookmarked
                                    ? 'Remove bookmark'
                                    : 'Bookmark conversation'
                        }
                    >
                        <svg className="w-5 h-5" fill={conversation?.isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                    </button>
                    <button
                        onClick={onNewChat}
                        className="p-2 text-gray-400 hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
                        title="Start new conversation"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && !isLoading && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="text-6xl mb-4">✝️</div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">
                            Welcome to Counsel
                        </h3>
                        <p className="text-gray-500 max-w-md mb-6">
                            I&apos;m here to help you explore Scripture, discuss Biblical wisdom,
                            and support you in your spiritual journey.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                            {[
                                'What does the Bible say about anxiety?',
                                'Explain the meaning of John 3:16',
                                'How can I grow stronger in my faith?',
                                'What are the fruits of the Spirit?',
                            ].map((suggestion) => (
                                <button
                                    key={suggestion}
                                    onClick={() => setInputValue(suggestion)}
                                    className="p-3 text-left text-sm text-gray-600 bg-gray-50 rounded-lg hover:bg-indigo/10 hover:text-indigo transition-colors"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((message) => (
                    <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                                message.role === 'user'
                                    ? 'bg-indigo text-white'
                                    : 'bg-gray-100 text-gray-800'
                            }`}
                        >
                            <div className={`${FONT_SIZE_CLASSES[fontSize]} leading-relaxed whitespace-pre-wrap`}>
                                {formatMessageContent(message.content)}
                            </div>
                            <div
                                className={`text-xs mt-2 ${
                                    message.role === 'user' ? 'text-white/70' : 'text-gray-400'
                                }`}
                            >
                                {message.timestamp.toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </div>
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-gray-100 rounded-2xl px-4 py-3">
                            <div className="flex items-center gap-2 text-gray-500">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Error Message */}
            {error && (
                <div className="mx-4 mb-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                    {error}
                </div>
            )}

            {/* Input Area */}
            <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
                <div className="flex items-end gap-3">
                    <textarea
                        ref={inputRef}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask about Scripture, seek guidance, or discuss your faith..."
                        className="flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 focus:border-indigo focus:ring-1 focus:ring-indigo/20 max-h-32"
                        rows={1}
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={!inputValue.trim() || isLoading}
                        className="px-4 py-3 bg-indigo text-white rounded-xl hover:bg-indigo-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
                <p className="text-xs text-gray-400 mt-2 text-center">
                    For spiritual guidance only. Seek professional help for serious concerns.
                </p>
            </form>
        </div>
    );
}
