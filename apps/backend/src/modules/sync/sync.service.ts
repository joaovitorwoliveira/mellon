import { Injectable } from '@nestjs/common';

import type {
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  RepoConnectionDto,
} from '@mellon/shared';

import { GithubAppService } from '../../github-app/github-app.service';
import { listRepoConnectionsUseCase } from './core/use-cases/read/list-repo-connections.use-case';
import { createRepoConnectionUseCase } from './core/use-cases/write/create-repo-connection.use-case';
import { deleteRepoConnectionUseCase } from './core/use-cases/write/delete-repo-connection.use-case';
import type { CreateRepoConnectionDto } from './dtos/create-repo-connection.dto';
import { SyncRepository } from './sync.repository';

@Injectable()
export class SyncService {
  constructor(
    private readonly repository: SyncRepository,
    private readonly githubApp: GithubAppService,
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
}
