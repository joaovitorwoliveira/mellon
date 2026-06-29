import { CommandPalette } from './components/CommandPalette';
import { MainPane } from './components/MainPane';
import { Settings } from './components/Settings';
import { Sidebar } from './components/Sidebar';
import { useGlobalShortcuts } from './hooks/use-global-shortcuts';
import { useThemeAttributes } from './hooks/use-theme-attributes';

export function Workspace() {
  useThemeAttributes();
  useGlobalShortcuts();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-base font-sans text-[13px] text-text-primary">
      <Sidebar />
      <MainPane />
      <CommandPalette />
      <Settings />
    </div>
  );
}
