import { create } from 'zustand';

import type { SettingsSection } from '@/features/prefs/types/app-prefs.types';

type OverlaysState = {
  paletteOpen: boolean;
  paletteQuery: string;
  paletteIndex: number;
  settingsOpen: boolean;
  settingsSection: SettingsSection;
  openPalette: () => void;
  closePalette: () => void;
  setPaletteQuery: (query: string) => void;
  setPaletteIndex: (index: number) => void;
  togglePalette: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  setSettingsSection: (section: SettingsSection) => void;
};

export const useOverlays = create<OverlaysState>()((set) => ({
  paletteOpen: false,
  paletteQuery: '',
  paletteIndex: 0,
  settingsOpen: false,
  settingsSection: 'account',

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
}));
