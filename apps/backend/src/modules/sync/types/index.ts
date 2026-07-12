import type {
  DivergenceKind,
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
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
};

export type SyncFileStateRecord = {
  tipSha: string;
  syncedContentVersion: number;
};

export type RepoConnectionRepositoryContract = {
  findManyByWorkspace(workspaceId: string): Promise<RepoConnection[]>;
  findByWorkspaceAndRepo(workspaceId: string, repoFullName: string): Promise<RepoConnection | null>;
  findByWorkspaceAndId(workspaceId: string, id: string): Promise<RepoConnection | null>;
  findByInstallation(installationId: number): Promise<RepoConnection[]>;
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
};

export type PushEventInfo = {
  installationId: number;
  repoFullName: string;
  branch: string;
};
