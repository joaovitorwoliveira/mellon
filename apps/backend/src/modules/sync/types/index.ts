import type { RepoConnection, SyncedFileState, SyncedFolderBinding } from '@prisma/client';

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
};

export type RepoConnectionRepositoryContract = {
  findManyByWorkspace(workspaceId: string): Promise<RepoConnection[]>;
  findByWorkspaceAndRepo(workspaceId: string, repoFullName: string): Promise<RepoConnection | null>;
  findByWorkspaceAndId(workspaceId: string, id: string): Promise<RepoConnection | null>;
  create(input: CreateRepoConnectionRecord): Promise<RepoConnection>;
  delete(id: string): Promise<void>;
};

export type SyncedFolderBindingRepositoryContract = {
  findBindingByFolderId(folderId: string): Promise<SyncedFolderBinding | null>;
  findBindingsByWorkspace(workspaceId: string): Promise<SyncedFolderBinding[]>;
  findFileStatesByWorkspace(workspaceId: string): Promise<SyncedFileState[]>;
  createBinding(input: CreateSyncedFolderBindingRecord): Promise<SyncedFolderBinding>;
  createFileState(input: CreateSyncedFileStateRecord): Promise<SyncedFileState>;
};
