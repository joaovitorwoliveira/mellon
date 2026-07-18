import { ConflictException } from '@nestjs/common';

import {
  computeSearchText,
  DUPLICATE_NAME_HINT,
  entitlementsForPlan,
  maxFilesPerWorkspaceMessage,
  nameCollides,
  type CreateFileRequest,
  type FileWithContentDto,
  type FolderDto,
  type UserPlan,
  type WorkspaceEvent,
} from '@mellon/shared';

import {
  resolvePlan,
  throwPlanLimitReached,
} from '../../../../../common/helpers/plan-limit.helper';
import type { FileRepositoryContract } from '../../../types';
import { defaultContentFor } from '../../helpers/default-content.helper';
import { syncFileLinksForContent } from '../../helpers/sync-file-links.helper';
import { toFileWithContentDto } from '../../helpers/to-file-dto.helper';
import { requireMatchingFileType } from '../../helpers/validate-file-name.helper';

export type CreateFileDeps = {
  repository: Pick<
    FileRepositoryContract,
    | 'create'
    | 'findManyByWorkspace'
    | 'countInWorkspace'
    | 'findManyIdsInWorkspace'
    | 'replaceSourceFileLinks'
  >;
  getFolder: (workspaceId: string, id: string) => Promise<FolderDto>;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type CreateFileInput = {
  workspaceId: string;
  createdById: string;
} & CreateFileRequest;

export async function createFileUseCase(
  deps: CreateFileDeps,
  input: CreateFileInput,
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

  const folderId = input.folderId ?? null;
  if (folderId) {
    await deps.getFolder(input.workspaceId, folderId);
  }
  requireMatchingFileType(input.name, input.type);
  const siblings = await deps.repository.findManyByWorkspace(input.workspaceId, folderId);
  if (nameCollides({ name: input.name, siblingNames: siblings.map((sibling) => sibling.name) })) {
    throw new ConflictException(DUPLICATE_NAME_HINT);
  }
  const content = input.content ?? defaultContentFor(input.type);
  const file = await deps.repository.create({
    workspaceId: input.workspaceId,
    createdById: input.createdById,
    name: input.name,
    type: input.type,
    folderId,
    content,
    searchText: computeSearchText(input.type, content),
  });
  await syncFileLinksForContent(deps.repository, {
    workspaceId: input.workspaceId,
    sourceFileId: file.id,
    fileType: input.type,
    nextContent: content,
  });
  deps.emitEvent?.({
    type: 'file.created',
    workspaceId: input.workspaceId,
    fileId: file.id,
    actorUserId: input.createdById,
  });
  return toFileWithContentDto(file);
}
