import { create } from 'zustand';

import type { FilePresenceEntry } from '@mellon/shared';

export const EMPTY_VIEWERS: FilePresenceEntry[] = [];

type PresenceState = {
  byFileId: Map<string, FilePresenceEntry[]>;
  setViewers: (fileId: string, viewers: FilePresenceEntry[]) => void;
  clear: () => void;
};

export const usePresenceStore = create<PresenceState>((set) => ({
  byFileId: new Map(),
  setViewers: (fileId, viewers) =>
    set((state) => {
      const next = new Map(state.byFileId);
      if (viewers.length === 0) next.delete(fileId);
      else next.set(fileId, viewers);
      return { byFileId: next };
    }),
  clear: () => set({ byFileId: new Map() }),
}));

export function getFileViewers(fileId: string): FilePresenceEntry[] {
  return usePresenceStore.getState().byFileId.get(fileId) ?? EMPTY_VIEWERS;
}
