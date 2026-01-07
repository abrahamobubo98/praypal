'use client';

import { useAuth } from '@/context/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import DashboardHeader from '@/components/layout/DashboardHeader';
import { FONT_SIZE_LABELS, FONT_SIZE_CLASSES } from '@/lib/database/config';
import { BIBLE_VERSIONS } from '@/lib/bible';

type FontSize = 'small' | 'medium' | 'large' | 'extra-large';

export default function SettingsPage() {
    const { user, loading } = useAuth();
    const { fontSize, setFontSize, defaultVersion, setDefaultVersion } = usePreferences();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [loading, user, router]);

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

    if (!user) return null;

    const fontSizes: FontSize[] = ['small', 'medium', 'large', 'extra-large'];

    return (
        <div className="min-h-screen gradient-hero">
            <DashboardHeader />

            <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
                    <p className="text-gray-600 mt-1">Customize your PrayPal experience</p>
                </div>

                {/* Settings Cards */}
                <div className="space-y-6">
                    {/* Font Size Setting */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-indigo/10 rounded-lg flex items-center justify-center">
                                <span className="text-xl">Aa</span>
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Reading Font Size</h2>
                                <p className="text-sm text-gray-500">Adjust the text size for Bible reading</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {fontSizes.map((size) => (
                                <button
                                    key={size}
                                    onClick={() => setFontSize(size)}
                                    className={`p-4 rounded-xl border-2 transition-all ${
                                        fontSize === size
                                            ? 'border-indigo bg-indigo/5'
                                            : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                >
                                    <span className={`block ${FONT_SIZE_CLASSES[size]} text-gray-700 mb-1`}>
                                        Aa
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {FONT_SIZE_LABELS[size]}
                                    </span>
                                </button>
                            ))}
                        </div>

                        {/* Preview */}
                        <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                            <p className="text-sm text-gray-500 mb-2">Preview:</p>
                            <p className={`${FONT_SIZE_CLASSES[fontSize]} text-gray-700 leading-relaxed`}>
                                For God so loved the world, that he gave his only begotten Son,
                                that whosoever believeth in him should not perish, but have everlasting life.
                            </p>
                        </div>
                    </div>

                    {/* Default Bible Version */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-indigo/10 rounded-lg flex items-center justify-center">
                                <span className="text-xl">📖</span>
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Default Bible Version</h2>
                                <p className="text-sm text-gray-500">Choose your preferred translation</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {BIBLE_VERSIONS.map((version) => (
                                <button
                                    key={version.id}
                                    onClick={() => setDefaultVersion(version.id)}
                                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                                        defaultVersion === version.id
                                            ? 'border-indigo bg-indigo/5'
                                            : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                >
                                    <span className="font-medium text-gray-900">{version.abbreviation}</span>
                                    <span className="block text-sm text-gray-500 mt-1">{version.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Account Info */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-indigo/10 rounded-lg flex items-center justify-center">
                                <span className="text-xl">👤</span>
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Account</h2>
                                <p className="text-sm text-gray-500">Your account information</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-3 border-b border-gray-100">
                                <span className="text-gray-600">Name</span>
                                <span className="font-medium text-gray-900">{user.name}</span>
                            </div>
                            <div className="flex justify-between items-center py-3 border-b border-gray-100">
                                <span className="text-gray-600">Email</span>
                                <span className="font-medium text-gray-900">{user.email}</span>
                            </div>
                            <div className="flex justify-between items-center py-3">
                                <span className="text-gray-600">Member Since</span>
                                <span className="font-medium text-gray-900">
                                    {new Date(user.$createdAt).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Links</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <a
                                href="/bookmarks"
                                className="p-4 rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-center"
                            >
                                <span className="text-2xl block mb-2">🔖</span>
                                <span className="text-sm font-medium text-gray-700 group-hover:text-indigo">
                                    My Bookmarks
                                </span>
                            </a>
                            <a
                                href="/history"
                                className="p-4 rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-center"
                            >
                                <span className="text-2xl block mb-2">📜</span>
                                <span className="text-sm font-medium text-gray-700 group-hover:text-indigo">
                                    Reading History
                                </span>
                            </a>
                            <a
                                href="/journal"
                                className="p-4 rounded-xl border border-gray-200 hover:border-indigo/30 hover:shadow-md transition-all group text-center"
                            >
                                <span className="text-2xl block mb-2">📓</span>
                                <span className="text-sm font-medium text-gray-700 group-hover:text-indigo">
                                    Prayer Journal
                                </span>
                            </a>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
