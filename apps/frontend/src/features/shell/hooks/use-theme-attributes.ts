import { useLayoutEffect } from 'react';

import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

export function useThemeAttributes() {
  const theme = useAppPrefs((s) => s.theme);
  const accent = useAppPrefs((s) => s.accent);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
  }, [theme, accent]);
}
