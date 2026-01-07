'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useCallback } from 'react';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { JournalEntry, PRAYER_TYPE_LABELS, PRAYER_TYPE_ICONS } from '@/lib/database/config';

type PrayerType = 'gratitude' | 'request' | 'praise' | 'confession' | 'reflection' | 'other';

export default function JournalPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [loadingEntries, setLoadingEntries] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showNewEntry, setShowNewEntry] = useState(false);
    const [editingEntry, setEditingEntry] = useState<string | null>(null);
    const [filterType, setFilterType] = useState<PrayerType | 'all'>('all');
    const [showAnsweredOnly, setShowAnsweredOnly] = useState(false);

    // Form state
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [prayerType, setPrayerType] = useState<PrayerType>('reflection');
    const [linkedVerse, setLinkedVerse] = useState('');

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

    const fetchEntries = useCallback(async () => {
        try {
            let url = '/api/journal?limit=100';
            if (filterType !== 'all') {
                url += `&type=${filterType}`;
            }
            if (showAnsweredOnly) {
                url += '&answered=true';
            }
            const response = await fetch(url);
            if (response.ok) {
                const data = await response.json();
                setEntries(data.entries || []);
            }
        } catch (err) {
            console.error('Failed to fetch journal entries:', err);
            setError('Failed to load journal entries');
        } finally {
            setLoadingEntries(false);
        }
    }, [filterType, showAnsweredOnly]);

    useEffect(() => {
        if (user) {
            fetchEntries();
        }
    }, [user, fetchEntries]);

    const resetForm = () => {
        setTitle('');
        setContent('');
        setPrayerType('reflection');
        setLinkedVerse('');
        setShowNewEntry(false);
        setEditingEntry(null);
    };

    const createEntry = async () => {
        if (!title.trim() || !content.trim()) {
            setError('Please fill in both title and content');
            return;
        }

        try {
            const response = await fetch('/api/journal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title.trim(),
                    content: content.trim(),
                    prayerType,
                    linkedVerse: linkedVerse.trim() || null,
                }),
            });

            if (response.ok) {
                resetForm();
                fetchEntries();
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to create entry');
            }
        } catch (err) {
            console.error('Failed to create entry:', err);
            setError('Failed to create entry');
        }
    };

    const updateEntry = async () => {
        if (!editingEntry || !title.trim() || !content.trim()) {
            setError('Please fill in both title and content');
            return;
        }

        try {
            const response = await fetch('/api/journal', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: editingEntry,
                    title: title.trim(),
                    content: content.trim(),
                    prayerType,
                    linkedVerse: linkedVerse.trim() || null,
                }),
            });

            if (response.ok) {
                resetForm();
                fetchEntries();
            } else {
                setError('Failed to update entry');
            }
        } catch (err) {
            console.error('Failed to update entry:', err);
            setError('Failed to update entry');
        }
    };

    const deleteEntry = async (id: string) => {
        if (!confirm('Are you sure you want to delete this journal entry?')) return;

        try {
            const response = await fetch(`/api/journal?id=${id}`, {
                method: 'DELETE',
            });

            if (response.ok) {
                setEntries(entries.filter((e) => e.$id !== id));
            } else {
                setError('Failed to delete entry');
            }
        } catch (err) {
            console.error('Failed to delete entry:', err);
            setError('Failed to delete entry');
        }
    };

    const toggleAnswered = async (entry: JournalEntry) => {
        try {
            const response = await fetch('/api/journal', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: entry.$id,
                    isAnswered: !entry.isAnswered,
                }),
            });

            if (response.ok) {
                fetchEntries();
            }
        } catch (err) {
            console.error('Failed to toggle answered:', err);
        }
    };

    const startEditing = (entry: JournalEntry) => {
        setEditingEntry(entry.$id);
        setTitle(entry.title);
        setContent(entry.content);
        setPrayerType(entry.prayerType);
        setLinkedVerse(entry.linkedVerse || '');
        setShowNewEntry(true);
    };

    if (loading || loadingEntries) {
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

    const prayerTypes: PrayerType[] = ['gratitude', 'request', 'praise', 'confession', 'reflection', 'other'];

    return (
        <div className="min-h-screen gradient-hero">
            <DashboardHeader />

            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Prayer Journal</h1>
                        <p className="text-gray-600 mt-1">Record your prayers, reflections, and answered prayers</p>
                    </div>
                    <button
                        onClick={() => {
                            resetForm();
                            setShowNewEntry(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        New Entry
                    </button>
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

                {/* New/Edit Entry Form */}
                {showNewEntry && (
                    <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">
                            {editingEntry ? 'Edit Entry' : 'New Journal Entry'}
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="What's on your heart today?"
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-indigo focus:ring-1 focus:ring-indigo/20"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                    {prayerTypes.map((type) => (
                                        <button
                                            key={type}
                                            onClick={() => setPrayerType(type)}
                                            className={`p-2 rounded-lg border text-center transition-all ${
                                                prayerType === type
                                                    ? 'border-indigo bg-indigo/10'
                                                    : 'border-gray-200 hover:border-gray-300'
                                            }`}
                                        >
                                            <span className="text-lg block">{PRAYER_TYPE_ICONS[type]}</span>
                                            <span className="text-xs text-gray-600">{PRAYER_TYPE_LABELS[type]}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Your Prayer/Reflection</label>
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Write your thoughts, prayers, or reflections..."
                                    rows={6}
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-indigo focus:ring-1 focus:ring-indigo/20 resize-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Related Verse (optional)
                                </label>
                                <input
                                    type="text"
                                    value={linkedVerse}
                                    onChange={(e) => setLinkedVerse(e.target.value)}
                                    placeholder="e.g., John 3:16 or Psalm 23:1"
                                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-indigo focus:ring-1 focus:ring-indigo/20"
                                />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={editingEntry ? updateEntry : createEntry}
                                    className="px-6 py-2 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                                >
                                    {editingEntry ? 'Save Changes' : 'Save Entry'}
                                </button>
                                <button
                                    onClick={resetForm}
                                    className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Filters */}
                <div className="bg-white rounded-2xl shadow-lg p-4 mb-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600">Filter:</label>
                            <select
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value as PrayerType | 'all')}
                                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:border-indigo"
                            >
                                <option value="all">All Types</option>
                                {prayerTypes.map((type) => (
                                    <option key={type} value={type}>
                                        {PRAYER_TYPE_ICONS[type]} {PRAYER_TYPE_LABELS[type]}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={showAnsweredOnly}
                                onChange={(e) => setShowAnsweredOnly(e.target.checked)}
                                className="w-4 h-4 text-indigo border-gray-300 rounded focus:ring-indigo"
                            />
                            <span className="text-sm text-gray-600">Answered prayers only</span>
                        </label>
                    </div>
                </div>

                {/* Entries List */}
                {entries.length === 0 ? (
                    <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                        <div className="text-6xl mb-4">📓</div>
                        <h2 className="text-xl font-semibold text-gray-700 mb-2">No Journal Entries Yet</h2>
                        <p className="text-gray-500 max-w-md mx-auto mb-6">
                            Start documenting your spiritual journey. Record prayers, gratitude, and reflections.
                        </p>
                        <button
                            onClick={() => setShowNewEntry(true)}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo text-white rounded-lg hover:bg-indigo-dark transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Write Your First Entry
                        </button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {entries.map((entry) => (
                            <div
                                key={entry.$id}
                                className={`bg-white rounded-2xl shadow-lg p-6 transition-all ${
                                    entry.isAnswered ? 'border-2 border-green-200' : ''
                                }`}
                            >
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        {/* Header */}
                                        <div className="flex items-center gap-3 mb-3">
                                            <span className="text-2xl">{PRAYER_TYPE_ICONS[entry.prayerType]}</span>
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-gray-900">{entry.title}</h3>
                                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                                    <span className="px-2 py-0.5 bg-gray-100 rounded">
                                                        {PRAYER_TYPE_LABELS[entry.prayerType]}
                                                    </span>
                                                    <span>•</span>
                                                    <span>{new Date(entry.$createdAt).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            {entry.isAnswered && (
                                                <span className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full flex items-center gap-1">
                                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                    Answered
                                                </span>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <p className="text-gray-700 whitespace-pre-wrap mb-4">{entry.content}</p>

                                        {/* Linked Verse */}
                                        {entry.linkedVerse && (
                                            <p className="text-sm text-indigo">
                                                <span className="font-medium">Related:</span> {entry.linkedVerse}
                                            </p>
                                        )}

                                        {/* Answered Date */}
                                        {entry.isAnswered && entry.answeredAt && (
                                            <p className="text-sm text-green-600 mt-2">
                                                Answered on {new Date(entry.answeredAt).toLocaleDateString()}
                                            </p>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-col gap-2">
                                        {entry.prayerType === 'request' && (
                                            <button
                                                onClick={() => toggleAnswered(entry)}
                                                className={`p-2 rounded-lg transition-colors ${
                                                    entry.isAnswered
                                                        ? 'text-green-500 bg-green-50 hover:bg-green-100'
                                                        : 'text-gray-400 hover:text-green-500 hover:bg-green-50'
                                                }`}
                                                title={entry.isAnswered ? 'Mark as unanswered' : 'Mark as answered'}
                                            >
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                            </button>
                                        )}
                                        <button
                                            onClick={() => startEditing(entry)}
                                            className="p-2 text-gray-400 hover:text-indigo hover:bg-indigo/10 rounded-lg transition-colors"
                                            title="Edit entry"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={() => deleteEntry(entry.$id)}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete entry"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
