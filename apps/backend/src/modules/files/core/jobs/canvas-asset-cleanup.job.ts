import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { StorageService } from '../../../../storage/storage.service';
import { FilesRepository } from '../../files.repository';
import { cleanupOrphanedCanvasAssetsUseCase } from '../use-cases/write/cleanup-orphaned-canvas-assets.use-case';

@Injectable()
export class CanvasAssetCleanupJob {
  private readonly logger = new Logger(CanvasAssetCleanupJob.name);

  constructor(
    private readonly repository: FilesRepository,
    private readonly storage: StorageService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async run(): Promise<void> {
    const { deletedCount } = await cleanupOrphanedCanvasAssetsUseCase({
      repository: this.repository,
      storage: this.storage,
      logDeleteFailure: (key, error) => {
        this.logger.warn(
          `Failed to delete orphaned canvas asset ${key}`,
          error,
        );
      },
    });

    if (deletedCount > 0) {
      this.logger.log(`Deleted ${deletedCount} orphaned canvas asset(s)`);
    }
  }
}
