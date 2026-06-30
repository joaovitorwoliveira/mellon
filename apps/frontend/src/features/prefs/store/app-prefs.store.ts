import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AccentKey, MarkdownViewMode, Theme } from '../types/app-prefs.types';

const MIN_EDITOR_SIZE = 12;
const MAX_EDITOR_SIZE = 20;

type AppPrefsState = {
  theme: Theme;
  accent: AccentKey;
  editorMono: boolean;
  editorSize: number;
  mdViewMode: MarkdownViewMode;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: AccentKey) => void;
  toggleMono: () => void;
  setEditorMono: (editorMono: boolean) => void;
  setEditorSize: (size: number) => void;
  setMdViewMode: (mode: MarkdownViewMode) => void;
};

export const useAppPrefs = create<AppPrefsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      accent: 'indigo',
      editorMono: true,
      editorSize: 15,
      mdViewMode: 'source' as MarkdownViewMode,

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      toggleMono: () => set((s) => ({ editorMono: !s.editorMono })),
      setEditorMono: (editorMono) => set({ editorMono }),
      setEditorSize: (size) =>
        set({ editorSize: Math.min(MAX_EDITOR_SIZE, Math.max(MIN_EDITOR_SIZE, size)) }),
      setMdViewMode: (mdViewMode) => set({ mdViewMode }),
    }),
    {
      name: 'mellon-prefs',
      partialize: (s) => ({
        theme: s.theme,
        accent: s.accent,
        editorMono: s.editorMono,
        editorSize: s.editorSize,
        mdViewMode: s.mdViewMode,
      }),
    },
  ),
);

export { MIN_EDITOR_SIZE, MAX_EDITOR_SIZE };
