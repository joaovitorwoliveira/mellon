import { ForbiddenException } from '@nestjs/common';
import type { Workspace } from '@prisma/client';

import { createWorkspaceUseCase, type CreateWorkspaceDeps } from '../create-workspace.use-case';

const workspaceRow: Workspace = {
  id: 'workspace-1',
  name: 'Acme',
  ownerId: 'user-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

const input = { name: 'Acme', ownerId: 'user-1' };

function makeDeps(overrides: Partial<CreateWorkspaceDeps['repository']> = {}): CreateWorkspaceDeps {
  return {
    repository: {
      countOwnedByUser: jest.fn().mockResolvedValue(0),
      createWithOwner: jest.fn().mockResolvedValue(workspaceRow),
      ...overrides,
    },
  };
}

describe('createWorkspaceUseCase', () => {
  it.each([0, 1, 2])('creates the workspace when the caller owns %i workspaces', async (owned) => {
    const deps = makeDeps({ countOwnedByUser: jest.fn().mockResolvedValue(owned) });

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
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
  });

  it('rejects when the caller already owns the max number of workspaces, never creating', async () => {
    const createWithOwner = jest.fn();
    const deps = makeDeps({
      countOwnedByUser: jest.fn().mockResolvedValue(3),
      createWithOwner,
    });

    await expect(createWorkspaceUseCase(deps, input)).rejects.toBeInstanceOf(ForbiddenException);
    expect(createWithOwner).not.toHaveBeenCalled();
  });
});
