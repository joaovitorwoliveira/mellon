import { Injectable } from '@nestjs/common';
import type {
  FileDto,
  FileWithContentDto,
  FolderDto,
  JsonValue,
} from '@mellon/shared';
import { FoldersService } from '../folders/folders.service';
import { getFileUseCase } from './core/use-cases/read/get-file.use-case';
import { listFilesUseCase } from './core/use-cases/read/list-files.use-case';
import { createFileUseCase } from './core/use-cases/write/create-file.use-case';
import { deleteFileUseCase } from './core/use-cases/write/delete-file.use-case';
import { moveFileUseCase } from './core/use-cases/write/move-file.use-case';
import { updateFileContentUseCase } from './core/use-cases/write/update-file-content.use-case';
import { updateFileUseCase } from './core/use-cases/write/update-file.use-case';
import type { CreateFileDto } from './dtos/create-file.dto';
import type { MoveFileDto } from './dtos/move-file.dto';
import type { UpdateFileDto } from './dtos/update-file.dto';
import { FilesRepository } from './files.repository';

@Injectable()
export class FilesService {
  constructor(
    private readonly repository: FilesRepository,
    private readonly foldersService: FoldersService,
  ) {}

  private readonly getFolder = (
    workspaceId: string,
    id: string,
  ): Promise<FolderDto> => this.foldersService.getFolder(workspaceId, id);

  create(
    workspaceId: string,
    createdById: string,
    dto: CreateFileDto,
  ): Promise<FileWithContentDto> {
    return createFileUseCase(
      { repository: this.repository, getFolder: this.getFolder },
      { workspaceId, createdById, ...dto },
    );
  }

  list(workspaceId: string, folderId?: string): Promise<FileDto[]> {
    return listFilesUseCase(
      { repository: this.repository },
      { workspaceId, folderId },
    );
  }

  getFile(workspaceId: string, id: string): Promise<FileWithContentDto> {
    return getFileUseCase(
      { repository: this.repository },
      { workspaceId, id },
    );
  }

  update(
    workspaceId: string,
    id: string,
    dto: UpdateFileDto,
  ): Promise<FileWithContentDto> {
    return updateFileUseCase(
      { repository: this.repository },
      { workspaceId, id, ...dto },
    );
  }

  move(
    workspaceId: string,
    id: string,
    dto: MoveFileDto,
  ): Promise<FileWithContentDto> {
    return moveFileUseCase(
      { repository: this.repository, getFolder: this.getFolder },
      { workspaceId, id, folderId: dto.folderId },
    );
  }

  updateContent(
    workspaceId: string,
    id: string,
    content: JsonValue,
  ): Promise<FileWithContentDto> {
    return updateFileContentUseCase(
      { repository: this.repository },
      { workspaceId, id, content },
    );
  }

  remove(workspaceId: string, id: string): Promise<void> {
    return deleteFileUseCase(
      { repository: this.repository },
      { workspaceId, id },
    );
  }
}
