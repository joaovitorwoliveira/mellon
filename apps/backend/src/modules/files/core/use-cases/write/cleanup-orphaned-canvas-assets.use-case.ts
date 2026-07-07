import { CANVAS_ASSET_PREFIX } from '../../../../../storage/core/helpers/object-key.helper';
import type { StorageService } from '../../../../../storage/storage.service';
import type { FileRepositoryContract } from '../../../types';
import { extractCanvasFileRefs, extractNoteAssetRefs } from '../../helpers/canvas-storage.helper';

const ORPHAN_GRACE_PERIOD_MS = 24 * 60 * 60 * 1000;

export type CleanupOrphanedCanvasAssetsDeps = {
  repository: Pick<FileRepositoryContract, 'findAllAssetBearingContents'>;
  storage: Pick<StorageService, 'listObjects' | 'deleteObject'>;
  logDeleteFailure?: (key: string, error: unknown) => void;
  now?: () => Date;
};

export type CleanupOrphanedCanvasAssetsResult = {
  deletedCount: number;
};

export async function cleanupOrphanedCanvasAssetsUseCase(
  deps: CleanupOrphanedCanvasAssetsDeps,
): Promise<CleanupOrphanedCanvasAssetsResult> {
  const contents = await deps.repository.findAllAssetBearingContents();
  const referencedKeys = new Set<string>();
  for (const { content } of contents) {
    for (const ref of Object.values(extractCanvasFileRefs(content))) {
      referencedKeys.add(ref.key);
    }
    for (const ref of Object.values(extractNoteAssetRefs(content))) {
      referencedKeys.add(ref.key);
    }
  }

  const objects = await deps.storage.listObjects(CANVAS_ASSET_PREFIX);
  const cutoff = (deps.now?.() ?? new Date()).getTime() - ORPHAN_GRACE_PERIOD_MS;

  const orphaned = objects.filter(
    (object) => !referencedKeys.has(object.key) && object.lastModified.getTime() < cutoff,
  );

  await Promise.all(
    orphaned.map((object) =>
      deps.storage.deleteObject(object.key).catch((error) => {
        deps.logDeleteFailure?.(object.key, error);
      }),
    ),
  );

  return { deletedCount: orphaned.length };
}
