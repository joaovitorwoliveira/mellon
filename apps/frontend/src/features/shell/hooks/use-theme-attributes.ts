import { useEffect } from 'react';

import { useWorkspace } from '../store/workspace.store';

export function useThemeAttributes() {
  const theme = useWorkspace((s) => s.theme);
  const accent = useWorkspace((s) => s.accent);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
  }, [theme, accent]);
}
