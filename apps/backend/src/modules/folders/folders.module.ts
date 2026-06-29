import { Module } from '@nestjs/common';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import { FoldersController } from './folders.controller';
import { FoldersRepository } from './folders.repository';
import { FoldersService } from './folders.service';

@Module({
  controllers: [FoldersController],
  providers: [FoldersService, FoldersRepository, WorkspaceMemberGuard],
  exports: [FoldersService],
})
export class FoldersModule {}
