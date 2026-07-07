import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { RequireOwnerGuard } from './guards/require-owner.guard';
import { RequireWorkspaceWriteGuard } from './guards/require-workspace-write.guard';
import { WorkspaceMemberGuard } from './guards/workspace-member.guard';
import { WorkspacesController } from './workspaces.controller';
import { WorkspacesRepository } from './workspaces.repository';
import { WorkspacesService } from './workspaces.service';

@Module({
  imports: [AuthModule],
  controllers: [WorkspacesController],
  providers: [
    WorkspacesService,
    WorkspacesRepository,
    WorkspaceMemberGuard,
    RequireOwnerGuard,
    RequireWorkspaceWriteGuard,
  ],
  exports: [
    AuthModule,
    WorkspacesService,
    WorkspaceMemberGuard,
    RequireOwnerGuard,
    RequireWorkspaceWriteGuard,
  ],
})
export class WorkspacesModule {}
