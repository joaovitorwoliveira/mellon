import { FileTree } from '@/features/explorer/components/FileTree';

import { SearchBox, SidebarFooter, WorkspaceSwitcher } from './components';

export function Sidebar() {
  return (
    <aside className="flex w-[264px] flex-none flex-col border-r border-border-subtle bg-bg-surface">
      <WorkspaceSwitcher />
      <SearchBox />
      <FileTree />
      <SidebarFooter />
    </aside>
  );
}
