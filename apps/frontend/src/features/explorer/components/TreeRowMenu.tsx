import { useRef, useState } from 'react';

import { DEV_DOC_TEMPLATES, type DevDocTemplateId } from '@mellon/shared';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { MenuItem } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import {
  useCreateFromTemplate,
  useDeleteNode,
  useDuplicateNode,
} from '@/features/explorer/hooks/use-tree';
import type { TreeNode } from '@/features/explorer/types/tree.types';
import { countFilesInSubtree } from '@/features/explorer/utils/file-count';
import type { FlatRow } from '@/features/explorer/utils/tree';
import { findParentFolderId } from '@/features/explorer/utils/tree';
import { SyncFolderDialog } from '@/features/sync/components/SyncFolderDialog';
import {
  useMarkSyncedFileDeleted,
  useRefreshSyncedFolderBinding,
  useRepoConnections,
  useSyncedFileStates,
  useSyncedFolderBindings,
  useUnlinkSyncedFolderBinding,
  useWritebackSyncedFolderBinding,
} from '@/features/sync/hooks/use-github-sync';
import { useSyncBadgeSets } from '@/features/sync/hooks/use-sync-badge-sets';
import {
  hasWritebackableDivergenceForBinding,
  isTipBackedSyncedFile,
} from '@/features/sync/utils/synced-sets';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import { useExportFile, useExportZip } from '../hooks/use-export';

type TreeRowMenuProps = {
  row: FlatRow;
  position: { x: number; y: number };
  onClose: () => void;
  onRename: () => void;
  canEdit: boolean;
  tree: TreeNode[];
  fileCount: number;
  maxFiles: number;
  onNeedMore: () => void;
};

