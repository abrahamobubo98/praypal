import { BibleVerse, BibleSearchResult } from './types';
import { getBookById, BIBLE_BOOKS } from './constants';

// Using bible-api.com - a free, open Bible API
const API_BASE_URL = 'https://bible-api.com';

// Map our book IDs to the API's expected format
function formatBookName(bookId: string): string {
    const book = getBookById(bookId);
    if (!book) return bookId;

    // Handle numbered books (1 Samuel -> 1Samuel for API)
    return book.name;
}

// Map version IDs to API translation codes
function getTranslationCode(versionId: string): string {
    const versionMap: Record<string, string> = {
        'kjv': 'kjv',
        'web': 'web',
        'bbe': 'bbe',
        'asv': 'asv',
        'ylt': 'ylt',
    };
    return versionMap[versionId] || 'kjv';
}

export interface BibleAPIResponse {
    reference: string;
    verses: Array<{
        book_id: string;
        book_name: string;
        chapter: number;
        verse: number;
        text: string;
    }>;
    text: string;
    translation_id: string;
    translation_name: string;
    translation_note: string;
}

/**
 * Fetch a specific chapter from the Bible
 */
export async function fetchChapter(
    bookId: string,
    chapter: number,
    versionId: string = 'kjv'
): Promise<BibleVerse[]> {
    const bookName = formatBookName(bookId);
    const translation = getTranslationCode(versionId);

    const url = `${API_BASE_URL}/${encodeURIComponent(bookName)}+${chapter}?translation=${translation}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Failed to fetch chapter: ${response.statusText}`);
    }

    const data: BibleAPIResponse = await response.json();

    return data.verses.map(v => ({
        book: bookId,
        chapter: v.chapter,
        verse: v.verse,
        text: v.text.trim(),
    }));
}

/**
 * Fetch a specific verse or range of verses
 */
export async function fetchVerses(
    bookId: string,
    chapter: number,
    startVerse: number,
    endVerse?: number,
    versionId: string = 'kjv'
): Promise<BibleVerse[]> {
    const bookName = formatBookName(bookId);
    const translation = getTranslationCode(versionId);

    let reference = `${bookName} ${chapter}:${startVerse}`;
    if (endVerse && endVerse > startVerse) {
        reference += `-${endVerse}`;
    }

    const url = `${API_BASE_URL}/${encodeURIComponent(reference)}?translation=${translation}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Failed to fetch verses: ${response.statusText}`);
    }

    const data: BibleAPIResponse = await response.json();

    return data.verses.map(v => ({
        book: bookId,
        chapter: v.chapter,
        verse: v.verse,
        text: v.text.trim(),
    }));
}

/**
 * Fetch a single verse
 */
export async function fetchVerse(
    bookId: string,
    chapter: number,
    verse: number,
    versionId: string = 'kjv'
): Promise<BibleVerse> {
    const verses = await fetchVerses(bookId, chapter, verse, verse, versionId);
    if (verses.length === 0) {
        throw new Error('Verse not found');
    }
    return verses[0];
}

/**
 * Search the Bible for a text query
 * Note: bible-api.com doesn't support text search, so we'll implement a simple
 * client-side approach by searching through loaded content
 */
export async function searchBible(
    query: string,
    versionId: string = 'kjv',
    bookFilter?: string
): Promise<BibleSearchResult[]> {
    // For a simple search, we'll search through popular verses
    // In a production app, you'd want a more robust search solution
    const results: BibleSearchResult[] = [];
    const normalizedQuery = query.toLowerCase();

    // Search through a few key books if no filter
    const booksToSearch = bookFilter
        ? [bookFilter]
        : ['john', 'psalms', 'proverbs', 'romans', 'matthew'];

    for (const bookId of booksToSearch) {
        const book = getBookById(bookId);
        if (!book) continue;

        // Search first 5 chapters of each book for demo purposes
        const chaptersToSearch = Math.min(book.chapters, 5);

        for (let chapter = 1; chapter <= chaptersToSearch; chapter++) {
            try {
                const verses = await fetchChapter(bookId, chapter, versionId);

                for (const verse of verses) {
                    if (verse.text.toLowerCase().includes(normalizedQuery)) {
                        results.push({
                            reference: `${book.name} ${chapter}:${verse.verse}`,
                            text: verse.text,
                            book: bookId,
                            chapter: chapter,
                            verse: verse.verse,
                        });

                        // Limit results
                        if (results.length >= 20) {
                            return results;
                        }
                    }
                }
            } catch {
                // Skip chapters that fail to load
                continue;
            }
        }
    }

    return results;
}

/**
 * Get a random verse (verse of the day style)
 */
export async function getRandomVerse(versionId: string = 'kjv'): Promise<BibleVerse & { bookName: string }> {
    // Popular inspirational verses
    const popularVerses = [
        { book: 'john', chapter: 3, verse: 16 },
        { book: 'psalms', chapter: 23, verse: 1 },
        { book: 'proverbs', chapter: 3, verse: 5 },
        { book: 'romans', chapter: 8, verse: 28 },
        { book: 'philippians', chapter: 4, verse: 13 },
        { book: 'jeremiah', chapter: 29, verse: 11 },
        { book: 'isaiah', chapter: 40, verse: 31 },
        { book: 'matthew', chapter: 11, verse: 28 },
        { book: 'romans', chapter: 12, verse: 2 },
        { book: 'psalms', chapter: 46, verse: 10 },
        { book: 'joshua', chapter: 1, verse: 9 },
        { book: 'proverbs', chapter: 18, verse: 10 },
        { book: '2timothy', chapter: 1, verse: 7 },
        { book: 'hebrews', chapter: 11, verse: 1 },
        { book: 'james', chapter: 1, verse: 5 },
    ];

    const randomRef = popularVerses[Math.floor(Math.random() * popularVerses.length)];
    const verse = await fetchVerse(randomRef.book, randomRef.chapter, randomRef.verse, versionId);
    const book = getBookById(randomRef.book);

    return {
        ...verse,
        bookName: book?.name || randomRef.book,
    };
}
