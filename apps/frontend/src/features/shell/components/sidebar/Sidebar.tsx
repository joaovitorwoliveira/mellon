import { useRef } from 'react';

import { SIDEBAR_FOCUS_ATTR } from '@/common/hooks/use-sidebar-focused';
import { FileTree } from '@/features/explorer/components/FileTree';

import { SearchBox, SidebarFooter, WorkspaceSwitcher } from './components';

function shouldKeepNativeFocus(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.closest('input, textarea, select, [role="combobox"], [role="listbox"]') != null;
}

export function Sidebar() {
  const sidebarRef = useRef<HTMLElement>(null);

  return (
    <aside
      ref={sidebarRef}
      {...{ [SIDEBAR_FOCUS_ATTR]: '' }}
      tabIndex={-1}
      onMouseDown={(e) => {
        if (shouldKeepNativeFocus(e.target)) return;
        sidebarRef.current?.focus({ preventScroll: true });
      }}
      className="flex w-[264px] flex-none flex-col border-r border-border-subtle bg-bg-surface outline-none"
    >
      <WorkspaceSwitcher />
      <SearchBox />
      <FileTree />
      <SidebarFooter />
    </aside>
  );
}
