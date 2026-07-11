import { Injectable } from '@nestjs/common';

import type {
  CreateSyncedFolderBindingResponse,
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  RepoConnectionDto,
  SyncedFileStateDto,
  SyncedFolderBindingDto,
} from '@mellon/shared';

import { GithubAppService } from '../../github-app/github-app.service';
import { FilesService } from '../files/files.service';
import { FoldersService } from '../folders/folders.service';
import { listRepoConnectionsUseCase } from './core/use-cases/read/list-repo-connections.use-case';
import { listSyncedFileStatesUseCase } from './core/use-cases/read/list-synced-file-states.use-case';
import { listSyncedFolderBindingsUseCase } from './core/use-cases/read/list-synced-folder-bindings.use-case';
import { createRepoConnectionUseCase } from './core/use-cases/write/create-repo-connection.use-case';
import { createSyncedFolderBindingUseCase } from './core/use-cases/write/create-synced-folder-binding.use-case';
import { deleteRepoConnectionUseCase } from './core/use-cases/write/delete-repo-connection.use-case';
import type { CreateRepoConnectionDto } from './dtos/create-repo-connection.dto';
import type { CreateSyncedFolderBindingDto } from './dtos/create-synced-folder-binding.dto';
import { SyncRepository } from './sync.repository';

@Injectable()
export class SyncService {
  constructor(
    private readonly repository: SyncRepository,
    private readonly githubApp: GithubAppService,
    private readonly foldersService: FoldersService,
    private readonly filesService: FilesService,
  ) {}

  getAppInfo(): GithubAppInfoDto {
    return { installUrl: this.githubApp.getInstallUrl() };
  }

  listConnections(workspaceId: string): Promise<RepoConnectionDto[]> {
    return listRepoConnectionsUseCase({ repository: this.repository }, workspaceId);
  }

  createConnection(workspaceId: string, dto: CreateRepoConnectionDto): Promise<RepoConnectionDto> {
    return createRepoConnectionUseCase(
      {
        repository: this.repository,
        getInstallation: (installationId) => this.githubApp.getInstallation(installationId),
        listRepositories: (installationId) =>
          this.githubApp.listInstallationRepositories(installationId),
      },
      { workspaceId, ...dto },
    );
  }

  deleteConnection(workspaceId: string, id: string): Promise<void> {
    return deleteRepoConnectionUseCase({ repository: this.repository }, { workspaceId, id });
  }

  listRepositories(installationId: number): Promise<GithubRepositoryOption[]> {
    return this.githubApp.listInstallationRepositories(installationId);
  }

  listBranches(installationId: number, owner: string, repo: string): Promise<GithubBranchOption[]> {
    return this.githubApp.listBranches(installationId, owner, repo);
  }

  createBinding(
    workspaceId: string,
    createdById: string,
    dto: CreateSyncedFolderBindingDto,
    excludeSocketId?: string,
  ): Promise<CreateSyncedFolderBindingResponse> {
    return createSyncedFolderBindingUseCase(
      {
        repository: this.repository,
        getFolder: (ws, id) => this.foldersService.getFolder(ws, id),
        listFolders: (ws) => this.foldersService.list(ws),
        createFolder: (ws, uid, folderInput, socketId) =>
          this.foldersService.create(ws, uid, folderInput, socketId),
        listFiles: (ws, folderId) => this.filesService.list(ws, folderId),
        createFile: (ws, uid, fileInput, socketId) =>
          this.filesService.create(ws, uid, fileInput, socketId),
        getBranchTree: (installationId, owner, repo, branch) =>
          this.githubApp.getBranchTree(installationId, owner, repo, branch),
        getBlobText: (installationId, owner, repo, sha) =>
          this.githubApp.getBlobText(installationId, owner, repo, sha),
      },
      { workspaceId, createdById, excludeSocketId, ...dto },
    );
  }

  listBindings(workspaceId: string): Promise<SyncedFolderBindingDto[]> {
    return listSyncedFolderBindingsUseCase({ repository: this.repository }, workspaceId);
  }

  listFileStates(workspaceId: string): Promise<SyncedFileStateDto[]> {
    return listSyncedFileStatesUseCase({ repository: this.repository }, workspaceId);
  }
}
