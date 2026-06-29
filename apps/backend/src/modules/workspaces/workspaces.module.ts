import { Module } from '@nestjs/common';
import { RequireOwnerGuard } from './guards/require-owner.guard';
import { WorkspaceMemberGuard } from './guards/workspace-member.guard';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesRepository } from './workspaces.repository';
import { WorkspacesService } from './workspaces.service';

@Module({
  controllers: [WorkspacesController],
  providers: [
    WorkspacesService,
    WorkspacesRepository,
    WorkspaceMemberGuard,
    RequireOwnerGuard,
  ],
  exports: [
    WorkspacesService,
    WorkspacesRepository,
    WorkspaceMemberGuard,
    RequireOwnerGuard,
  ],
})
export class WorkspacesModule {}
