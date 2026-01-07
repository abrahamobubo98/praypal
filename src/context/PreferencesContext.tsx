'use client';

import {
    createContext,
    useContext,
    useEffect,
    useState,
    ReactNode,
    useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import { FONT_SIZE_CLASSES } from '@/lib/database/config';

type FontSize = 'small' | 'medium' | 'large' | 'extra-large';

interface PreferencesContextType {
    fontSize: FontSize;
    fontSizeClass: string;
    setFontSize: (size: FontSize) => Promise<void>;
    defaultVersion: string;
    setDefaultVersion: (version: string) => Promise<void>;
    loading: boolean;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'praypal_preferences';

export function PreferencesProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [fontSize, setFontSizeState] = useState<FontSize>('medium');
    const [defaultVersion, setDefaultVersionState] = useState('kjv');
    const [loading, setLoading] = useState(true);

    // Load preferences on mount and when user changes
    useEffect(() => {
        loadPreferences();
    }, [user]);

    const loadPreferences = async () => {
        setLoading(true);
        try {
            // Try to load from localStorage first (for immediate use)
            const localPrefs = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (localPrefs) {
                const parsed = JSON.parse(localPrefs);
                setFontSizeState(parsed.fontSize || 'medium');
                setDefaultVersionState(parsed.defaultVersion || 'kjv');
            }

            // If user is logged in, try to fetch from server
            // Add a small delay to ensure cookie is available after login
            if (user) {
                await new Promise(resolve => setTimeout(resolve, 100));

                const response = await fetch('/api/preferences', {
                    credentials: 'include',
                });

                // Handle 401 gracefully - cookie might not be ready yet
                if (response.ok) {
                    const data = await response.json();
                    if (data.preferences) {
                        setFontSizeState(data.preferences.fontSize || 'medium');
                        setDefaultVersionState(data.preferences.defaultVersion || 'kjv');
                        // Update localStorage with server values
                        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
                            fontSize: data.preferences.fontSize || 'medium',
                            defaultVersion: data.preferences.defaultVersion || 'kjv',
                        }));
                    }
                } else if (response.status === 401) {
                    // Session not ready yet, use localStorage values (already loaded above)
                    console.log('[Preferences] Session not ready, using local preferences');
                }
            }
        } catch (error) {
            console.error('Failed to load preferences:', error);
        } finally {
            setLoading(false);
        }
    };

    const savePreferences = useCallback(async (newFontSize: FontSize, newVersion: string) => {
        // Save to localStorage immediately
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
            fontSize: newFontSize,
            defaultVersion: newVersion,
        }));

        // If user is logged in, save to server
        if (user) {
            try {
                await fetch('/api/preferences', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        fontSize: newFontSize,
                        defaultVersion: newVersion,
                    }),
                    credentials: 'include',
                });
            } catch (error) {
                console.error('Failed to save preferences to server:', error);
            }
        }
    }, [user]);

    const setFontSize = async (size: FontSize) => {
        setFontSizeState(size);
        await savePreferences(size, defaultVersion);
    };

    const setDefaultVersion = async (version: string) => {
        setDefaultVersionState(version);
        await savePreferences(fontSize, version);
    };

    return (
        <PreferencesContext.Provider
            value={{
                fontSize,
                fontSizeClass: FONT_SIZE_CLASSES[fontSize],
                setFontSize,
                defaultVersion,
                setDefaultVersion,
                loading,
            }}
        >
            {children}
        </PreferencesContext.Provider>
    );
}

export function usePreferences() {
    const context = useContext(PreferencesContext);
    if (context === undefined) {
        throw new Error('usePreferences must be used within a PreferencesProvider');
    }
    return context;
}
