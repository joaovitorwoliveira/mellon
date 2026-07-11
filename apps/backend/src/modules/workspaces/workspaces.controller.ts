import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import type { Locale, WorkspaceDto, WorkspaceMemberDto } from '@mellon/shared';

import { RequestLocale } from '../../common/decorators/request-locale.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from './decorators/current-workspace.decorator';
import { CreateWorkspaceDto } from './dtos/create-workspace.dto';
import { UpdateMemberRoleDto } from './dtos/update-member-role.dto';
import { UpdateWorkspaceDto } from './dtos/update-workspace.dto';
import { RequireOwnerGuard } from './guards/require-owner.guard';
import { WorkspaceMemberGuard } from './guards/workspace-member.guard';
import type { WorkspaceContext } from './types';
import { WorkspacesService } from './workspaces.service';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWorkspaceDto,
    @RequestLocale() locale: Locale,
  ): Promise<WorkspaceDto> {
    return this.workspacesService.create(user.userId, dto, locale);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  list(@CurrentUser() user: AuthenticatedUser): Promise<WorkspaceDto[]> {
    return this.workspacesService.list(user.userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WorkspaceDto> {
    return this.workspacesService.get(id, user.userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWorkspaceDto,
  ): Promise<WorkspaceDto> {
    return this.workspacesService.update(id, user.userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.workspacesService.remove(id);
  }

  @Get(':id/members')
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
  listMembers(@CurrentWorkspace() workspace: WorkspaceContext): Promise<WorkspaceMemberDto[]> {
    return this.workspacesService.listMembers(workspace.workspaceId);
  }

  @Delete(':id/members/me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
  leave(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
  ): Promise<void> {
    return this.workspacesService.leave(workspace.workspaceId, user.userId);
  }

  @Delete(':id/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  removeMember(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    return this.workspacesService.removeMember(workspace.workspaceId, userId);
  }

  @Patch(':id/members/:userId')
  @UseGuards(JwtAuthGuard, WorkspaceMemberGuard, RequireOwnerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  updateMemberRole(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: UpdateMemberRoleDto,
  ): Promise<void> {
    return this.workspacesService.updateMemberRole(workspace.workspaceId, userId, dto.role);
  }
}
