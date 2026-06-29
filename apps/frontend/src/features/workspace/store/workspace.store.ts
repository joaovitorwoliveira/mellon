import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { tree as mockTree } from '../data/tree';
import type { AccentKey, FileKind, SettingsSection, Theme, TreeNode } from '../types/workspace.types';

const MIN_EDITOR_SIZE = 12;
const MAX_EDITOR_SIZE = 20;

let createSeq = 0;

function makeNode(kind: FileKind | 'folder'): TreeNode {
  const id = `${kind}-${++createSeq}`;
  switch (kind) {
    case 'md':
      return {
        id,
        name: 'untitled.md',
        type: 'md',
        edited: 'just now',
        words: 0,
        content: {
          type: 'md',
          blocks: [
            { k: 'h1', t: 'Untitled' },
            { k: 'p', t: 'Start writing…' },
          ],
        },
      };
    case 'txt':
      return { id, name: 'untitled.txt', type: 'txt', edited: 'just now', content: '' };
    case 'canvas':
      return { id, name: 'untitled.canvas', type: 'canvas', edited: 'just now' };
    case 'folder':
      return { id, name: 'New folder', type: 'folder', children: [] };
  }
}

type WorkspaceState = {
  // data (mock — replaced by the API later)
  tree: TreeNode[];

  // chrome / theming
  theme: Theme;
  accent: AccentKey;

  // tree
  expanded: Record<string, boolean>;
  selected: string | null;

  // command palette
  paletteOpen: boolean;
  paletteQuery: string;
  paletteIndex: number;

  // settings overlay
  settingsOpen: boolean;
  settingsSection: SettingsSection;

  // editor prefs
  editorMono: boolean;
  editorSize: number;

  // actions
  toggleTheme: () => void;
  setAccent: (accent: AccentKey) => void;
  toggleExpanded: (id: string) => void;
  select: (id: string) => void;
  goHome: () => void;
  createNode: (kind: FileKind | 'folder') => void;

  openPalette: () => void;
  closePalette: () => void;
  setPaletteQuery: (query: string) => void;
  setPaletteIndex: (index: number) => void;
  togglePalette: () => void;

  openSettings: () => void;
  closeSettings: () => void;
  setSettingsSection: (section: SettingsSection) => void;

  toggleMono: () => void;
  setEditorSize: (size: number) => void;
};

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      tree: mockTree,

      theme: 'dark',
      accent: 'indigo',

      expanded: {
        projects: true,
        mellon: true,
        research: false,
        journal: true,
        sidequests: false,
      },
      selected: 'notes',

      paletteOpen: false,
      paletteQuery: '',
      paletteIndex: 0,

      settingsOpen: false,
      settingsSection: 'appearance',

      editorMono: true,
      editorSize: 15,

      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setAccent: (accent) => set({ accent }),
      toggleExpanded: (id) =>
        set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
      select: (id) => set({ selected: id }),
      goHome: () => set({ selected: null }),
      createNode: (kind) =>
        set((s) => {
          const node = makeNode(kind);
          const tree = [...s.tree, node];
          if (node.type === 'folder') {
            return {
              tree,
              expanded: { ...s.expanded, [node.id]: true },
              paletteOpen: false,
            };
          }
          return { tree, selected: node.id, paletteOpen: false };
        }),

      openPalette: () => set({ paletteOpen: true, paletteQuery: '', paletteIndex: 0 }),
      closePalette: () => set({ paletteOpen: false }),
      setPaletteQuery: (paletteQuery) => set({ paletteQuery, paletteIndex: 0 }),
      setPaletteIndex: (paletteIndex) => set({ paletteIndex }),
      togglePalette: () =>
        set((s) => ({ paletteOpen: !s.paletteOpen, paletteQuery: '', paletteIndex: 0 })),

      openSettings: () => set({ settingsOpen: true, paletteOpen: false }),
      closeSettings: () => set({ settingsOpen: false }),
      setSettingsSection: (settingsSection) => set({ settingsSection }),

      toggleMono: () => set((s) => ({ editorMono: !s.editorMono })),
      setEditorSize: (size) =>
        set({ editorSize: Math.min(MAX_EDITOR_SIZE, Math.max(MIN_EDITOR_SIZE, size)) }),
    }),
    {
      name: 'mellon-workspace',
      // Persist preferences and navigation, not the mock tree or transient overlays.
      partialize: (s) => ({
        theme: s.theme,
        accent: s.accent,
        expanded: s.expanded,
        selected: s.selected,
        editorMono: s.editorMono,
        editorSize: s.editorSize,
      }),
    },
  ),
);

export { MIN_EDITOR_SIZE, MAX_EDITOR_SIZE };
