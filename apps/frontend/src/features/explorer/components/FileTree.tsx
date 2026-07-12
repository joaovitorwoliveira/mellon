import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import type { DivergenceKind, FileWithContentDto } from '@mellon/shared';
import {
  DUPLICATE_NAME_HINT,
  FILE_NAME_HINT,
  fileNameStemEnd,
  isAllowedFileName,
  nameCollides,
} from '@mellon/shared';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { ChevronRightIcon, GithubIcon, TrashIcon } from '@/common/components/icons';
import { IconButton, QueryError, Tooltip, TreeSkeleton } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useSidebarFocused } from '@/common/hooks/use-sidebar-focused';
import { useTranslation, type TranslationKey } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { isSettingsPath } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { useAuth } from '@/features/auth/store/auth.store';
import { useImportFiles } from '@/features/explorer/hooks/use-import-files';
import {
  fileQueryKey,
  useDeleteNode,
  useMoveNode,
  useRenameNode,
  useTree,
} from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { downloadUrlData } from '@/features/explorer/utils/export-files';
import { collectImportableFilesFromDrop } from '@/features/explorer/utils/import-files';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';
import { usePresenceStore } from '@/features/realtime/store/presence.store';
import { useMarkSyncedFileDeleted } from '@/features/sync/hooks/use-github-sync';
import { useSyncBadgeSets } from '@/features/sync/hooks/use-sync-badge-sets';
import { isTipBackedSyncedFile } from '@/features/sync/utils/synced-sets';
import { useEntitlements } from '@/features/workspaces/hooks/use-entitlements';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import { countFilesInTree } from '../utils/file-count';
import type { FlatRow } from '../utils/tree';
import { findParentFolderId, flatten, siblingNames } from '../utils/tree';
import type { DragSource } from '../utils/tree-move';
import { canDrop, resolveDropParent } from '../utils/tree-move';
import { FileTypeIcon } from './FileTypeIcon';
import { TreeCreateActions } from './TreeCreateActions';
import { TreeRowMenu } from './TreeRowMenu';

const INDENT_BASE = 10;
const INDENT_STEP = 15;
const DRAG_MIME = 'application/x-mellon-tree-node';

const DIVERGENCE_DOT_CLASSNAMES: Partial<Record<DivergenceKind, string>> = {
  edited: 'bg-amber-400',
  added: 'bg-sky-400',
  behind: 'bg-rose-400',
  deleted: 'bg-red-500',
};

const DIVERGENCE_LABEL_KEYS: Partial<Record<DivergenceKind, TranslationKey>> = {
  edited: 'sync.divergence.edited',
  added: 'sync.divergence.added',
  behind: 'sync.divergence.behind',
  deleted: 'sync.divergence.deleted',
};

type DropHighlight = 'valid' | 'invalid' | null;

type TreeRowProps = {
  row: FlatRow;
  isSelected: boolean;
  isEditing: boolean;
  isDragging: boolean;
  dropHighlight: DropHighlight;
  editName: string;
  onSelect: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onEditNameChange: (name: string) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onContextMenu: (e: React.MouseEvent) => void;
  editInvalid?: boolean;
  editInvalidReason?: 'extension' | 'duplicate';
  hasViewers?: boolean;
  canEdit?: boolean;
  isSynced?: boolean;
  divergence?: DivergenceKind | null;
};

