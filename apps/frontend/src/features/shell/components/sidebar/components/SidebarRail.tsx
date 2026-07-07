import {
  NewCanvasIcon,
  NewFileMdIcon,
  NewFileTxtIcon,
  NewFolderIcon,
  NewNoteIcon,
  SearchIcon,
} from '@/common/components/icons';
import { IconButton, Tooltip } from '@/common/components/ui';
import { useCreateTreeNode } from '@/features/explorer/hooks/use-tree';
import { useOverlays } from '@/features/shell/store/overlays.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { SidebarFooter } from './SidebarFooter';

export function SidebarRail() {
  const openPalette = useOverlays((s) => s.openPalette);
  const canEdit = useWorkspaceCanEdit();
  const createTreeNode = useCreateTreeNode();

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 py-2">
      <Tooltip label="Search" side="right">
        <IconButton onClick={openPalette} className="h-[36px] w-[36px]" aria-label="Search">
          <SearchIcon size={15} />
        </IconButton>
      </Tooltip>

      {canEdit && (
        <>
          <Tooltip label="New markdown" side="right">
            <IconButton
              onClick={() => void createTreeNode('md')}
              className="h-[36px] w-[36px]"
              aria-label="New markdown file"
            >
              <NewFileMdIcon size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip label="New note" side="right">
            <IconButton
              onClick={() => void createTreeNode('note')}
              className="h-[36px] w-[36px]"
              aria-label="New note"
            >
              <NewNoteIcon size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip label="New text" side="right">
            <IconButton
              onClick={() => void createTreeNode('txt')}
              className="h-[36px] w-[36px]"
              aria-label="New text file"
            >
              <NewFileTxtIcon size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip label="New canvas" side="right">
            <IconButton
              onClick={() => void createTreeNode('canvas')}
              className="h-[36px] w-[36px]"
              aria-label="New canvas"
            >
              <NewCanvasIcon size={15} />
            </IconButton>
          </Tooltip>
          <Tooltip label="New folder" side="right">
            <IconButton
              onClick={() => void createTreeNode('folder')}
              className="h-[36px] w-[36px]"
              aria-label="New folder"
            >
              <NewFolderIcon size={15} />
            </IconButton>
          </Tooltip>
        </>
      )}

      <div className="flex-1" />
      <SidebarFooter collapsed />
    </div>
  );
}
