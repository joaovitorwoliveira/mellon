import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type NavigationState = {
  expanded: Record<string, boolean>;
  selected: string | null;
  pendingRename: { id: string; name: string } | null;
  pendingStarterReveal: boolean;
  toggleExpanded: (id: string) => void;
  expandFolders: (ids: string[]) => void;
  select: (id: string) => void;
  goHome: () => void;
  setPendingRename: (value: { id: string; name: string } | null) => void;
  setPendingStarterReveal: (value: boolean) => void;
};

export const useNavigation = create<NavigationState>()(
  persist(
    (set) => ({
      expanded: {},
      selected: null,
      pendingRename: null,
      pendingStarterReveal: false,

      toggleExpanded: (id) => set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
      expandFolders: (ids) =>
        set((s) => {
          const expanded = { ...s.expanded };
          for (const id of ids) expanded[id] = true;
          return { expanded };
        }),
      select: (id) => set({ selected: id }),
      goHome: () => set({ selected: null }),
      setPendingRename: (pendingRename) => set({ pendingRename }),
      setPendingStarterReveal: (pendingStarterReveal) => set({ pendingStarterReveal }),
    }),
    {
      name: 'mellon-navigation',
      partialize: (s) => ({
        expanded: s.expanded,
        selected: s.selected,
      }),
    },
  ),
);
