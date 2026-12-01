import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export const palette = {
  dark: {
    bg: '#0D1426',
    card: '#151D33',
    card2: '#1B2440',
    border: '#22304F',
    text: '#FFFFFF',
    muted: '#9AA3B8',
    gold: '#FFAB01',
    goldText: '#0D1426',
    danger: '#F87171',
    success: '#34D399',
    tabBar: '#0F1728',
  },
  light: {
    bg: '#F4F6FB',
    card: '#FFFFFF',
    card2: '#F0F0F3',
    border: '#E4E4E9',
    text: '#111114',
    muted: '#6B6B76',
    gold: '#E89A00',
    goldText: '#FFFFFF',
    danger: '#DC2626',
    success: '#059669',
    tabBar: '#FFFFFF',
  },
};
export type Colors = typeof palette.dark;

export const font = {
  regular: 'Cairo_400Regular',
  semibold: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  black: 'Cairo_800ExtraBold',
};

type Ctx = { mode: 'dark' | 'light'; c: Colors; toggle: () => void };
const ThemeCtx = createContext<Ctx>({ mode: 'dark', c: palette.dark, toggle: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    SecureStore.getItemAsync('ff_theme').then((v) => v === 'light' && setMode('light')).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(
    () => ({
      mode,
      c: palette[mode],
      toggle: () => {
        const next = mode === 'dark' ? 'light' : 'dark';
        setMode(next);
        SecureStore.setItemAsync('ff_theme', next).catch(() => {});
      },
    }),
    [mode]
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
