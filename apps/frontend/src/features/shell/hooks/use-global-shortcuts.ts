import { useEffect } from 'react';

import { forceSaveRegistry } from '@/common/lib/force-save';

import { useWorkspace } from '../store/workspace.store';

export function useGlobalShortcuts() {
  const store = useWorkspace;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = store.getState();
      const meta = e.metaKey || e.ctrlKey;

      if (meta && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        forceSaveRegistry.trigger();
        return;
      }

      if (meta && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        s.togglePalette();
      } else if (meta && e.key === ',') {
        e.preventDefault();
        s.openSettings();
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
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [store]);
}
