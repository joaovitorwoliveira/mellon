import { forwardRef, Module } from '@nestjs/common';

import { StorageModule } from '../../storage/storage.module';
import { FoldersModule } from '../folders/folders.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { CanvasAssetCleanupJob } from './core/jobs/canvas-asset-cleanup.job';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [FoldersModule, WorkspacesModule, StorageModule, forwardRef(() => RealtimeModule)],
  controllers: [FilesController],
  providers: [FilesService, FilesRepository, CanvasAssetCleanupJob],
  exports: [FilesService],
})
export class FilesModule {}
