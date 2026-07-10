import { ForbiddenException } from '@nestjs/common';
import type { Workspace } from '@prisma/client';

import { PLAN_ENTITLEMENTS } from '@mellon/shared';

import { createWorkspaceUseCase, type CreateWorkspaceDeps } from '../create-workspace.use-case';

const workspaceRow: Workspace = {
  id: 'workspace-1',
  name: 'Acme',
  ownerId: 'user-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

const input = { name: 'Acme', ownerId: 'user-1' };

function makeDeps(overrides: Partial<CreateWorkspaceDeps> = {}): CreateWorkspaceDeps {
  return {
    repository: {
      countOwnedByUser: jest.fn().mockResolvedValue(0),
      createWithOwner: jest.fn().mockResolvedValue(workspaceRow),
    },
    findPlanById: jest.fn().mockResolvedValue('FREE'),
    ...overrides,
  };
}

describe('createWorkspaceUseCase', () => {
  it.each([0, 1, 2])('creates the workspace when the caller owns %i workspaces', async (owned) => {
    const deps = makeDeps({
      repository: {
        countOwnedByUser: jest.fn().mockResolvedValue(owned),
        createWithOwner: jest.fn().mockResolvedValue(workspaceRow),
      },
    });

    const result = await createWorkspaceUseCase(deps, input);

    expect(deps.repository.createWithOwner).toHaveBeenCalledWith({
      name: 'Acme',
      ownerId: 'user-1',
    });
    expect(result).toEqual({
      id: 'workspace-1',
      name: 'Acme',
      ownerId: 'user-1',
      role: 'OWNER',
      isOwner: true,
      entitlements: PLAN_ENTITLEMENTS.FREE,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });

  it('rejects when the caller already owns the max number of workspaces, never creating', async () => {
    const createWithOwner = jest.fn();
    const deps = makeDeps({
      repository: {
        countOwnedByUser: jest.fn().mockResolvedValue(3),
        createWithOwner,
      },
    });

    await expect(createWorkspaceUseCase(deps, input)).rejects.toMatchObject({
      response: {
        code: 'PLAN_LIMIT_REACHED',
        entitlement: 'maxOwnedWorkspaces',
      },
    });
    expect(createWithOwner).not.toHaveBeenCalled();
  });

  it('allows a PAID user to own more workspaces than FREE', async () => {
    const deps = makeDeps({
      findPlanById: jest.fn().mockResolvedValue('PAID'),
      repository: {
        countOwnedByUser: jest.fn().mockResolvedValue(3),
        createWithOwner: jest.fn().mockResolvedValue(workspaceRow),
      },
    });

    const result = await createWorkspaceUseCase(deps, input);

    expect(result.entitlements).toEqual(PLAN_ENTITLEMENTS.PAID);
  });

  it('rejects a PAID user at the paid workspace cap', async () => {
    const deps = makeDeps({
      findPlanById: jest.fn().mockResolvedValue('PAID'),
      repository: {
        countOwnedByUser: jest.fn().mockResolvedValue(10),
        createWithOwner: jest.fn(),
      },
    });

    await expect(createWorkspaceUseCase(deps, input)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
