import type { InvitationDto } from '@mellon/shared';

import type { InvitationRepositoryContract } from '../../../types';
import { toInvitationDto } from '../../helpers/to-invitation-dto.helper';

export type ListMyInvitationsDeps = {
  repository: Pick<InvitationRepositoryContract, 'findPendingByEmail'>;
};

export async function listMyInvitationsUseCase(
  deps: ListMyInvitationsDeps,
  callerEmail: string,
): Promise<InvitationDto[]> {
  const invitations = await deps.repository.findPendingByEmail(callerEmail);
  return invitations.map(toInvitationDto);
}
