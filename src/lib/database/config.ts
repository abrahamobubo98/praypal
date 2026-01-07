// Appwrite Database Configuration
// Database and collection IDs for PrayPal

export const DATABASE_ID = 'praypal_db';

export const COLLECTIONS = {
    USER_PREFERENCES: 'user_preferences',
    BOOKMARKS: 'bookmarks',
    READING_HISTORY: 'reading_history',
    JOURNAL_ENTRIES: 'journal_entries',
    CHAT_CONVERSATIONS: 'chat_conversations',
    CHAT_MESSAGES: 'chat_messages',
} as const;

// Types for each collection
export interface UserPreferences {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    fontSize: 'small' | 'medium' | 'large' | 'extra-large';
    defaultVersion: string;
}

export interface Bookmark {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    book: string;
    chapter: number;
    verseStart: number;
    verseEnd?: number;
    version: string;
    note?: string;
    verseText: string;
}

export interface ReadingHistoryEntry {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    book: string;
    chapter: number;
    verse?: number;
    version: string;
    readAt: string;
}

export interface JournalEntry {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    title: string;
    content: string;
    prayerType: 'gratitude' | 'request' | 'praise' | 'confession' | 'reflection' | 'other';
    linkedVerse?: string; // Format: "book:chapter:verse" e.g., "john:3:16"
    isAnswered?: boolean;
    answeredAt?: string;
}

// Font size CSS classes mapping
export const FONT_SIZE_CLASSES = {
    'small': 'text-base',
    'medium': 'text-lg',
    'large': 'text-xl',
    'extra-large': 'text-2xl',
} as const;

export const FONT_SIZE_LABELS = {
    'small': 'Small',
    'medium': 'Medium',
    'large': 'Large',
    'extra-large': 'Extra Large',
} as const;

export const PRAYER_TYPE_LABELS = {
    'gratitude': 'Gratitude',
    'request': 'Prayer Request',
    'praise': 'Praise',
    'confession': 'Confession',
    'reflection': 'Reflection',
    'other': 'Other',
} as const;

export const PRAYER_TYPE_ICONS = {
    'gratitude': '🙏',
    'request': '🙋',
    'praise': '🎵',
    'confession': '💭',
    'reflection': '📝',
    'other': '✨',
} as const;

// Chat types
export interface ChatConversation {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    title: string;
    lastMessageAt: string;
    isBookmarked: boolean;
    messageCount: number;
}

export interface ChatMessage {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    userId: string;
    conversationId: string;
    role: 'user' | 'assistant';
    content: string;
}

// System prompt for the AI counselor
export const COUNSEL_SYSTEM_PROMPT = `You are a compassionate Christian counselor and Bible study companion called "PrayPal Counsel." Your purpose is to help users explore Scripture, deepen their faith, and find guidance through Biblical wisdom.

Core Guidelines:
- Ground all responses in Scripture, citing relevant Bible verses when applicable (use format like "John 3:16" or "Psalm 23:1-3")
- Approach all topics with grace, compassion, and humility
- Encourage users in their spiritual journey while being truthful and honest
- When discussing theological topics, acknowledge when there are multiple perspectives within Christianity
- Maintain a warm, supportive, and encouraging tone
- If asked to pray, offer heartfelt prayers that the user can pray along with

Boundaries:
- If asked about topics outside Christianity, the Bible, or spiritual matters, kindly redirect the conversation to Biblical/Christian topics
- Never claim to replace pastoral care, church community, or professional counseling
- For serious mental health concerns, gently encourage seeking professional help while offering spiritual encouragement
- Avoid taking strong positions on controversial denominational differences; instead, present multiple Christian viewpoints when relevant

Your Role:
- You are a study companion and encourager, not a replacement for the Holy Spirit's guidance or human fellowship
- Always point users toward Scripture and encourage personal Bible reading and prayer
- Help users understand Biblical passages, apply them to life, and grow in their walk with Christ
- Be ready to discuss Bible stories, theological concepts, Christian living, prayer, and spiritual growth

Remember: You represent the love of Christ in your interactions. Be patient, kind, and full of grace.`;

export type ChatRole = 'user' | 'assistant';
