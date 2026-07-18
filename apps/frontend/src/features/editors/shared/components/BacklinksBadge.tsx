import { useCallback, useEffect, useRef, useState } from 'react';

import type { FileBacklinkDto } from '@mellon/shared';

import { CloseIcon, RouteIcon } from '@/common/components/icons';
import { IconButton, Tooltip } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import { useFileBacklinks } from '@/features/explorer/hooks/use-file-backlinks';
import { useTree } from '@/features/explorer/hooks/use-tree';
import type { FileKind } from '@/features/explorer/types/tree.types';
import { fileTypeToKind } from '@/features/explorer/utils/build-tree';
import { indexById } from '@/features/explorer/utils/tree';

import { useNavigateToFile } from '../../markdown/hooks/use-navigate-to-file';

type BacklinksBadgeProps = {
  fileId: string;
};

type BacklinkEntry = {
  id: string;
  name: string;
  kind: FileKind;
  typeLabel: string;
  folderLabel: string;
};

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

function mapBacklinkEntries(
  backlinks: FileBacklinkDto[],
  treeIndex: Record<string, { name: string } | undefined>,
  rootLabel: string,
  typeLabel: (kind: FileKind) => string,
): BacklinkEntry[] {
  return backlinks.map((backlink) => {
    const kind = fileTypeToKind(backlink.type);
    return {
      id: backlink.id,
      name: backlink.name,
      kind,
      typeLabel: typeLabel(kind),
      folderLabel:
        (backlink.folderId ? treeIndex[backlink.folderId]?.name : undefined) ?? rootLabel,
    };
  });
}

export function BacklinksBadge({ fileId }: BacklinksBadgeProps) {
  const { t } = useTranslation();
  const { data: tree = [] } = useTree();
  const { data: backlinks, isLoading } = useFileBacklinks(fileId);
  const navigateToFile = useNavigateToFile();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<number, HTMLDivElement>());
  const prevIndexRef = useRef(0);

  const rootLabel = t('explorer.tree.rootLabel');
  const treeIndex = indexById(tree);
  const typeLabel = useCallback(
    (kind: FileKind) => {
      switch (kind) {
        case 'md':
          return t('explorer.fileKind.markdown');
        case 'note':
          return t('explorer.fileKind.note');
        case 'canvas':
          return t('explorer.fileKind.canvas');
      }
    },
    [t],
  );
  const entries = mapBacklinkEntries(backlinks ?? [], treeIndex, rootLabel, typeLabel);
  const count = backlinks?.length ?? 0;
  const displayCount = isLoading ? '–' : String(count);
  const tooltip = isLoading
    ? t('editors.backlinks.loading')
    : t('editors.backlinks.tooltip', { count });

  useClickOutside([containerRef, panelRef], () => setOpen(false), open);
  useFocusTrap(panelRef, open);

  useShortcut(
    'escape',
    () => {
      setOpen(false);
    },
    { enabled: open },
  );

  const navRef = useRef({ entries, activeIndex });
  navRef.current = { entries, activeIndex };

  const moveSelection = useCallback((e: KeyboardEvent) => {
    const { entries, activeIndex } = navRef.current;
    if (entries.length === 0) return;
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    setActiveIndex(Math.min(entries.length - 1, Math.max(0, activeIndex + delta)));
  }, []);

  const runSelection = useCallback(() => {
    const { entries, activeIndex } = navRef.current;
    const entry = entries[activeIndex];
    if (!entry) return;
    navigateToFile(entry.id);
    setOpen(false);
  }, [navigateToFile]);

  useShortcut('arrowdown', moveSelection, { enabled: open });
  useShortcut('arrowup', moveSelection, { enabled: open });
  useShortcut('enter', runSelection, { enabled: open });

  useEffect(() => {
    if (!open) {
      prevIndexRef.current = 0;
      setActiveIndex(0);
      return;
    }
    const container = listRef.current;
    const item = itemRefs.current.get(activeIndex);
    if (!container || !item) return;

    const direction = activeIndex >= prevIndexRef.current ? 'down' : 'up';
    scrollItemIntoView(container, item, direction);
    prevIndexRef.current = activeIndex;
  }, [open, activeIndex]);

  const openPopover = () => {
    setActiveIndex(0);
    setOpen((current) => !current);
  };

  const selectEntry = (entry: BacklinkEntry) => {
    navigateToFile(entry.id);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex-none">
      <Tooltip label={tooltip}>
        <button
          type="button"
          onClick={openPopover}
          aria-label={tooltip}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`flex h-[28px] min-w-[52px] items-center justify-center gap-[5px] rounded-lg border px-[9px] transition-colors ${
            open
              ? 'border-border-default bg-bg-elevated text-text-primary'
              : 'border-transparent text-text-muted hover:bg-bg-elevated hover:text-text-primary'
          } ${isLoading ? 'opacity-70' : ''}`}
        >
          <RouteIcon size={14} className="flex-none" />
          <span className="min-w-[1ch] text-center text-[11.5px] font-medium tabular-nums">
            {displayCount}
          </span>
        </button>
      </Tooltip>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('editors.backlinks.title')}
          className="absolute right-0 top-[calc(100%+4px)] z-50 w-[min(320px,calc(100vw-48px))] overflow-hidden rounded-[10px] border border-border-default bg-bg-overlay shadow-[var(--shadow-md)]"
        >
          <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
            <span className="text-[12px] font-medium text-text-primary">
              {t('editors.backlinks.title')}
            </span>
            <IconButton
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('common.actions.close')}
              tooltip={t('common.actions.close')}
              className="h-[22px] w-[22px]"
            >
              <CloseIcon size={13} />
            </IconButton>
          </div>

          <div
            ref={listRef}
            role="listbox"
            aria-activedescendant={
              entries[activeIndex] ? `backlink-option-${activeIndex}` : undefined
            }
            className="max-h-[280px] overflow-y-auto p-[6px]"
          >
            {entries.length === 0 ? (
              <p className="px-3 py-4 text-center text-[12px] text-text-muted">
                {t('editors.backlinks.empty')}
              </p>
            ) : (
              entries.map((entry, index) => {
                const active = index === activeIndex;
                return (
                  <button
                    key={entry.id}
                    id={`backlink-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    ref={(element) => {
                      if (element) itemRefs.current.set(index, element);
                      else itemRefs.current.delete(index);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectEntry(entry)}
                    className={`flex w-full cursor-pointer items-center gap-[11px] rounded-lg px-[11px] py-[7px] text-left transition-colors ${
                      active ? 'bg-bg-elevated' : ''
                    }`}
                  >
                    <span className="flex h-4 w-4 flex-none items-center justify-center text-text-muted">
                      <FileTypeIcon type={entry.kind} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] text-text-primary">{entry.name}</div>
                      <div className="truncate text-[11px] text-text-muted">
                        {t('editors.backlinks.entryMeta', {
                          type: entry.typeLabel,
                          folder: entry.folderLabel,
                        })}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
