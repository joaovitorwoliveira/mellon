import { NotFoundException } from '@nestjs/common';
import type { JsonValue } from '@mellon/shared';
import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import { extractCanvasFileRefs } from '../../helpers/canvas-storage.helper';

export type DeleteFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'delete'>;
  storage?: Pick<StorageService, 'deleteObject'>;
  logDeleteFailure?: (key: string, error: unknown) => void;
};

export type DeleteFileInput = { workspaceId: string; id: string };

export async function deleteFileUseCase(
  deps: DeleteFileDeps,
  input: DeleteFileInput,
): Promise<void> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }

  if (file.type === 'CANVAS' && deps.storage) {
    const refs = extractCanvasFileRefs(file.content as JsonValue);
    await Promise.all(
      Object.values(refs).map((ref) =>
        deps.storage!.deleteObject(ref.key).catch((error) => {
          deps.logDeleteFailure?.(ref.key, error);
        }),
      ),
    );
  }

  await deps.repository.delete(input.id);
}
