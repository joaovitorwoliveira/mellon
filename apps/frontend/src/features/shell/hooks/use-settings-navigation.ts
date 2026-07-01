import { useNavigate } from 'react-router-dom';

import type { SettingsSection } from '@/features/prefs/types/app-prefs.types';

import { settingsPath, WORKSPACE_PATH } from '@/common/utils/settings-path';

export function useSettingsNavigation() {
  const navigate = useNavigate();

  return {
    openSettings: (section: SettingsSection = 'account') => navigate(settingsPath(section)),
    closeSettings: () => navigate(WORKSPACE_PATH),
    setSection: (section: SettingsSection) => navigate(settingsPath(section)),
  };
}
