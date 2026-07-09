import { useRef, useState } from 'react';

import { isPlanLimitError } from '@/common/api/client';
import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { MenuItem } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { useDeleteNode, useDuplicateNode } from '@/features/explorer/hooks/use-tree';
import type { TreeNode } from '@/features/explorer/types/tree.types';
import type { FlatRow } from '@/features/explorer/utils/tree';
import { countFilesInSubtree } from '@/features/explorer/utils/file-count';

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
  const menuRef = useRef<HTMLDivElement>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteNode = useDeleteNode();
  const duplicateNode = useDuplicateNode();
  const exportFile = useExportFile();
  const exportZip = useExportZip();

  const subtreeFiles = row.isFolder ? countFilesInSubtree(tree, row.id) : 1;
  const duplicateBlocked = fileCount + subtreeFiles > maxFiles;

  useClickOutside([menuRef], onClose, true);

  useShortcut('escape', onClose);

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
      if (isPlanLimitError(err)) {
        toast.error(err.message);
        return;
      }
      toast.error(toErrorMessage(err) ?? 'Could not duplicate item.');
    }
  };

  const confirmDelete = async () => {
    setDeleteOpen(false);
    onClose();
    try {
      await deleteNode.mutateAsync({ id: row.id, isFolder: row.isFolder });
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not delete item.');
    }
  };

  return (
    <>
      <div
        ref={menuRef}
        style={{ left: position.x, top: position.y }}
        className="fixed z-50 min-w-[168px] overflow-hidden rounded-[9px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)]"
      >
        {canEdit && (
          <MenuItem
            onClick={() => {
              onRename();
              onClose();
            }}
          >
            Rename
          </MenuItem>
        )}
        {canEdit && (
          <MenuItem onClick={() => void duplicate()} disabled={duplicateBlocked}>
            Duplicate
          </MenuItem>
        )}
        <MenuItem onClick={download}>{row.isFolder ? 'Download as ZIP' : 'Download'}</MenuItem>
        {canEdit && (
          <MenuItem
            variant="danger"
            onClick={() => {
              onClose();
              setDeleteOpen(true);
            }}
          >
            Delete
          </MenuItem>
        )}
      </div>

      {deleteOpen && (
        <ConfirmDialog
          title={`Delete ${row.isFolder ? 'folder' : 'file'}?`}
          message={
            row.isFolder
              ? `"${row.name}" and everything inside it will be permanently deleted.`
              : `"${row.name}" will be permanently deleted.`
          }
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
    </>
  );
}
