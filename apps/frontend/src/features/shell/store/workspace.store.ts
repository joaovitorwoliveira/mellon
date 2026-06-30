import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { AccentKey, MarkdownViewMode, SettingsSection, Theme } from '../types/workspace.types';

const MIN_EDITOR_SIZE = 12;
const MAX_EDITOR_SIZE = 20;

type WorkspaceState = {
  theme: Theme;
  accent: AccentKey;
  expanded: Record<string, boolean>;
  selected: string | null;
  paletteOpen: boolean;
  paletteQuery: string;
  paletteIndex: number;
  settingsOpen: boolean;
  settingsSection: SettingsSection;
  editorMono: boolean;
  editorSize: number;
  mdViewMode: MarkdownViewMode;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: AccentKey) => void;
  toggleExpanded: (id: string) => void;
  expandFolders: (ids: string[]) => void;
  select: (id: string) => void;
  goHome: () => void;
  pendingRename: { id: string; name: string } | null;
  setPendingRename: (value: { id: string; name: string } | null) => void;

  openPalette: () => void;
  closePalette: () => void;
  setPaletteQuery: (query: string) => void;
  setPaletteIndex: (index: number) => void;
  togglePalette: () => void;

  openSettings: () => void;
  closeSettings: () => void;
  setSettingsSection: (section: SettingsSection) => void;

  toggleMono: () => void;
  setEditorMono: (editorMono: boolean) => void;
  setEditorSize: (size: number) => void;
  setMdViewMode: (mode: MarkdownViewMode) => void;
};

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      theme: 'dark',
      accent: 'indigo',

      expanded: {},
      selected: null,
      pendingRename: null,

      paletteOpen: false,
      paletteQuery: '',
      paletteIndex: 0,

      settingsOpen: false,
      settingsSection: 'account',

      editorMono: true,
      editorSize: 15,
      mdViewMode: 'source' as MarkdownViewMode,

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
      setAccent: (accent) => set({ accent }),
      toggleExpanded: (id) =>
        set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
      expandFolders: (ids) =>
        set((s) => {
          const expanded = { ...s.expanded };
          for (const id of ids) expanded[id] = true;
          return { expanded };
        }),
      select: (id) => set({ selected: id }),
      goHome: () => set({ selected: null }),
      setPendingRename: (pendingRename) => set({ pendingRename }),

      openPalette: () => set({ paletteOpen: true, paletteQuery: '', paletteIndex: 0 }),
      closePalette: () => set({ paletteOpen: false }),
      setPaletteQuery: (paletteQuery) => set({ paletteQuery, paletteIndex: 0 }),
      setPaletteIndex: (paletteIndex) => set({ paletteIndex }),
      togglePalette: () =>
        set((s) => ({ paletteOpen: !s.paletteOpen, paletteQuery: '', paletteIndex: 0 })),

      openSettings: () =>
        set({ settingsOpen: true, paletteOpen: false, settingsSection: 'account' }),
      closeSettings: () => set({ settingsOpen: false }),
      setSettingsSection: (settingsSection) => set({ settingsSection }),

      toggleMono: () => set((s) => ({ editorMono: !s.editorMono })),
      setEditorMono: (editorMono) => set({ editorMono }),
      setEditorSize: (size) =>
        set({ editorSize: Math.min(MAX_EDITOR_SIZE, Math.max(MIN_EDITOR_SIZE, size)) }),
      setMdViewMode: (mdViewMode) => set({ mdViewMode }),
    }),
    {
      name: 'mellon-workspace',
      partialize: (s) => ({
        theme: s.theme,
        accent: s.accent,
        expanded: s.expanded,
        selected: s.selected,
        editorMono: s.editorMono,
        editorSize: s.editorSize,
        mdViewMode: s.mdViewMode,
      }),
    },
  ),
);

export { MIN_EDITOR_SIZE, MAX_EDITOR_SIZE };
