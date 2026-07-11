import { useRef } from 'react';

import { SIDEBAR_FOCUS_ATTR } from '@/common/hooks/use-sidebar-focused';
import { FileTree } from '@/features/explorer/components/FileTree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useSidebarResize } from '@/features/shell/hooks/use-sidebar-resize';
import { useOverlays } from '@/features/shell/store/overlays.store';

import {
  SearchBox,
  SidebarFooter,
  SidebarRail,
  SidebarResizeHandle,
  WorkspaceSwitcher,
} from './components';

function shouldKeepNativeFocus(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.closest('input, textarea, select, [role="combobox"], [role="listbox"]') != null;
}

function shouldFocusSidebar(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (shouldKeepNativeFocus(target)) return false;
  return (
    el.closest(
      'button, a, [role="separator"], [role="menu"], [role="menuitem"], [data-no-sidebar-focus]',
    ) == null
  );
}

export function Sidebar() {
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarCollapsed = useAppPrefs((s) => s.sidebarCollapsed);
  const { effectiveWidth } = useSidebarResize();
  const paletteOpen = useOverlays((s) => s.paletteOpen);

  return (
    <aside
      ref={sidebarRef}
      {...{ [SIDEBAR_FOCUS_ATTR]: '' }}
      tabIndex={-1}
      onMouseDown={(e) => {
        if (!shouldFocusSidebar(e.target)) return;
        sidebarRef.current?.focus({ preventScroll: true });
      }}
      className="relative z-10 flex flex-none flex-col border-r border-border-subtle bg-bg-surface outline-none"
      style={{ width: `${effectiveWidth}px` }}
    >
      <SidebarResizeHandle />

      {sidebarCollapsed ? (
        <SidebarRail />
      ) : (
        <>
          <WorkspaceSwitcher />
          <SearchBox />
          <FileTree paletteOpen={paletteOpen} />
          <SidebarFooter />
        </>
      )}
    </aside>
  );
}
