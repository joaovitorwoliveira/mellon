import { useCallback, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import { PlusIcon, SearchIcon, SettingsIcon, SunIcon } from '@/common/components/icons';
import { Kbd } from '@/common/components/ui';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { isSettingsPath } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import { useCreateTreeNode, useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileKind, NodeKind } from '@/features/explorer/types/tree.types';
import { allFiles } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { useOverlays } from '@/features/shell/store/overlays.store';

type PaletteIcon = 'plus' | 'settings' | 'theme' | NodeKind;
type PaletteItem = { label: string; hint?: string; icon: PaletteIcon; run: () => void };
type PaletteGroup = { name: string; items: PaletteItem[] };

function ItemIcon({ icon }: { icon: PaletteIcon }) {
  if (icon === 'plus') return <PlusIcon size={15} />;
  if (icon === 'settings') return <SettingsIcon size={15} />;
  if (icon === 'theme') return <SunIcon size={15} />;
  return <FileTypeIcon type={icon} />;
}

function scrollItemIntoView(
  container: HTMLDivElement,
  item: HTMLDivElement,
  direction: 'up' | 'down',
) {
  const containerRect = container.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();

  if (direction === 'down' && itemRect.bottom > containerRect.bottom) {
    container.scrollTop += itemRect.bottom - containerRect.bottom;
  } else if (direction === 'up' && itemRect.top < containerRect.top) {
    container.scrollTop -= containerRect.top - itemRect.top;
  }
}

export function CommandPalette() {
  const location = useLocation();
  const open = useOverlays((s) => s.paletteOpen);
  const query = useOverlays((s) => s.paletteQuery);
  const index = useOverlays((s) => s.paletteIndex);
  const { data: tree = [] } = useTree();
  const theme = useAppPrefs((s) => s.theme);
  const setQuery = useOverlays((s) => s.setPaletteQuery);
  const setIndex = useOverlays((s) => s.setPaletteIndex);
  const close = useOverlays((s) => s.closePalette);
  const select = useNavigation((s) => s.select);
  const createTreeNode = useCreateTreeNode();
  const { openSettings, closeSettings } = useSettingsNavigation();
  const toggleTheme = useAppPrefs((s) => s.toggleTheme);

  const finishWorkspaceAction = useCallback(
    (fileId?: string) => {
      if (fileId) select(fileId);
      if (isSettingsPath(location.pathname)) closeSettings();
      close();
    },
    [select, close, closeSettings, location.pathname],
  );

  const create: PaletteItem[] = (
    [
      ['New markdown', 'md'],
      ['New note', 'note'],
      ['New text', 'txt'],
      ['New canvas', 'canvas'],
      ['New folder', 'folder'],
    ] as [string, FileKind | 'folder'][]
  ).map(([label, kind]) => ({
    label,
    icon: 'plus' as const,
    run: () => {
      void createTreeNode(kind).then(() => finishWorkspaceAction());
    },
  }));

  const files: PaletteItem[] = allFiles(tree).map(({ node, parent }) => ({
    label: node.name,
    hint: parent,
    icon: node.type,
    run: () => finishWorkspaceAction(node.id),
  }));

  const actions: PaletteItem[] = [
    {
      label: 'Open settings',
      icon: 'settings',
      run: () => {
        close();
        openSettings();
      },
    },
    {
      label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
      icon: 'theme',
      run: toggleTheme,
    },
  ];

  const q = query.trim().toLowerCase();
  let groups: PaletteGroup[];
  if (q) {
    const match = (s: string) => s.toLowerCase().includes(q);
    groups = [
      { name: 'Go to', items: files.filter((i) => match(i.label)) },
      { name: 'Create', items: create.filter((i) => match(i.label)) },
      { name: 'Actions', items: actions.filter((i) => match(i.label)) },
    ].filter((g) => g.items.length > 0);
  } else {
    const recent: PaletteItem[] = allFiles(tree)
      .slice(0, 5)
      .map(({ node }) => ({
        label: node.name,
        hint: node.edited,
        icon: node.type,
        run: () => finishWorkspaceAction(node.id),
      }));
    groups = [
      { name: 'Recent', items: recent },
      { name: 'Create', items: create },
      { name: 'Actions', items: actions },
    ];
  }

  const flat = groups.flatMap((g) => g.items);
  const activeIndex = Math.min(index, Math.max(0, flat.length - 1));

  const navRef = useRef({ flat, activeIndex });
  navRef.current = { flat, activeIndex };

  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLDivElement>());
  const prevIndexRef = useRef(0);

  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) {
      prevIndexRef.current = 0;
      return;
    }
    const container = listRef.current;
    const item = itemRefs.current.get(activeIndex);
    if (!container || !item) return;

    const direction = activeIndex >= prevIndexRef.current ? 'down' : 'up';
    scrollItemIntoView(container, item, direction);
    prevIndexRef.current = activeIndex;
  }, [open, activeIndex]);

  const moveSelection = useCallback(
    (e: KeyboardEvent) => {
      const { flat, activeIndex } = navRef.current;
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setIndex(Math.min(flat.length - 1, Math.max(0, activeIndex + delta)));
    },
    [setIndex],
  );

  const runSelection = useCallback(() => {
    const { flat, activeIndex } = navRef.current;
    flat[activeIndex]?.run();
  }, []);

  useShortcut(SHORTCUTS.paletteNavigate.binding, moveSelection, { enabled: open });
  useShortcut(SHORTCUTS.paletteRun.binding, runSelection, { enabled: open });

  if (!open) return null;

  let counter = 0;
  return (
    <div
      onClick={close}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-[664px] max-w-[92vw] overflow-hidden rounded-[13px] border border-border-default bg-bg-overlay shadow-[var(--shadow-md)]"
      >
        <div className="flex items-center gap-[11px] border-b border-border-subtle px-4 py-[14px]">
          <SearchIcon size={17} className="flex-none text-text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            placeholder="Search files or type a command…"
            className="min-w-0 flex-1 border-none bg-transparent text-[14.5px] text-text-primary outline-none placeholder:text-text-muted"
          />
        </div>

        <div ref={listRef} className="max-h-[336px] overflow-y-auto p-[6px]">
          {groups.map((group) => (
            <div key={group.name}>
              <div className="px-[10px] pb-[5px] pt-[9px] font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
                {group.name}
              </div>
              {group.items.map((item) => {
                const i = counter++;
                const active = i === activeIndex;
                return (
                  <div
                    key={i}
                    ref={(el) => {
                      if (el) itemRefs.current.set(i, el);
                      else itemRefs.current.delete(i);
                    }}
                    onClick={item.run}
                    onMouseEnter={() => setIndex(i)}
                    className={`flex h-[38px] cursor-pointer items-center gap-[11px] rounded-lg px-[11px] ${
                      active ? 'bg-bg-elevated' : ''
                    }`}
                  >
                    <span className="flex h-4 w-4 flex-none items-center justify-center text-text-muted">
                      <ItemIcon icon={item.icon} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13.5px] text-text-primary">
                      {item.label}
                    </span>
                    {item.hint && (
                      <span className="flex-none text-[11.5px] text-text-muted">{item.hint}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <div className="p-7 text-center text-[13px] text-text-muted">No matches</div>
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-border-subtle px-[14px] py-[9px] text-[11px] text-text-muted">
          <span className="flex items-center gap-[6px]">
            <Kbd>↑↓</Kbd> navigate
          </span>
          <span className="flex items-center gap-[6px]">
            <Kbd>↵</Kbd> select
          </span>
          <span className="flex items-center gap-[6px]">
            <Kbd>esc</Kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
