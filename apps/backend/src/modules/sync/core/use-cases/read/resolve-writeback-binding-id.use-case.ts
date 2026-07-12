import { NotFoundException } from '@nestjs/common';

import type { FileDto, FolderDto } from '@mellon/shared';

import type { SyncedFolderBindingRepositoryContract } from '../../../types';

export type ResolveWritebackBindingIdDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStateByFileId' | 'findBindingsByWorkspace'
  >;
  getFolderSubtree: (workspaceId: string, rootFolderId: string) => Promise<FolderDto[]>;
  listFilesByFolderIds: (workspaceId: string, folderIds: string[]) => Promise<FileDto[]>;
};

export type ResolveWritebackBindingIdInput = {
  workspaceId: string;
  fileId: string;
};

export async function resolveWritebackBindingIdUseCase(
  deps: ResolveWritebackBindingIdDeps,
  input: ResolveWritebackBindingIdInput,
): Promise<string> {
  const state = await deps.repository.findFileStateByFileId(input.workspaceId, input.fileId);
  if (state) {
    return state.bindingId;
  }

  const bindings = await deps.repository.findBindingsByWorkspace(input.workspaceId);
  for (const binding of bindings) {
    const subtreeFolders = await deps.getFolderSubtree(input.workspaceId, binding.folderId);
    const folderIds = subtreeFolders.map((folder) => folder.id);
    const files = await deps.listFilesByFolderIds(input.workspaceId, folderIds);
    if (files.some((file) => file.id === input.fileId)) {
      return binding.id;
    }
  }

  throw new NotFoundException('Synced file state not found');
}
