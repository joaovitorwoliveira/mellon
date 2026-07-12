import type {
  DivergenceKind,
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
  WritebackPr,
} from '@prisma/client';

export type CreateRepoConnectionRecord = {
  workspaceId: string;
  installationId: number;
  accountLogin: string;
  repoFullName: string;
  branch: string;
};

export type CreateSyncedFolderBindingRecord = {
  repoConnectionId: string;
  folderId: string;
  repoPath: string;
};

export type CreateSyncedFileStateRecord = {
  bindingId: string;
  fileId: string;
  repoPath: string;
  tipSha: string;
  syncedContentVersion: number;
  divergence?: DivergenceKind;
};

export type SyncFileStateRecord = {
  tipSha: string;
  syncedContentVersion: number;
};

export type CreateWritebackPrRecord = {
  bindingId: string;
  number: number;
  headBranch: string;
  htmlUrl: string;
  baseSha: string;
  createdById: string;
};

export type AttachWritebackFileStateEntry = {
  fileId: string;
  contentVersion: number;
};

export type RepoConnectionRepositoryContract = {
  findManyByWorkspace(workspaceId: string): Promise<RepoConnection[]>;
  findByWorkspaceAndRepo(workspaceId: string, repoFullName: string): Promise<RepoConnection | null>;
  findByWorkspaceAndId(workspaceId: string, id: string): Promise<RepoConnection | null>;
  findByInstallation(installationId: number): Promise<RepoConnection[]>;
  findByInstallationAndRepo(
    installationId: number,
    repoFullName: string,
  ): Promise<RepoConnection | null>;
  create(input: CreateRepoConnectionRecord): Promise<RepoConnection>;
  delete(id: string): Promise<void>;
};

export type SyncedFolderBindingRepositoryContract = {
  findBindingByFolderId(folderId: string): Promise<SyncedFolderBinding | null>;
  findBindingByWorkspaceAndId(workspaceId: string, id: string): Promise<SyncedFolderBinding | null>;
  findBindingsByWorkspace(workspaceId: string): Promise<SyncedFolderBinding[]>;
  findBindingsByConnection(connectionId: string): Promise<SyncedFolderBinding[]>;
  findFileStatesByWorkspace(workspaceId: string): Promise<SyncedFileState[]>;
  findFileStatesByBinding(bindingId: string): Promise<SyncedFileState[]>;
  findFileStateByFileId(workspaceId: string, fileId: string): Promise<SyncedFileState | null>;
  createBinding(input: CreateSyncedFolderBindingRecord): Promise<SyncedFolderBinding>;
  createFileState(input: CreateSyncedFileStateRecord): Promise<SyncedFileState>;
  syncFileState(fileId: string, data: SyncFileStateRecord): Promise<void>;
  markFileStateDivergence(fileId: string, divergence: DivergenceKind): Promise<void>;
  deleteBinding(id: string): Promise<void>;
  findWritebackPrById(id: string): Promise<WritebackPr | null>;
  findWritebackPrsByIds(ids: string[]): Promise<WritebackPr[]>;
  findOpenWritebackPrsByBinding(bindingId: string): Promise<WritebackPr[]>;
  findWritebackPrByConnectionAndNumber(
    connectionId: string,
    number: number,
  ): Promise<WritebackPr | null>;
  findFileStatesByWritebackPr(writebackPrId: string): Promise<SyncedFileState[]>;
  createWritebackPr(input: CreateWritebackPrRecord): Promise<WritebackPr>;
  attachFileStatesToWritebackPr(
    writebackPrId: string,
    entries: AttachWritebackFileStateEntry[],
  ): Promise<void>;
  clearFileStateWriteback(fileId: string): Promise<void>;
  markWritebackPrMerged(id: string): Promise<void>;
  deleteFileState(fileId: string): Promise<void>;
};

export type PushEventInfo = {
  installationId: number;
  repoFullName: string;
  branch: string;
};

export type PullRequestEventInfo = {
  installationId: number;
  repoFullName: string;
  prNumber: number;
  merged: boolean;
  action: string;
  mergeCommitSha: string | null;
};
