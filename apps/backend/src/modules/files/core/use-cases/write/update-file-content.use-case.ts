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
import { syncFileLinksForContent } from '../../helpers/sync-file-links.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type UpdateFileContentDeps = {
  repository: Pick<
    FileRepositoryContract,
    'findById' | 'updateContent' | 'findManyIdsInWorkspace' | 'replaceSourceFileLinks'
  >;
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

  const storage = deps.storage;

  if (file.type === 'CANVAS' && storage) {
    const oldRefs = extractCanvasFileRefs(file.content as JsonValue);
    const newRefs = extractCanvasFileRefs(input.content);
    const orphanedKeys = findOrphanedAssetKeys(oldRefs, newRefs);
    await Promise.all(
      orphanedKeys.map((key) =>
        storage.deleteObject(key).catch((error) => {
          deps.logDeleteFailure?.(key, error);
        }),
      ),
    );
  }

  if (file.type === 'NOTE' && storage) {
    const oldRefs = extractNoteAssetRefs(file.content as JsonValue);
    const newRefs = extractNoteAssetRefs(input.content);
    const orphanedKeys = findOrphanedAssetKeys(oldRefs, newRefs);
    await Promise.all(
      orphanedKeys.map((key) =>
        storage.deleteObject(key).catch((error) => {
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

  await syncFileLinksForContent(deps.repository, {
    workspaceId: input.workspaceId,
    sourceFileId: input.id,
    fileType: file.type,
    previousContent: file.content as JsonValue,
    nextContent: input.content,
  });

  const shouldHydrateCanvas = updated.type === 'CANVAS' && Boolean(storage);
  const shouldHydrateNote = updated.type === 'NOTE' && Boolean(storage);
  const hydratedContent =
    updated.type === 'CANVAS' && storage
      ? await hydrateCanvasContent(updated.content as JsonValue, (key) =>
          storage.createPresignedGetUrl(key),
        )
      : updated.type === 'NOTE' && storage
        ? await hydrateNoteContent(updated.content as JsonValue, (key) =>
            storage.createPresignedGetUrl(key),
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
