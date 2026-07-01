import { useEffect, useRef, useState } from 'react';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { MenuItem } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { useDeleteNode } from '@/features/explorer/hooks/use-tree';
import type { FlatRow } from '@/features/explorer/utils/tree';

import { useExportFile, useExportZip } from '../hooks/use-export';

type TreeRowMenuProps = {
  row: FlatRow;
  position: { x: number; y: number };
  onClose: () => void;
  onRename: () => void;
};

export function TreeRowMenu({ row, position, onClose, onRename }: TreeRowMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deleteNode = useDeleteNode();
  const exportFile = useExportFile();
  const exportZip = useExportZip();

  useClickOutside([menuRef], onClose, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const download = () => {
    onClose();
    if (row.isFolder) {
      void exportZip(row.id, row.name);
      return;
    }
    if (row.type === 'folder') return;
    void exportFile(row.id, row.name, row.type);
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
        <MenuItem
          onClick={() => {
            onRename();
            onClose();
          }}
        >
          Rename
        </MenuItem>
        <MenuItem onClick={download}>
          {row.isFolder ? 'Download as ZIP' : 'Download'}
        </MenuItem>
        <MenuItem
          variant="danger"
          onClick={() => {
            onClose();
            setDeleteOpen(true);
          }}
        >
          Delete
        </MenuItem>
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
