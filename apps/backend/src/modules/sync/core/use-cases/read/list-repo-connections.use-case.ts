import type { RepoConnectionDto } from '@mellon/shared';

import type { RepoConnectionRepositoryContract } from '../../../types';
import { toRepoConnectionDto } from '../../helpers/to-repo-connection-dto.helper';

export type ListRepoConnectionsDeps = {
  repository: Pick<RepoConnectionRepositoryContract, 'findManyByWorkspace'>;
};

export async function listRepoConnectionsUseCase(
  deps: ListRepoConnectionsDeps,
  workspaceId: string,
): Promise<RepoConnectionDto[]> {
  const rows = await deps.repository.findManyByWorkspace(workspaceId);
  return rows.map(toRepoConnectionDto);
}
