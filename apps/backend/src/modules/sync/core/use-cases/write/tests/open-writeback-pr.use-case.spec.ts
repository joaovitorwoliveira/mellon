import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type {
  RepoConnection,
  SyncedFileState,
  SyncedFolderBinding,
  WritebackPr,
} from '@prisma/client';

import type { FileDto, FileWithContentDto, FolderDto } from '@mellon/shared';

import type { FileContentVersionRecord } from '../../../../../files/types';
import type { CreateWritebackPrRecord } from '../../../../types';
import { openWritebackPrUseCase, type OpenWritebackPrDeps } from '../open-writeback-pr.use-case';

const ISO = '2026-01-01T00:00:00.000Z';

const connection: RepoConnection = {
  id: 'connection-1',
  workspaceId: 'workspace-1',
  installationId: 42,
  accountLogin: 'acme',
  repoFullName: 'acme/docs',
  branch: 'main',
  status: 'ACTIVE',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

const binding: SyncedFolderBinding = {
  id: 'binding-1',
  repoConnectionId: 'connection-1',
  folderId: 'folder-root',
  repoPath: 'docs',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'tip-sha',
    divergence: 'EDITED',
    syncedContentVersion: 1,
    writebackPrId: null,
    writebackContentVersion: null,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

function fileWithContent(overrides: Partial<FileWithContentDto> = {}): FileWithContentDto {
  return {
    id: 'file-1',
    name: 'readme.md',
    type: 'MARKDOWN',
    folderId: 'folder-root',
    sortOrder: 0,
    contentVersion: 2,
    content: { markdown: 'local edits' },
    createdAt: ISO,
    updatedAt: ISO,
    ...overrides,
  };
}

function folderDto(id: string, name: string, parentId: string | null): FolderDto {
  return { id, name, parentId, sortOrder: 0, createdAt: ISO, updatedAt: ISO };
}

const input = { workspaceId: 'workspace-1', bindingId: 'binding-1', actorUserId: 'user-1' };

type SetupOptions = {
  bindingRow?: SyncedFolderBinding | null;
  connectionRow?: RepoConnection | null;
  states?: SyncedFileState[];
  contentVersions?: FileContentVersionRecord[];
  subtreeFolders?: FolderDto[];
  subtreeFiles?: FileDto[];
  getFile?: (workspaceId: string, id: string) => Promise<FileWithContentDto>;
  existingPr?: WritebackPr | null;
};

function setup(options: SetupOptions = {}) {
  const findBindingByWorkspaceAndId = jest
    .fn()
    .mockResolvedValue(options.bindingRow === undefined ? binding : options.bindingRow);
  const findByWorkspaceAndId = jest
    .fn()
    .mockResolvedValue(options.connectionRow === undefined ? connection : options.connectionRow);
  const findFileStatesByBinding = jest.fn().mockResolvedValue(options.states ?? []);
  const createFileState = jest.fn().mockResolvedValue(undefined);
  const findWritebackPrById = jest.fn().mockResolvedValue(options.existingPr ?? null);
  const createWritebackPr = jest.fn().mockImplementation((record: CreateWritebackPrRecord) =>
    Promise.resolve({
      id: 'pr-1',
      bindingId: record.bindingId,
      number: record.number,
      headBranch: record.headBranch,
      htmlUrl: record.htmlUrl,
      baseSha: record.baseSha,
      status: 'OPEN',
      createdById: record.createdById,
      createdAt: new Date(ISO),
      updatedAt: new Date(ISO),
    }),
  );
  const attachFileStatesToWritebackPr = jest.fn().mockResolvedValue(undefined);
  const getFolderSubtree = jest.fn().mockResolvedValue(options.subtreeFolders ?? []);
  const listFilesByFolderIds = jest.fn().mockResolvedValue(options.subtreeFiles ?? []);
  const getFileContentVersions = jest.fn().mockResolvedValue(options.contentVersions ?? []);
  const getFile = jest.fn(
    options.getFile ?? ((_ws: string, id: string) => Promise.resolve(fileWithContent({ id }))),
  );
  const getBranchTipSha = jest.fn().mockResolvedValue('base-sha');
  const createBranch = jest.fn().mockResolvedValue(undefined);
  const createBlob = jest.fn((_i: number, _o: string, _r: string, text: string) =>
    Promise.resolve(`blob-${text}`),
  );
  const createTree = jest.fn().mockResolvedValue('tree-sha');
  const createCommit = jest.fn().mockResolvedValue('commit-sha');
  const updateBranchRef = jest.fn().mockResolvedValue(undefined);
  const createPullRequest = jest
    .fn()
    .mockResolvedValue({ number: 7, htmlUrl: 'https://github.com/acme/docs/pull/7' });
  const now = jest.fn().mockReturnValue(1_720_000_000_000);
  const randomSuffix = jest.fn().mockReturnValue('abcdef');
  const emitEvent = jest.fn();

  const deps: OpenWritebackPrDeps = {
    repository: {
      findBindingByWorkspaceAndId,
      findByWorkspaceAndId,
      findFileStatesByBinding,
      createFileState,
      findWritebackPrById,
      createWritebackPr,
      attachFileStatesToWritebackPr,
    },
    getFolderSubtree,
    listFilesByFolderIds,
    getFileContentVersions,
    getFile,
    getBranchTipSha,
    createBranch,
    createBlob,
    createTree,
    createCommit,
    updateBranchRef,
    createPullRequest,
    now,
    randomSuffix,
    emitEvent,
  };

  return {
    deps,
    findBindingByWorkspaceAndId,
    findByWorkspaceAndId,
    findFileStatesByBinding,
    createFileState,
    findWritebackPrById,
    createWritebackPr,
    attachFileStatesToWritebackPr,
    getFolderSubtree,
    listFilesByFolderIds,
    getFileContentVersions,
    getFile,
    getBranchTipSha,
    createBranch,
    createBlob,
    createTree,
    createCommit,
    updateBranchRef,
    createPullRequest,
    emitEvent,
  };
}

describe('openWritebackPrUseCase', () => {
  it('rejects with 404 when the binding does not belong to the workspace', async () => {
    const s = setup({ bindingRow: null });

    await expect(openWritebackPrUseCase(s.deps, input)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects with 404 when the repo connection is missing', async () => {
    const s = setup({ connectionRow: null });

    await expect(openWritebackPrUseCase(s.deps, input)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects with 409 when there is nothing divergent to writeback', async () => {
    const s = setup({ states: [] });

    await expect(openWritebackPrUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(s.createPullRequest).not.toHaveBeenCalled();
  });

  it('opens a pull request for a single EDITED file end to end', async () => {
    const s = setup({
      states: [fileState()],
      contentVersions: [{ id: 'file-1', contentVersion: 2 }],
      getFile: () => Promise.resolve(fileWithContent({ contentVersion: 2 })),
    });

    const result = await openWritebackPrUseCase(s.deps, input);

    expect(s.getBranchTipSha).toHaveBeenCalledWith(42, 'acme', 'docs', 'main');
    expect(s.createBranch).toHaveBeenCalledWith(
      42,
      'acme',
      'docs',
      'mellon-writeback/binding-1/1720000000000-abcdef',
      'base-sha',
    );
    expect(s.createBlob).toHaveBeenCalledWith(42, 'acme', 'docs', 'local edits');
    expect(s.createTree).toHaveBeenCalledWith(42, 'acme', 'docs', 'base-sha', [
      { path: 'docs/readme.md', mode: '100644', type: 'blob', sha: 'blob-local edits' },
    ]);
    expect(s.createCommit).toHaveBeenCalledWith(
      42,
      'acme',
      'docs',
      'Mellon writeback',
      'tree-sha',
      'base-sha',
    );
    expect(s.updateBranchRef).toHaveBeenCalledWith(
      42,
      'acme',
      'docs',
      'mellon-writeback/binding-1/1720000000000-abcdef',
      'commit-sha',
    );
    expect(s.createPullRequest).toHaveBeenCalledWith(
      42,
      'acme',
      'docs',
      'Mellon writeback',
      expect.stringContaining('docs/readme.md'),
      'mellon-writeback/binding-1/1720000000000-abcdef',
      'main',
    );
    expect(s.createWritebackPr).toHaveBeenCalledWith({
      bindingId: 'binding-1',
      number: 7,
      headBranch: 'mellon-writeback/binding-1/1720000000000-abcdef',
      htmlUrl: 'https://github.com/acme/docs/pull/7',
      baseSha: 'base-sha',
      createdById: 'user-1',
    });
    expect(s.attachFileStatesToWritebackPr).toHaveBeenCalledWith('pr-1', [
      { fileId: 'file-1', contentVersion: 2 },
    ]);
    expect(s.emitEvent).toHaveBeenCalledWith({
      type: 'sync.fileState.changed',
      workspaceId: 'workspace-1',
      actorUserId: 'user-1',
    });
    expect(result).toEqual({
      id: 'pr-1',
      number: 7,
      htmlUrl: 'https://github.com/acme/docs/pull/7',
      headBranch: 'mellon-writeback/binding-1/1720000000000-abcdef',
      status: 'open',
      fileIds: ['file-1'],
    });
  });

  it('opens a batch pull request covering an edit, a promoted add, and a delete', async () => {
    const s = setup({
      states: [
        fileState({ fileId: 'file-edit', repoPath: 'docs/readme.md', divergence: 'EDITED' }),
        fileState({ fileId: 'file-del', repoPath: 'docs/old.md', divergence: 'DELETED' }),
      ],
      contentVersions: [
        { id: 'file-edit', contentVersion: 2 },
        { id: 'file-del', contentVersion: 1 },
      ],
      subtreeFolders: [folderDto('folder-root', 'Docs', null)],
      subtreeFiles: [
        {
          id: 'file-new',
          name: 'new.md',
          type: 'MARKDOWN',
          folderId: 'folder-root',
          sortOrder: 0,
          contentVersion: 1,
          createdAt: ISO,
          updatedAt: ISO,
        },
      ],
      getFile: (_ws: string, id: string) =>
        Promise.resolve(
          fileWithContent({
            id,
            content: { markdown: `content-${id}` },
            contentVersion: id === 'file-edit' ? 2 : 1,
          }),
        ),
    });

    const result = await openWritebackPrUseCase(s.deps, input);

    expect(s.createFileState).toHaveBeenCalledWith({
      bindingId: 'binding-1',
      fileId: 'file-new',
      repoPath: 'docs/new.md',
      tipSha: '',
      syncedContentVersion: 1,
      divergence: 'ADDED',
    });
    expect(s.createTree).toHaveBeenCalledWith(
      42,
      'acme',
      'docs',
      'base-sha',
      expect.arrayContaining([
        { path: 'docs/old.md', mode: '100644', type: 'blob', sha: null },
        { path: 'docs/readme.md', mode: '100644', type: 'blob', sha: 'blob-content-file-edit' },
        { path: 'docs/new.md', mode: '100644', type: 'blob', sha: 'blob-content-file-new' },
      ]),
    );
    expect(result.fileIds.sort()).toEqual(['file-del', 'file-edit', 'file-new']);
  });

  it('rejects with 400 when a requested file id is unknown or not divergent', async () => {
    const s = setup({
      states: [fileState()],
      contentVersions: [{ id: 'file-1', contentVersion: 2 }],
    });

    await expect(
      openWritebackPrUseCase(s.deps, { ...input, fileIds: ['file-1', 'nope'] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(s.createPullRequest).not.toHaveBeenCalled();
  });

  it('scopes the pull request to only the requested file ids', async () => {
    const s = setup({
      states: [
        fileState({ fileId: 'file-1', repoPath: 'docs/readme.md' }),
        fileState({ fileId: 'file-2', repoPath: 'docs/other.md' }),
      ],
      contentVersions: [
        { id: 'file-1', contentVersion: 2 },
        { id: 'file-2', contentVersion: 2 },
      ],
      getFile: (_ws: string, id: string) => Promise.resolve(fileWithContent({ id })),
    });

    const result = await openWritebackPrUseCase(s.deps, { ...input, fileIds: ['file-1'] });

    expect(result.fileIds).toEqual(['file-1']);
  });

  it('rejects with 409 naming the pull request when a target is already linked to one', async () => {
    const existingPr: WritebackPr = {
      id: 'pr-existing',
      bindingId: 'binding-1',
      number: 5,
      headBranch: 'mellon-writeback/binding-1/0-aaaaaa',
      htmlUrl: 'https://github.com/acme/docs/pull/5',
      baseSha: 'base-sha',
      status: 'OPEN',
      createdById: 'user-1',
      createdAt: new Date(ISO),
      updatedAt: new Date(ISO),
    };
    const s = setup({
      states: [fileState({ writebackPrId: 'pr-existing' })],
      contentVersions: [{ id: 'file-1', contentVersion: 2 }],
      existingPr,
    });

    await expect(openWritebackPrUseCase(s.deps, input)).rejects.toThrow(/#5/);
    expect(s.createPullRequest).not.toHaveBeenCalled();
  });

  it('does not include a BEHIND state as a writeback target', async () => {
    const s = setup({
      states: [fileState({ divergence: 'BEHIND', syncedContentVersion: 1 })],
      contentVersions: [{ id: 'file-1', contentVersion: 1 }],
    });

    await expect(openWritebackPrUseCase(s.deps, input)).rejects.toBeInstanceOf(ConflictException);
  });
});
