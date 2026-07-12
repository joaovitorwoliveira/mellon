import type {
  CreateRepoConnectionRequest,
  CreateSyncedFolderBindingRequest,
  CreateSyncedFolderBindingResponse,
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  PullSyncedFileResponse,
  RepoConnectionDto,
  SyncedFileStateDto,
  SyncedFolderBindingDto,
  SyncRefreshSummary,
  WritebackBindingRequest,
  WritebackPrDto,
} from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function getGithubAppInfo(): Promise<GithubAppInfoDto> {
  return apiClient.get('/github-sync/app');
}

export function listRepoConnections(): Promise<RepoConnectionDto[]> {
  return apiClient.get('/github-sync/connections');
}

export function createRepoConnection(
  body: CreateRepoConnectionRequest,
): Promise<RepoConnectionDto> {
  return apiClient.post('/github-sync/connections', body);
}

export function deleteRepoConnection(id: string): Promise<void> {
  return apiClient.delete(`/github-sync/connections/${id}`);
}

export function listInstallationRepositories(
  installationId: number,
): Promise<GithubRepositoryOption[]> {
  return apiClient.get(`/github-sync/installations/${installationId}/repositories`);
}

export function listInstallationBranches(
  installationId: number,
  owner: string,
  repo: string,
): Promise<GithubBranchOption[]> {
  return apiClient.get(
    `/github-sync/installations/${installationId}/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`,
  );
}

export function createSyncedFolderBinding(
  body: CreateSyncedFolderBindingRequest,
): Promise<CreateSyncedFolderBindingResponse> {
  return apiClient.post('/github-sync/bindings', body);
}

export function listSyncedFolderBindings(): Promise<SyncedFolderBindingDto[]> {
  return apiClient.get('/github-sync/bindings');
}

export function listSyncedFileStates(): Promise<SyncedFileStateDto[]> {
  return apiClient.get('/github-sync/file-states');
}

export function refreshSyncedFolderBinding(bindingId: string): Promise<SyncRefreshSummary> {
  return apiClient.post(`/github-sync/bindings/${bindingId}/refresh`);
}

export function unlinkSyncedFolderBinding(bindingId: string): Promise<void> {
  return apiClient.delete(`/github-sync/bindings/${bindingId}`);
}

export function pullSyncedFile(fileId: string): Promise<PullSyncedFileResponse> {
  return apiClient.post(`/github-sync/file-states/${fileId}/pull`);
}

export function keepSyncedFile(fileId: string): Promise<SyncedFileStateDto> {
  return apiClient.post(`/github-sync/file-states/${fileId}/keep`);
}

export function markSyncedFileDeleted(fileId: string): Promise<SyncedFileStateDto> {
  return apiClient.post(`/github-sync/file-states/${fileId}/delete`);
}

export function restoreSyncedFile(fileId: string): Promise<SyncedFileStateDto> {
  return apiClient.post(`/github-sync/file-states/${fileId}/restore`);
}

export function writebackSyncedFile(fileId: string): Promise<WritebackPrDto> {
  return apiClient.post(`/github-sync/file-states/${fileId}/writeback`);
}

export function writebackSyncedFolderBinding(
  bindingId: string,
  fileIds?: string[],
): Promise<WritebackPrDto> {
  const body: WritebackBindingRequest = { fileIds };
  return apiClient.post(`/github-sync/bindings/${bindingId}/writeback`, body);
}
