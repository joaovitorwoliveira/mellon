import { Injectable, Logger } from '@nestjs/common';

import type {
  ConfirmAssetUploadResponse,
  FileBacklinkDto,
  FileDto,
  FileSearchResult,
  FileWithContentDto,
  FolderDto,
  JsonValue,
  PresignAssetUploadResponse,
  WorkspaceEvent,
} from '@mellon/shared';

import { StorageService } from '../../storage/storage.service';
import { AuthService } from '../auth/auth.service';
import { FoldersService } from '../folders/folders.service';
import { RealtimeService } from '../realtime/realtime.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { toFileWithContentDto } from './core/helpers/to-file-dto.helper';
import { getFileBacklinksUseCase } from './core/use-cases/read/get-file-backlinks.use-case';
import { getFileUseCase } from './core/use-cases/read/get-file.use-case';
import { listFilesUseCase } from './core/use-cases/read/list-files.use-case';
import { searchFilesUseCase } from './core/use-cases/read/search-files.use-case';
import { confirmAssetUploadUseCase } from './core/use-cases/write/confirm-asset-upload.use-case';
import { createFileUseCase } from './core/use-cases/write/create-file.use-case';
import { deleteFileUseCase } from './core/use-cases/write/delete-file.use-case';
import { duplicateFileUseCase } from './core/use-cases/write/duplicate-file.use-case';
import { duplicateFolderUseCase } from './core/use-cases/write/duplicate-folder.use-case';
import { flushCanvasContentUseCase } from './core/use-cases/write/flush-canvas-content.use-case';
import { moveFileUseCase } from './core/use-cases/write/move-file.use-case';
import { presignAssetUploadUseCase } from './core/use-cases/write/presign-asset-upload.use-case';
import { updateFileContentUseCase } from './core/use-cases/write/update-file-content.use-case';
import { updateFileUseCase } from './core/use-cases/write/update-file.use-case';
import type { ConfirmAssetUploadDto, PresignAssetUploadDto } from './dtos/asset-upload.dto';
import type { CreateFileDto } from './dtos/create-file.dto';
import type { MoveFileDto } from './dtos/move-file.dto';
import type { UpdateFileDto } from './dtos/update-file.dto';
import { FilesRepository } from './files.repository';

const SEARCH_RESULT_LIMIT = 8;

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly repository: FilesRepository,
    private readonly foldersService: FoldersService,
    private readonly storage: StorageService,
    private readonly realtime: RealtimeService,
    private readonly workspacesService: WorkspacesService,
    private readonly authService: AuthService,
  ) {}

  private readonly findOwnerPlan = async (workspaceId: string) => {
    const workspace = await this.workspacesService.findById(workspaceId);
    if (!workspace) return null;
    return this.authService.findPlanById(workspace.ownerId);
  };

  private readonly logDeleteFailure = (key: string, error: unknown): void => {
    this.logger.warn(`Failed to delete object ${key}`, error);
  };

  private readonly getFolder = (workspaceId: string, id: string): Promise<FolderDto> =>
    this.foldersService.getFolder(workspaceId, id);

  private readonly emitEvent =
    (workspaceId: string, excludeSocketId?: string | string[]) =>
    (event: WorkspaceEvent): void => {
      this.realtime.emitToWorkspace(workspaceId, event, excludeSocketId);
    };

  create(
    workspaceId: string,
    createdById: string,
    dto: CreateFileDto,
    excludeSocketId?: string,
  ): Promise<FileWithContentDto> {
    return createFileUseCase(
      {
        repository: this.repository,
        getFolder: this.getFolder,
        findOwnerPlan: this.findOwnerPlan,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, createdById, ...dto },
    );
  }

  list(workspaceId: string, folderId?: string): Promise<FileDto[]> {
    return listFilesUseCase({ repository: this.repository }, { workspaceId, folderId });
  }

  async listSiblingFileNames(workspaceId: string, folderId: string | null): Promise<string[]> {
    const files = await this.repository.findManyByWorkspace(workspaceId, folderId);
    return files.map((file) => file.name);
  }

  search(workspaceId: string, query: string): Promise<FileSearchResult[]> {
    return searchFilesUseCase(
      { repository: this.repository },
      { workspaceId, query, limit: SEARCH_RESULT_LIMIT },
    );
  }

  getFile(workspaceId: string, id: string): Promise<FileWithContentDto> {
    return getFileUseCase(
      { repository: this.repository, storage: this.storage },
      { workspaceId, id },
    );
  }

  async findManyByIds(workspaceId: string, ids: string[]): Promise<FileWithContentDto[]> {
    const files = await this.repository.findManyByIds(workspaceId, ids);
    return files.map((file) => toFileWithContentDto(file));
  }

  getBacklinks(workspaceId: string, id: string): Promise<FileBacklinkDto[]> {
    return getFileBacklinksUseCase({ repository: this.repository }, { workspaceId, id });
  }

  update(
    workspaceId: string,
    id: string,
    actorUserId: string,
    dto: UpdateFileDto,
    excludeSocketId?: string,
  ): Promise<FileWithContentDto> {
    return updateFileUseCase(
      {
        repository: this.repository,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId, ...dto },
    );
  }

  move(
    workspaceId: string,
    id: string,
    actorUserId: string,
    dto: MoveFileDto,
    excludeSocketId?: string,
  ): Promise<FileWithContentDto> {
    return moveFileUseCase(
      {
        repository: this.repository,
        getFolder: this.getFolder,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId, folderId: dto.folderId },
    );
  }

  updateContent(
    workspaceId: string,
    id: string,
    content: JsonValue,
    expectedContentVersion: number,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<FileWithContentDto> {
    return updateFileContentUseCase(
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      {
        workspaceId,
        id,
        content,
        expectedContentVersion,
        actorUserId,
      },
    );
  }

  flushCanvasContent(
    workspaceId: string,
    id: string,
    content: JsonValue,
    actorUserId: string,
    excludeSocketIds: string[],
  ): Promise<FileWithContentDto> {
    return flushCanvasContentUseCase(
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
        emitEvent: this.emitEvent(workspaceId, excludeSocketIds),
      },
      { workspaceId, id, content, actorUserId },
    );
  }

  createPresignedGetUrl(key: string): Promise<string> {
    return this.storage.createPresignedGetUrl(key);
  }

  remove(
    workspaceId: string,
    id: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<void> {
    return deleteFileUseCase(
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId },
    );
  }

  duplicate(
    workspaceId: string,
    id: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<FileWithContentDto> {
    return duplicateFileUseCase(
      {
        repository: this.repository,
        findOwnerPlan: this.findOwnerPlan,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId },
    );
  }

  duplicateFolder(
    workspaceId: string,
    rootId: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<FolderDto> {
    return duplicateFolderUseCase(
      {
        filesRepository: this.repository,
        findOwnerPlan: this.findOwnerPlan,
        cloneSubtreeStructure: (ws, id, uid) =>
          this.foldersService.cloneSubtreeStructure(ws, id, uid),
        deleteFolderSubtree: (id) => this.foldersService.deleteSubtree(id),
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, rootId, actorUserId },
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
