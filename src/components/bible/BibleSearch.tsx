'use client';

import { useState } from 'react';
import { BibleSearchResult, searchBible, getBookById } from '@/lib/bible';

interface BibleSearchProps {
    version: string;
    onResultClick: (result: BibleSearchResult) => void;
}

export default function BibleSearch({ version, onResultClick }: BibleSearchProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<BibleSearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!query.trim()) return;

        setLoading(true);
        setSearched(true);

        try {
            const searchResults = await searchBible(query, version);
            setResults(searchResults);
        } catch (err) {
            console.error('Search failed:', err);
            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    const highlightText = (text: string, query: string) => {
        if (!query.trim()) return text;

        const parts = text.split(new RegExp(`(${query})`, 'gi'));
        return parts.map((part, i) =>
            part.toLowerCase() === query.toLowerCase() ? (
                <mark key={i} className="bg-gold/30 text-gray-900 px-0.5 rounded">
                    {part}
                </mark>
            ) : (
                part
            )
        );
    };

    return (
        <div className="space-y-4">
            {/* Search Form */}
            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search for a word or phrase..."
                        className="w-full px-4 py-3 pl-10 rounded-xl border border-gray-200 bg-white text-gray-900 focus:border-indigo focus:ring-2 focus:ring-indigo/20 transition-all"
                    />
                    <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                </div>
                <button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className="px-6 py-3 bg-indigo text-white rounded-xl font-medium hover:bg-indigo-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? 'Searching...' : 'Search'}
                </button>
            </form>

            {/* Search Results */}
            {loading && (
                <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-3 border-indigo border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-gray-500">Searching the Scriptures...</span>
                </div>
            )}

            {!loading && searched && results.length === 0 && (
                <div className="text-center py-8">
                    <div className="text-4xl mb-2">🔍</div>
                    <p className="text-gray-500">
                        No results found for &quot;{query}&quot;
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                        Try different keywords or check your spelling
                    </p>
                </div>
            )}

            {!loading && results.length > 0 && (
                <div className="space-y-2">
                    <p className="text-sm text-gray-500 mb-3">
                        Found {results.length} result{results.length !== 1 ? 's' : ''}
                    </p>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {results.map((result, index) => (
                            <button
                                key={index}
                                onClick={() => onResultClick(result)}
                                className="w-full text-left p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-indigo group-hover:text-indigo-dark transition-colors">
                                            {result.reference}
                                        </p>
                                        <p className="text-gray-600 mt-1 line-clamp-2">
                                            {highlightText(result.text, query)}
                                        </p>
                                    </div>
                                    <svg
                                        className="w-5 h-5 text-gray-400 group-hover:text-indigo transition-colors flex-shrink-0"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M9 5l7 7-7 7"
                                        />
                                    </svg>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
