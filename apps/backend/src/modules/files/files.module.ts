import { Module } from '@nestjs/common';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import { FoldersModule } from '../folders/folders.module';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [FoldersModule],
  controllers: [FilesController],
  providers: [FilesService, FilesRepository, WorkspaceMemberGuard],
})
export class FilesModule {}
