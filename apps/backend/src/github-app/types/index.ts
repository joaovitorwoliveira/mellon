export type GithubAppConfig = {
  appId: string;
  privateKeyPem: string;
  slug: string;
  webhookSecret: string;
};

export type InstallationInfo = {
  accountLogin: string;
};

export type CachedInstallationToken = {
  token: string;
  expiresAtMs: number;
};

export type GithubInstallationTokenResponse = {
  token: string;
  expires_at: string;
};

export type GithubInstallationResponse = {
  account: { login: string } | null;
};

export type GithubRepositoryResponse = {
  id: number;
  full_name: string;
  default_branch: string;
  private: boolean;
};

export type GithubInstallationRepositoriesResponse = {
  total_count: number;
  repositories: GithubRepositoryResponse[];
};

export type GithubBranchResponse = {
  name: string;
};

export type GithubTreeEntry = {
  path: string;
  type: string;
  sha: string;
  size?: number;
};

export type GithubTreeResponse = {
  truncated: boolean;
  tree: GithubTreeEntry[];
};

export type GithubBlobResponse = {
  content: string;
  encoding: string;
};

export type GithubRefResponse = {
  object: { sha: string };
};

export type GithubBlobCreateResponse = {
  sha: string;
};

export type GithubTreeEntryInput = {
  path: string;
  mode: '100644';
  type: 'blob';
  sha: string | null;
};

export type GithubTreeCreateResponse = {
  sha: string;
};

export type GithubCommitCreateResponse = {
  sha: string;
};

export type GithubPullRequestCreateResponse = {
  number: number;
  html_url: string;
};

export type GithubPullRequestRef = {
  number: number;
  htmlUrl: string;
};

export type GithubPullRequestResponse = {
  number: number;
  state: string;
  merged: boolean;
  merge_commit_sha: string | null;
};

export type GithubPullRequestStatus = {
  merged: boolean;
  mergeCommitSha: string | null;
  state: string;
};
