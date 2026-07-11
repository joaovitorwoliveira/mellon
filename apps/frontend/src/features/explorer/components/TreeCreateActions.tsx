import { useRef, useState } from 'react';

import { DEV_DOC_TEMPLATES } from '@mellon/shared';

import {
  CanvasIcon,
  FileMdIcon,
  FileTxtIcon,
  NewFileIcon,
  NewFolderIcon,
  NewTemplateIcon,
  NoteIcon,
} from '@/common/components/icons';
import { IconButton, MenuItem } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useTranslation, type TranslationKey } from '@/common/i18n';
import { useCreateFromTemplate, useCreateTreeNode } from '@/features/explorer/hooks/use-tree';
import type { FileKind } from '@/features/explorer/types/tree.types';

type MenuId = 'file' | 'template' | null;

type TreeCreateActionsProps = {
  atFileCap: boolean;
  maxFiles: number;
  onNeedMore: () => void;
  buttonClassName?: string;
  iconSize?: number;
  tooltipSide?: 'top' | 'bottom' | 'left' | 'right';
  menuPlacement?: 'bottom-end' | 'right-start';
  orientation?: 'horizontal' | 'vertical';
};

const FILE_KINDS: {
  kind: FileKind;
  labelKey: TranslationKey;
  Icon: typeof FileMdIcon;
}[] = [
  { kind: 'md', labelKey: 'explorer.fileKind.markdown', Icon: FileMdIcon },
  { kind: 'note', labelKey: 'explorer.fileKind.note', Icon: NoteIcon },
  { kind: 'txt', labelKey: 'explorer.fileKind.text', Icon: FileTxtIcon },
  { kind: 'canvas', labelKey: 'explorer.fileKind.canvas', Icon: CanvasIcon },
];

const menuPlacementClass: Record<NonNullable<TreeCreateActionsProps['menuPlacement']>, string> = {
  'bottom-end': 'right-0 top-[calc(100%+4px)]',
  'right-start': 'left-[calc(100%+4px)] top-0',
};

export function TreeCreateActions({
  atFileCap,
  maxFiles,
  onNeedMore,
  buttonClassName = 'h-[22px] w-[22px]',
  iconSize = 14,
  tooltipSide = 'bottom',
  menuPlacement = 'bottom-end',
  orientation = 'horizontal',
}: TreeCreateActionsProps) {
  const { t } = useTranslation();
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const fileMenuRef = useRef<HTMLDivElement>(null);
  const templateMenuRef = useRef<HTMLDivElement>(null);
  const createTreeNode = useCreateTreeNode();
  const createFromTemplate = useCreateFromTemplate();

  useClickOutside([fileMenuRef], () => setOpenMenu(null), openMenu === 'file');
  useClickOutside([templateMenuRef], () => setOpenMenu(null), openMenu === 'template');

  const fileCapTooltip = t('explorer.tree.fileLimitReached', { count: maxFiles });

  const createFile = (kind: FileKind) => {
    setOpenMenu(null);
    if (atFileCap) {
      onNeedMore();
      return;
    }
    void createTreeNode(kind);
  };

  const createTemplate = (templateId: (typeof DEV_DOC_TEMPLATES)[number]['id']) => {
    setOpenMenu(null);
    if (atFileCap) {
      onNeedMore();
      return;
    }
    void createFromTemplate(templateId);
  };

  const createFolder = () => {
    setOpenMenu(null);
    void createTreeNode('folder');
  };

  const toggleMenu = (id: Exclude<MenuId, null>) => {
    setOpenMenu((current) => (current === id ? null : id));
  };

  return (
    <div
      className={
        orientation === 'vertical'
          ? 'flex flex-col items-center gap-0.5'
          : 'flex items-center gap-0.5'
      }
    >
      <IconButton
        onClick={createFolder}
        className={buttonClassName}
        aria-label={t('explorer.tree.newFolder')}
        tooltip={t('explorer.tree.newFolder')}
        tooltipSide={tooltipSide}
      >
        <NewFolderIcon size={iconSize} />
      </IconButton>

      <div ref={fileMenuRef} className="relative">
        <IconButton
          onClick={() => toggleMenu('file')}
          className={buttonClassName}
          aria-label={t('explorer.tree.newFile')}
          aria-expanded={openMenu === 'file'}
          aria-haspopup="menu"
          tooltip={atFileCap ? fileCapTooltip : t('explorer.tree.newFile')}
          tooltipSide={tooltipSide}
        >
          <NewFileIcon size={iconSize} />
        </IconButton>
        {openMenu === 'file' && (
          <div
            role="menu"
            className={`absolute z-50 min-w-[148px] overflow-hidden rounded-[9px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)] ${menuPlacementClass[menuPlacement]}`}
          >
            {FILE_KINDS.map(({ kind, labelKey, Icon }) => (
              <MenuItem
                key={kind}
                role="menuitem"
                onClick={() => createFile(kind)}
                disabled={atFileCap}
                className="gap-2"
              >
                <Icon size={14} className="text-text-muted" />
                {t(labelKey)}
              </MenuItem>
            ))}
          </div>
        )}
      </div>

      <div ref={templateMenuRef} className="relative">
        <IconButton
          onClick={() => {
            if (atFileCap) {
              onNeedMore();
              return;
            }
            toggleMenu('template');
          }}
          className={buttonClassName}
          aria-label={t('explorer.tree.newFromTemplate')}
          aria-expanded={openMenu === 'template'}
          aria-haspopup="menu"
          tooltip={atFileCap ? fileCapTooltip : t('explorer.tree.newFromTemplate')}
          tooltipSide={tooltipSide}
        >
          <NewTemplateIcon size={iconSize} />
        </IconButton>
        {openMenu === 'template' && (
          <div
            role="menu"
            className={`absolute z-50 min-w-[168px] overflow-hidden rounded-[9px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)] ${menuPlacementClass[menuPlacement]}`}
          >
            {DEV_DOC_TEMPLATES.map((template) => (
              <MenuItem
                key={template.id}
                role="menuitem"
                onClick={() => createTemplate(template.id)}
                className="gap-2"
              >
                <FileMdIcon size={14} className="text-text-muted" />
                <span className="min-w-0 flex-1 truncate text-left">{template.label}</span>
              </MenuItem>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
