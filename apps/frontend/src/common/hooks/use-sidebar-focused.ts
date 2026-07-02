import { useEffect, useState } from 'react';

export const SIDEBAR_FOCUS_ATTR = 'data-mellon-sidebar';

export function useSidebarFocused(): boolean {
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const sync = () => {
      setFocused(document.activeElement?.closest(`[${SIDEBAR_FOCUS_ATTR}]`) != null);
    };
    sync();
    document.addEventListener('focusin', sync);
    return () => document.removeEventListener('focusin', sync);
  }, []);

  return focused;
}
