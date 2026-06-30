import { useRef, useState } from 'react';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { Tooltip } from '@/common/components/ui/Tooltip';
import { IconButton } from '@/common/components/ui/primitives';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { MoreVerticalIcon } from '@/common/components/icons';
import { useDeleteNode } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileNode } from '@/features/explorer/types/tree.types';
import { useClickOutside } from '@/common/hooks/use-click-outside';

type EditorFileMenuProps = {
  file: FileNode;
};

export function EditorFileMenu({ file }: EditorFileMenuProps) {
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const deleteNode = useDeleteNode();
  const select = useNavigation((s) => s.select);
  const setPendingRename = useNavigation((s) => s.setPendingRename);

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
            <button
              type="button"
              onClick={rename}
              className="flex h-[32px] w-full cursor-pointer items-center border-none bg-transparent px-3 text-left text-[12.5px] text-text-primary transition-colors hover:bg-bg-elevated"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setDeleteOpen(true);
              }}
              className="flex h-[32px] w-full cursor-pointer items-center border-none bg-transparent px-3 text-left text-[12.5px] text-rose-400 transition-colors hover:bg-bg-elevated"
            >
              Delete
            </button>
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
