import { Navigate, useLocation } from 'react-router-dom';

import { isSettingsPath, WORKSPACE_PATH } from '@/common/utils/settings-path';
import { EditorsPane } from '@/features/editors/EditorsPane';
import { useStarterKitReveal } from '@/features/explorer/hooks/use-starter-kit-reveal';

import { CommandPalette } from './components/command-palette';
import { Settings } from './components/settings';
import { Sidebar } from './components/sidebar';
import { useGlobalShortcuts } from './hooks/use-global-shortcuts';

export function AppShell() {
  useGlobalShortcuts();
  useStarterKitReveal();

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