function TreeRow({
  row,
  isSelected,
  isEditing,
  isDragging,
  dropHighlight,
  editName,
  onSelect,
  onToggle,
  onDelete,
  onEditNameChange,
  onCommitEdit,
  onCancelEdit,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  onContextMenu,
  editInvalid = false,
  editInvalidReason = 'extension',
  hasViewers = false,
  canEdit = true,
  isSynced = false,
  divergence = null,
}: TreeRowProps) {
  const { t } = useTranslation();
  const divergenceDotClassName = divergence ? DIVERGENCE_DOT_CLASSNAMES[divergence] : undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const nameStrong = isSelected || row.isFolder;
  const iconColor = isSelected
    ? 'text-accent'
    : row.isFolder
      ? 'text-text-secondary'
      : 'text-text-muted';

  useEffect(() => {
    if (!isEditing || !inputRef.current) return;
    const input = inputRef.current;
    input.focus();
    if (row.isFolder) {
      input.select();
      return;
    }
    const end = fileNameStemEnd(row.name);
    input.setSelectionRange(0, end);
  }, [isEditing, row.isFolder, row.name]);

  const dropClass =
    dropHighlight === 'valid'
      ? 'ring-1 ring-inset ring-accent-border bg-accent-subtle/60'
      : dropHighlight === 'invalid'
        ? 'ring-1 ring-inset ring-rose-400/30'
        : '';

  return (
    <div
      draggable={!isEditing && canEdit}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
      onClick={onSelect}
      style={{ paddingLeft: INDENT_BASE + row.depth * INDENT_STEP }}
      className={`group relative flex h-[30px] cursor-pointer items-center gap-[6px] rounded-[6px] pr-2 ${
        isSelected ? 'bg-accent-subtle' : 'hover:bg-bg-elevated'
      } ${isDragging ? 'opacity-40' : ''} ${dropClass}`}
    >
      {isSelected && !dropHighlight && (
        <div className="absolute bottom-[7px] left-[2px] top-[7px] w-[2px] rounded-[2px] bg-accent" />
      )}

      <span
        onClick={(e) => {
          e.stopPropagation();
          if (row.isFolder) onToggle();
        }}
        className="flex h-4 w-4 flex-none items-center justify-center"
      >
        {row.isFolder && (
          <ChevronRightIcon
            size={14}
            className={`text-text-muted transition-transform duration-150 ${
              row.open ? 'rotate-90' : ''
            }`}
          />
        )}
      </span>

      <span
        className={`flex h-4 w-4 flex-none items-center justify-center overflow-visible ${iconColor}`}
      >
        <FileTypeIcon type={row.type} />
      </span>

      {isEditing ? (
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            value={editName}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onEditNameChange(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') {
                e.preventDefault();
                onCommitEdit();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onCancelEdit();
              }
            }}
            onBlur={onCommitEdit}
            aria-invalid={editInvalid}
            className={`w-full rounded-[4px] border bg-bg-base px-1 py-0 text-[13px] text-text-primary outline-none ${
              editInvalid ? 'border-red-400' : 'border-accent-border'
            }`}
          />
          {editInvalid && (
            <div
              role="tooltip"
              className="absolute left-0 top-[calc(100%+4px)] z-20 max-w-[220px] rounded-[6px] border border-red-400/30 bg-bg-elevated px-2 py-1 text-[11px] leading-snug text-red-400 shadow-md"
            >
              {editInvalidReason === 'duplicate' ? DUPLICATE_NAME_HINT : FILE_NAME_HINT}
            </div>
          )}
        </div>
      ) : (
        <>
          <span
            className={`min-w-0 flex-1 truncate text-[13px] ${
              nameStrong ? 'font-medium text-text-primary' : 'text-text-secondary'
            }`}
          >
            {row.name}
          </span>
          {isSynced && (
            <Tooltip
              label={
                row.isFolder
                  ? t('sync.binding.syncedFolderBadge')
                  : t('sync.binding.syncedFileBadge')
              }
              side="bottom"
              className="inline-flex flex-none"
            >
              <GithubIcon size={11} className="text-text-muted" />
            </Tooltip>
          )}
          {divergence && divergenceDotClassName && (
            <Tooltip
              label={t(DIVERGENCE_LABEL_KEYS[divergence] ?? 'editors.synced.banner')}
              side="bottom"
              className="inline-flex flex-none"
            >
              <span className={`h-1.5 w-1.5 flex-none rounded-full ${divergenceDotClassName}`} />
            </Tooltip>
          )}
          {hasViewers && (
            <span
              className="h-1.5 w-1.5 flex-none rounded-full bg-accent"
              aria-label={t('explorer.tree.someoneViewing')}
            />
          )}
          {canEdit && (
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="h-[22px] w-[22px] flex-none text-text-muted opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
              aria-label={t('common.actions.delete')}
              tooltip={t('common.actions.delete')}
              tooltipSide="bottom"
            >
              <TrashIcon size={12} />
            </IconButton>
          )}
        </>
      )}
    </div>
  );
}

