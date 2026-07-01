import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { forceSaveRegistry } from '@/common/utils/force-save';

import { useOverlays } from '../store/overlays.store';
import { isSettingsPath, settingsPath, WORKSPACE_PATH } from '@/common/utils/settings-path';

export function useGlobalShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();
  const store = useOverlays;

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
        s.closePalette();
        navigate(settingsPath('account'));
      } else if (e.key === 'Escape') {
        if (s.paletteOpen) {
          e.preventDefault();
          s.closePalette();
        } else if (isSettingsPath(location.pathname)) {
          e.preventDefault();
          navigate(WORKSPACE_PATH);
        }
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [store, navigate, location.pathname]);
}
