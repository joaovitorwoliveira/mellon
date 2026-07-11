import type {
  CreateRepoConnectionRequest,
  GithubAppInfoDto,
  GithubBranchOption,
  GithubRepositoryOption,
  RepoConnectionDto,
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