function isFileDrag(e: React.DragEvent): boolean {
  return e.dataTransfer.types.includes('Files');
}

function parseDragSource(e: React.DragEvent): DragSource | null {
  const raw = e.dataTransfer.getData(DRAG_MIME);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DragSource;
    if (parsed?.id && typeof parsed.isFolder === 'boolean') return parsed;
  } catch {
    return null;
  }
  return null;
}

type FileTreeProps = {
  paletteOpen: boolean;
};

export function FileTree({ paletteOpen }: FileTreeProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const { data: tree = [], isLoading, isError, refetch } = useTree();
  const presenceByFileId = usePresenceStore((s) => s.byFileId);
  const currentUserId = useAuth((s) => s.user?.id);
  const expanded = useNavigation((s) => s.expanded);
  const selected = useNavigation((s) => s.selected);
  const location = useLocation();
  const settingsOpen = isSettingsPath(location.pathname);
  const toggleExpanded = useNavigation((s) => s.toggleExpanded);
  const select = useNavigation((s) => s.select);
  const pendingRename = useNavigation((s) => s.pendingRename);
  const setPendingRename = useNavigation((s) => s.setPendingRename);
  const renameNode = useRenameNode();
  const deleteNode = useDeleteNode();
  const markSyncedFileDeleted = useMarkSyncedFileDeleted();
  const moveNode = useMoveNode();
  const importFiles = useImportFiles();
  const canEdit = useWorkspaceCanEdit();
  const { workspace } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();
  const { syncedFolderIds, syncedFileIds, divergenceByFileId } = useSyncBadgeSets();

  const fileCount = countFilesInTree(tree);
  const maxFiles = workspace.maxFilesPerWorkspace;
  const atFileCap = fileCount >= maxFiles;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FlatRow | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    row: FlatRow;
    x: number;
    y: number;
  } | null>(null);
  const isPendingDeleteTarget =
    !!deleteTarget &&
    !deleteTarget.isFolder &&
    isTipBackedSyncedFile(syncedFileIds, divergenceByFileId, deleteTarget.id);
  const [dragSource, setDragSource] = useState<DragSource | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    rowId: string | 'root';
    parentId: string | null;
    valid: boolean;
  } | null>(null);

  const rows = flatten(tree, expanded);

  const startEdit = (row: FlatRow) => {
    setEditingId(row.id);
    setEditName(row.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const commitEdit = async (row: FlatRow) => {
    const next = editName.trim();
    if (!next) {
      cancelEdit();
      return;
    }
    if (!row.isFolder && !isAllowedFileName(next)) return;
    if (next === row.name) {
      cancelEdit();
      return;
    }
    const parentId = findParentFolderId(tree, row.id);
    if (nameCollides({ name: next, siblingNames: siblingNames(tree, parentId, row.id) })) return;
    setEditingId(null);
    setEditName('');
    await renameNode.mutateAsync({ id: row.id, isFolder: row.isFolder, name: next });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const targetIsPendingDelete = isPendingDeleteTarget;
    setDeleteTarget(null);
    try {
      if (targetIsPendingDelete) {
        await markSyncedFileDeleted.mutateAsync(target.id);
        return;
      }
      await deleteNode.mutateAsync({ id: target.id, isFolder: target.isFolder });
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.deleteFailed'));
    }
  };

  const clearDrag = () => {
    setDragSource(null);
    setDropTarget(null);
  };

  const handleDragStart = (row: FlatRow) => (e: React.DragEvent) => {
    if (!canEdit) {
      e.preventDefault();
      return;
    }
    const source = { id: row.id, isFolder: row.isFolder };
    e.dataTransfer.setData(DRAG_MIME, JSON.stringify(source));
    e.dataTransfer.effectAllowed = 'move';
    setDragSource(source);

    if (!row.isFolder && (row.type === 'md' || row.type === 'txt' || row.type === 'note')) {
      const cached = qc.getQueryData<FileWithContentDto>(fileQueryKey(activeWorkspaceId, row.id));
      if (cached) {
        const url = downloadUrlData(row.name, row.type, cached.content);
        if (url) e.dataTransfer.setData('DownloadURL', url);
      }
    }
  };

  const handleDragOverRow = (row: FlatRow) => (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isFileDrag(e)) {
      const parentId = resolveDropParent(tree, row);
      e.dataTransfer.dropEffect = 'copy';
      setDropTarget({ rowId: row.id, parentId, valid: true });
      return;
    }

    const source = dragSource ?? parseDragSource(e);
    if (!source) return;
    const parentId = resolveDropParent(tree, row);
    const valid = canDrop(tree, source, parentId);
    e.dataTransfer.dropEffect = valid ? 'move' : 'none';
    setDropTarget({ rowId: row.id, parentId, valid });
  };

  const handleDragOverRoot = (e: React.DragEvent) => {
    e.preventDefault();

    if (isFileDrag(e)) {
      e.dataTransfer.dropEffect = 'copy';
      setDropTarget({ rowId: 'root', parentId: null, valid: true });
      return;
    }

    const source = dragSource ?? parseDragSource(e);
    if (!source) return;
    const valid = canDrop(tree, source, null);
    e.dataTransfer.dropEffect = valid ? 'move' : 'none';
    setDropTarget({ rowId: 'root', parentId: null, valid });
  };

  const handleDrop = (parentId: string | null) => async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isFileDrag(e)) {
      clearDrag();
      const entries = await collectImportableFilesFromDrop(e.dataTransfer);
      await importFiles(entries, parentId);
      return;
    }

    const source = dragSource ?? parseDragSource(e);
    clearDrag();
    if (!source || !canDrop(tree, source, parentId)) return;
    try {
      await moveNode.mutateAsync({
        id: source.id,
        isFolder: source.isFolder,
        parentId,
      });
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.moveFailed'));
    }
  };

  useEffect(() => {
    if (!pendingRename) return;
    const row = rows.find((r) => r.id === pendingRename.id);
    if (!row) return;
    select(row.id);
    setEditingId(row.id);
    setEditName(pendingRename.name);
    setPendingRename(null);
  }, [pendingRename, rows, select, setPendingRename]);

  const sidebarFocused = useSidebarFocused();

  const treeShortcutsEnabled =
    canEdit && sidebarFocused && !paletteOpen && !settingsOpen && !editingId && !deleteTarget;

  const moveSelection = (e: KeyboardEvent) => {
    if (rows.length === 0) return;
    const currentIndex = selected ? rows.findIndex((r) => r.id === selected) : -1;
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const nextIndex =
      currentIndex === -1
        ? delta > 0
          ? 0
          : rows.length - 1
        : Math.min(rows.length - 1, Math.max(0, currentIndex + delta));
    const next = rows[nextIndex];
    if (next) select(next.id);
  };

  const renameSelected = () => {
    if (!selected) return;
    const row = rows.find((r) => r.id === selected);
    if (!row) return;
    startEdit(row);
  };

  useShortcut(SHORTCUTS.treeMove.binding, moveSelection, {
    enabled: treeShortcutsEnabled,
    ignoreInputs: true,
  });
  useShortcut(SHORTCUTS.treeRename.binding, renameSelected, {
    enabled: treeShortcutsEnabled,
    ignoreInputs: true,
  });

  const rootDropActive = dropTarget?.rowId === 'root';
  const rootDropValid = rootDropActive && dropTarget.valid;

  return (
    <>
      <div
        className="flex min-h-0 flex-1 flex-col"
        onDragOver={handleDragOverRoot}
        onDragLeave={() => setDropTarget(null)}
        onDrop={(e) => void handleDrop(null)(e)}
      >
        <div
          className={`mx-2 flex flex-none items-center justify-between rounded-[6px] px-2 py-[6px] pl-[10px] transition-colors ${
            rootDropValid ? 'bg-accent-subtle ring-1 ring-inset ring-accent-border' : ''
          }`}
        >
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
            {t('explorer.tree.filesSectionLabel')}
          </span>
          {canEdit && (
            <TreeCreateActions
              atFileCap={atFileCap}
              maxFiles={maxFiles}
              onNeedMore={() => paidPlanDialog.show('workspace files')}
              menuPlacement="right-start"
            />
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {atFileCap && canEdit && (
            <p className="px-3 pb-2 text-[11px] text-text-muted">
              {t('explorer.tree.filesUsed', { count: fileCount, max: maxFiles })}{' '}
              <button
                type="button"
                onClick={() => paidPlanDialog.show('workspace files')}
                className="text-accent hover:underline"
              >
                {t('explorer.tree.needMore')}
              </button>
            </p>
          )}

          {isLoading && <TreeSkeleton />}

          {isError && (
            <QueryError message={t('explorer.tree.loadFailed')} onRetry={() => void refetch()} />
          )}

          {!isLoading && !isError && rows.length === 0 && (
            <div className="px-3 py-4 text-[12px] text-text-muted">
              {t('explorer.tree.noFilesYet')}
            </div>
          )}

          {rows.map((row) => {
            const isSelected = selected === row.id;
            const isEditing = editingId === row.id;
            const trimmedEditName = editName.trim();
            const hasExtensionIssue =
              isEditing &&
              !row.isFolder &&
              trimmedEditName !== '' &&
              !isAllowedFileName(trimmedEditName);
            const hasCollision =
              isEditing &&
              trimmedEditName !== '' &&
              nameCollides({
                name: trimmedEditName,
                siblingNames: siblingNames(tree, findParentFolderId(tree, row.id), row.id),
              });
            const editInvalid = hasExtensionIssue || hasCollision;
            const editInvalidReason: 'extension' | 'duplicate' = hasExtensionIssue
              ? 'extension'
              : 'duplicate';
            const isDragging = dragSource?.id === row.id;
            let dropHighlight: DropHighlight = null;
            if (dropTarget?.rowId === row.id) {
              dropHighlight = dropTarget.valid ? 'valid' : 'invalid';
            }
            return (
              <TreeRow
                key={row.id}
                row={row}
                isSelected={isSelected}
                isEditing={isEditing}
                isDragging={isDragging}
                dropHighlight={dropHighlight}
                editName={editName}
                editInvalid={editInvalid}
                editInvalidReason={editInvalidReason}
                onSelect={() => {
                  select(row.id);
                  if (row.isFolder && !row.open) toggleExpanded(row.id);
                }}
                onToggle={() => toggleExpanded(row.id)}
                onDelete={() => setDeleteTarget(row)}
                onEditNameChange={setEditName}
                onCommitEdit={() => void commitEdit(row)}
                onCancelEdit={cancelEdit}
                onDragStart={handleDragStart(row)}
                onDragEnd={clearDrag}
                onDragOver={handleDragOverRow(row)}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => void handleDrop(resolveDropParent(tree, row))(e)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ row, x: e.clientX, y: e.clientY });
                }}
                hasViewers={
                  !row.isFolder &&
                  (presenceByFileId.get(row.id)?.some((v) => v.userId !== currentUserId) ?? false)
                }
                canEdit={canEdit}
                isSynced={row.isFolder ? syncedFolderIds.has(row.id) : syncedFileIds.has(row.id)}
                divergence={row.isFolder ? null : (divergenceByFileId.get(row.id) ?? null)}
              />
            );
          })}
        </div>
      </div>

      {contextMenu && (
        <TreeRowMenu
          row={contextMenu.row}
          position={{ x: contextMenu.x, y: contextMenu.y }}
          onClose={() => setContextMenu(null)}
          onRename={() => startEdit(contextMenu.row)}
          canEdit={canEdit}
          tree={tree}
          fileCount={fileCount}
          maxFiles={maxFiles}
          onNeedMore={() => paidPlanDialog.show('workspace files')}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={
            deleteTarget.isFolder
              ? t('explorer.tree.deleteFolderTitle')
              : isPendingDeleteTarget
                ? t('sync.divergence.deleteConfirmTitle')
                : t('explorer.tree.deleteFileTitle')
          }
          message={
            deleteTarget.isFolder
              ? t('explorer.tree.deleteFolderMessage', { name: deleteTarget.name })
              : isPendingDeleteTarget
                ? t('sync.divergence.deleteConfirmMessage', { name: deleteTarget.name })
                : t('explorer.tree.deleteFileMessage', { name: deleteTarget.name })
          }
          confirmLabel={isPendingDeleteTarget ? t('sync.divergence.deleteConfirmLabel') : undefined}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      {paidPlanDialog.dialog}
    </>
  );
}
