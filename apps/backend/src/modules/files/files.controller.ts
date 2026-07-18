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
  Query,
  UseGuards,
} from '@nestjs/common';

import type {
  FileBacklinkDto,
  FileDto,
  FileSearchResult,
  FileWithContentDto,
  FolderDto,
} from '@mellon/shared';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocketId } from '../auth/socket-id.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireWorkspaceWriteGuard } from '../workspaces/guards/require-workspace-write.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { ConfirmAssetUploadDto, PresignAssetUploadDto } from './dtos/asset-upload.dto';
import { CreateFileDto } from './dtos/create-file.dto';
import { MoveFileDto } from './dtos/move-file.dto';
import { SearchFilesDto } from './dtos/search-files.dto';
import { UpdateFileContentDto } from './dtos/update-file-content.dto';
import { UpdateFileDto } from './dtos/update-file.dto';
import { FilesService } from './files.service';

@Controller('files')
@UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @UseGuards(RequireWorkspaceWriteGuard)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: CreateFileDto,
    @SocketId() socketId?: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.create(workspace.workspaceId, user.userId, dto, socketId);
  }

  @Get()
  list(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Query('folderId', new ParseUUIDPipe({ optional: true }))
    folderId?: string,
  ): Promise<FileDto[]> {
    return this.filesService.list(workspace.workspaceId, folderId);
  }

  @Get('search')
  search(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Query() dto: SearchFilesDto,
  ): Promise<FileSearchResult[]> {
    return this.filesService.search(workspace.workspaceId, dto.q);
  }

  @Get(':id/backlinks')
  getBacklinks(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileBacklinkDto[]> {
    return this.filesService.getBacklinks(workspace.workspaceId, id);
  }

  @Get(':id')
  getFile(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.getFile(workspace.workspaceId, id);
  }

  @Patch(':id')
  @UseGuards(RequireWorkspaceWriteGuard)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileDto,
    @SocketId() socketId?: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.update(workspace.workspaceId, id, user.userId, dto, socketId);
  }

  @Patch(':id/move')
  @UseGuards(RequireWorkspaceWriteGuard)
  move(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveFileDto,
    @SocketId() socketId?: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.move(workspace.workspaceId, id, user.userId, dto, socketId);
  }

  @Patch(':id/content')
  @UseGuards(RequireWorkspaceWriteGuard)
  updateContent(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileContentDto,
    @SocketId() socketId?: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.updateContent(
      workspace.workspaceId,
      id,
      dto.content,
      dto.expectedContentVersion,
      user.userId,
      socketId,
    );
  }

  @Post(':id/duplicate')
  @UseGuards(RequireWorkspaceWriteGuard)
  duplicate(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @SocketId() socketId?: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.duplicate(workspace.workspaceId, id, user.userId, socketId);
  }

  @Post('duplicate-folder/:id')
  @UseGuards(RequireWorkspaceWriteGuard)
  duplicateFolder(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @SocketId() socketId?: string,
  ): Promise<FolderDto> {
    return this.filesService.duplicateFolder(workspace.workspaceId, id, user.userId, socketId);
  }

  @Post(':id/assets/presign')
  @UseGuards(RequireWorkspaceWriteGuard)
  presignAssetUpload(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PresignAssetUploadDto,
  ) {
    return this.filesService.presignAssetUpload(workspace.workspaceId, id, dto);
  }

  @Post(':id/assets/confirm')
  @UseGuards(RequireWorkspaceWriteGuard)
  confirmAssetUpload(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmAssetUploadDto,
  ) {
    return this.filesService.confirmAssetUpload(workspace.workspaceId, id, dto);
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
    return this.filesService.remove(workspace.workspaceId, id, user.userId, socketId);
  }
}
