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
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  RepoConnectionDto,
} from '@mellon/shared';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireOwnerGuard } from '../workspaces/guards/require-owner.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { CreateRepoConnectionDto } from './dtos/create-repo-connection.dto';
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
}
