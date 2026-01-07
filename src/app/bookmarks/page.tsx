'use client';

import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { Bookmark, FONT_SIZE_CLASSES } from '@/lib/database/config';
import { getBookById } from '@/lib/bible';

export default function BookmarksPage() {
    const { user, loading } = useAuth();
    const { fontSize } = usePreferences();
    const router = useRouter();
    const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
    const [loadingBookmarks, setLoadingBookmarks] = useState(true);
    const [editingNote, setEditingNote] = useState<string | null>(null);
    const [noteText, setNoteText] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

    const fetchBookmarks = useCallback(async () => {
        try {
            const response = await fetch('/api/bookmarks');
            if (response.ok) {
                const data = await response.json();
                setBookmarks(data.bookmarks || []);
            }
        } catch (err) {
            console.error('Failed to fetch bookmarks:', err);
            setError('Failed to load bookmarks');
        } finally {
            setLoadingBookmarks(false);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchBookmarks();
        }
    }, [user, fetchBookmarks]);

    const deleteBookmark = async (id: string) => {
        if (!confirm('Are you sure you want to delete this bookmark?')) return;

        try {
            const response = await fetch(`/api/bookmarks?id=${id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setBookmarks(bookmarks.filter((b) => b.$id !== id));
            } else {
                setError('Failed to delete bookmark');
            }
        } catch (err) {
            console.error('Failed to delete bookmark:', err);
            setError('Failed to delete bookmark');
        }
    };

    const updateNote = async (id: string) => {
        try {
            const response = await fetch('/api/bookmarks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, note: noteText }),
            });

            if (response.ok) {
                setBookmarks(bookmarks.map((b) =>
                    b.$id === id ? { ...b, note: noteText } : b
                ));
                setEditingNote(null);
                setNoteText('');
            } else {
                setError('Failed to update note');
            }
        } catch (err) {
            console.error('Failed to update note:', err);
            setError('Failed to update note');
        }
    };

    const navigateToVerse = (bookmark: Bookmark) => {
        router.push(`/dashboard?book=${bookmark.book}&chapter=${bookmark.chapter}&verse=${bookmark.verseStart}`);
    };

    if (loading || loadingBookmarks) {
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
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">My Bookmarks</h1>
                    <p className="text-gray-600 mt-1">
                        {bookmarks.length} saved verse{bookmarks.length !== 1 ? 's' : ''}
                    </p>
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

                {bookmarks.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                        <div className="text-6xl mb-4">🔖</div>
                        <h2 className="text-xl font-semibold text-gray-700 mb-2">No Bookmarks Yet</h2>
                        <p className="text-gray-500 max-w-md mx-auto mb-6">
                            When you find a verse that speaks to you, click the bookmark icon to save it here for later.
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
                    <div className="space-y-4">
                        {bookmarks.map((bookmark) => {
                            const bookInfo = getBookById(bookmark.book);
                            const reference = `${bookInfo?.name || bookmark.book} ${bookmark.chapter}:${bookmark.verseStart}${
                                bookmark.verseEnd && bookmark.verseEnd !== bookmark.verseStart
                                    ? `-${bookmark.verseEnd}`
                                    : ''
                            }`;

                            return (
                                <div
                                    key={bookmark.$id}
                                    className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            {/* Reference Header */}
                                            <div className="flex items-center gap-3 mb-3">
                                                <span className="text-2xl">🔖</span>
                                                <div>
                                                    <button
                                                        onClick={() => navigateToVerse(bookmark)}
                                                        className="text-lg font-semibold text-indigo hover:underline"
                                                    >
                                                        {reference}
                                                    </button>
                                                    <span className="text-sm text-gray-400 ml-2">
                                                        ({bookmark.version.toUpperCase()})
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Verse Text */}
                                            <p className={`${FONT_SIZE_CLASSES[fontSize]} text-gray-700 leading-relaxed mb-4`}>
                                                &ldquo;{bookmark.verseText}&rdquo;
                                            </p>

                                            {/* Note Section */}
                                            {editingNote === bookmark.$id ? (
                                                <div className="mt-4">
                                                    <textarea
                                                        value={noteText}
                                                        onChange={(e) => setNoteText(e.target.value)}
                                                        placeholder="Add your note..."
                                                        className="w-full p-3 border border-gray-200 rounded-lg focus:border-indigo focus:ring-1 focus:ring-indigo/20 resize-none"
                                                        rows={3}
                                                    />
                                                    <div className="flex gap-2 mt-2">
                                                        <button
                                                            onClick={() => updateNote(bookmark.$id)}
                                                            className="px-4 py-2 bg-indigo text-white rounded-lg text-sm hover:bg-indigo-dark transition-colors"
                                                        >
                                                            Save Note
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setEditingNote(null);
                                                                setNoteText('');
                                                            }}
                                                            className="px-4 py-2 text-gray-600 hover:text-gray-800 text-sm"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : bookmark.note ? (
                                                <div
                                                    onClick={() => {
                                                        setEditingNote(bookmark.$id);
                                                        setNoteText(bookmark.note || '');
                                                    }}
                                                    className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg cursor-pointer hover:bg-yellow-100 transition-colors"
                                                >
                                                    <p className="text-sm text-yellow-800">
                                                        <span className="font-medium">My Note:</span> {bookmark.note}
                                                    </p>
                                                    <p className="text-xs text-yellow-600 mt-1">Click to edit</p>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setEditingNote(bookmark.$id);
                                                        setNoteText('');
                                                    }}
                                                    className="mt-4 text-sm text-indigo hover:underline"
                                                >
                                                    + Add a note
                                                </button>
                                            )}

                                            {/* Timestamp */}
                                            <p className="text-xs text-gray-400 mt-4">
                                                Saved on {new Date(bookmark.$createdAt).toLocaleDateString()}
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-col gap-2">
                                            <button
                                                onClick={() => navigateToVerse(bookmark)}
                                                className="p-2 text-gray-400 hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
                                                title="Go to verse"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => deleteBookmark(bookmark.$id)}
                                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Delete bookmark"
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
