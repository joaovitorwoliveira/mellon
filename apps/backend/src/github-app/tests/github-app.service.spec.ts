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
});
