import { CommandPalette } from './components/command-palette/CommandPalette';
import { Settings } from './components/settings/Settings';
import { Sidebar } from './components/sidebar/Sidebar';
import { useGlobalShortcuts } from './hooks/use-global-shortcuts';
import { useThemeAttributes } from './hooks/use-theme-attributes';
import { FilesPane } from '@/features/files/FilesPane';

export function Workspace() {
  useThemeAttributes();
  useGlobalShortcuts();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-base font-sans text-[13px] text-text-primary">
      <Sidebar />
      <FilesPane />
      <CommandPalette />
      <Settings />
    </div>
  );
}
