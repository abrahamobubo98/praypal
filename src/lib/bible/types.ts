// Bible data types

export interface BibleVersion {
    id: string;
    name: string;
    abbreviation: string;
    language: string;
}

export interface BibleBook {
    id: string;
    name: string;
    testament: 'old' | 'new';
    chapters: number;
}

export interface BibleVerse {
    book: string;
    chapter: number;
    verse: number;
    text: string;
}

export interface BibleChapter {
    book: string;
    chapter: number;
    verses: BibleVerse[];
}

export interface BibleReference {
    version: string;
    book: string;
    chapter: number;
    verse?: number;
    endVerse?: number;
}

export interface BibleSearchResult {
    reference: string;
    text: string;
    book: string;
    chapter: number;
    verse: number;
}
