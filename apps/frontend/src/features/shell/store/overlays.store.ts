import { create } from 'zustand';

type OverlaysState = {
  paletteOpen: boolean;
  paletteQuery: string;
  paletteIndex: number;
  openPalette: () => void;
  closePalette: () => void;
  setPaletteQuery: (query: string) => void;
  setPaletteIndex: (index: number) => void;
  togglePalette: () => void;
};

export const useOverlays = create<OverlaysState>()((set) => ({
  paletteOpen: false,
  paletteQuery: '',
  paletteIndex: 0,

  openPalette: () => set({ paletteOpen: true, paletteQuery: '', paletteIndex: 0 }),
  closePalette: () => set({ paletteOpen: false }),
  setPaletteQuery: (paletteQuery) => set({ paletteQuery, paletteIndex: 0 }),
  setPaletteIndex: (paletteIndex) => set({ paletteIndex }),
  togglePalette: () =>
    set((s) => ({ paletteOpen: !s.paletteOpen, paletteQuery: '', paletteIndex: 0 })),
}));
