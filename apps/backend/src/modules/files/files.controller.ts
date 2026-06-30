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
import type { FileDto, FileWithContentDto } from '@mellon/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { CreateFileDto } from './dtos/create-file.dto';
import { MoveFileDto } from './dtos/move-file.dto';
import {
  ConfirmAssetUploadDto,
  PresignAssetUploadDto,
} from './dtos/asset-upload.dto';
import { UpdateFileContentDto } from './dtos/update-file-content.dto';
import { UpdateFileDto } from './dtos/update-file.dto';
import { FilesService } from './files.service';

@Controller('files')
@UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: CreateFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.create(workspace.workspaceId, user.userId, dto);
  }

  @Get()
  list(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Query('folderId', new ParseUUIDPipe({ optional: true }))
    folderId?: string,
  ): Promise<FileDto[]> {
    return this.filesService.list(workspace.workspaceId, folderId);
  }

  @Get(':id')
  getFile(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.getFile(workspace.workspaceId, id);
  }

  @Patch(':id')
  update(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.update(workspace.workspaceId, id, dto);
  }

  @Patch(':id/move')
  move(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.move(workspace.workspaceId, id, dto);
  }

  @Patch(':id/content')
  updateContent(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileContentDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.updateContent(
      workspace.workspaceId,
      id,
      dto.content,
    );
  }

  @Post(':id/assets/presign')
  presignAssetUpload(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PresignAssetUploadDto,
  ) {
    return this.filesService.presignAssetUpload(workspace.workspaceId, id, dto);
  }

  @Post(':id/assets/confirm')
  confirmAssetUpload(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmAssetUploadDto,
  ) {
    return this.filesService.confirmAssetUpload(workspace.workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.filesService.remove(workspace.workspaceId, id);
  }
}
