'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { ReadingHistoryEntry } from '@/lib/database/config';
import { getBookById } from '@/lib/bible';

export default function HistoryPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [history, setHistory] = useState<ReadingHistoryEntry[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

    const fetchHistory = useCallback(async () => {
        try {
            const response = await fetch('/api/history?limit=100');
            if (response.ok) {
                const data = await response.json();
                setHistory(data.history || []);
            }
        } catch (err) {
            console.error('Failed to fetch history:', err);
            setError('Failed to load reading history');
        } finally {
            setLoadingHistory(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchHistory();
        }
    }, [user, fetchHistory]);

    const clearAllHistory = async () => {
        if (!confirm('Are you sure you want to clear all reading history?')) return;

        try {
            const response = await fetch('/api/history?clearAll=true', {
                method: 'DELETE',
            });

            if (response.ok) {
                setHistory([]);
            } else {
                setError('Failed to clear history');
            }
        } catch (err) {
            console.error('Failed to clear history:', err);
            setError('Failed to clear history');
        }
    };

    const deleteEntry = async (id: string) => {
        try {
            const response = await fetch(`/api/history?id=${id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setHistory(history.filter((h) => h.$id !== id));
            }
        } catch (err) {
            console.error('Failed to delete entry:', err);
        }
    };

    const navigateToPassage = (entry: ReadingHistoryEntry) => {
        const params = new URLSearchParams({
            book: entry.book,
            chapter: entry.chapter.toString(),
        });
        if (entry.verse) {
            params.set('verse', entry.verse.toString());
        }
        router.push(`/dashboard?${params.toString()}`);
    };

    // Group history by date
    const groupedHistory = history.reduce((groups, entry) => {
        const date = new Date(entry.readAt).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(entry);
        return groups;
    }, {} as Record<string, ReadingHistoryEntry[]>);

    if (loading || loadingHistory) {
        return (
            <div className="min-h-screen gradient-hero flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-indigo border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="min-h-screen gradient-hero">
            <DashboardHeader />

            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Reading History</h1>
                        <p className="text-gray-600 mt-1">
                            {history.length} passage{history.length !== 1 ? 's' : ''} read
                        </p>
                    </div>
                    {history.length > 0 && (
                        <button
                            onClick={clearAllHistory}
                            className="px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            Clear All
                        </button>
                    )}
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                        {error}
                        <button
                            onClick={() => setError(null)}
                            className="ml-2 text-red-500 hover:text-red-700"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {history.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                        <div className="text-6xl mb-4">📜</div>
                        <h2 className="text-xl font-semibold text-gray-700 mb-2">No Reading History</h2>
                        <p className="text-gray-500 max-w-md mx-auto mb-6">
                            Your reading history will appear here as you explore the Bible.
                        </p>
                        <a
                            href="/dashboard"
                            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                        >
                            <span>📖</span>
                            Start Reading
                        </a>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {Object.entries(groupedHistory).map(([date, entries]) => (
                            <div key={date}>
                                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                                    {date}
                                </h2>
                                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                                    {entries.map((entry, index) => {
                                        const bookInfo = getBookById(entry.book);
                                        const reference = `${bookInfo?.name || entry.book} ${entry.chapter}${
                                            entry.verse ? `:${entry.verse}` : ''
                                        }`;
                                        const time = new Date(entry.readAt).toLocaleTimeString('en-US', {
                                            hour: 'numeric',
                                            minute: '2-digit',
                                        });

                                        return (
                                            <div
                                                key={entry.$id}
                                                className={`flex items-center justify-between p-4 hover:bg-gray-50 transition-colors ${
                                                    index !== entries.length - 1 ? 'border-b border-gray-100' : ''
                                                }`}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-indigo/10 rounded-lg flex items-center justify-center">
                                                        <span className="text-lg">📖</span>
                                                    </div>
                                                    <div>
                                                        <button
                                                            onClick={() => navigateToPassage(entry)}
                                                            className="font-medium text-gray-900 hover:text-indigo transition-colors"
                                                        >
                                                            {reference}
                                                        </button>
                                                        <div className="flex items-center gap-2 text-sm text-gray-500">
                                                            <span>{entry.version.toUpperCase()}</span>
                                                            <span>•</span>
                                                            <span>{time}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => navigateToPassage(entry)}
                                                        className="p-2 text-gray-400 hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
                                                        title="Read again"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        onClick={() => deleteEntry(entry.$id)}
                                                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Remove from history"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
