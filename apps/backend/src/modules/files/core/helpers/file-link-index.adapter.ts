import type { Prisma } from '@prisma/client';

import type { FileLinkIndexContract } from './sync-file-links.helper';

export function fileLinkIndexFromTransaction(
  tx: Pick<Prisma.TransactionClient, 'file' | 'fileLink'>,
): FileLinkIndexContract {
  return {
    findManyIdsInWorkspace: async (workspaceId, ids) => {
      if (ids.length === 0) return [];
      const rows = await tx.file.findMany({
        where: { workspaceId, id: { in: ids } },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    },
    replaceSourceFileLinks: async (workspaceId, sourceFileId, targetFileIds) => {
      await tx.fileLink.deleteMany({ where: { sourceFileId } });
      if (targetFileIds.length === 0) return;
      await tx.fileLink.createMany({
        data: targetFileIds.map((targetFileId) => ({
          workspaceId,
          sourceFileId,
          targetFileId,
        })),
      });
    },
  };
}
