'use client';

import { useState, useEffect, useCallback } from 'react';
import { BibleVerse, fetchChapter, fetchVerse, getBookById } from '@/lib/bible';
import { usePreferences } from '@/context/PreferencesContext';
import { FONT_SIZE_CLASSES } from '@/lib/database/config';

interface BibleReaderProps {
    version: string;
    book: string;
    chapter: number;
    verse?: number;
}

export default function BibleReader({ version, book, chapter, verse }: BibleReaderProps) {
    const [verses, setVerses] = useState<BibleVerse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
    const [showBookmarkModal, setShowBookmarkModal] = useState(false);
    const [bookmarkNote, setBookmarkNote] = useState('');
    const [bookmarkSaving, setBookmarkSaving] = useState(false);
    const [bookmarkSuccess, setBookmarkSuccess] = useState(false);

    const { fontSize } = usePreferences();
    const selectedBook = getBookById(book);

    const loadContent = useCallback(async () => {
        if (!book || !chapter) return;

        setLoading(true);
        setError(null);
        setSelectedVerses([]);

        try {
            if (verse) {
                const singleVerse = await fetchVerse(book, chapter, verse, version);
                setVerses([singleVerse]);
            } else {
                const chapterVerses = await fetchChapter(book, chapter, version);
                setVerses(chapterVerses);
            }

            // Track reading history
            try {
                await fetch('/api/history', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ book, chapter, verse, version }),
                });
            } catch {
                // Silent fail for history tracking
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load Bible content');
            setVerses([]);
        } finally {
            setLoading(false);
        }
    }, [book, chapter, verse, version]);

    useEffect(() => {
        loadContent();
    }, [loadContent]);

    const toggleVerseSelection = (verseNum: number) => {
        setSelectedVerses((prev) => {
            if (prev.includes(verseNum)) {
                return prev.filter((v) => v !== verseNum);
            }
            return [...prev, verseNum].sort((a, b) => a - b);
        });
    };

    const openBookmarkModal = () => {
        if (selectedVerses.length === 0) {
            // If no verses selected, select all displayed verses
            setSelectedVerses(verses.map((v) => v.verse));
        }
        setShowBookmarkModal(true);
        setBookmarkNote('');
        setBookmarkSuccess(false);
    };

    const saveBookmark = async () => {
        if (selectedVerses.length === 0) return;

        setBookmarkSaving(true);
        try {
            const selectedVerseTexts = verses
                .filter((v) => selectedVerses.includes(v.verse))
                .map((v) => v.text)
                .join(' ');

            const verseStart = Math.min(...selectedVerses);
            const verseEnd = Math.max(...selectedVerses);

            const response = await fetch('/api/bookmarks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    book,
                    chapter,
                    verseStart,
                    verseEnd: verseEnd !== verseStart ? verseEnd : undefined,
                    version,
                    note: bookmarkNote.trim(),
                    verseText: selectedVerseTexts,
                }),
            });

            if (response.ok) {
                setBookmarkSuccess(true);
                setTimeout(() => {
                    setShowBookmarkModal(false);
                    setSelectedVerses([]);
                    setBookmarkNote('');
                    setBookmarkSuccess(false);
                }, 1500);
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to save bookmark');
            }
        } catch (err) {
            console.error('Failed to save bookmark:', err);
            setError('Failed to save bookmark');
        } finally {
            setBookmarkSaving(false);
        }
    };

    if (!book) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-6xl mb-4">📖</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                    Select a Book to Begin
                </h3>
                <p className="text-gray-500 max-w-sm">
                    Choose a book from the Bible to start reading. You can browse by Old or New Testament.
                </p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-16">
                <div className="w-12 h-12 border-4 border-indigo border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-gray-500">Loading Scripture...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-6xl mb-4">😔</div>
                <h3 className="text-xl font-semibold text-red-600 mb-2">
                    Unable to Load Content
                </h3>
                <p className="text-gray-500 max-w-sm mb-4">{error}</p>
                <button
                    onClick={loadContent}
                    className="px-6 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Chapter Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">
                    {selectedBook?.name} {chapter}
                    {verse ? `:${verse}` : ''}
                </h2>
                <div className="flex items-center gap-2">
                    {selectedVerses.length > 0 && (
                        <span className="text-sm text-indigo px-2 py-1 bg-indigo/10 rounded">
                            {selectedVerses.length} selected
                        </span>
                    )}
                    <button
                        onClick={openBookmarkModal}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
                        title="Bookmark verse(s)"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        Bookmark
                    </button>
                </div>
            </div>

            {/* Selection Hint */}
            <p className="text-sm text-gray-500 italic">
                Tip: Click on verses to select them, then bookmark to save with notes
            </p>

            {/* Verses */}
            <div className="space-y-3">
                {verses.map((v) => (
                    <div
                        key={`${v.chapter}-${v.verse}`}
                        onClick={() => toggleVerseSelection(v.verse)}
                        className={`group flex gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                            selectedVerses.includes(v.verse)
                                ? 'bg-indigo/10 ring-2 ring-indigo/30'
                                : 'hover:bg-indigo/5'
                        }`}
                    >
                        <span className={`text-sm font-bold min-w-[2rem] pt-1 ${
                            selectedVerses.includes(v.verse) ? 'text-indigo' : 'text-indigo/70'
                        }`}>
                            {v.verse}
                        </span>
                        <p className={`text-gray-700 leading-relaxed ${FONT_SIZE_CLASSES[fontSize]}`}>
                            {v.text}
                        </p>
                    </div>
                ))}
            </div>

            {/* Empty State */}
            {verses.length === 0 && !loading && !error && (
                <div className="text-center py-8 text-gray-500">
                    No verses found for this selection.
                </div>
            )}

            {/* Bookmark Modal */}
            {showBookmarkModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
                        {bookmarkSuccess ? (
                            <div className="text-center py-8">
                                <div className="text-6xl mb-4">🔖</div>
                                <h3 className="text-xl font-semibold text-green-600">Bookmark Saved!</h3>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold text-gray-900">Save Bookmark</h3>
                                    <button
                                        onClick={() => setShowBookmarkModal(false)}
                                        className="p-2 text-gray-400 hover:text-gray-600"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Preview */}
                                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                                    <p className="text-sm text-gray-600 mb-2">
                                        <span className="font-medium">{selectedBook?.name} {chapter}:</span>
                                        {selectedVerses.length > 0 && (
                                            <span className="ml-1">
                                                {selectedVerses[0]}
                                                {selectedVerses.length > 1 && `-${selectedVerses[selectedVerses.length - 1]}`}
                                            </span>
                                        )}
                                    </p>
                                    <p className={`text-gray-700 ${FONT_SIZE_CLASSES[fontSize]} line-clamp-3`}>
                                        &ldquo;{verses
                                            .filter((v) => selectedVerses.includes(v.verse))
                                            .map((v) => v.text)
                                            .join(' ')}&rdquo;
                                    </p>
                                </div>

                                {/* Note Input */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Add a note (optional)
                                    </label>
                                    <textarea
                                        value={bookmarkNote}
                                        onChange={(e) => setBookmarkNote(e.target.value)}
                                        placeholder="Why is this verse meaningful to you?"
                                        className="w-full p-3 border border-gray-200 rounded-lg focus:border-indigo focus:ring-1 focus:ring-indigo/20 resize-none"
                                        rows={3}
                                    />
                                </div>

                                {/* Actions */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={saveBookmark}
                                        disabled={bookmarkSaving}
                                        className="flex-1 px-4 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors disabled:opacity-50"
                                    >
                                        {bookmarkSaving ? 'Saving...' : 'Save Bookmark'}
                                    </button>
                                    <button
                                        onClick={() => setShowBookmarkModal(false)}
                                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
