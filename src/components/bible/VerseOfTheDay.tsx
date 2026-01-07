'use client';

import { useState, useEffect } from 'react';
import { getRandomVerse, BibleVerse } from '@/lib/bible';
import { usePreferences } from '@/context/PreferencesContext';
import { FONT_SIZE_CLASSES } from '@/lib/database/config';

interface VerseOfTheDayProps {
    version?: string;
}

export default function VerseOfTheDay({ version = 'kjv' }: VerseOfTheDayProps) {
    const [verse, setVerse] = useState<(BibleVerse & { bookName: string }) | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { fontSize } = usePreferences();

    useEffect(() => {
        const loadVerse = async () => {
            setLoading(true);
            setError(null);

            try {
                const randomVerse = await getRandomVerse(version);
                setVerse(randomVerse);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load verse');
            } finally {
                setLoading(false);
            }
        };

        loadVerse();
    }, [version]);

    const refreshVerse = async () => {
        setLoading(true);
        try {
            const randomVerse = await getRandomVerse(version);
            setVerse(randomVerse);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load verse');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-gradient-to-br from-indigo/5 to-indigo/10 rounded-2xl p-6 border border-indigo/20">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-indigo/20 rounded-full animate-pulse" />
                    <div className="h-5 bg-indigo/20 rounded w-32 animate-pulse" />
                </div>
                <div className="space-y-2">
                    <div className="h-4 bg-indigo/10 rounded w-full animate-pulse" />
                    <div className="h-4 bg-indigo/10 rounded w-3/4 animate-pulse" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 rounded-2xl p-6 border border-red-200">
                <p className="text-red-600 text-sm">{error}</p>
                <button
                    onClick={refreshVerse}
                    className="mt-2 text-sm text-red-700 hover:underline"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!verse) return null;

    return (
        <div className="bg-gradient-to-br from-indigo/5 via-white to-gold/5 rounded-2xl p-6 border border-indigo/20 shadow-lg">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 gradient-indigo rounded-full flex items-center justify-center shadow-md">
                        <span className="text-lg">✨</span>
                    </div>
                    <h3 className="font-semibold text-gray-900">Verse of the Day</h3>
                </div>
                <button
                    onClick={refreshVerse}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    title="Get another verse"
                >
                    <svg
                        className="w-5 h-5 text-gray-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                    </svg>
                </button>
            </div>

            <blockquote className={`${FONT_SIZE_CLASSES[fontSize]} text-gray-700 leading-relaxed italic mb-4`}>
                &ldquo;{verse.text}&rdquo;
            </blockquote>

            <p className="text-sm font-medium text-indigo">
                {verse.bookName} {verse.chapter}:{verse.verse}
            </p>
        </div>
    );
}
