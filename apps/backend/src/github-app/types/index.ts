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
