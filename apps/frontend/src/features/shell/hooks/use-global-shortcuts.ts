import { useEffect, useRef } from 'react';

import { useCreateTreeNode } from '@/features/tree/hooks/use-tree';

import { useWorkspace } from '../store/workspace.store';

export function useGlobalShortcuts() {
  const store = useWorkspace;
  const createTreeNode = useCreateTreeNode();
  const createRef = useRef(createTreeNode);
  createRef.current = createTreeNode;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = store.getState();
      const meta = e.metaKey || e.ctrlKey;

      if (meta && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        s.togglePalette();
      } else if (meta && e.key === ',') {
        e.preventDefault();
        s.openSettings();
      } else if (meta && (e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        s.toggleTheme();
      } else if (meta && e.shiftKey && (e.key === 'N' || e.key === 'n')) {
        e.preventDefault();
        void createRef.current('folder');
      } else if (meta && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        void createRef.current('md');
      } else if (e.key === 'Escape') {
        if (s.paletteOpen) {
          e.preventDefault();
          s.closePalette();
        } else if (s.settingsOpen) {
          e.preventDefault();
          s.closeSettings();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);
}
