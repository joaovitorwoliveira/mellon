import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import { useRef, useState, type RefObject } from 'react';

import { LayoutGridIcon } from '@/common/components/icons';
import { Tooltip } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';

import { LIBRARY_MANIFEST } from '../data/library-manifest';
import { insertAtViewportCenter } from '../utils/insert-at-viewport-center';
import { LibraryItemPreview } from './LibraryItemPreview';

type LibraryPanelProps = {
  apiRef: RefObject<ExcalidrawImperativeAPI | null>;
  queueCommit: () => void;
  disabled: boolean;
};

export function LibraryPanel({ apiRef, queueCommit, disabled }: LibraryPanelProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useClickOutside([panelRef], () => setOpen(false), open);
  useShortcut('escape', () => setOpen(false), { enabled: open });

  if (disabled) return null;

  const insert = (elements: (typeof LIBRARY_MANIFEST)[number]['elements']) => {
    const api = apiRef.current;
    if (!api) return;
    insertAtViewportCenter(api, elements);
    queueCommit();
    setOpen(false);
  };

  return (
    <div ref={panelRef} className="relative">
      <Tooltip label={t('editors.canvas.insertComponent')} side="left">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-[7px] border border-accent bg-bg-overlay text-accent shadow-[var(--shadow-md)] transition-colors hover:bg-accent-subtle"
          aria-label={t('editors.canvas.insertComponent')}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <LayoutGridIcon size={20} />
        </button>
      </Tooltip>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-50 grid max-h-[420px] w-[264px] grid-cols-3 gap-1 overflow-y-auto rounded-[9px] border border-border-default bg-bg-overlay p-2 shadow-[var(--shadow-md)]"
        >
          {LIBRARY_MANIFEST.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="flex flex-col items-center gap-1 rounded-[7px] p-2 text-center transition-colors hover:bg-bg-elevated"
              onClick={() => insert(item.elements)}
            >
              <LibraryItemPreview id={item.id} elements={item.elements} />
              <span className="text-[11px] text-text-secondary">{item.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
