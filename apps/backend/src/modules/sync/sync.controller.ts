import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import type {
  CreateSyncedFolderBindingResponse,
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  PullSyncedFileResponse,
  RepoConnectionDto,
  SyncedFileStateDto,
  SyncedFolderBindingDto,
  SyncRefreshSummary,
  WritebackPrDto,
} from '@mellon/shared';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocketId } from '../auth/socket-id.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireOwnerGuard } from '../workspaces/guards/require-owner.guard';
import { RequireWorkspaceWriteGuard } from '../workspaces/guards/require-workspace-write.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { CreateRepoConnectionDto } from './dtos/create-repo-connection.dto';
import { CreateSyncedFolderBindingDto } from './dtos/create-synced-folder-binding.dto';
import { WritebackBindingDto } from './dtos/writeback-binding.dto';
import { SyncService } from './sync.service';

@Controller('github-sync')
@UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Get('app')
  getAppInfo(): GithubAppInfoDto {
    return this.syncService.getAppInfo();
  }

  @Get('connections')
  listConnections(@CurrentWorkspace() workspace: WorkspaceContext): Promise<RepoConnectionDto[]> {
    return this.syncService.listConnections(workspace.workspaceId);
  }

  @Post('connections')
  @UseGuards(RequireOwnerGuard)
  createConnection(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: CreateRepoConnectionDto,
  ): Promise<RepoConnectionDto> {
    return this.syncService.createConnection(workspace.workspaceId, dto);
  }

  @Delete('connections/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RequireOwnerGuard)
  deleteConnection(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.syncService.deleteConnection(workspace.workspaceId, id);
  }

  @Get('installations/:installationId/repositories')
  @UseGuards(RequireOwnerGuard)
  listRepositories(
    @Param('installationId', ParseIntPipe) installationId: number,
  ): Promise<GithubRepositoryOption[]> {
    return this.syncService.listRepositories(installationId);
  }

  @Get('installations/:installationId/repositories/:owner/:repo/branches')
  @UseGuards(RequireOwnerGuard)
  listBranches(
    @Param('installationId', ParseIntPipe) installationId: number,
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ): Promise<GithubBranchOption[]> {
    return this.syncService.listBranches(installationId, owner, repo);
  }

  @Post('bindings')
  @UseGuards(RequireOwnerGuard)
  createBinding(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: CreateSyncedFolderBindingDto,
    @SocketId() socketId?: string,
  ): Promise<CreateSyncedFolderBindingResponse> {
    return this.syncService.createBinding(workspace.workspaceId, user.userId, dto, socketId);
  }

  @Get('bindings')
  listBindings(@CurrentWorkspace() workspace: WorkspaceContext): Promise<SyncedFolderBindingDto[]> {
    return this.syncService.listBindings(workspace.workspaceId);
  }

  @Post('bindings/:id/refresh')
  @UseGuards(RequireWorkspaceWriteGuard)
  refreshBinding(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @SocketId() socketId?: string,
  ): Promise<SyncRefreshSummary> {
    return this.syncService.refreshBinding(workspace.workspaceId, id, user.userId, socketId);
  }

  @Get('file-states')
  listFileStates(@CurrentWorkspace() workspace: WorkspaceContext): Promise<SyncedFileStateDto[]> {
    return this.syncService.listFileStates(workspace.workspaceId);
  }

  @Post('file-states/:fileId/pull')
  @UseGuards(RequireWorkspaceWriteGuard)
  pullSyncedFile(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @SocketId() socketId?: string,
  ): Promise<PullSyncedFileResponse> {
    return this.syncService.pullFile(workspace.workspaceId, fileId, user.userId, socketId);
  }

  @Post('file-states/:fileId/keep')
  @UseGuards(RequireWorkspaceWriteGuard)
  keepSyncedFile(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ): Promise<SyncedFileStateDto> {
    return this.syncService.keepFile(workspace.workspaceId, fileId);
  }

  @Post('file-states/:fileId/delete')
  @UseGuards(RequireWorkspaceWriteGuard)
  markSyncedFileDeleted(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ): Promise<SyncedFileStateDto> {
    return this.syncService.markFileDeleted(workspace.workspaceId, fileId);
  }

  @Post('file-states/:fileId/restore')
  @UseGuards(RequireWorkspaceWriteGuard)
  restoreSyncedFile(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ): Promise<SyncedFileStateDto> {
    return this.syncService.restoreFile(workspace.workspaceId, fileId);
  }

  @Delete('bindings/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RequireOwnerGuard)
  unlinkBinding(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.syncService.unlinkBinding(workspace.workspaceId, id);
  }

  @Post('file-states/:fileId/writeback')
  @UseGuards(RequireWorkspaceWriteGuard)
  writebackSyncedFile(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @SocketId() socketId?: string,
  ): Promise<WritebackPrDto> {
    return this.syncService.writebackFile(workspace.workspaceId, fileId, user.userId, socketId);
  }

  @Post('bindings/:id/writeback')
  @UseGuards(RequireWorkspaceWriteGuard)
  writebackSyncedFolderBinding(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WritebackBindingDto,
    @SocketId() socketId?: string,
  ): Promise<WritebackPrDto> {
    return this.syncService.writebackBinding(
      workspace.workspaceId,
      id,
      user.userId,
      dto.fileIds,
      socketId,
    );
  }
}
