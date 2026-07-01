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
import type { FolderDto, FolderTreeNode } from '@mellon/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocketId } from '../auth/socket-id.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireWorkspaceWriteGuard } from '../workspaces/guards/require-workspace-write.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { CreateFolderDto } from './dtos/create-folder.dto';
import { MoveFolderDto } from './dtos/move-folder.dto';
import { UpdateFolderDto } from './dtos/update-folder.dto';
import { FoldersService } from './folders.service';

@Controller('folders')
@UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
export class FoldersController {
  constructor(private readonly foldersService: FoldersService) {}

  @Post()
  @UseGuards(RequireWorkspaceWriteGuard)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: CreateFolderDto,
    @SocketId() socketId?: string,
  ): Promise<FolderDto> {
    return this.foldersService.create(
      workspace.workspaceId,
      user.userId,
      dto,
      socketId,
    );
  }

  @Get()
  list(@CurrentWorkspace() workspace: WorkspaceContext): Promise<FolderDto[]> {
    return this.foldersService.list(workspace.workspaceId);
  }

  @Get(':id')
  getFolder(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderDto> {
    return this.foldersService.getFolder(workspace.workspaceId, id);
  }

  @Get(':id/tree')
  getTree(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderTreeNode> {
    return this.foldersService.getTree(workspace.workspaceId, id);
  }

  @Get(':id/breadcrumb')
  getBreadcrumb(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderDto[]> {
    return this.foldersService.getBreadcrumb(workspace.workspaceId, id);
  }

  @Patch(':id')
  @UseGuards(RequireWorkspaceWriteGuard)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFolderDto,
    @SocketId() socketId?: string,
  ): Promise<FolderDto> {
    return this.foldersService.update(
      workspace.workspaceId,
      id,
      user.userId,
      dto,
      socketId,
    );
  }

  @Patch(':id/move')
  @UseGuards(RequireWorkspaceWriteGuard)
  move(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveFolderDto,
    @SocketId() socketId?: string,
  ): Promise<FolderDto> {
    return this.foldersService.move(
      workspace.workspaceId,
      id,
      user.userId,
      dto,
      socketId,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RequireWorkspaceWriteGuard)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @SocketId() socketId?: string,
  ): Promise<void> {
    return this.foldersService.remove(
      workspace.workspaceId,
      id,
      user.userId,
      socketId,
    );
  }
}
