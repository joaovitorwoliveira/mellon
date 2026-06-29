import { useEffect } from 'react';

import { useWorkspace } from './store';

/** Reflect theme/accent onto <html> so overlays (palette, settings) inherit the tokens. */
export function useThemeAttributes() {
  const theme = useWorkspace((s) => s.theme);
  const accent = useWorkspace((s) => s.accent);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
  }, [theme, accent]);
}

/** App-wide keyboard shortcuts. Palette arrow/enter nav lives in CommandPalette. */
export function useGlobalShortcuts() {
  const store = useWorkspace;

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
        s.createNode('folder');
      } else if (meta && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        s.createNode('md');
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
