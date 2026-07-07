import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  computeSearchText,
  type FileContentConflict,
  type FileWithContentDto,
  type JsonValue,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import {
  extractCanvasFileRefs,
  extractNoteAssetRefs,
  findOrphanedAssetKeys,
  hydrateCanvasContent,
  hydrateNoteContent,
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
    const orphanedKeys = findOrphanedAssetKeys(oldRefs, newRefs);
    await Promise.all(
      orphanedKeys.map((key) =>
        deps.storage!.deleteObject(key).catch((error) => {
          deps.logDeleteFailure?.(key, error);
        }),
      ),
    );
  }

  if (file.type === 'NOTE' && deps.storage) {
    const oldRefs = extractNoteAssetRefs(file.content as JsonValue);
    const newRefs = extractNoteAssetRefs(input.content);
    const orphanedKeys = findOrphanedAssetKeys(oldRefs, newRefs);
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
    computeSearchText(file.type, input.content),
  );

  if (!updated) {
    const latest = await deps.repository.findById(input.workspaceId, input.id);
    throw toConflict(latest ?? file);
  }

  const shouldHydrateCanvas = updated.type === 'CANVAS' && deps.storage;
  const shouldHydrateNote = updated.type === 'NOTE' && deps.storage;
  const hydratedContent = shouldHydrateCanvas
    ? await hydrateCanvasContent(updated.content as JsonValue, (key) =>
        deps.storage!.createPresignedGetUrl(key),
      )
    : shouldHydrateNote
      ? await hydrateNoteContent(updated.content as JsonValue, (key) =>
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

  if (shouldHydrateCanvas || shouldHydrateNote) {
    return toFileWithContentDto(updated, hydratedContent);
  }

  return toFileWithContentDto(updated);
}
