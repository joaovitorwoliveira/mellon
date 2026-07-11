import { NotFoundException } from '@nestjs/common';

import type { JsonValue, WorkspaceEvent } from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import { extractCanvasFileRefs, extractNoteAssetRefs } from '../../helpers/canvas-storage.helper';

export type DeleteFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'delete'>;
  storage?: Pick<StorageService, 'deleteObject'>;
  logDeleteFailure?: (key: string, error: unknown) => void;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type DeleteFileInput = {
  workspaceId: string;
  id: string;
  actorUserId: string;
};

export async function deleteFileUseCase(
  deps: DeleteFileDeps,
  input: DeleteFileInput,
): Promise<void> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }

  const storage = deps.storage;

  if (file.type === 'CANVAS' && storage) {
    const refs = extractCanvasFileRefs(file.content as JsonValue);
    await Promise.all(
      Object.values(refs).map((ref) =>
        storage.deleteObject(ref.key).catch((error) => {
          deps.logDeleteFailure?.(ref.key, error);
        }),
      ),
    );
  }

  if (file.type === 'NOTE' && storage) {
    const refs = extractNoteAssetRefs(file.content as JsonValue);
    await Promise.all(
      Object.values(refs).map((ref) =>
        storage.deleteObject(ref.key).catch((error) => {
          deps.logDeleteFailure?.(ref.key, error);
        }),
      ),
    );
  }

  await deps.repository.delete(input.id);
  deps.emitEvent?.({
    type: 'file.deleted',
    workspaceId: input.workspaceId,
    fileId: input.id,
    actorUserId: input.actorUserId,
  });
}
