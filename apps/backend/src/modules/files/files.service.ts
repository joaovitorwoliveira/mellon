import { Injectable, Logger } from '@nestjs/common';
import type {
  ConfirmAssetUploadResponse,
  FileDto,
  FileWithContentDto,
  FolderDto,
  JsonValue,
  PresignAssetUploadResponse,
} from '@mellon/shared';
import { StorageService } from '../../storage/storage.service';
import { FoldersService } from '../folders/folders.service';
import { getFileUseCase } from './core/use-cases/read/get-file.use-case';
import { listFilesUseCase } from './core/use-cases/read/list-files.use-case';
import { confirmAssetUploadUseCase } from './core/use-cases/write/confirm-asset-upload.use-case';
import { createFileUseCase } from './core/use-cases/write/create-file.use-case';
import { deleteFileUseCase } from './core/use-cases/write/delete-file.use-case';
import { moveFileUseCase } from './core/use-cases/write/move-file.use-case';
import { presignAssetUploadUseCase } from './core/use-cases/write/presign-asset-upload.use-case';
import { updateFileContentUseCase } from './core/use-cases/write/update-file-content.use-case';
import { updateFileUseCase } from './core/use-cases/write/update-file.use-case';
import type { ConfirmAssetUploadDto } from './dtos/asset-upload.dto';
import type { PresignAssetUploadDto } from './dtos/asset-upload.dto';
import type { CreateFileDto } from './dtos/create-file.dto';
import type { MoveFileDto } from './dtos/move-file.dto';
import type { UpdateFileDto } from './dtos/update-file.dto';
import { FilesRepository } from './files.repository';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly repository: FilesRepository,
    private readonly foldersService: FoldersService,
    private readonly storage: StorageService,
  ) {}

  private readonly logDeleteFailure = (key: string, error: unknown): void => {
    this.logger.warn(`Failed to delete object ${key}`, error);
  };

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
      { repository: this.repository, storage: this.storage },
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
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
      },
      { workspaceId, id, content },
    );
  }

  remove(workspaceId: string, id: string): Promise<void> {
    return deleteFileUseCase(
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
      },
      { workspaceId, id },
    );
  }

  presignAssetUpload(
    workspaceId: string,
    mellonFileId: string,
    dto: PresignAssetUploadDto,
  ): Promise<PresignAssetUploadResponse> {
    return presignAssetUploadUseCase(
      { repository: this.repository, storage: this.storage },
      { workspaceId, mellonFileId, body: dto },
    );
  }

  confirmAssetUpload(
    workspaceId: string,
    mellonFileId: string,
    dto: ConfirmAssetUploadDto,
  ): Promise<ConfirmAssetUploadResponse> {
    return confirmAssetUploadUseCase(
      { repository: this.repository, storage: this.storage },
      { workspaceId, mellonFileId, body: dto },
    );
  }
}
