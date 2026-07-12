import type { Id } from '../common/types.js';
import type { FileWithContentDto } from '../files/types.js';

export type RepoConnectionStatus = 'ACTIVE' | 'ERROR';

export type RepoConnectionDto = {
  id: Id;
  installationId: number;
  accountLogin: string;
  repoFullName: string;
  branch: string;
  status: RepoConnectionStatus;
  createdAt: string;
  updatedAt: string;
};

export type CreateRepoConnectionRequest = {
  installationId: number;
  repoFullName: string;
  branch: string;
};

export type GithubAppInfoDto = {
  installUrl: string;
};

export type GithubRepositoryOption = {
  id: number;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
};

export type GithubBranchOption = {
  name: string;
  isDefault: boolean;
};

export type DivergenceKind = 'none' | 'edited' | 'added' | 'deleted' | 'behind';

export type SyncedFolderBindingDto = {
  id: Id;
  repoConnectionId: Id;
  folderId: Id;
  repoPath: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateSyncedFolderBindingRequest = {
  repoConnectionId: Id;
  folderId: Id;
  repoPath: string;
};

export type SyncImportSummary = {
  filesImported: number;
  foldersCreated: number;
  filesSkipped: number;
};

export type CreateSyncedFolderBindingResponse = {
  binding: SyncedFolderBindingDto;
  import: SyncImportSummary;
};

export type WritebackPrRef = {
  id: Id;
  number: number;
  htmlUrl: string;
};

export type SyncedFileStateDto = {
  fileId: Id;
  bindingId: Id;
  repoPath: string;
  tipSha: string;
  divergence: DivergenceKind;
  writebackPr: WritebackPrRef | null;
};

export type SyncRefreshSummary = {
  filesAdded: number;
  filesUpdated: number;
  filesDeleted: number;
  filesSkipped: number;
  filesBehind: number;
};

export type PullSyncedFileResponse = {
  fileState: SyncedFileStateDto;
  file: FileWithContentDto;
};

export type WritebackPrStatus = 'open' | 'merged';

export type WritebackPrDto = {
  id: Id;
  number: number;
  htmlUrl: string;
  headBranch: string;
  status: WritebackPrStatus;
  fileIds: Id[];
};

export type WritebackBindingRequest = {
  fileIds?: Id[];
};
