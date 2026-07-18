import type { Prisma } from '@prisma/client';

import { computeSearchText, DEFAULT_LOCALE, type JsonValue, type Locale } from '@mellon/shared';

import { fileLinkIndexFromTransaction } from '../../../files/core/helpers/file-link-index.adapter';
import { syncFileLinksForContent } from '../../../files/core/helpers/sync-file-links.helper';
import { getWorkspaceStarterKit, STARTER_KIT_FOLDER_NAMES } from './workspace-starter-kit.template';

export type ApplyWorkspaceStarterKitInput = {
  workspaceId: string;
  createdById: string;
  sortOrder?: number;
  locale?: Locale;
};

type StarterKitDb = Pick<Prisma.TransactionClient, 'folder' | 'file' | 'fileLink'>;

export async function applyWorkspaceStarterKit(
  tx: StarterKitDb,
  input: ApplyWorkspaceStarterKitInput,
): Promise<{ folderId: string }> {
  const starterKit = getWorkspaceStarterKit(input.locale ?? DEFAULT_LOCALE);

  const existing = await tx.folder.findFirst({
    where: {
      workspaceId: input.workspaceId,
      name: { in: [...STARTER_KIT_FOLDER_NAMES] },
      parentId: null,
    },
  });
  if (existing) {
    return { folderId: existing.id };
  }

  const folder = await tx.folder.create({
    data: {
      name: starterKit.folderName,
      workspaceId: input.workspaceId,
      createdById: input.createdById,
      parentId: null,
      sortOrder: input.sortOrder ?? 0,
    },
  });

  for (const [index, file] of starterKit.files.entries()) {
    const created = await tx.file.create({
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
    await syncFileLinksForContent(fileLinkIndexFromTransaction(tx), {
      workspaceId: input.workspaceId,
      sourceFileId: created.id,
      fileType: file.type,
      nextContent: file.content as JsonValue,
    });
  }

  return { folderId: folder.id };
}
