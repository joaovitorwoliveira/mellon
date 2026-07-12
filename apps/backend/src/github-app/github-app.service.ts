import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { GithubBranchOption, GithubRepositoryOption } from '@mellon/shared';

import { excerptResponseBody, GithubApiError } from './core/helpers/github-api-error';
import { readGithubAppConfig } from './core/helpers/github-app-config.helper';
import { signGithubAppJwt } from './core/helpers/github-app-jwt.helper';
import { verifyGithubWebhookSignature } from './core/helpers/verify-webhook-signature.helper';
import type {
  CachedInstallationToken,
  GithubAppConfig,
  GithubBlobResponse,
  GithubBranchResponse,
  GithubInstallationRepositoriesResponse,
  GithubInstallationResponse,
  GithubInstallationTokenResponse,
  GithubRepositoryResponse,
  GithubTreeEntry,
  GithubTreeResponse,
  InstallationInfo,
} from './types';

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_API_HEADERS = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};
const PER_PAGE = 100;
const TOKEN_EXPIRY_BUFFER_MS = 5 * 60 * 1000;
const NOT_FOUND_STATUS = 404;
const BASE64_ENCODING = 'base64';

function toRepositoryOption(repo: GithubRepositoryResponse): GithubRepositoryOption {
  return {
    id: repo.id,
    fullName: repo.full_name,
    defaultBranch: repo.default_branch,
    isPrivate: repo.private,
  };
}

@Injectable()
export class GithubAppService {
  private readonly config: GithubAppConfig;
  private readonly installationTokens = new Map<number, CachedInstallationToken>();

  constructor(configService: ConfigService) {
    this.config = readGithubAppConfig(configService);
  }

  getInstallUrl(): string {
    return `https://github.com/apps/${this.config.slug}/installations/new`;
  }

  verifyWebhookSignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
    return verifyGithubWebhookSignature(this.config.webhookSecret, rawBody, signatureHeader);
  }

  async getInstallationToken(installationId: number): Promise<string> {
    const cached = this.installationTokens.get(installationId);
    if (cached && cached.expiresAtMs - TOKEN_EXPIRY_BUFFER_MS > Date.now()) {
      return cached.token;
    }

    const response = await this.appJwtRequest(
      `/app/installations/${installationId}/access_tokens`,
      'POST',
    );
    if (!response.ok) {
      throw await toApiError(response);
    }

    const body = (await response.json()) as GithubInstallationTokenResponse;
    this.installationTokens.set(installationId, {
      token: body.token,
      expiresAtMs: Date.parse(body.expires_at),
    });
    return body.token;
  }

  async getInstallation(installationId: number): Promise<InstallationInfo | null> {
    const response = await this.appJwtRequest(`/app/installations/${installationId}`, 'GET');
    if (response.status === NOT_FOUND_STATUS) {
      return null;
    }
    if (!response.ok) {
      throw await toApiError(response);
    }

    const body = (await response.json()) as GithubInstallationResponse;
    if (!body.account) {
      throw new Error(`GitHub installation ${installationId} has no associated account`);
    }
    return { accountLogin: body.account.login };
  }

  async listInstallationRepositories(installationId: number): Promise<GithubRepositoryOption[]> {
    const token = await this.getInstallationToken(installationId);
    const options: GithubRepositoryOption[] = [];
    let page = 1;

    for (;;) {
      const response = await this.tokenRequest(
        `/installation/repositories?per_page=${PER_PAGE}&page=${page}`,
        token,
      );
      if (!response.ok) {
        throw await toApiError(response);
      }

      const body = (await response.json()) as GithubInstallationRepositoriesResponse;
      for (const repo of body.repositories) {
        options.push(toRepositoryOption(repo));
      }
      if (body.repositories.length < PER_PAGE) {
        return options;
      }
      page += 1;
    }
  }

  async listBranches(
    installationId: number,
    owner: string,
    repo: string,
  ): Promise<GithubBranchOption[]> {
    const token = await this.getInstallationToken(installationId);
    const defaultBranch = await this.getDefaultBranch(token, owner, repo);
    const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const branches: GithubBranchOption[] = [];
    let page = 1;

    for (;;) {
      const response = await this.tokenRequest(
        `/repos/${repoPath}/branches?per_page=${PER_PAGE}&page=${page}`,
        token,
      );
      if (!response.ok) {
        throw await toApiError(response);
      }

      const body = (await response.json()) as GithubBranchResponse[];
      for (const branch of body) {
        branches.push({ name: branch.name, isDefault: branch.name === defaultBranch });
      }
      if (body.length < PER_PAGE) {
        return branches;
      }
      page += 1;
    }
  }

  async getBranchTree(
    installationId: number,
    owner: string,
    repo: string,
    branch: string,
  ): Promise<GithubTreeEntry[]> {
    const token = await this.getInstallationToken(installationId);
    const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const response = await this.tokenRequest(
      `/repos/${repoPath}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      token,
    );
    if (!response.ok) {
      throw await toApiError(response);
    }

    const body = (await response.json()) as GithubTreeResponse;
    if (body.truncated) {
      throw new Error(
        `GitHub returned a truncated tree for ${owner}/${repo}@${branch}. The repository is too large for recursive tree listing, which is not supported yet.`,
      );
    }
    return body.tree;
  }

  async getBlobText(
    installationId: number,
    owner: string,
    repo: string,
    sha: string,
  ): Promise<string> {
    const token = await this.getInstallationToken(installationId);
    const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const response = await this.tokenRequest(
      `/repos/${repoPath}/git/blobs/${encodeURIComponent(sha)}`,
      token,
    );
    if (!response.ok) {
      throw await toApiError(response);
    }

    const body = (await response.json()) as GithubBlobResponse;
    if (body.encoding !== BASE64_ENCODING) {
      throw new Error(
        `GitHub blob ${sha} in ${owner}/${repo} used unexpected encoding "${body.encoding}"; expected ${BASE64_ENCODING}.`,
      );
    }
    return Buffer.from(body.content, BASE64_ENCODING).toString('utf-8');
  }

  private async getDefaultBranch(token: string, owner: string, repo: string): Promise<string> {
    const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const response = await this.tokenRequest(`/repos/${repoPath}`, token);
    if (!response.ok) {
      throw await toApiError(response);
    }
    const body = (await response.json()) as GithubRepositoryResponse;
    return body.default_branch;
  }

  private appJwtRequest(path: string, method: 'GET' | 'POST'): Promise<Response> {
    return fetch(`${GITHUB_API_BASE}${path}`, {
      method,
      headers: { ...GITHUB_API_HEADERS, Authorization: `Bearer ${signGithubAppJwt(this.config)}` },
    });
  }

  private tokenRequest(path: string, token: string): Promise<Response> {
    return fetch(`${GITHUB_API_BASE}${path}`, {
      headers: { ...GITHUB_API_HEADERS, Authorization: `Bearer ${token}` },
    });
  }
}

async function toApiError(response: Response): Promise<GithubApiError> {
  const body = await response.text();
  return new GithubApiError(response.status, excerptResponseBody(body));
}
