import type { RepoConnection, SyncedFileState, WritebackPr } from '@prisma/client';

import type { GithubTreeEntry } from '../../../../../../github-app/types';
import {
  reconcileWritebackPrUseCase,
  type ReconcileWritebackPrDeps,
} from '../reconcile-writeback-pr.use-case';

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

function writebackPr(overrides: Partial<WritebackPr> = {}): WritebackPr {
  return {
    id: 'pr-1',
    bindingId: 'binding-1',
    number: 7,
    headBranch: 'mellon-writeback/binding-1/1-abcdef',
    htmlUrl: 'https://github.com/acme/docs/pull/7',
    baseSha: 'base-sha',
    status: 'OPEN',
    createdById: 'user-1',
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

function fileState(overrides: Partial<SyncedFileState> = {}): SyncedFileState {
  return {
    id: 'state-1',
    bindingId: 'binding-1',
    fileId: 'file-1',
    repoPath: 'docs/readme.md',
    tipSha: 'old-sha',
    divergence: 'EDITED',
    syncedContentVersion: 1,
    writebackPrId: 'pr-1',
    writebackContentVersion: 3,
    createdAt: new Date(ISO),
    updatedAt: new Date(ISO),
    ...overrides,
  };
}

const input = {
  installationId: 42,
  repoFullName: 'acme/docs',
  prNumber: 7,
  mergeCommitSha: 'merge-sha',
  actorUserId: 'user-1',
};

type SetupOptions = {
  connectionRow?: RepoConnection | null;
  pr?: WritebackPr | null;
  states?: SyncedFileState[];
  tree?: GithubTreeEntry[];
};

function setup(options: SetupOptions = {}) {
  const findByInstallationAndRepo = jest
    .fn()
    .mockResolvedValue(options.connectionRow === undefined ? connection : options.connectionRow);
  const findWritebackPrByConnectionAndNumber = jest
    .fn()
    .mockResolvedValue(options.pr === undefined ? writebackPr() : options.pr);
  const findFileStatesByWritebackPr = jest.fn().mockResolvedValue(options.states ?? [fileState()]);
  const syncFileState = jest.fn().mockResolvedValue(undefined);
  const clearFileStateWriteback = jest.fn().mockResolvedValue(undefined);
  const markWritebackPrMerged = jest.fn().mockResolvedValue(undefined);
  const deleteFileState = jest.fn().mockResolvedValue(undefined);
  const getBranchTree = jest
    .fn()
    .mockResolvedValue(
      options.tree ?? [{ path: 'docs/readme.md', type: 'blob', sha: 'merged-sha', size: 10 }],
    );
  const removeFile = jest.fn().mockResolvedValue(undefined);
  const emitEvent = jest.fn();

  const deps: ReconcileWritebackPrDeps = {
    repository: {
      findByInstallationAndRepo,
      findWritebackPrByConnectionAndNumber,
      findFileStatesByWritebackPr,
      syncFileState,
      clearFileStateWriteback,
      markWritebackPrMerged,
      deleteFileState,
    },
    getBranchTree,
    removeFile,
    emitEvent,
  };

  return {
    deps,
    findByInstallationAndRepo,
    findWritebackPrByConnectionAndNumber,
    findFileStatesByWritebackPr,
    syncFileState,
    clearFileStateWriteback,
    markWritebackPrMerged,
    deleteFileState,
    getBranchTree,
    removeFile,
    emitEvent,
  };
}

describe('reconcileWritebackPrUseCase', () => {
  it('is a no-op when the installation/repo has no matching connection', async () => {
    const s = setup({ connectionRow: null });

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.findWritebackPrByConnectionAndNumber).not.toHaveBeenCalled();
    expect(s.syncFileState).not.toHaveBeenCalled();
  });

  it('is a no-op when there is no writeback pr with that number', async () => {
    const s = setup({ pr: null });

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.findFileStatesByWritebackPr).not.toHaveBeenCalled();
  });

  it('is idempotent: no-ops when the pr is already MERGED', async () => {
    const s = setup({ pr: writebackPr({ status: 'MERGED' }) });

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.findFileStatesByWritebackPr).not.toHaveBeenCalled();
    expect(s.markWritebackPrMerged).not.toHaveBeenCalled();
  });

  it('syncs an EDITED/ADDED state to the merge commit blob and clears its writeback link', async () => {
    const s = setup({ states: [fileState({ writebackContentVersion: 3 })] });

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.getBranchTree).toHaveBeenCalledWith(42, 'acme', 'docs', 'merge-sha');
    expect(s.syncFileState).toHaveBeenCalledWith('file-1', {
      tipSha: 'merged-sha',
      syncedContentVersion: 3,
    });
    expect(s.clearFileStateWriteback).toHaveBeenCalledWith('file-1');
    expect(s.removeFile).not.toHaveBeenCalled();
    expect(s.deleteFileState).not.toHaveBeenCalled();
  });

  it('removes a DELETED state instead of syncing it', async () => {
    const s = setup({
      states: [fileState({ divergence: 'DELETED', fileId: 'file-gone', repoPath: 'docs/gone.md' })],
      tree: [],
    });

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.removeFile).toHaveBeenCalledWith('workspace-1', 'file-gone', 'user-1', undefined);
    expect(s.deleteFileState).toHaveBeenCalledWith('file-gone');
    expect(s.syncFileState).not.toHaveBeenCalled();
    expect(s.clearFileStateWriteback).not.toHaveBeenCalled();
  });

  it('marks the pr MERGED and emits a workspace event after reconciling every state', async () => {
    const s = setup();

    await reconcileWritebackPrUseCase(s.deps, input);

    expect(s.markWritebackPrMerged).toHaveBeenCalledWith('pr-1');
    expect(s.emitEvent).toHaveBeenCalledWith({
      type: 'sync.fileState.changed',
      workspaceId: 'workspace-1',
      actorUserId: 'user-1',
    });
  });

  it('throws when the merge commit tree is missing the blob for a non-deleted state', async () => {
    const s = setup({ tree: [] });

    await expect(reconcileWritebackPrUseCase(s.deps, input)).rejects.toThrow(/missing/i);
  });

  it('throws when a non-deleted state has no writeback content version snapshot', async () => {
    const s = setup({ states: [fileState({ writebackContentVersion: null })] });

    await expect(reconcileWritebackPrUseCase(s.deps, input)).rejects.toThrow(/content version/i);
  });

  it('works without an emitEvent dep', async () => {
    const s = setup();
    const { emitEvent: _unused, ...depsWithoutEmit } = s.deps;

    await expect(reconcileWritebackPrUseCase(depsWithoutEmit, input)).resolves.toBeUndefined();
  });
});
