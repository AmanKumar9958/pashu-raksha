import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'pashu_raksha_theme';

export interface ThemeColors {
  bg: string;
  canvas: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  brand: string;
  brandSoft: string;
  brandText: string;
  heroBg: string;
  heroText: string;
  heroMuted: string;
  tabBar: string;
  tabBorder: string;
  inputBg: string;
  dangerBg: string;
  overlay: string;
}

const lightColors: ThemeColors = {
  bg: '#FFFFFF',
  canvas: '#F8FAF9',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F4F6',
  text: '#1A1C1E',
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',
  border: '#EEF2F0',
  brand: '#00F0D1',
  brandSoft: '#E1FBF2',
  brandText: '#000000',
  heroBg: '#1A1C1E',
  heroText: '#FFFFFF',
  heroMuted: '#9CA3AF',
  tabBar: '#FFFFFF',
  tabBorder: '#EEF2F0',
  inputBg: '#F9FAFB',
  dangerBg: '#FEF2F2',
  overlay: 'rgba(17,24,39,0.55)',
};

const darkColors: ThemeColors = {
  bg: '#0E1413',
  canvas: '#0E1413',
  surface: '#161F1E',
  surfaceAlt: '#1F2B29',
  text: '#F3F6F5',
  textMuted: '#A7B5B1',
  textSubtle: '#7A8C87',
  border: '#243330',
  brand: '#00F0D1',
  brandSoft: '#133731',
  brandText: '#000000',
  heroBg: '#1B2826',
  heroText: '#FFFFFF',
  heroMuted: '#A7B5B1',
  tabBar: '#121A19',
  tabBorder: '#243330',
  inputBg: '#1A2422',
  dangerBg: '#2C181A',
  overlay: 'rgba(0,0,0,0.72)',
};

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    SecureStore.getItemAsync(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') {
          setModeState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    SecureStore.setItemAsync(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      SecureStore.setItemAsync(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const colors = mode === 'dark' ? darkColors : lightColors;

  const value = useMemo(
    () => ({ mode, isDark: mode === 'dark', colors, setMode, toggleTheme }),
    [mode, colors, setMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
