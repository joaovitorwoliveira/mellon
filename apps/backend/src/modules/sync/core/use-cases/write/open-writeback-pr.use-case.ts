import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DivergenceKind } from '@prisma/client';

import type {
  FileDto,
  FileWithContentDto,
  FolderDto,
  WorkspaceEvent,
  WritebackPrDto,
} from '@mellon/shared';

import type { GithubPullRequestRef, GithubTreeEntryInput } from '../../../../../github-app/types';
import type { FileContentVersionRecord } from '../../../../files/types';
import type {
  RepoConnectionRepositoryContract,
  SyncedFolderBindingRepositoryContract,
} from '../../../types';
import { buildWritebackPrBody } from '../../helpers/build-writeback-pr-body.helper';
import { deriveAddedFileStates } from '../../helpers/derive-added-file-states.helper';
import { deriveEffectiveDivergence } from '../../helpers/derive-divergence.helper';
import { exportContentFor } from '../../helpers/export-content.helper';
import { generateWritebackBranchName } from '../../helpers/generate-writeback-branch-name.helper';
import { splitRepoFullName } from '../../helpers/split-repo-full-name.helper';
import { toWritebackPrDto } from '../../helpers/to-writeback-pr-dto.helper';

const DIVERGENCE_EDITED: DivergenceKind = 'EDITED';
const DIVERGENCE_ADDED: DivergenceKind = 'ADDED';
const DIVERGENCE_DELETED: DivergenceKind = 'DELETED';
const WRITEBACKABLE_DIVERGENCE: ReadonlySet<DivergenceKind> = new Set([
  DIVERGENCE_EDITED,
  DIVERGENCE_ADDED,
  DIVERGENCE_DELETED,
]);
const GIT_BLOB_MODE = '100644';
const GIT_BLOB_TYPE = 'blob';
const WRITEBACK_PR_TITLE = 'Mellon writeback';
const WRITEBACK_COMMIT_MESSAGE = 'Mellon writeback';
const WORKSPACE_EVENT_TYPE = 'sync.fileState.changed';

