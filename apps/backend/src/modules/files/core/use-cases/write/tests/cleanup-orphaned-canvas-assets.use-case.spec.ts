import { cleanupOrphanedCanvasAssetsUseCase } from '../cleanup-orphaned-canvas-assets.use-case';

const NOW = new Date('2026-07-01T00:00:00.000Z');
const HOUR_MS = 60 * 60 * 1000;

describe('cleanupOrphanedCanvasAssetsUseCase', () => {
  it('deletes unreferenced objects older than the grace period', async () => {
    const findAllAssetBearingContents = jest.fn().mockResolvedValue([
      {
        content: {
          files: {
            a: { key: 'workspaces/w1/files/f1/a.png', mimeType: 'image/png' },
          },
        },
      },
    ]);
    const listObjects = jest.fn().mockResolvedValue([
      {
        key: 'workspaces/w1/files/f1/a.png',
        lastModified: new Date(NOW.getTime() - 48 * HOUR_MS),
      },
      {
        key: 'workspaces/w1/files/f1/orphan-old.png',
        lastModified: new Date(NOW.getTime() - 48 * HOUR_MS),
      },
      {
        key: 'workspaces/w1/files/f1/orphan-recent.png',
        lastModified: new Date(NOW.getTime() - HOUR_MS),
      },
    ]);
    const deleteObject = jest.fn().mockResolvedValue(undefined);

    const result = await cleanupOrphanedCanvasAssetsUseCase({
      repository: { findAllAssetBearingContents },
      storage: { listObjects, deleteObject },
      now: () => NOW,
    });

    expect(deleteObject).toHaveBeenCalledTimes(1);
    expect(deleteObject).toHaveBeenCalledWith('workspaces/w1/files/f1/orphan-old.png');
    expect(result).toEqual({ deletedCount: 1 });
  });

  it('logs and continues when a delete fails', async () => {
    const findAllAssetBearingContents = jest.fn().mockResolvedValue([]);
    const listObjects = jest.fn().mockResolvedValue([
      {
        key: 'workspaces/w1/files/f1/orphan.png',
        lastModified: new Date(NOW.getTime() - 48 * HOUR_MS),
      },
    ]);
    const deleteObject = jest.fn().mockRejectedValue(new Error('boom'));
    const logDeleteFailure = jest.fn();

    const result = await cleanupOrphanedCanvasAssetsUseCase({
      repository: { findAllAssetBearingContents },
      storage: { listObjects, deleteObject },
      logDeleteFailure,
      now: () => NOW,
    });

    expect(logDeleteFailure).toHaveBeenCalledWith(
      'workspaces/w1/files/f1/orphan.png',
      expect.any(Error),
    );
    expect(result).toEqual({ deletedCount: 1 });
  });
});
