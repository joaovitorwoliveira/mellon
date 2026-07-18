import { NotFoundException } from '@nestjs/common';

import {
  buildCopyName,
  computeSearchText,
  entitlementsForPlan,
  maxFilesPerWorkspaceMessage,
  type FileWithContentDto,
  type JsonValue,
  type UserPlan,
  type WorkspaceEvent,
} from '@mellon/shared';

import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { FileRepositoryContract } from '../../../types';
import { syncFileLinksForContent } from '../../helpers/sync-file-links.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';

export type DuplicateFileDeps = {
  repository: Pick<
    FileRepositoryContract,
    | 'findById'
    | 'findManyByWorkspace'
    | 'create'
    | 'countInWorkspace'
    | 'findManyIdsInWorkspace'
    | 'replaceSourceFileLinks'
  >;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type DuplicateFileInput = {
  workspaceId: string;
  id: string;
  actorUserId: string;
};

export async function duplicateFileUseCase(
  deps: DuplicateFileDeps,
  input: DuplicateFileInput,
): Promise<FileWithContentDto> {
  const plan = resolvePlan(await deps.findOwnerPlan(input.workspaceId));
  const entitlements = entitlementsForPlan(plan);
  const fileCount = await deps.repository.countInWorkspace(input.workspaceId);
  if (fileCount >= entitlements.maxFilesPerWorkspace) {
    throwPlanLimitReached(
      'maxFilesPerWorkspace',
      maxFilesPerWorkspaceMessage(plan, entitlements.maxFilesPerWorkspace),
    );
  }

  const source = await deps.repository.findById(input.workspaceId, input.id);
  if (!source) {
    throw new NotFoundException('File not found');
  }

  const siblings = await deps.repository.findManyByWorkspace(input.workspaceId, source.folderId);
  const name = buildCopyName({
    originalName: source.name,
    isFolder: false,
    siblingNames: siblings.map((sibling) => sibling.name),
  });

  const content = source.content as JsonValue;
  const copy = await deps.repository.create({
    workspaceId: input.workspaceId,
    createdById: input.actorUserId,
    name,
    type: source.type,
    folderId: source.folderId,
    content,
    searchText: computeSearchText(source.type, content),
  });
  await syncFileLinksForContent(deps.repository, {
    workspaceId: input.workspaceId,
    sourceFileId: copy.id,
    fileType: source.type,
    nextContent: content,
  });

  deps.emitEvent?.({
    type: 'file.created',
    workspaceId: input.workspaceId,
    fileId: copy.id,
    actorUserId: input.actorUserId,
  });

  return toFileWithContentDto(copy);
}
