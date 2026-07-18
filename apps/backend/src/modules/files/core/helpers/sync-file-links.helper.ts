import { extractFileLinks, type FileType, type JsonValue } from '@mellon/shared';

export type FileLinkIndexContract = {
  findManyIdsInWorkspace(workspaceId: string, ids: string[]): Promise<string[]>;
  replaceSourceFileLinks(
    workspaceId: string,
    sourceFileId: string,
    targetFileIds: string[],
  ): Promise<void>;
};

function linkSetsEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false;
  const rightSet = new Set(right);
  return left.every((id) => rightSet.has(id));
}

async function resolveValidTargetIds(
  index: FileLinkIndexContract,
  workspaceId: string,
  sourceFileId: string,
  candidateIds: string[],
): Promise<string[]> {
  const withoutSelf = candidateIds.filter((id) => id !== sourceFileId);
  if (withoutSelf.length === 0) return [];
  const existing = await index.findManyIdsInWorkspace(workspaceId, withoutSelf);
  return existing.slice().sort();
}

export async function syncFileLinksForContent(
  index: FileLinkIndexContract,
  input: {
    workspaceId: string;
    sourceFileId: string;
    fileType: FileType;
    previousContent?: JsonValue | null;
    nextContent: JsonValue;
  },
): Promise<void> {
  const previousIds =
    input.previousContent !== undefined && input.previousContent !== null
      ? await resolveValidTargetIds(
          index,
          input.workspaceId,
          input.sourceFileId,
          extractFileLinks(input.fileType, input.previousContent),
        )
      : [];
  const nextIds = await resolveValidTargetIds(
    index,
    input.workspaceId,
    input.sourceFileId,
    extractFileLinks(input.fileType, input.nextContent),
  );

  if (linkSetsEqual(previousIds, nextIds)) return;

  await index.replaceSourceFileLinks(input.workspaceId, input.sourceFileId, nextIds);
}
