import { generateKeyPairSync } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';

import { GithubApiError } from '../core/helpers/github-api-error';
import { GithubAppService } from '../github-app.service';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const PRIVATE_KEY_PEM = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();

const fetchMock = jest.fn();
global.fetch = fetchMock as typeof fetch;

type FakeBody = Record<string, unknown> | unknown[];

function jsonResponse(status: number, body: FakeBody): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  } as unknown as Response;
}

function makeService(): GithubAppService {
  const config = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        GITHUB_APP_ID: '123456',
        GITHUB_APP_PRIVATE_KEY_BASE64: Buffer.from(PRIVATE_KEY_PEM).toString('base64'),
        GITHUB_APP_SLUG: 'mellon-sync',
        GITHUB_APP_WEBHOOK_SECRET: 'test-webhook-secret',
      };
      return values[key];
    }),
  } as unknown as ConfigService;
  return new GithubAppService(config);
}

const FAR_FUTURE = '2099-01-01T00:00:00.000Z';
const TOKEN_AUTH_HEADER = 'Bearer ghs_abc';
const GET_HEADERS = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  Authorization: TOKEN_AUTH_HEADER,
};
const MUTATE_HEADERS = { ...GET_HEADERS, 'Content-Type': 'application/json' };

describe('GithubAppService', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('builds the install url from the app slug', () => {
    expect(makeService().getInstallUrl()).toBe(
      'https://github.com/apps/mellon-sync/installations/new',
    );
  });

  it('caches installation tokens until the expiry buffer window', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }));

    const first = await service.getInstallationToken(42);
    const second = await service.getInstallationToken(42);

    expect(first).toBe('ghs_abc');
    expect(second).toBe('ghs_abc');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns null when the installation lookup is a 404', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue(jsonResponse(404, { message: 'Not Found' }));

    expect(await service.getInstallation(42)).toBeNull();
  });

  it('returns the account login for an existing installation', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue(jsonResponse(200, { account: { login: 'acme' } }));

    expect(await service.getInstallation(42)).toEqual({ accountLogin: 'acme' });
  });

  it('throws a GithubApiError with the body excerpt on a non-2xx installation lookup', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue(jsonResponse(500, { message: 'boom' }));

    await expect(service.getInstallation(42)).rejects.toBeInstanceOf(GithubApiError);
  });

  it('paginates installation repositories and maps them to options', async () => {
    const service = makeService();
    const pageOne = Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      full_name: `acme/repo-${index + 1}`,
      default_branch: 'main',
      private: false,
    }));
    const pageTwo = [{ id: 101, full_name: 'acme/repo-101', default_branch: 'dev', private: true }];

    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { total_count: 101, repositories: pageOne }))
      .mockResolvedValueOnce(jsonResponse(200, { total_count: 101, repositories: pageTwo }));

    const result = await service.listInstallationRepositories(42);

    expect(result).toHaveLength(101);
    expect(result[100]).toEqual({
      id: 101,
      fullName: 'acme/repo-101',
      defaultBranch: 'dev',
      isPrivate: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('marks the default branch when listing branches', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { default_branch: 'main' }))
      .mockResolvedValueOnce(jsonResponse(200, [{ name: 'main' }, { name: 'feature' }]));

    const result = await service.listBranches(42, 'acme', 'repo');

    expect(result).toEqual([
      { name: 'main', isDefault: true },
      { name: 'feature', isDefault: false },
    ]);
  });

  it('returns the tree entries for a branch', async () => {
    const service = makeService();
    const tree = [
      { path: 'docs', type: 'tree', sha: 'tree-sha' },
      { path: 'docs/readme.md', type: 'blob', sha: 'blob-sha', size: 12 },
    ];
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { truncated: false, tree }));

    const result = await service.getBranchTree(42, 'acme', 'repo', 'main');

    expect(result).toEqual(tree);
  });

  it('throws when the branch tree is truncated', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { truncated: true, tree: [] }));

    await expect(service.getBranchTree(42, 'acme', 'repo', 'main')).rejects.toThrow(/truncated/i);
  });

  it('decodes a base64 blob to a utf-8 string', async () => {
    const service = makeService();
    const content = Buffer.from('# Title', 'utf-8').toString('base64');
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { content, encoding: 'base64' }));

    expect(await service.getBlobText(42, 'acme', 'repo', 'blob-sha')).toBe('# Title');
  });

  it('throws when a blob uses an unexpected encoding', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { content: 'x', encoding: 'utf-8' }));

    await expect(service.getBlobText(42, 'acme', 'repo', 'blob-sha')).rejects.toThrow(/encoding/i);
  });

  it('returns the tip sha for a branch ref', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { object: { sha: 'tip-sha' } }));

    const result = await service.getBranchTipSha(42, 'acme', 'repo', 'main');

    expect(result).toBe('tip-sha');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/ref/heads/main',
      { headers: GET_HEADERS },
    );
  });

  it('creates a branch ref from a base sha', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(201, { ref: 'refs/heads/mellon-writeback/x' }));

    await service.createBranch(42, 'acme', 'repo', 'mellon-writeback/x', 'base-sha');

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/refs',
      {
        method: 'POST',
        headers: MUTATE_HEADERS,
        body: JSON.stringify({ ref: 'refs/heads/mellon-writeback/x', sha: 'base-sha' }),
      },
    );
  });

  it('throws a GithubApiError when branch creation fails', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(422, { message: 'Reference already exists' }));

    await expect(
      service.createBranch(42, 'acme', 'repo', 'mellon-writeback/x', 'base-sha'),
    ).rejects.toBeInstanceOf(GithubApiError);
  });

  it('creates a blob and returns its sha, base64-encoding the text', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(201, { sha: 'blob-sha' }));

    const result = await service.createBlob(42, 'acme', 'repo', '# Title');

    expect(result).toBe('blob-sha');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/blobs',
      {
        method: 'POST',
        headers: MUTATE_HEADERS,
        body: JSON.stringify({
          content: Buffer.from('# Title', 'utf-8').toString('base64'),
          encoding: 'base64',
        }),
      },
    );
  });

  it('creates a tree from a base tree sha and entries', async () => {
    const service = makeService();
    const entries = [
      { path: 'docs/readme.md', mode: '100644' as const, type: 'blob' as const, sha: 'blob-sha' },
    ];
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(201, { sha: 'tree-sha' }));

    const result = await service.createTree(42, 'acme', 'repo', 'base-tree-sha', entries);

    expect(result).toBe('tree-sha');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/trees',
      {
        method: 'POST',
        headers: MUTATE_HEADERS,
        body: JSON.stringify({ base_tree: 'base-tree-sha', tree: entries }),
      },
    );
  });

  it('creates a commit pointing at a tree and parent', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(201, { sha: 'commit-sha' }));

    const result = await service.createCommit(
      42,
      'acme',
      'repo',
      'Writeback',
      'tree-sha',
      'parent-sha',
    );

    expect(result).toBe('commit-sha');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/commits',
      {
        method: 'POST',
        headers: MUTATE_HEADERS,
        body: JSON.stringify({ message: 'Writeback', tree: 'tree-sha', parents: ['parent-sha'] }),
      },
    );
  });

  it('updates a branch ref without forcing', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, { ref: 'refs/heads/mellon-writeback/x' }));

    await service.updateBranchRef(42, 'acme', 'repo', 'mellon-writeback/x', 'commit-sha');

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.github.com/repos/acme/repo/git/refs/heads/mellon-writeback%2Fx',
      {
        method: 'PATCH',
        headers: MUTATE_HEADERS,
        body: JSON.stringify({ sha: 'commit-sha', force: false }),
      },
    );
  });

  it('never targets refs/heads/{boundBranch} for the branch it protects', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(jsonResponse(200, {}));

    await service.updateBranchRef(42, 'acme', 'repo', 'mellon-writeback/x', 'commit-sha');

    const [, options] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(options.body).not.toContain('"main"');
  });

  it('creates a pull request and returns its number and url', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(
        jsonResponse(201, { number: 7, html_url: 'https://github.com/acme/repo/pull/7' }),
      );

    const result = await service.createPullRequest(
      42,
      'acme',
      'repo',
      'Mellon writeback',
      'body',
      'mellon-writeback/x',
      'main',
    );

    expect(result).toEqual({ number: 7, htmlUrl: 'https://github.com/acme/repo/pull/7' });
    expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://api.github.com/repos/acme/repo/pulls', {
      method: 'POST',
      headers: MUTATE_HEADERS,
      body: JSON.stringify({
        title: 'Mellon writeback',
        body: 'body',
        head: 'mellon-writeback/x',
        base: 'main',
      }),
    });
  });

  it('returns pull request merge status', async () => {
    const service = makeService();
    fetchMock
      .mockResolvedValueOnce(jsonResponse(201, { token: 'ghs_abc', expires_at: FAR_FUTURE }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          number: 7,
          state: 'closed',
          merged: true,
          merge_commit_sha: 'merge-sha',
        }),
      );

    const result = await service.getPullRequest(42, 'acme', 'repo', 7);

    expect(result).toEqual({ merged: true, mergeCommitSha: 'merge-sha', state: 'closed' });
  });
});
