import { Navigate, useLocation } from 'react-router-dom';

import { EditorsPane } from '@/features/editors/EditorsPane';

import { CommandPalette } from './components/command-palette/CommandPalette';
import { Settings } from './components/settings/Settings';
import { Sidebar } from './components/sidebar/Sidebar';
import { useGlobalShortcuts } from './hooks/use-global-shortcuts';
import { useThemeAttributes } from './hooks/use-theme-attributes';
import { isSettingsPath, WORKSPACE_PATH } from '@/common/utils/settings-path';

export function AppShell() {
  useThemeAttributes();
  useGlobalShortcuts();

  const location = useLocation();
  const showSettings = isSettingsPath(location.pathname);

  if (location.pathname !== WORKSPACE_PATH && !showSettings) {
    return <Navigate to={WORKSPACE_PATH} replace />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-base font-sans text-[13px] text-text-primary">
      <Sidebar />
      {!showSettings && <EditorsPane />}
      <CommandPalette />
      {showSettings && <Settings />}
    </div>
  );
}
