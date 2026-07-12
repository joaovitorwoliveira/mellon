import { Injectable } from '@nestjs/common';

import type { FolderDto, FolderTreeNode, WorkspaceEvent } from '@mellon/shared';

import { RealtimeService } from '../realtime/realtime.service';
import { toFolderDto } from './core/helpers/to-folder-dto.helper';
import { getFolderBreadcrumbUseCase } from './core/use-cases/read/get-folder-breadcrumb.use-case';
import { getFolderTreeUseCase } from './core/use-cases/read/get-folder-tree.use-case';
import { getFolderUseCase } from './core/use-cases/read/get-folder.use-case';
import { listFoldersUseCase } from './core/use-cases/read/list-folders.use-case';
import {
  cloneSubtreeStructureUseCase,
  type CloneSubtreeStructureResult,
} from './core/use-cases/write/clone-subtree-structure.use-case';
import { createFolderUseCase } from './core/use-cases/write/create-folder.use-case';
import { deleteFolderUseCase } from './core/use-cases/write/delete-folder.use-case';
import { moveFolderUseCase } from './core/use-cases/write/move-folder.use-case';
import { updateFolderUseCase } from './core/use-cases/write/update-folder.use-case';
import type { CreateFolderDto } from './dtos/create-folder.dto';
import type { MoveFolderDto } from './dtos/move-folder.dto';
import type { UpdateFolderDto } from './dtos/update-folder.dto';
import { FoldersRepository } from './folders.repository';

@Injectable()
export class FoldersService {
  constructor(
    private readonly repository: FoldersRepository,
    private readonly realtime: RealtimeService,
  ) {}

  private readonly emitEvent =
    (workspaceId: string, excludeSocketId?: string) =>
    (event: WorkspaceEvent): void => {
      this.realtime.emitToWorkspace(workspaceId, event, excludeSocketId);
    };

  create(
    workspaceId: string,
    createdById: string,
    dto: CreateFolderDto,
    excludeSocketId?: string,
  ): Promise<FolderDto> {
    return createFolderUseCase(
      {
        repository: this.repository,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, createdById, ...dto },
    );
  }

  list(workspaceId: string): Promise<FolderDto[]> {
    return listFoldersUseCase({ repository: this.repository }, workspaceId);
  }

  getFolder(workspaceId: string, id: string): Promise<FolderDto> {
    return getFolderUseCase({ repository: this.repository }, { workspaceId, id });
  }

  getTree(workspaceId: string, rootId: string): Promise<FolderTreeNode> {
    return getFolderTreeUseCase({ repository: this.repository }, { workspaceId, rootId });
  }

  async getSubtree(workspaceId: string, rootId: string): Promise<FolderDto[]> {
    const folders = await this.repository.findSubtree(workspaceId, rootId);
    return folders.map(toFolderDto);
  }

  getBreadcrumb(workspaceId: string, id: string): Promise<FolderDto[]> {
    return getFolderBreadcrumbUseCase({ repository: this.repository }, { workspaceId, id });
  }

  update(
    workspaceId: string,
    id: string,
    actorUserId: string,
    dto: UpdateFolderDto,
    excludeSocketId?: string,
  ): Promise<FolderDto> {
    return updateFolderUseCase(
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
    dto: MoveFolderDto,
    excludeSocketId?: string,
  ): Promise<FolderDto> {
    return moveFolderUseCase(
      {
        repository: this.repository,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId, parentId: dto.parentId },
    );
  }

  remove(
    workspaceId: string,
    id: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<void> {
    return deleteFolderUseCase(
      {
        repository: this.repository,
        emitEvent: this.emitEvent(workspaceId, excludeSocketId),
      },
      { workspaceId, id, actorUserId },
    );
  }

  cloneSubtreeStructure(
    workspaceId: string,
    rootId: string,
    actorUserId: string,
  ): Promise<CloneSubtreeStructureResult> {
    return cloneSubtreeStructureUseCase(
      { repository: this.repository },
      { workspaceId, rootId, actorUserId },
    );
  }

  deleteSubtree(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}
