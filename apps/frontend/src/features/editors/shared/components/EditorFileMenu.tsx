import { useRef, useState } from 'react';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { MoreVerticalIcon } from '@/common/components/icons';
import { IconButton, MenuItem, Tooltip } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useExportFile } from '@/features/explorer/hooks/use-export';
import { useDeleteNode } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileNode } from '@/features/explorer/types/tree.types';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

type EditorFileMenuProps = {
  file: FileNode;
};

export function EditorFileMenu({ file }: EditorFileMenuProps) {
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const deleteNode = useDeleteNode();
  const exportFile = useExportFile();
  const select = useNavigation((s) => s.select);
  const setPendingRename = useNavigation((s) => s.setPendingRename);
  const canEdit = useWorkspaceCanEdit();

  useClickOutside([menuRef], () => setOpen(false), open);

  const rename = () => {
    select(file.id);
    setPendingRename({ id: file.id, name: file.name });
    setOpen(false);
  };

  const confirmDelete = async () => {
    setDeleteOpen(false);
    setOpen(false);
    try {
      await deleteNode.mutateAsync({ id: file.id, isFolder: false });
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not delete file.');
    }
  };

  return (
    <>
      <div ref={menuRef} className="relative">
        <Tooltip label="File actions">
          <IconButton
            className="h-[28px] w-[28px]"
            aria-label="File actions"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <MoreVerticalIcon size={16} />
          </IconButton>
        </Tooltip>

        {open && (
          <div className="absolute right-0 top-[calc(100%+4px)] z-50 min-w-[148px] overflow-hidden rounded-[9px] border border-border-default bg-bg-overlay py-1 shadow-[var(--shadow-md)]">
            {canEdit && <MenuItem onClick={rename}>Rename</MenuItem>}
            <MenuItem
              onClick={() => {
                setOpen(false);
                void exportFile(file.id, file.name, file.type);
              }}
            >
              Download
            </MenuItem>
            {canEdit && (
              <MenuItem
                variant="danger"
                onClick={() => {
                  setOpen(false);
                  setDeleteOpen(true);
                }}
              >
                Delete
              </MenuItem>
            )}
          </div>
        )}
      </div>

      {deleteOpen && (
        <ConfirmDialog
          title="Delete file?"
          message={`"${file.name}" will be permanently deleted.`}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleteOpen(false)}
        />
      )}
    </>
  );
}
