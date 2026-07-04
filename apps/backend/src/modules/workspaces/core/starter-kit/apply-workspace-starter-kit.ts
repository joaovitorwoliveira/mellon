import type { Prisma } from '@prisma/client';

import { computeSearchText, type JsonValue } from '@mellon/shared';

import { STARTER_KIT_FILES, STARTER_KIT_FOLDER_NAME } from './workspace-starter-kit.template';

export type ApplyWorkspaceStarterKitInput = {
  workspaceId: string;
  createdById: string;
  sortOrder?: number;
};

type StarterKitDb = Pick<Prisma.TransactionClient, 'folder' | 'file'>;

export async function applyWorkspaceStarterKit(
  tx: StarterKitDb,
  input: ApplyWorkspaceStarterKitInput,
): Promise<{ folderId: string }> {
  const existing = await tx.folder.findFirst({
    where: {
      workspaceId: input.workspaceId,
      name: STARTER_KIT_FOLDER_NAME,
      parentId: null,
    },
  });
  if (existing) {
    return { folderId: existing.id };
  }

  const folder = await tx.folder.create({
    data: {
      name: STARTER_KIT_FOLDER_NAME,
      workspaceId: input.workspaceId,
      createdById: input.createdById,
      parentId: null,
      sortOrder: input.sortOrder ?? 0,
    },
  });

  for (const [index, file] of STARTER_KIT_FILES.entries()) {
    await tx.file.create({
      data: {
        name: file.name,
        type: file.type,
        workspaceId: input.workspaceId,
        createdById: input.createdById,
        folderId: folder.id,
        content: file.content,
        searchText: computeSearchText(file.type, file.content as JsonValue),
        sortOrder: index,
      },
    });
  }

  return { folderId: folder.id };
}