export type OpenWritebackPrDeps = {
  repository: Pick<
    SyncedFolderBindingRepositoryContract & RepoConnectionRepositoryContract,
    | 'findBindingByWorkspaceAndId'
    | 'findByWorkspaceAndId'
    | 'findFileStatesByBinding'
    | 'createFileState'
    | 'findWritebackPrById'
    | 'createWritebackPr'
    | 'attachFileStatesToWritebackPr'
  >;
  getFolderSubtree: (workspaceId: string, rootFolderId: string) => Promise<FolderDto[]>;
  listFilesByFolderIds: (workspaceId: string, folderIds: string[]) => Promise<FileDto[]>;
  getFileContentVersions: (fileIds: string[]) => Promise<FileContentVersionRecord[]>;
  getFile: (workspaceId: string, id: string) => Promise<FileWithContentDto>;
  getBranchTipSha: (
    installationId: number,
    owner: string,
    repo: string,
    branch: string,
  ) => Promise<string>;
  createBranch: (
    installationId: number,
    owner: string,
    repo: string,
    newBranch: string,
    fromSha: string,
  ) => Promise<void>;
  createBlob: (
    installationId: number,
    owner: string,
    repo: string,
    text: string,
  ) => Promise<string>;
  createTree: (
    installationId: number,
    owner: string,
    repo: string,
    baseTreeSha: string,
    entries: GithubTreeEntryInput[],
  ) => Promise<string>;
  createCommit: (
    installationId: number,
    owner: string,
    repo: string,
    message: string,
    treeSha: string,
    parentSha: string,
  ) => Promise<string>;
  updateBranchRef: (
    installationId: number,
    owner: string,
    repo: string,
    newBranch: string,
    commitSha: string,
  ) => Promise<void>;
  createPullRequest: (
    installationId: number,
    owner: string,
    repo: string,
    title: string,
    body: string,
    headBranch: string,
    baseBranch: string,
  ) => Promise<GithubPullRequestRef>;
  now: () => number;
  randomSuffix: () => string;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type OpenWritebackPrInput = {
  workspaceId: string;
  bindingId: string;
  actorUserId: string;
  fileIds?: string[];
};

type WritebackCandidate = {
  fileId: string;
  repoPath: string;
  divergence: DivergenceKind;
  contentVersion: number;
  persisted: boolean;
  writebackPrId: string | null;
};

type ExportedTarget = {
  fileId: string;
  repoPath: string;
  divergence: DivergenceKind;
  contentVersion: number;
  text: string | null;
};

export async function openWritebackPrUseCase(
  deps: OpenWritebackPrDeps,
  input: OpenWritebackPrInput,
): Promise<WritebackPrDto> {
  const binding = await deps.repository.findBindingByWorkspaceAndId(
    input.workspaceId,
    input.bindingId,
  );
  if (!binding) {
    throw new NotFoundException('Synced folder binding not found');
  }
  const connection = await deps.repository.findByWorkspaceAndId(
    input.workspaceId,
    binding.repoConnectionId,
  );
  if (!connection) {
    throw new NotFoundException('Repo connection not found');
  }

  const candidates = await collectCandidates(deps, input.workspaceId, binding);

  const requestedFileIds = input.fileIds;
  if (requestedFileIds) {
    const candidateIds = new Set(candidates.map((candidate) => candidate.fileId));
    const unknown = requestedFileIds.filter((id) => !candidateIds.has(id));
    if (unknown.length > 0) {
      throw new BadRequestException(`Unknown or non-divergent file id(s): ${unknown.join(', ')}`);
    }
  }
  const targets = requestedFileIds
    ? candidates.filter((candidate) => requestedFileIds.includes(candidate.fileId))
    : candidates;

  if (targets.length === 0) {
    throw new ConflictException('Nothing to writeback.');
  }

  const alreadyLinked = targets.find((target) => target.writebackPrId !== null);
  if (alreadyLinked && alreadyLinked.writebackPrId) {
    const existingPr = await deps.repository.findWritebackPrById(alreadyLinked.writebackPrId);
    const label = existingPr ? `#${existingPr.number}` : 'an existing pull request';
    throw new ConflictException(
      `"${alreadyLinked.repoPath}" is already part of writeback ${label}.`,
    );
  }

  for (const target of targets) {
    if (target.persisted) {
      continue;
    }
    await deps.repository.createFileState({
      bindingId: binding.id,
      fileId: target.fileId,
      repoPath: target.repoPath,
      tipSha: '',
      syncedContentVersion: target.contentVersion,
      divergence: DIVERGENCE_ADDED,
    });
  }

  const { owner, repo } = splitRepoFullName(connection.repoFullName);
  const baseSha = await deps.getBranchTipSha(
    connection.installationId,
    owner,
    repo,
    connection.branch,
  );

  const exported: ExportedTarget[] = [];
  for (const target of targets) {
    if (target.divergence === DIVERGENCE_DELETED) {
      exported.push({
        fileId: target.fileId,
        repoPath: target.repoPath,
        divergence: target.divergence,
        contentVersion: target.contentVersion,
        text: null,
      });
      continue;
    }
    const file = await deps.getFile(input.workspaceId, target.fileId);
    exported.push({
      fileId: target.fileId,
      repoPath: target.repoPath,
      divergence: target.divergence,
      contentVersion: file.contentVersion,
      text: exportContentFor(file.type, file.content),
    });
  }

  const newBranch = generateWritebackBranchName({
    bindingId: binding.id,
    timestampMs: deps.now(),
    randomSuffix: deps.randomSuffix(),
  });
  await deps.createBranch(connection.installationId, owner, repo, newBranch, baseSha);

  const treeEntries: GithubTreeEntryInput[] = [];
  for (const item of exported) {
    if (item.text === null) {
      treeEntries.push({
        path: item.repoPath,
        mode: GIT_BLOB_MODE,
        type: GIT_BLOB_TYPE,
        sha: null,
      });
      continue;
    }
    const blobSha = await deps.createBlob(connection.installationId, owner, repo, item.text);
    treeEntries.push({
      path: item.repoPath,
      mode: GIT_BLOB_MODE,
      type: GIT_BLOB_TYPE,
      sha: blobSha,
    });
  }

  const treeSha = await deps.createTree(
    connection.installationId,
    owner,
    repo,
    baseSha,
    treeEntries,
  );
  const commitSha = await deps.createCommit(
    connection.installationId,
    owner,
    repo,
    WRITEBACK_COMMIT_MESSAGE,
    treeSha,
    baseSha,
  );
  await deps.updateBranchRef(connection.installationId, owner, repo, newBranch, commitSha);

  const body = buildWritebackPrBody({
    added: exported
      .filter((item) => item.divergence === DIVERGENCE_ADDED)
      .map((item) => item.repoPath),
    edited: exported
      .filter((item) => item.divergence === DIVERGENCE_EDITED)
      .map((item) => item.repoPath),
    deleted: exported
      .filter((item) => item.divergence === DIVERGENCE_DELETED)
      .map((item) => item.repoPath),
  });
  const created = await deps.createPullRequest(
    connection.installationId,
    owner,
    repo,
    WRITEBACK_PR_TITLE,
    body,
    newBranch,
    connection.branch,
  );

  const prRow = await deps.repository.createWritebackPr({
    bindingId: binding.id,
    number: created.number,
    headBranch: newBranch,
    htmlUrl: created.htmlUrl,
    baseSha,
    createdById: input.actorUserId,
  });
  await deps.repository.attachFileStatesToWritebackPr(
    prRow.id,
    exported.map((item) => ({ fileId: item.fileId, contentVersion: item.contentVersion })),
  );

  deps.emitEvent?.({
    type: WORKSPACE_EVENT_TYPE,
    workspaceId: input.workspaceId,
    actorUserId: input.actorUserId,
  });

  return toWritebackPrDto(
    prRow,
    exported.map((item) => item.fileId),
  );
}

async function collectCandidates(
  deps: OpenWritebackPrDeps,
  workspaceId: string,
  binding: { id: string; folderId: string; repoPath: string },
): Promise<WritebackCandidate[]> {
  const persistedStates = await deps.repository.findFileStatesByBinding(binding.id);
  const contentVersions = await deps.getFileContentVersions(
    persistedStates.map((state) => state.fileId),
  );
  const contentVersionByFileId = new Map(
    contentVersions.map((record) => [record.id, record.contentVersion]),
  );

  const persistedCandidates: WritebackCandidate[] = [];
  for (const state of persistedStates) {
    const contentVersion = contentVersionByFileId.get(state.fileId) ?? state.syncedContentVersion;
    const effectiveDivergence = deriveEffectiveDivergence({
      storedDivergence: state.divergence,
      contentVersion,
      syncedContentVersion: state.syncedContentVersion,
    });
    if (!WRITEBACKABLE_DIVERGENCE.has(effectiveDivergence)) {
      continue;
    }
    persistedCandidates.push({
      fileId: state.fileId,
      repoPath: state.repoPath,
      divergence: effectiveDivergence,
      contentVersion,
      persisted: true,
      writebackPrId: state.writebackPrId,
    });
  }

  const persistedFileIds = new Set(persistedStates.map((state) => state.fileId));
  const subtreeFolders = await deps.getFolderSubtree(workspaceId, binding.folderId);
  const folderIds = subtreeFolders.map((folder) => folder.id);
  const subtreeFiles = await deps.listFilesByFolderIds(workspaceId, folderIds);
  const derivedAdded = deriveAddedFileStates({
    binding,
    subtreeFolders,
    subtreeFiles,
    persistedFileIds,
  });
  const contentVersionByAddedFileId = new Map(
    subtreeFiles.map((file) => [file.id, file.contentVersion]),
  );
  const addedCandidates: WritebackCandidate[] = derivedAdded.map((dto) => ({
    fileId: dto.fileId,
    repoPath: dto.repoPath,
    divergence: DIVERGENCE_ADDED,
    contentVersion: contentVersionByAddedFileId.get(dto.fileId) ?? 1,
    persisted: false,
    writebackPrId: null,
  }));

  return [...persistedCandidates, ...addedCandidates];
}
