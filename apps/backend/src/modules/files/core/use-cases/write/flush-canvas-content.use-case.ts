import { NotFoundException } from '@nestjs/common';

import {
  computeSearchText,
  type FileWithContentDto,
  type JsonValue,
  type WorkspaceEvent,
} from '@mellon/shared';

import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import {
  extractCanvasFileRefs,
  findOrphanedAssetKeys,
  hydrateCanvasContent,
} from '../../helpers/canvas-storage.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type FlushCanvasContentDeps = {
  repository: Pick<FileRepositoryContract, 'findById' | 'updateCanvasContent'>;
  storage: Pick<StorageService, 'deleteObject' | 'createPresignedGetUrl'>;
  logDeleteFailure: (key: string, error: unknown) => void;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type FlushCanvasContentInput = {
  workspaceId: string;
  id: string;
  content: JsonValue;
  actorUserId: string;
};

export async function flushCanvasContentUseCase(
  deps: FlushCanvasContentDeps,
  input: FlushCanvasContentInput,
): Promise<FileWithContentDto> {
  const file = await deps.repository.findById(input.workspaceId, input.id);
  if (!file) throw new NotFoundException('File not found');
  if (file.type !== 'CANVAS') throw new NotFoundException('Canvas file not found');

  const oldRefs = extractCanvasFileRefs(file.content as JsonValue);
  const newRefs = extractCanvasFileRefs(input.content);
  const orphanedKeys = findOrphanedAssetKeys(oldRefs, newRefs);
  await Promise.all(
    orphanedKeys.map((key) =>
      deps.storage.deleteObject(key).catch((error) => {
        deps.logDeleteFailure(key, error);
      }),
    ),
  );

  const updated = await deps.repository.updateCanvasContent(
    input.id,
    input.content,
    computeSearchText(file.type, input.content),
  );
  const hydratedContent = await hydrateCanvasContent(updated.content as JsonValue, (key) =>
    deps.storage.createPresignedGetUrl(key),
  );

  deps.emitEvent?.({
    type: 'file.content.updated',
    workspaceId: input.workspaceId,
    fileId: input.id,
    content: hydratedContent,
    updatedAt: updated.updatedAt.toISOString(),
    contentVersion: updated.contentVersion,
    actorUserId: input.actorUserId,
  });

  return toFileWithContentDto(updated, hydratedContent);
}
