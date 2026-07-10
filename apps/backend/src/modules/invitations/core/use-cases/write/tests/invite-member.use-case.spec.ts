import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Invitation } from '@prisma/client';

import { inviteMemberUseCase, type InviteMemberDeps } from '../invite-member.use-case';

const invitationRow: Invitation = {
  id: 'inv-1',
  workspaceId: 'ws-1',
  email: 'new@user.dev',
  status: 'PENDING',
  role: 'MEMBER',
  invitedById: 'owner-1',
  respondedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const input = {
  workspaceId: 'ws-1',
  email: 'New@User.dev',
  invitedById: 'owner-1',
  inviterLocale: 'en' as const,
};

function makeDeps(overrides: Partial<InviteMemberDeps> = {}): InviteMemberDeps {
  return {
    repository: {
      findPendingByWorkspaceAndEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(invitationRow),
      countPendingByWorkspace: jest.fn().mockResolvedValue(0),
    },
    getWorkspaceName: jest.fn().mockResolvedValue('Acme Corp'),
    getOwnerId: jest.fn().mockResolvedValue('owner-1'),
    findPlanById: jest.fn().mockResolvedValue('FREE'),
    countMembers: jest.fn().mockResolvedValue(1),
    findUserIdByEmail: jest.fn().mockResolvedValue(null),
    findMembership: jest.fn().mockResolvedValue(null),
    sendMail: jest.fn().mockResolvedValue(undefined),
    notifyUser: jest.fn(),
    frontendUrl: 'https://app.example',
    logMailFailure: jest.fn(),
    ...overrides,
  };
}

describe('inviteMemberUseCase', () => {
  it('emails a register link when the invitee has no account and skips realtime', async () => {
    const deps = makeDeps();

    await inviteMemberUseCase(deps, input);

    expect(deps.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'new@user.dev',
        subject: expect.stringContaining('Acme Corp') as string,
        text: expect.stringContaining('https://app.example/register') as string,
      }),
    );
    expect(deps.notifyUser).not.toHaveBeenCalled();
  });

  it('emails a login link and notifies over realtime when the invitee has an account', async () => {
    const deps = makeDeps({ findUserIdByEmail: jest.fn().mockResolvedValue('user-9') });

    await inviteMemberUseCase(deps, input);

    expect(deps.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('https://app.example/login') as string,
      }),
    );
    expect(deps.notifyUser).toHaveBeenCalledWith('user-9', {
      type: 'invitation.created',
      workspaceName: 'Acme Corp',
    });
  });

  it('still creates the invitation when the email fails, logging the failure', async () => {
    const deps = makeDeps({ sendMail: jest.fn().mockRejectedValue(new Error('brevo down')) });

    const result = await inviteMemberUseCase(deps, input);

    expect(result.id).toBe('inv-1');
    expect(result.emailDelivered).toBe(false);
    expect(deps.logMailFailure).toHaveBeenCalled();
  });

  it('marks emailDelivered true when Brevo accepts the message', async () => {
    const deps = makeDeps();

    const result = await inviteMemberUseCase(deps, input);

    expect(result.emailDelivered).toBe(true);
  });

  it('rejects inviting as owner', async () => {
    const deps = makeDeps();

    await expect(inviteMemberUseCase(deps, { ...input, role: 'OWNER' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a duplicate pending invitation', async () => {
    const deps = makeDeps({
      repository: {
        findPendingByWorkspaceAndEmail: jest.fn().mockResolvedValue(invitationRow),
        create: jest.fn(),
        countPendingByWorkspace: jest.fn().mockResolvedValue(0),
      },
    });

    await expect(inviteMemberUseCase(deps, input)).rejects.toBeInstanceOf(ConflictException);
    expect(deps.sendMail).not.toHaveBeenCalled();
  });

  it('rejects when members plus pending invitations reach the cap', async () => {
    const deps = makeDeps({
      countMembers: jest.fn().mockResolvedValue(3),
      repository: {
        findPendingByWorkspaceAndEmail: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        countPendingByWorkspace: jest.fn().mockResolvedValue(2),
      },
    });

    await expect(inviteMemberUseCase(deps, input)).rejects.toMatchObject({
      response: { code: 'PLAN_LIMIT_REACHED', entitlement: 'maxMembersPerWorkspace' },
    });
    expect(deps.repository.create).not.toHaveBeenCalled();
  });
});
