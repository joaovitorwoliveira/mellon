import { Module } from '@nestjs/common';
import { StorageModule } from '../../storage/storage.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { FoldersModule } from '../folders/folders.module';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [FoldersModule, WorkspacesModule, StorageModule, RealtimeModule],
  controllers: [FilesController],
  providers: [FilesService, FilesRepository],
})
export class FilesModule {}
