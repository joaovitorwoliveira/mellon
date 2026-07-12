import type { FileDto, FolderDto, SyncedFileStateDto, WritebackPrRef } from '@mellon/shared';

import type { FileContentVersionRecord } from '../../../../files/types';
import type { SyncedFolderBindingRepositoryContract } from '../../../types';
import { deriveAddedFileStates } from '../../helpers/derive-added-file-states.helper';
import { deriveEffectiveDivergence } from '../../helpers/derive-divergence.helper';
import { toSyncedFileStateDto } from '../../helpers/to-synced-file-state-dto.helper';
import { toWritebackPrRef } from '../../helpers/to-writeback-pr-dto.helper';

export type ListSyncedFileStatesDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract,
    'findFileStatesByWorkspace' | 'findBindingsByWorkspace' | 'findWritebackPrsByIds'
  >;
  getFolderSubtree: (workspaceId: string, rootFolderId: string) => Promise<FolderDto[]>;
  listFilesByFolderIds: (workspaceId: string, folderIds: string[]) => Promise<FileDto[]>;
  getFileContentVersions: (fileIds: string[]) => Promise<FileContentVersionRecord[]>;
};

export async function listSyncedFileStatesUseCase(
  deps: ListSyncedFileStatesDeps,
  workspaceId: string,
): Promise<SyncedFileStateDto[]> {
  const [rows, bindings] = await Promise.all([
    deps.repository.findFileStatesByWorkspace(workspaceId),
    deps.repository.findBindingsByWorkspace(workspaceId),
  ]);

  const contentVersions = await deps.getFileContentVersions(rows.map((row) => row.fileId));
  const contentVersionByFileId = new Map(
    contentVersions.map((record) => [record.id, record.contentVersion]),
  );
  const persistedFileIds = new Set(rows.map((row) => row.fileId));

  const writebackPrIds = [
    ...new Set(
      rows
        .map((row) => row.writebackPrId)
        .filter((id): id is string => id !== null && id !== undefined),
    ),
  ];
  const writebackPrs = await deps.repository.findWritebackPrsByIds(writebackPrIds);
  const writebackPrRefById = new Map<string, WritebackPrRef>(
    writebackPrs.map((pr) => [pr.id, toWritebackPrRef(pr)]),
  );

  const editedStates = rows.map((row) => {
    const writebackPr = row.writebackPrId
      ? (writebackPrRefById.get(row.writebackPrId) ?? null)
      : null;
    const contentVersion = contentVersionByFileId.get(row.fileId);
    if (contentVersion === undefined) {
      return toSyncedFileStateDto(row, writebackPr);
    }
    const effectiveDivergence = deriveEffectiveDivergence({
      storedDivergence: row.divergence,
      contentVersion,
      syncedContentVersion: row.syncedContentVersion,
    });
    return toSyncedFileStateDto({ ...row, divergence: effectiveDivergence }, writebackPr);
  });

  const addedStates: SyncedFileStateDto[] = [];
  for (const binding of bindings) {
    const subtreeFolders = await deps.getFolderSubtree(workspaceId, binding.folderId);
    const folderIds = subtreeFolders.map((folder) => folder.id);
    const subtreeFiles = await deps.listFilesByFolderIds(workspaceId, folderIds);
    addedStates.push(
      ...deriveAddedFileStates({ binding, subtreeFolders, subtreeFiles, persistedFileIds }),
    );
  }

  return [...editedStates, ...addedStates];
}
