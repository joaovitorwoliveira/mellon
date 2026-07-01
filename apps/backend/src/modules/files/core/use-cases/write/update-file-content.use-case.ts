import { ConflictException, NotFoundException } from '@nestjs/common';

import type {
  FileContentConflict,
  FileWithContentDto,
  JsonValue,
  WorkspaceEvent,
} from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import {
  extractCanvasFileRefs,
  findOrphanedCanvasKeys,
  hydrateCanvasContent,
} from '../../helpers/canvas-storage.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type UpdateFileContentDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'updateContent'>;
  storage?: Pick<StorageService, 'deleteObject' | 'createPresignedGetUrl'>;
  logDeleteFailure?: (key: string, error: unknown) => void;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type UpdateFileContentInput = {
  workspaceId: string;
  id: string;
  content: JsonValue;
  expectedContentVersion: number;
  actorUserId: string;
};

function toConflict(file: {
  content: unknown;
  updatedAt: Date;
  contentVersion: number;
}): ConflictException {
  return new ConflictException({
    content: file.content as JsonValue,
    updatedAt: file.updatedAt.toISOString(),
    contentVersion: file.contentVersion,
  } satisfies FileContentConflict);
}

export async function updateFileContentUseCase(
  deps: UpdateFileContentDeps,
  input: UpdateFileContentInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) {
    throw new NotFoundException('File not found');
  }

  if (file.contentVersion !== input.expectedContentVersion) {
    throw toConflict(file);
  }

  if (file.type === 'CANVAS' && deps.storage) {
    const oldRefs = extractCanvasFileRefs(file.content as JsonValue);
    const newRefs = extractCanvasFileRefs(input.content);
    const orphanedKeys = findOrphanedCanvasKeys(oldRefs, newRefs);
    await Promise.all(
      orphanedKeys.map((key) =>
        deps.storage!.deleteObject(key).catch((error) => {
          deps.logDeleteFailure?.(key, error);
        }),
      ),
    );
  }

  const updated = await deps.repository.updateContent(
    input.id,
    input.content,
    input.expectedContentVersion,
  );

  if (!updated) {
    const latest = await deps.repository.findById(input.workspaceId, input.id);
    throw toConflict(latest ?? file);
  }

  const shouldHydrate = updated.type === 'CANVAS' && deps.storage;
  const hydratedContent = shouldHydrate
    ? await hydrateCanvasContent(updated.content as JsonValue, (key) =>
        deps.storage!.createPresignedGetUrl(key),
      )
    : (updated.content as JsonValue);

  deps.emitEvent?.({
    type: 'file.content.updated',
    workspaceId: input.workspaceId,
    fileId: input.id,
    content: hydratedContent,
    updatedAt: updated.updatedAt.toISOString(),
    contentVersion: updated.contentVersion,
    actorUserId: input.actorUserId,
  });

  if (shouldHydrate) {
    return toFileWithContentDto(updated, hydratedContent);
  }

  return toFileWithContentDto(updated);
}
