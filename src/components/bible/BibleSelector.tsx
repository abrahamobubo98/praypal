'use client';

import { useState, useEffect } from 'react';
import {
    BIBLE_VERSIONS,
    BIBLE_BOOKS,
    OLD_TESTAMENT_BOOKS,
    NEW_TESTAMENT_BOOKS,
    getBookById,
} from '@/lib/bible';

interface BibleSelectorProps {
    onSelectionChange: (selection: {
        version: string;
        book: string;
        chapter: number;
        verse?: number;
    }) => void;
    initialVersion?: string;
    initialBook?: string;
    initialChapter?: number;
    initialVerse?: number;
}

export default function BibleSelector({
    onSelectionChange,
    initialVersion = 'kjv',
    initialBook = '',
    initialChapter = 1,
    initialVerse,
}: BibleSelectorProps) {
    const [version, setVersion] = useState(initialVersion);
    const [book, setBook] = useState(initialBook);
    const [chapter, setChapter] = useState(initialChapter);
    const [verse, setVerse] = useState<number | undefined>(initialVerse);
    const [showOldTestament, setShowOldTestament] = useState(true);

    const selectedBook = getBookById(book);
    const chapterCount = selectedBook?.chapters || 0;

    // Notify parent of selection changes
    useEffect(() => {
        if (book && chapter) {
            onSelectionChange({ version, book, chapter, verse });
        }
    }, [version, book, chapter, verse, onSelectionChange]);

    // Reset chapter and verse when book changes
    const handleBookChange = (newBook: string) => {
        setBook(newBook);
        setChapter(1);
        setVerse(undefined);
    };

    // Reset verse when chapter changes
    const handleChapterChange = (newChapter: number) => {
        setChapter(newChapter);
        setVerse(undefined);
    };

    return (
        <div className="space-y-6">
            {/* Version Selector */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bible Version
                </label>
                <select
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 focus:border-indigo focus:ring-2 focus:ring-indigo/20 transition-all"
                >
                    {BIBLE_VERSIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                            {v.name} ({v.abbreviation})
                        </option>
                    ))}
                </select>
            </div>

            {/* Testament Toggle */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Testament
                </label>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowOldTestament(true)}
                        className={`flex-1 px-4 py-2 rounded-xl font-medium transition-all ${
                            showOldTestament
                                ? 'bg-indigo text-white shadow-md'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        Old Testament
                    </button>
                    <button
                        onClick={() => setShowOldTestament(false)}
                        className={`flex-1 px-4 py-2 rounded-xl font-medium transition-all ${
                            !showOldTestament
                                ? 'bg-indigo text-white shadow-md'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        New Testament
                    </button>
                </div>
            </div>

            {/* Book Selector */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Book
                </label>
                <select
                    value={book}
                    onChange={(e) => handleBookChange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 focus:border-indigo focus:ring-2 focus:ring-indigo/20 transition-all"
                >
                    <option value="">Select a book...</option>
                    {(showOldTestament ? OLD_TESTAMENT_BOOKS : NEW_TESTAMENT_BOOKS).map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Chapter Selector */}
            {book && (
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Chapter
                    </label>
                    <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2 max-h-48 overflow-y-auto p-2 bg-gray-50 rounded-xl">
                        {Array.from({ length: chapterCount }, (_, i) => i + 1).map((ch) => (
                            <button
                                key={ch}
                                onClick={() => handleChapterChange(ch)}
                                className={`p-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center ${
                                    chapter === ch
                                        ? 'bg-indigo text-white shadow-md'
                                        : 'bg-white text-gray-700 hover:bg-indigo/10 border border-gray-200'
                                }`}
                            >
                                {ch}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Verse Input (Optional) */}
            {book && chapter && (
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Verse (optional)
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="number"
                            min="1"
                            value={verse || ''}
                            onChange={(e) => setVerse(e.target.value ? parseInt(e.target.value) : undefined)}
                            placeholder="All verses"
                            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 focus:border-indigo focus:ring-2 focus:ring-indigo/20 transition-all"
                        />
                        {verse && (
                            <button
                                onClick={() => setVerse(undefined)}
                                className="px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                        Leave empty to view the entire chapter
                    </p>
                </div>
            )}

            {/* Current Selection Summary */}
            {book && (
                <div className="p-4 bg-gradient-to-r from-indigo/5 to-indigo/10 rounded-xl border border-indigo/20">
                    <p className="text-sm text-gray-600">
                        <span className="font-medium">Reading:</span>{' '}
                        <span className="text-indigo font-semibold">
                            {selectedBook?.name} {chapter}
                            {verse ? `:${verse}` : ''}
                        </span>
                        <span className="text-gray-400 ml-2">
                            ({BIBLE_VERSIONS.find(v => v.id === version)?.abbreviation})
                        </span>
                    </p>
                </div>
            )}
        </div>
    );
}
