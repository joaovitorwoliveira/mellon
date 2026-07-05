import { ForbiddenException } from '@nestjs/common';
import type { Invitation, Workspace } from '@prisma/client';

import { acceptInvitationUseCase, type AcceptInvitationDeps } from '../accept-invitation.use-case';

const workspaceRow: Workspace = {
  id: 'ws-1',
  name: 'Acme Corp',
  ownerId: 'owner-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const invitationRow: Invitation & { workspace: Workspace } = {
  id: 'inv-1',
  workspaceId: 'ws-1',
  email: 'new@user.dev',
  status: 'PENDING',
  role: 'MEMBER',
  invitedById: 'owner-1',
  respondedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  workspace: workspaceRow,
};

const input = { invitationId: 'inv-1', callerEmail: 'new@user.dev', callerId: 'user-9' };

function makeDeps(overrides: Partial<AcceptInvitationDeps> = {}): AcceptInvitationDeps {
  return {
    repository: {
      findById: jest.fn().mockResolvedValue(invitationRow),
      updateStatus: jest.fn().mockResolvedValue({
        ...invitationRow,
        status: 'ACCEPTED',
        respondedAt: new Date('2026-01-02T00:00:00.000Z'),
      }),
    },
    findMembership: jest.fn().mockResolvedValue(null),
    addWorkspaceMember: jest.fn().mockResolvedValue(undefined),
    isEmailVerified: jest.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe('acceptInvitationUseCase', () => {
  it('adds the member and marks the invitation accepted', async () => {
    const deps = makeDeps();

    const result = await acceptInvitationUseCase(deps, input);

    expect(deps.addWorkspaceMember).toHaveBeenCalledWith('ws-1', 'user-9', 'MEMBER');
    expect(result.status).toBe('ACCEPTED');
  });

  it('rejects a caller with an unverified email before touching membership', async () => {
    const deps = makeDeps({ isEmailVerified: jest.fn().mockResolvedValue(false) });

    await expect(acceptInvitationUseCase(deps, input)).rejects.toBeInstanceOf(ForbiddenException);
    expect(deps.addWorkspaceMember).not.toHaveBeenCalled();
  });

  it('rejects a caller whose email does not match the invitation', async () => {
    const deps = makeDeps();

    await expect(
      acceptInvitationUseCase(deps, { ...input, callerEmail: 'other@user.dev' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
