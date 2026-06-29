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
import { CreateFileDto } from './dtos/create-file.dto';
import { MoveFileDto } from './dtos/move-file.dto';
import { UpdateFileContentDto } from './dtos/update-file-content.dto';
import { UpdateFileDto } from './dtos/update-file.dto';
import { FilesService } from './files.service';

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.create(user.userId, dto);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('folderId', new ParseUUIDPipe({ optional: true }))
    folderId?: string,
  ): Promise<FileDto[]> {
    return this.filesService.list(user.userId, folderId);
  }

  @Get(':id')
  getFile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileWithContentDto> {
    return this.filesService.getFile(user.userId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.update(user.userId, id, dto);
  }

  @Patch(':id/move')
  move(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MoveFileDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.move(user.userId, id, dto);
  }

  @Patch(':id/content')
  updateContent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFileContentDto,
  ): Promise<FileWithContentDto> {
    return this.filesService.updateContent(user.userId, id, dto.content);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.filesService.remove(user.userId, id);
  }
}
