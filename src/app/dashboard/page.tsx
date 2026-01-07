'use client';

import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useCallback, Suspense } from 'react';
import {
    BibleSelector,
    BibleReader,
    BibleSearch,
    VerseOfTheDay,
} from '@/components/bible';
import { ChatInterface, ChatHistory } from '@/components/chat';
import { BibleSearchResult, BIBLE_VERSIONS } from '@/lib/bible';
import DashboardHeader from '@/components/layout/DashboardHeader';

type TabType = 'read' | 'search' | 'counsel';

function DashboardContent() {
    const { user, loading } = useAuth();
    const { defaultVersion } = usePreferences();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [activeTab, setActiveTab] = useState<TabType>('read');
    const [selectedVersion, setSelectedVersion] = useState(defaultVersion);
    const [selectedBook, setSelectedBook] = useState('');
    const [selectedChapter, setSelectedChapter] = useState(1);
    const [selectedVerse, setSelectedVerse] = useState<number | undefined>();

    // Chat state
    const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
    const [chatRefreshTrigger, setChatRefreshTrigger] = useState(0);
    const [showChatHistory, setShowChatHistory] = useState(true);

    // Handle URL parameters (from bookmarks, history navigation)
    useEffect(() => {
        const book = searchParams.get('book');
        const chapter = searchParams.get('chapter');
        const verse = searchParams.get('verse');

        if (book) {
            setSelectedBook(book);
            if (chapter) setSelectedChapter(parseInt(chapter));
            if (verse) setSelectedVerse(parseInt(verse));
        }
    }, [searchParams]);

    // Update version when preferences change
    useEffect(() => {
        if (defaultVersion && !searchParams.get('book')) {
            setSelectedVersion(defaultVersion);
        }
    }, [defaultVersion, searchParams]);

    // Redirect if not authenticated
    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

    const handleSelectionChange = useCallback((selection: {
        version: string;
        book: string;
        chapter: number;
        verse?: number;
    }) => {
        setSelectedVersion(selection.version);
        setSelectedBook(selection.book);
        setSelectedChapter(selection.chapter);
        setSelectedVerse(selection.verse);
    }, []);

    const handleSearchResultClick = (result: BibleSearchResult) => {
        setSelectedBook(result.book);
        setSelectedChapter(result.chapter);
        setSelectedVerse(result.verse);
        setActiveTab('read');
    };

    // Chat handlers
    const handleNewChat = useCallback(() => {
        setCurrentConversationId(null);
    }, []);

    const handleConversationCreated = useCallback((id: string) => {
        setCurrentConversationId(id);
        setChatRefreshTrigger((prev) => prev + 1);
    }, []);

    const handleSelectConversation = useCallback((id: string) => {
        setCurrentConversationId(id);
    }, []);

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

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Welcome & Verse of the Day */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    {/* Welcome Card */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 gradient-indigo rounded-2xl flex items-center justify-center shadow-lg">
                                <span className="text-2xl">📖</span>
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">
                                    Welcome back, {user.name?.split(' ')[0] || 'Friend'}!
                                </h1>
                                <p className="text-gray-500">
                                    What would you like to read today?
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Verse of the Day */}
                    <VerseOfTheDay version={selectedVersion} />
                </div>

                {/* Bible Reader Section */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    {/* Tabs */}
                    <div className="flex border-b border-gray-200">
                        <button
                            onClick={() => setActiveTab('read')}
                            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                                activeTab === 'read'
                                    ? 'text-indigo border-b-2 border-indigo bg-indigo/5'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                </svg>
                                Read Bible
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('search')}
                            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                                activeTab === 'search'
                                    ? 'text-indigo border-b-2 border-indigo bg-indigo/5'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                Search
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('counsel')}
                            className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${
                                activeTab === 'counsel'
                                    ? 'text-indigo border-b-2 border-indigo bg-indigo/5'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                Counsel
                            </span>
                        </button>
                    </div>

                    {/* Version Selector (Quick Access) - Only show for read/search tabs */}
                    {activeTab !== 'counsel' && (
                        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                            <div className="flex items-center gap-3">
                                <label className="text-sm text-gray-600">Version:</label>
                                <select
                                    value={selectedVersion}
                                    onChange={(e) => setSelectedVersion(e.target.value)}
                                    className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 focus:border-indigo focus:ring-1 focus:ring-indigo/20"
                                >
                                    {BIBLE_VERSIONS.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.abbreviation}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {/* Tab Content */}
                    {activeTab === 'counsel' ? (
                        <div className="flex h-[600px]">
                            {/* Chat History Sidebar */}
                            {showChatHistory && (
                                <div className="w-72 border-r border-gray-200 flex-shrink-0 hidden lg:block">
                                    <ChatHistory
                                        onSelectConversation={handleSelectConversation}
                                        selectedConversationId={currentConversationId}
                                        onNewChat={handleNewChat}
                                        refreshTrigger={chatRefreshTrigger}
                                    />
                                </div>
                            )}

                            {/* Chat Interface */}
                            <div className="flex-1">
                                <ChatInterface
                                    conversationId={currentConversationId}
                                    onConversationCreated={handleConversationCreated}
                                    onNewChat={handleNewChat}
                                />
                            </div>

                            {/* Mobile toggle for chat history */}
                            <button
                                onClick={() => setShowChatHistory(!showChatHistory)}
                                className="lg:hidden fixed bottom-20 right-4 z-10 p-3 bg-indigo text-white rounded-full shadow-lg"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                        </div>
                    ) : (
                        <div className="p-6">
                            {activeTab === 'read' ? (
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    {/* Bible Selector */}
                                    <div className="lg:col-span-1">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                            Select Passage
                                        </h3>
                                        <BibleSelector
                                            onSelectionChange={handleSelectionChange}
                                            initialVersion={selectedVersion}
                                            initialBook={selectedBook}
                                            initialChapter={selectedChapter}
                                            initialVerse={selectedVerse}
                                        />
                                    </div>

                                    {/* Bible Reader */}
                                    <div className="lg:col-span-2">
                                        <div className="bg-gray-50 rounded-xl p-6 min-h-[400px]">
                                            <BibleReader
                                                version={selectedVersion}
                                                book={selectedBook}
                                                chapter={selectedChapter}
                                                verse={selectedVerse}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="max-w-2xl mx-auto">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        Search the Bible
                                    </h3>
                                    <BibleSearch
                                        version={selectedVersion}
                                        onResultClick={handleSearchResultClick}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Quick Actions */}
                <div className="mt-8">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                        <button
                            onClick={() => {
                                setSelectedBook('psalms');
                                setSelectedChapter(23);
                                setSelectedVerse(undefined);
                                setActiveTab('read');
                            }}
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">🐑</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Psalm 23
                            </h3>
                        </button>

                        <button
                            onClick={() => {
                                setSelectedBook('john');
                                setSelectedChapter(3);
                                setSelectedVerse(16);
                                setActiveTab('read');
                            }}
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">❤️</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                John 3:16
                            </h3>
                        </button>

                        <button
                            onClick={() => {
                                setSelectedBook('proverbs');
                                setSelectedChapter(3);
                                setSelectedVerse(5);
                                setActiveTab('read');
                            }}
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">🙏</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Proverbs 3:5
                            </h3>
                        </button>

                        <button
                            onClick={() => setActiveTab('counsel')}
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">✝️</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Counsel
                            </h3>
                        </button>

                        <a
                            href="/bookmarks"
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">🔖</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Bookmarks
                            </h3>
                        </a>

                        <a
                            href="/journal"
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">📓</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Journal
                            </h3>
                        </a>

                        <a
                            href="/settings"
                            className="p-4 bg-white rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-left"
                        >
                            <div className="text-2xl mb-2">⚙️</div>
                            <h3 className="font-medium text-gray-900 group-hover:text-indigo transition-colors text-sm">
                                Settings
                            </h3>
                        </a>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen gradient-hero flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-indigo border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        }>
            <DashboardContent />
        </Suspense>
    );
}
