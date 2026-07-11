import type { RepoConnection } from '@prisma/client';

import type { RepoConnectionDto } from '@mellon/shared';

export function toRepoConnectionDto(row: RepoConnection): RepoConnectionDto {
  return {
    id: row.id,
    installationId: row.installationId,
    accountLogin: row.accountLogin,
    repoFullName: row.repoFullName,
    branch: row.branch,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
