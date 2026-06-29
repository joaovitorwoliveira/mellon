import { Injectable } from '@nestjs/common';
import type { FolderDto, FolderTreeNode } from '@mellon/shared';
import { getFolderBreadcrumbUseCase } from './core/use-cases/read/get-folder-breadcrumb.use-case';
import { getFolderTreeUseCase } from './core/use-cases/read/get-folder-tree.use-case';
import { getFolderUseCase } from './core/use-cases/read/get-folder.use-case';
import { listFoldersUseCase } from './core/use-cases/read/list-folders.use-case';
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
  constructor(private readonly repository: FoldersRepository) {}

  create(
    workspaceId: string,
    createdById: string,
    dto: CreateFolderDto,
  ): Promise<FolderDto> {
    return createFolderUseCase(
      { repository: this.repository },
      { workspaceId, createdById, ...dto },
    );
  }

  list(workspaceId: string): Promise<FolderDto[]> {
    return listFoldersUseCase({ repository: this.repository }, workspaceId);
  }

  getFolder(workspaceId: string, id: string): Promise<FolderDto> {
    return getFolderUseCase(
      { repository: this.repository },
      { workspaceId, id },
    );
  }

  getTree(workspaceId: string, rootId: string): Promise<FolderTreeNode> {
    return getFolderTreeUseCase(
      { repository: this.repository },
      { workspaceId, rootId },
    );
  }

  getBreadcrumb(workspaceId: string, id: string): Promise<FolderDto[]> {
    return getFolderBreadcrumbUseCase(
      { repository: this.repository },
      { workspaceId, id },
    );
  }

  update(
    workspaceId: string,
    id: string,
    dto: UpdateFolderDto,
  ): Promise<FolderDto> {
    return updateFolderUseCase(
      { repository: this.repository },
      { workspaceId, id, ...dto },
    );
  }

  move(
    workspaceId: string,
    id: string,
    dto: MoveFolderDto,
  ): Promise<FolderDto> {
    return moveFolderUseCase(
      { repository: this.repository },
      { workspaceId, id, parentId: dto.parentId },
    );
  }

  remove(workspaceId: string, id: string): Promise<void> {
    return deleteFolderUseCase(
      { repository: this.repository },
      { workspaceId, id },
    );
  }
}
