import type { InvitationDto } from '@mellon/shared';

import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDtoPlain } from '../../helpers/to-invitation-dto.helper';

export type ListWorkspaceInvitationsDeps = {
  repository: Pick<InvitationRepositoryContract, 'findAllByWorkspace'>;
  getWorkspaceName: (workspaceId: string) => Promise<string>;
};

export type ListWorkspaceInvitationsInput = { workspaceId: string };

export async function listWorkspaceInvitationsUseCase(
  deps: ListWorkspaceInvitationsDeps,
  input: ListWorkspaceInvitationsInput,
): Promise<InvitationDto[]> {
  const [invitations, workspaceName] = await Promise.all([
    deps.repository.findAllByWorkspace(input.workspaceId),
    deps.getWorkspaceName(input.workspaceId),
  ]);
  return invitations.map((inv) => toInvitationDtoPlain(inv, workspaceName));
}
