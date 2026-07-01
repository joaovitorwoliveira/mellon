import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { FolderDto, WorkspaceEvent } from '@mellon/shared';
import type { FolderRepositoryContract } from '../../../types';
import { toFolderDto } from '../../helpers/to-folder-dto.helper';

export type MoveFolderDeps = {
  repository: Pick<
    FolderRepositoryContract,
    'findById' | 'findSubtree' | 'updateParent'
  >;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type MoveFolderInput = {
  workspaceId: string;
  id: string;
  parentId: string | null;
  actorUserId: string;
};

export async function moveFolderUseCase(
  deps: MoveFolderDeps,
  input: MoveFolderInput,
): Promise<FolderDto> {
  const folder = await deps.repository.findById(input.workspaceId, input.id);
  if (!folder) {
    throw new NotFoundException('Folder not found');
  }

  const { parentId } = input;
  if (parentId !== null) {
    if (parentId === input.id) {
      throw new BadRequestException('A folder cannot be moved into itself');
    }
    const parent = await deps.repository.findById(input.workspaceId, parentId);
    if (!parent) {
      throw new NotFoundException('Target folder not found');
    }
    const subtree = await deps.repository.findSubtree(
      input.workspaceId,
      input.id,
    );
    if (subtree.some((node) => node.id === parentId)) {
      throw new BadRequestException(
        'A folder cannot be moved into one of its descendants',
      );
    }
  }

  const moved = await deps.repository.updateParent(input.id, parentId);
  deps.emitEvent?.({
    type: 'folder.moved',
    workspaceId: input.workspaceId,
    folderId: input.id,
    actorUserId: input.actorUserId,
  });
  return toFolderDto(moved);
}
