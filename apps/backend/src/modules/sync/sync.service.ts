import { randomBytes } from 'node:crypto';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';

import type {
  CreateSyncedFolderBindingResponse,
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  PullSyncedFileResponse,
  RepoConnectionDto,
  SyncedFileStateDto,
  SyncedFolderBindingDto,
  SyncRefreshSummary,
  WorkspaceEvent,
  WritebackPrDto,
} from '@mellon/shared';

import { GithubAppService } from '../../github-app/github-app.service';
import { FilesService } from '../files/files.service';
import { FoldersService } from '../folders/folders.service';
import { RealtimeService } from '../realtime/realtime.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { parsePullRequestEvent } from './core/helpers/parse-pull-request-event.helper';
import { parsePushEvent } from './core/helpers/parse-push-event.helper';
import { selectMatchingConnections } from './core/helpers/select-matching-connections.helper';
import { listRepoConnectionsUseCase } from './core/use-cases/read/list-repo-connections.use-case';
import { listSyncedFileStatesUseCase } from './core/use-cases/read/list-synced-file-states.use-case';
import { listSyncedFolderBindingsUseCase } from './core/use-cases/read/list-synced-folder-bindings.use-case';
import { resolveWritebackBindingIdUseCase } from './core/use-cases/read/resolve-writeback-binding-id.use-case';
import { createRepoConnectionUseCase } from './core/use-cases/write/create-repo-connection.use-case';
import { createSyncedFolderBindingUseCase } from './core/use-cases/write/create-synced-folder-binding.use-case';
import { deleteRepoConnectionUseCase } from './core/use-cases/write/delete-repo-connection.use-case';
import { keepSyncedFileUseCase } from './core/use-cases/write/keep-synced-file.use-case';
import { markSyncedFileDeletedUseCase } from './core/use-cases/write/mark-synced-file-deleted.use-case';
import {
  openWritebackPrUseCase,
  type OpenWritebackPrDeps,
} from './core/use-cases/write/open-writeback-pr.use-case';
import {
  pullSyncedFileUseCase,
  type PullSyncedFileDeps,
} from './core/use-cases/write/pull-synced-file.use-case';
import {
  reconcileWritebackPrUseCase,
  type ReconcileWritebackPrDeps,
} from './core/use-cases/write/reconcile-writeback-pr.use-case';
import {
  refreshSyncedFolderBindingUseCase,
  type RefreshSyncedFolderBindingDeps,
} from './core/use-cases/write/refresh-synced-folder-binding.use-case';
import { restoreSyncedFileUseCase } from './core/use-cases/write/restore-synced-file.use-case';
import { unlinkSyncedFolderBindingUseCase } from './core/use-cases/write/unlink-synced-folder-binding.use-case';
import type { CreateRepoConnectionDto } from './dtos/create-repo-connection.dto';
import type { CreateSyncedFolderBindingDto } from './dtos/create-synced-folder-binding.dto';
import { SyncRepository } from './sync.repository';
import type { PullRequestEventInfo, PushEventInfo } from './types';

