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
import type { AuthenticatedUser } from '../auth/types';
import { CreateFolderDto } from './dtos/create-folder.dto';
import { MoveFolderDto } from './dtos/move-folder.dto';
import { UpdateFolderDto } from './dtos/update-folder.dto';
import { FoldersService } from './folders.service';

@Controller('folders')
@UseGuards(JwtAuthGuard)
export class FoldersController {
  constructor(private readonly foldersService: FoldersService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFolderDto,
  ): Promise<FolderDto> {
    return this.foldersService.create(user.userId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<FolderDto[]> {
    return this.foldersService.list(user.userId);
  }

  @Get(':id')
  getFolder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderDto> {
    return this.foldersService.getFolder(user.userId, id);
  }

  @Get(':id/tree')
  getTree(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderTreeNode> {
    return this.foldersService.getTree(user.userId, id);
  }

  @Get(':id/breadcrumb')
  getBreadcrumb(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FolderDto[]> {
    return this.foldersService.getBreadcrumb(user.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFolderDto,
  ): Promise<FolderDto> {
    return this.foldersService.update(user.userId, id, dto);
  }

  @Patch(':id/move')
  move(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveFolderDto,
  ): Promise<FolderDto> {
    return this.foldersService.move(user.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.foldersService.remove(user.userId, id);
  }
}
