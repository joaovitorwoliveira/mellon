import { NotFoundException } from '@nestjs/common';
import type { File } from '@prisma/client';

import type { FileWithContentDto, JsonValue } from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import { hydrateCanvasContent, hydrateNoteContent } from '../../helpers/canvas-storage.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type GetFileDeps = {
  repository: Pick<FileRepositoryContract, 'findById'>;
  storage?: Pick<StorageService, 'createPresignedGetUrl'>;
};

export type GetFileInput = { workspaceId: string; id: string };

export async function getFileUseCase(
  deps: GetFileDeps,
  input: GetFileInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }

  const storage = deps.storage;

  if (file.type === 'CANVAS' && storage) {
    const hydrated = await hydrateCanvasContent(file.content as JsonValue, (key) =>
      storage.createPresignedGetUrl(key),
    );
    return toFileWithContentDto(file, hydrated);
  }

  if (file.type === 'NOTE' && storage) {
    const hydrated = await hydrateNoteContent(file.content as JsonValue, (key) =>
      storage.createPresignedGetUrl(key),
    );
    return toFileWithContentDto(file, hydrated);
  }

  return toFileWithContentDto(file);
}