const WRITEBACK_BRANCH_SUFFIX_BYTES = 3;
const PULL_REQUEST_CLOSED_ACTION = 'closed';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly repository: SyncRepository,
    private readonly githubApp: GithubAppService,
    private readonly foldersService: FoldersService,
    private readonly filesService: FilesService,
    private readonly workspacesService: WorkspacesService,
    private readonly realtime: RealtimeService,
  ) {}

  private readonly emitEvent =
    (excludeSocketId?: string) =>
    (event: WorkspaceEvent): void => {
      this.realtime.emitToWorkspace(event.workspaceId, event, excludeSocketId);
    };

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
    return listSyncedFileStatesUseCase(
      {
        repository: this.repository,
        getFolderSubtree: (ws, rootId) => this.foldersService.getSubtree(ws, rootId),
        listFilesByFolderIds: (ws, folderIds) => this.filesService.listByFolderIds(ws, folderIds),
        getFileContentVersions: (ids) => this.filesService.getContentVersions(ids),
      },
      workspaceId,
    );
  }

  unlinkBinding(workspaceId: string, id: string): Promise<void> {
    return unlinkSyncedFolderBindingUseCase({ repository: this.repository }, { workspaceId, id });
  }

  pullFile(
    workspaceId: string,
    fileId: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<PullSyncedFileResponse> {
    return pullSyncedFileUseCase(this.pullDeps(), {
      workspaceId,
      fileId,
      actorUserId,
      excludeSocketId,
    });
  }

  keepFile(workspaceId: string, fileId: string): Promise<SyncedFileStateDto> {
    return keepSyncedFileUseCase({ repository: this.repository }, { workspaceId, fileId });
  }

  markFileDeleted(workspaceId: string, fileId: string): Promise<SyncedFileStateDto> {
    return markSyncedFileDeletedUseCase({ repository: this.repository }, { workspaceId, fileId });
  }

  restoreFile(workspaceId: string, fileId: string): Promise<SyncedFileStateDto> {
    return restoreSyncedFileUseCase({ repository: this.repository }, { workspaceId, fileId });
  }

  async refreshBinding(
    workspaceId: string,
    bindingId: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<SyncRefreshSummary> {
    const binding = await this.repository.findBindingByWorkspaceAndId(workspaceId, bindingId);
    if (!binding) {
      throw new NotFoundException('Synced folder binding not found');
    }
    const connection = await this.repository.findByWorkspaceAndId(
      workspaceId,
      binding.repoConnectionId,
    );
    if (!connection) {
      throw new NotFoundException('Repo connection not found');
    }
    return refreshSyncedFolderBindingUseCase(this.refreshDeps(excludeSocketId), {
      workspaceId,
      actorUserId,
      excludeSocketId,
      binding,
      connection,
    });
  }

  verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
    return this.githubApp.verifyWebhookSignature(rawBody, signatureHeader);
  }

  handlePushWebhook(payload: unknown): void {
    const info = parsePushEvent(payload);
    if (!info) {
      return;
    }
    void this.refreshConnectionsForPush(info).catch((error: unknown) => {
      this.logger.error(
        `Failed to process push webhook for ${info.repoFullName}@${info.branch}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  handlePullRequestWebhook(payload: unknown): void {
    const info = parsePullRequestEvent(payload);
    if (!info) {
      return;
    }
    if (info.action !== PULL_REQUEST_CLOSED_ACTION || !info.merged) {
      return;
    }
    const mergeCommitSha = info.mergeCommitSha;
    if (!mergeCommitSha) {
      this.logger.error(
        `Pull request #${info.prNumber} on ${info.repoFullName} closed as merged without a merge commit sha`,
      );
      return;
    }
    void this.reconcileMergedWritebackPr(info, mergeCommitSha).catch((error: unknown) => {
      this.logger.error(
        `Failed to reconcile writeback PR #${info.prNumber} for ${info.repoFullName}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  writebackFile(
    workspaceId: string,
    fileId: string,
    actorUserId: string,
    excludeSocketId?: string,
  ): Promise<WritebackPrDto> {
    return this.resolveWritebackBindingId(workspaceId, fileId).then((bindingId) =>
      openWritebackPrUseCase(this.openWritebackDeps(excludeSocketId), {
        workspaceId,
        bindingId,
        actorUserId,
        fileIds: [fileId],
      }),
    );
  }

  writebackBinding(
    workspaceId: string,
    bindingId: string,
    actorUserId: string,
    fileIds: string[] | undefined,
    excludeSocketId?: string,
  ): Promise<WritebackPrDto> {
    return openWritebackPrUseCase(this.openWritebackDeps(excludeSocketId), {
      workspaceId,
      bindingId,
      actorUserId,
      fileIds,
    });
  }

  private resolveWritebackBindingId(workspaceId: string, fileId: string): Promise<string> {
    return resolveWritebackBindingIdUseCase(
      {
        repository: this.repository,
        getFolderSubtree: (ws, rootId) => this.foldersService.getSubtree(ws, rootId),
        listFilesByFolderIds: (ws, folderIds) => this.filesService.listByFolderIds(ws, folderIds),
      },
      { workspaceId, fileId },
    );
  }

  private async refreshConnectionsForPush(info: PushEventInfo): Promise<void> {
    const candidates = await this.repository.findByInstallation(info.installationId);
    const connections = selectMatchingConnections(candidates, info);

    for (const connection of connections) {
      const workspace = await this.workspacesService.findById(connection.workspaceId);
      if (!workspace) {
        throw new Error(`Workspace ${connection.workspaceId} not found for webhook refresh`);
      }
      const bindings = await this.repository.findBindingsByConnection(connection.id);
      for (const binding of bindings) {
        await refreshSyncedFolderBindingUseCase(this.refreshDeps(), {
          workspaceId: connection.workspaceId,
          actorUserId: workspace.ownerId,
          binding,
          connection,
        });
      }
    }
  }

  private async reconcileMergedWritebackPr(
    info: PullRequestEventInfo,
    mergeCommitSha: string,
  ): Promise<void> {
    const connection = await this.repository.findByInstallationAndRepo(
      info.installationId,
      info.repoFullName,
    );
    if (!connection) {
      return;
    }
    const workspace = await this.workspacesService.findById(connection.workspaceId);
    if (!workspace) {
      throw new Error(`Workspace ${connection.workspaceId} not found for writeback webhook`);
    }
    await reconcileWritebackPrUseCase(this.reconcileDeps(), {
      installationId: info.installationId,
      repoFullName: info.repoFullName,
      prNumber: info.prNumber,
      mergeCommitSha,
      actorUserId: workspace.ownerId,
    });
  }

  private refreshDeps(excludeSocketId?: string): RefreshSyncedFolderBindingDeps {
    return {
      repository: this.repository,
      listFolders: (ws) => this.foldersService.list(ws),
      createFolder: (ws, uid, folderInput, socketId) =>
        this.foldersService.create(ws, uid, folderInput, socketId),
      listFiles: (ws, folderId) => this.filesService.list(ws, folderId),
      createFile: (ws, uid, fileInput, socketId) =>
        this.filesService.create(ws, uid, fileInput, socketId),
      getFile: (ws, id) => this.filesService.getFile(ws, id),
      updateFileContent: (ws, id, content, expectedContentVersion, actorUserId, socketId) =>
        this.filesService.updateContent(
          ws,
          id,
          content,
          expectedContentVersion,
          actorUserId,
          socketId,
        ),
      removeFile: (ws, id, actorUserId, socketId) =>
        this.filesService.remove(ws, id, actorUserId, socketId),
      getBranchTree: (installationId, owner, repo, branch) =>
        this.githubApp.getBranchTree(installationId, owner, repo, branch),
      getBlobText: (installationId, owner, repo, sha) =>
        this.githubApp.getBlobText(installationId, owner, repo, sha),
      getPullRequest: (installationId, owner, repo, number) =>
        this.githubApp.getPullRequest(installationId, owner, repo, number),
      emitEvent: this.emitEvent(excludeSocketId),
    };
  }

  private pullDeps(): PullSyncedFileDeps {
    return {
      repository: this.repository,
      getFile: (ws, id) => this.filesService.getFile(ws, id),
      updateFileContent: (ws, id, content, expectedContentVersion, actorUserId, socketId) =>
        this.filesService.updateContent(
          ws,
          id,
          content,
          expectedContentVersion,
          actorUserId,
          socketId,
        ),
      getBranchTree: (installationId, owner, repo, branch) =>
        this.githubApp.getBranchTree(installationId, owner, repo, branch),
      getBlobText: (installationId, owner, repo, sha) =>
        this.githubApp.getBlobText(installationId, owner, repo, sha),
    };
  }

  private openWritebackDeps(excludeSocketId?: string): OpenWritebackPrDeps {
    return {
      repository: this.repository,
      getFolderSubtree: (ws, rootId) => this.foldersService.getSubtree(ws, rootId),
      listFilesByFolderIds: (ws, folderIds) => this.filesService.listByFolderIds(ws, folderIds),
      getFileContentVersions: (ids) => this.filesService.getContentVersions(ids),
      getFile: (ws, id) => this.filesService.getFile(ws, id),
      getBranchTipSha: (installationId, owner, repo, branch) =>
        this.githubApp.getBranchTipSha(installationId, owner, repo, branch),
      createBranch: (installationId, owner, repo, newBranch, fromSha) =>
        this.githubApp.createBranch(installationId, owner, repo, newBranch, fromSha),
      createBlob: (installationId, owner, repo, text) =>
        this.githubApp.createBlob(installationId, owner, repo, text),
      createTree: (installationId, owner, repo, baseTreeSha, entries) =>
        this.githubApp.createTree(installationId, owner, repo, baseTreeSha, entries),
      createCommit: (installationId, owner, repo, message, treeSha, parentSha) =>
        this.githubApp.createCommit(installationId, owner, repo, message, treeSha, parentSha),
      updateBranchRef: (installationId, owner, repo, newBranch, commitSha) =>
        this.githubApp.updateBranchRef(installationId, owner, repo, newBranch, commitSha),
      createPullRequest: (installationId, owner, repo, title, body, headBranch, baseBranch) =>
        this.githubApp.createPullRequest(
          installationId,
          owner,
          repo,
          title,
          body,
          headBranch,
          baseBranch,
        ),
      now: () => Date.now(),
      randomSuffix: () => randomBytes(WRITEBACK_BRANCH_SUFFIX_BYTES).toString('hex'),
      emitEvent: this.emitEvent(excludeSocketId),
    };
  }

  private reconcileDeps(): ReconcileWritebackPrDeps {
    return {
      repository: this.repository,
      getBranchTree: (installationId, owner, repo, ref) =>
        this.githubApp.getBranchTree(installationId, owner, repo, ref),
      removeFile: (ws, id, actorUserId, socketId) =>
        this.filesService.remove(ws, id, actorUserId, socketId),
      emitEvent: this.emitEvent(),
    };
  }
}
