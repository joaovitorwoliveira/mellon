import {
  computeSearchText,
  type FolderDto,
  type JsonValue,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { FileRepositoryContract } from '../../../types';

export type CloneSubtreeStructureResult = {
  root: FolderDto;
  idMap: Record<string, string>;
};

export type DuplicateFolderDeps = {
  filesRepository: Pick<FileRepositoryContract, 'findManyByWorkspace' | 'findById' | 'create'>;
  cloneSubtreeStructure: (
    workspaceId: string,
    rootId: string,
    actorUserId: string,
  ) => Promise<CloneSubtreeStructureResult>;
  deleteFolderSubtree: (id: string) => Promise<void>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type DuplicateFolderInput = {
  workspaceId: string;
  rootId: string;
  actorUserId: string;
};

export async function duplicateFolderUseCase(
  deps: DuplicateFolderDeps,
  input: DuplicateFolderInput,
): Promise<FolderDto> {
  const { root, idMap } = await deps.cloneSubtreeStructure(
    input.workspaceId,
    input.rootId,
    input.actorUserId,
  );

  try {
    for (const [oldFolderId, newFolderId] of Object.entries(idMap)) {
      const files = await deps.filesRepository.findManyByWorkspace(input.workspaceId, oldFolderId);
      for (const file of files) {
        const source = await deps.filesRepository.findById(input.workspaceId, file.id);
        if (!source) continue;
        const content = source.content as JsonValue;
        await deps.filesRepository.create({
          workspaceId: input.workspaceId,
          createdById: input.actorUserId,
          name: source.name,
          type: source.type,
          folderId: newFolderId,
          content,
          searchText: computeSearchText(source.type, content),
        });
      }
    }
  } catch (error) {
    await deps.deleteFolderSubtree(root.id);
    throw error;
  }

  deps.emitEvent?.({
    type: 'folder.created',
    workspaceId: input.workspaceId,
    folderId: root.id,
    actorUserId: input.actorUserId,
  });

  return root;
}
