import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEFAULT_LOCALE, type Locale } from '@mellon/shared';

import { setLocaleProvider } from '@/common/api/client';

import type { AccentKey, MarkdownViewMode, Theme } from '../types/app-prefs.types';

const MIN_EDITOR_SIZE = 12;
const MAX_EDITOR_SIZE = 20;
const SIDEBAR_DEFAULT_WIDTH = 264;
const SIDEBAR_MAX_WIDTH = 264;
const SIDEBAR_MIN_WIDTH = 200;
const SIDEBAR_COLLAPSE_THRESHOLD = 170;
const SIDEBAR_RAIL_WIDTH = 52;
const PORTUGUESE_LANGUAGE_PREFIX = 'pt';
const PORTUGUESE_BRAZIL_LOCALE: Locale = 'pt-BR';

function resolveDefaultLocale(): Locale {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE;
  return navigator.language.toLowerCase().startsWith(PORTUGUESE_LANGUAGE_PREFIX)
    ? PORTUGUESE_BRAZIL_LOCALE
    : DEFAULT_LOCALE;
}

type AppPrefsState = {
  theme: Theme;
  accent: AccentKey;
  editorMono: boolean;
  editorSize: number;
  mdViewMode: MarkdownViewMode;
  sidebarWidth: number;
  sidebarCollapsed: boolean;
  locale: Locale;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: AccentKey) => void;
  toggleMono: () => void;
  setEditorMono: (editorMono: boolean) => void;
  setEditorSize: (size: number) => void;
  setMdViewMode: (mode: MarkdownViewMode) => void;
  setSidebarWidth: (width: number) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setLocale: (locale: Locale) => void;
};

export const useAppPrefs = create<AppPrefsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      accent: 'indigo',
      editorMono: true,
      editorSize: 15,
      mdViewMode: 'source' as MarkdownViewMode,
      sidebarWidth: SIDEBAR_DEFAULT_WIDTH,
      sidebarCollapsed: false,
      locale: resolveDefaultLocale(),

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      toggleMono: () => set((s) => ({ editorMono: !s.editorMono })),
      setEditorMono: (editorMono) => set({ editorMono }),
      setEditorSize: (size) =>
        set({ editorSize: Math.min(MAX_EDITOR_SIZE, Math.max(MIN_EDITOR_SIZE, size)) }),
      setMdViewMode: (mdViewMode) => set({ mdViewMode }),
      setSidebarWidth: (width) =>
        set({
          sidebarWidth: Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width)),
          sidebarCollapsed: false,
        }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'mellon-prefs',
      partialize: (s) => ({
        theme: s.theme,
        accent: s.accent,
        editorMono: s.editorMono,
        editorSize: s.editorSize,
        mdViewMode: s.mdViewMode,
        sidebarWidth: s.sidebarWidth,
        sidebarCollapsed: s.sidebarCollapsed,
        locale: s.locale,
      }),
    },
  ),
);

setLocaleProvider(() => useAppPrefs.getState().locale);

export {
  MIN_EDITOR_SIZE,
  MAX_EDITOR_SIZE,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_COLLAPSE_THRESHOLD,
  SIDEBAR_RAIL_WIDTH,
};
