import type { WorkspaceDto } from '@mellon/shared';

import type { WorkspaceRepositoryContract } from '../../../types';
import { toWorkspaceDto } from '../../helpers/to-workspace-dto.helper';

export type ListWorkspacesDeps = {
  repository: Pick<WorkspaceRepositoryContract, 'findAllByUserId'>;
};

export async function listWorkspacesUseCase(
  deps: ListWorkspacesDeps,
  userId: string,
): Promise<WorkspaceDto[]> {
  const workspaces = await deps.repository.findAllByUserId(userId);
  return workspaces.map((w) => toWorkspaceDto(w, w.memberRole));
}
