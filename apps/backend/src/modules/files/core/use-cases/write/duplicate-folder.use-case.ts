import {
  computeSearchText,
  entitlementsForPlan,
  maxFilesPerWorkspaceMessage,
  rewriteFileLinks,
  type FileType,
  type FolderDto,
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

export type CloneSubtreeStructureResult = {
  root: FolderDto;
  idMap: Record<string, string>;
};

export type DuplicateFolderDeps = {
  filesRepository: Pick<
    FileRepositoryContract,
    | 'findManyByWorkspace'
    | 'findById'
    | 'create'
    | 'countInWorkspace'
    | 'countInFolderSubtree'
    | 'findManyIdsInWorkspace'
    | 'replaceSourceFileLinks'
    | 'updateContent'
  >;
  findOwnerPlan: (workspaceId: string) => Promise<UserPlan | null>;
  cloneSubtreeStructure: (
    workspaceId: string,
    rootId: string,
    actorUserId: string,
  ) => Promise<CloneSubtreeStructureResult>;
  deleteFolderSubtree: (id: string) => Promise<void>;
  emitEvent?: (event: WorkspaceEvent) => void;
};

export type DuplicateFolderInput = {
  workspaceId: string;
  rootId: string;
  actorUserId: string;
};

export async function duplicateFolderUseCase(
  deps: DuplicateFolderDeps,
  input: DuplicateFolderInput,
): Promise<FolderDto> {
  const plan = resolvePlan(await deps.findOwnerPlan(input.workspaceId));
  const entitlements = entitlementsForPlan(plan);
  const [workspaceFileCount, subtreeFileCount] = await Promise.all([
    deps.filesRepository.countInWorkspace(input.workspaceId),
    deps.filesRepository.countInFolderSubtree(input.workspaceId, input.rootId),
  ]);
  if (workspaceFileCount + subtreeFileCount > entitlements.maxFilesPerWorkspace) {
    throwPlanLimitReached(
      'maxFilesPerWorkspace',
      maxFilesPerWorkspaceMessage(plan, entitlements.maxFilesPerWorkspace),
    );
  }

  const { root, idMap } = await deps.cloneSubtreeStructure(
    input.workspaceId,
    input.rootId,
    input.actorUserId,
  );

  type CreatedFileCopy = {
    copyId: string;
    fileType: FileType;
    content: JsonValue;
    contentVersion: number;
  };

  const folderEntries = Object.entries(idMap);
  const createdCopies: CreatedFileCopy[] = [];

  try {
    for (const [oldFolderId, newFolderId] of folderEntries) {
      const files = await deps.filesRepository.findManyByWorkspace(input.workspaceId, oldFolderId);
      for (const file of files) {
        const source = await deps.filesRepository.findById(input.workspaceId, file.id);
        if (!source) continue;
        const content = source.content as JsonValue;
        const created = await deps.filesRepository.create({
          workspaceId: input.workspaceId,
          createdById: input.actorUserId,
          name: source.name,
          type: source.type,
          folderId: newFolderId,
          content,
          searchText: computeSearchText(source.type, content),
        });
        idMap[source.id] = created.id;
        createdCopies.push({
          copyId: created.id,
          fileType: source.type,
          content,
          contentVersion: created.contentVersion,
        });
      }
    }

    for (const copy of createdCopies) {
      const rewritten = rewriteFileLinks(copy.fileType, copy.content, idMap);
      if (rewritten !== copy.content) {
        const updated = await deps.filesRepository.updateContent(
          copy.copyId,
          rewritten,
          copy.contentVersion,
          computeSearchText(copy.fileType, rewritten),
        );
        if (!updated) {
          throw new Error('Failed to rewrite links in duplicated file');
        }
      }
      await syncFileLinksForContent(deps.filesRepository, {
        workspaceId: input.workspaceId,
        sourceFileId: copy.copyId,
        fileType: copy.fileType,
        nextContent: rewritten,
      });
    }
  } catch (error) {
    await deps.deleteFolderSubtree(root.id);
    throw error;
  }

  deps.emitEvent?.({
    type: 'folder.created',
    workspaceId: input.workspaceId,
    folderId: root.id,
    actorUserId: input.actorUserId,
  });

  return root;
}
