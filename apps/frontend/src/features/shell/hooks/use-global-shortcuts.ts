import { useLocation, useNavigate } from 'react-router-dom';

import { useShortcut } from '@/common/hooks/use-shortcut';
import { forceSaveRegistry } from '@/common/utils/force-save';
import { isSettingsPath, settingsPath, WORKSPACE_PATH } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { useOverlays } from '../store/overlays.store';

export function useGlobalShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();
  const canUseAssistant = useWorkspaceCanEdit();

  useShortcut(SHORTCUTS.saveFile.binding, () => forceSaveRegistry.trigger(), {
    capture: true,
  });

  useShortcut(SHORTCUTS.commandPalette.binding, () => useOverlays.getState().togglePalette(), {
    capture: true,
  });

  useShortcut(
    SHORTCUTS.openSettings.binding,
    () => {
      useOverlays.getState().closePalette();
      navigate(settingsPath('account'));
    },
    { capture: true },
  );

  useShortcut(SHORTCUTS.toggleSidebar.binding, () => useAppPrefs.getState().toggleSidebar(), {
    capture: true,
    ignoreInputs: true,
  });

  useShortcut(
    SHORTCUTS.toggleAssistant.binding,
    () => useAppPrefs.getState().toggleAssistantPanel(),
    { capture: true, ignoreInputs: true, enabled: canUseAssistant },
  );

  useShortcut(
    SHORTCUTS.closeOverlay.binding,
    () => {
      const s = useOverlays.getState();
      if (s.paletteOpen) {
        s.closePalette();
      } else if (isSettingsPath(location.pathname)) {
        navigate(WORKSPACE_PATH);
      }
    },
    { capture: true },
  );
}