export function TreeRowMenu({
  row,
  position,
  onClose,
  onRename,
  canEdit,
  tree,
  fileCount,
  maxFiles,
  onNeedMore,
}: TreeRowMenuProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const menuRef = useRef<HTMLDivElement>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [templateMenu, setTemplateMenu] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const deleteNode = useDeleteNode();
  const markSyncedFileDeleted = useMarkSyncedFileDeleted();
  const duplicateNode = useDuplicateNode();
  const createFromTemplate = useCreateFromTemplate();
  const exportFile = useExportFile();
  const exportZip = useExportZip();
  const isOwner = useActiveWorkspace((s) => s.activeWorkspace?.isOwner ?? false);
  const repoConnections = useRepoConnections();
  const bindings = useSyncedFolderBindings();
  const fileStates = useSyncedFileStates();
  const refreshBinding = useRefreshSyncedFolderBinding();
  const unlinkBinding = useUnlinkSyncedFolderBinding();
  const writebackBinding = useWritebackSyncedFolderBinding();
  const { syncedFolderIds, syncedFileIds, divergenceByFileId } = useSyncBadgeSets();

  const subtreeFiles = row.isFolder ? countFilesInSubtree(tree, row.id) : 1;
  const duplicateBlocked = fileCount + subtreeFiles > maxFiles;
  const atFileCap = fileCount >= maxFiles;
  const folderAlreadySynced = row.isFolder && syncedFolderIds.has(row.id);
  const isPendingDeleteTarget =
    !row.isFolder && isTipBackedSyncedFile(syncedFileIds, divergenceByFileId, row.id);
  const currentBinding = row.isFolder
    ? bindings.data?.find((b) => b.folderId === row.id)
    : undefined;
  const showSyncMenuItem =
    canEdit &&
    isOwner &&
    row.isFolder &&
    (repoConnections.data ?? []).length > 0 &&
    !folderAlreadySynced;
  const showRefreshMenuItem = canEdit && row.isFolder && folderAlreadySynced;
  const showUnlinkMenuItem = isOwner && row.isFolder && folderAlreadySynced;
  const showWritebackMenuItem =
    canEdit &&
    row.isFolder &&
    folderAlreadySynced &&
    !!currentBinding &&
    hasWritebackableDivergenceForBinding(fileStates.data ?? [], currentBinding.id);

  useClickOutside(
    [menuRef],
    () => {
      if (!deleteOpen && !syncOpen && !unlinkOpen) onClose();
    },
    true,
  );

  useShortcut(
    'escape',
    () => {
      if (deleteOpen || syncOpen || unlinkOpen) return;
      if (templateMenu) {
        setTemplateMenu(false);
        return;
      }
      onClose();
    },
    { enabled: !deleteOpen && !syncOpen && !unlinkOpen },
  );

  const download = () => {
    onClose();
    if (row.isFolder) {
      void exportZip(row.id, row.name);
      return;
    }
    if (row.type === 'folder') return;
    void exportFile(row.id, row.name, row.type);
  };

  const duplicate = async () => {
    if (duplicateBlocked) {
      onClose();
      onNeedMore();
      return;
    }
    onClose();
    try {
      await duplicateNode.mutateAsync({ id: row.id, isFolder: row.isFolder });
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.duplicateFailed'));
    }
  };

  const confirmDelete = async () => {
    setDeleteOpen(false);
    onClose();
    try {
      if (isPendingDeleteTarget) {
        await markSyncedFileDeleted.mutateAsync(row.id);
        return;
      }
      await deleteNode.mutateAsync({ id: row.id, isFolder: row.isFolder });
    } catch (err) {
      toast.error(errorMessage(err) ?? t('explorer.tree.deleteFailed'));
    }
  };

  const refreshFromRepo = async () => {
    const binding = bindings.data?.find((b) => b.folderId === row.id);
    if (!binding) {
      onClose();
      return;
    }
    try {
      const summary = await refreshBinding.mutateAsync(binding.id);
      onClose();
      toast.success(
        t('sync.refresh.summary', {
          filesAdded: summary.filesAdded,
          filesUpdated: summary.filesUpdated,
          filesDeleted: summary.filesDeleted,
        }),
      );
    } catch (err) {
      onClose();
      toast.error(errorMessage(err) ?? t('sync.refresh.failed'));
    }
  };

  const writebackFromMenu = async () => {
    onClose();
    if (!currentBinding) return;
    try {
      const pr = await writebackBinding.mutateAsync({ bindingId: currentBinding.id });
      toast.success(t('sync.writeback.batchSuccess', { number: pr.number }));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.writeback.batchFailed'));
    }
  };

  const confirmUnlink = async () => {
    setUnlinkOpen(false);
    onClose();
    const binding = bindings.data?.find((b) => b.folderId === row.id);
    if (!binding) return;
    try {
      await unlinkBinding.mutateAsync(binding.id);
      toast.success(t('sync.unlink.unlinked'));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('sync.unlink.failed'));
    }
  };

  const createTemplate = async (templateId: DevDocTemplateId) => {
    if (atFileCap) {
      onClose();
      onNeedMore();
      return;
    }
    const folderId = row.isFolder ? row.id : findParentFolderId(tree, row.id);
    onClose();
    await createFromTemplate(templateId, folderId);
  };

  return (
    <>
      {!deleteOpen && !syncOpen && !unlinkOpen && (
        <div
          ref={menuRef}
          style={{ left: position.x, top: position.y }}
          className="fixed z-50 min-w-[168px] overflow-hidden rounded-[9px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)]"
        >
          {templateMenu ? (
            <>
              <MenuItem onClick={() => setTemplateMenu(false)}>{t('common.actions.back')}</MenuItem>
              {DEV_DOC_TEMPLATES.map((template) => (
                <MenuItem
                  key={template.id}
                  onClick={() => void createTemplate(template.id)}
                  disabled={atFileCap}
                >
                  {template.label}
                </MenuItem>
              ))}
            </>
          ) : (
            <>
              {canEdit && (
                <MenuItem
                  onClick={() => {
                    if (atFileCap) {
                      onClose();
                      onNeedMore();
                      return;
                    }
                    setTemplateMenu(true);
                  }}
                >
                  {t('explorer.tree.newFromTemplateEllipsis')}
                </MenuItem>
              )}
              {showSyncMenuItem && (
                <MenuItem onClick={() => setSyncOpen(true)}>{t('sync.binding.menuLabel')}</MenuItem>
              )}
              {showRefreshMenuItem && (
                <MenuItem
                  onClick={() => void refreshFromRepo()}
                  disabled={refreshBinding.isPending}
                >
                  {refreshBinding.isPending
                    ? t('sync.refresh.refreshing')
                    : t('sync.refresh.menuLabel')}
                </MenuItem>
              )}
              {showWritebackMenuItem && (
                <MenuItem
                  onClick={() => void writebackFromMenu()}
                  disabled={writebackBinding.isPending}
                >
                  {writebackBinding.isPending
                    ? t('sync.writeback.batchConfirming')
                    : t('sync.writeback.batchMenuLabel')}
                </MenuItem>
              )}
              {showUnlinkMenuItem && (
                <MenuItem onClick={() => setUnlinkOpen(true)} disabled={unlinkBinding.isPending}>
                  {unlinkBinding.isPending
                    ? t('sync.unlink.unlinking')
                    : t('sync.unlink.menuLabel')}
                </MenuItem>
              )}
              {canEdit && (
                <MenuItem
                  onClick={() => {
                    onRename();
                    onClose();
                  }}
                >
                  {t('common.actions.rename')}
                </MenuItem>
              )}
              {canEdit && (
                <MenuItem onClick={() => void duplicate()} disabled={duplicateBlocked}>
                  {t('explorer.tree.duplicate')}
                </MenuItem>
              )}
              <MenuItem onClick={download}>
                {row.isFolder ? t('explorer.tree.downloadAsZip') : t('explorer.tree.download')}
              </MenuItem>
              {canEdit && (
                <MenuItem variant="danger" onClick={() => setDeleteOpen(true)}>
                  {t('common.actions.delete')}
                </MenuItem>
              )}
            </>
          )}
        </div>
      )}

      {deleteOpen && (
        <ConfirmDialog
          title={
            row.isFolder
              ? t('explorer.tree.deleteFolderTitle')
              : isPendingDeleteTarget
                ? t('sync.divergence.deleteConfirmTitle')
                : t('explorer.tree.deleteFileTitle')
          }
          message={
            row.isFolder
              ? t('explorer.tree.deleteFolderMessage', { name: row.name })
              : isPendingDeleteTarget
                ? t('sync.divergence.deleteConfirmMessage', { name: row.name })
                : t('explorer.tree.deleteFileMessage', { name: row.name })
          }
          confirmLabel={isPendingDeleteTarget ? t('sync.divergence.deleteConfirmLabel') : undefined}
          onConfirm={() => void confirmDelete()}
          onCancel={() => {
            setDeleteOpen(false);
            onClose();
          }}
        />
      )}

      {syncOpen && (
        <SyncFolderDialog
          folderId={row.id}
          folderName={row.name}
          onClose={() => {
            setSyncOpen(false);
            onClose();
          }}
        />
      )}

      {unlinkOpen && (
        <ConfirmDialog
          title={t('sync.unlink.confirmTitle')}
          message={t('sync.unlink.confirmMessage', { folder: row.name })}
          confirmLabel={t('sync.unlink.confirmLabel')}
          variant="danger"
          onConfirm={() => void confirmUnlink()}
          onCancel={() => {
            setUnlinkOpen(false);
            onClose();
          }}
        />
      )}
    </>
  );
}
